import Ajv from 'ajv';
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  opendirSync,
  readSync,
  realpathSync,
} from 'node:fs';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
// Nx's CommonJS loader and the built plugin consume the same source-owned schema.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import schema = require('./headers-check-config.schema.json');

interface Rule {
  id: string;
  globs: string[];
  promoteOptionalFields: string[];
}
export interface HeadersConfig {
  schemaVersion: 1;
  requiredFields: string[];
  optionalFields: string[];
  maxHeaderSearchLines: number;
  maxVisitedEntries: number;
  rules: Rule[];
  exemptions: { glob: string; reason: string }[];
}
export interface HeaderDiagnostic {
  path: string;
  code: string;
  field?: string;
  detail: string;
}
export interface HeadersResult {
  success: boolean;
  scanned: string[];
  exempted: { path: string; reason: string }[];
  diagnostics: HeaderDiagnostic[];
}

const validate = new Ajv({ allErrors: true }).compile<HeadersConfig>(schema);
const HEADER_BYTES = 128 * 1024;
const CONFIG_BYTES = 1024 * 1024;
const JS_EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.mts',
  '.cts',
]);
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function parts(pattern: string): string[] {
  const segments = pattern.split('/');
  if (
    isAbsolute(pattern) ||
    segments.some(
      (s) =>
        !s ||
        s === '.' ||
        s === '..' ||
        !/^[A-Za-z0-9_. ?*-]+$/.test(s) ||
        (s.includes('**') && s !== '**')
    )
  ) {
    throw new Error('Invalid workspace-relative glob: ' + pattern);
  }
  return segments;
}
function segmentMatch(pattern: string, value: string): boolean {
  // Bounded dynamic programming: repeated wildcards cannot cause regex
  // backtracking on a long nonmatching filename.
  let previous = new Uint8Array(value.length + 1);
  previous[0] = 1;
  for (const token of pattern) {
    const next = new Uint8Array(value.length + 1);
    if (token === '*') next[0] = previous[0];
    for (let j = 1; j <= value.length; j++) {
      next[j] =
        token === '*'
          ? Number(previous[j] !== 0 || next[j - 1] !== 0)
          : Number(
              previous[j - 1] !== 0 && (token === '?' || token === value[j - 1])
            );
    }
    previous = next;
  }
  return previous[value.length] === 1;
}
function matches(pattern: string, path: string): boolean {
  const p = parts(pattern),
    s = path.split('/'),
    memo = new Map<string, boolean>();
  const match = (i: number, j: number): boolean => {
    const k = i + ':' + j;
    if (memo.has(k)) return memo.get(k)!;
    const ok =
      i === p.length
        ? j === s.length
        : p[i] === '**'
        ? match(i + 1, j) || (j < s.length && match(i, j + 1))
        : j < s.length && segmentMatch(p[i], s[j]) && match(i + 1, j + 1);
    memo.set(k, ok);
    return ok;
  };
  return match(0, 0);
}

export function parseHeadersConfig(value: unknown): HeadersConfig {
  if (!validate(value))
    throw new Error(
      'Invalid headers-check config: ' + JSON.stringify(validate.errors)
    );
  const c = value;
  if (c.requiredFields.some((f) => c.optionalFields.includes(f)))
    throw new Error('Required and optional fields must be disjoint.');
  if (new Set(c.rules.map((r) => r.id)).size !== c.rules.length)
    throw new Error('Header rule ids must be unique.');
  if (new Set(c.exemptions.map((e) => e.glob)).size !== c.exemptions.length)
    throw new Error('Exemption globs must be unique.');
  for (const r of c.rules) {
    for (const glob of r.globs) parts(glob);
    if (r.promoteOptionalFields.some((f) => !c.optionalFields.includes(f)))
      throw new Error('Only declared optional fields may be promoted.');
  }
  for (const e of c.exemptions) parts(e.glob);
  return c;
}

class ScanFailure extends Error {
  constructor(public code: string, public path: string, detail: string) {
    super(detail);
  }
}

function safeFile(root: string, path: string): string {
  const segments = parts(path);
  if (segments.some((s) => s.includes('*') || s.includes('?')))
    throw new Error('Expected an exact relative file path.');
  let current = root;
  for (const s of segments) {
    current = join(current, s);
    if (lstatSync(current).isSymbolicLink())
      throw new ScanFailure(
        'unsafe-path',
        path,
        'Symbolic links are not admitted.'
      );
  }
  const actual = realpathSync(current);
  const rel = relative(root, actual);
  if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel))
    throw new ScanFailure(
      'unsafe-path',
      path,
      'File resolved outside workspace.'
    );
  return current;
}

function readPrefix(fd: number, maximum: number): Buffer {
  const buffer = Buffer.alloc(maximum);
  let length = 0;
  while (length < maximum) {
    const n = readSync(fd, buffer, length, maximum - length, length);
    if (n === 0) break;
    length += n;
  }
  return buffer.subarray(0, length);
}

export function readHeadersConfig(
  rootPath: string,
  configPath: string
): HeadersConfig {
  const root = realpathSync(rootPath);
  const path = safeFile(root, configPath);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile())
      throw new Error('Header configuration must be a regular file.');
    if (stat.size > CONFIG_BYTES)
      throw new Error('Header config exceeds byte bound.');
    const data = readPrefix(fd, CONFIG_BYTES + 1);
    if (data.length > CONFIG_BYTES)
      throw new Error('Header config exceeds byte bound.');
    return parseHeadersConfig(
      JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data))
    );
  } finally {
    closeSync(fd);
  }
}

function commentLines(
  path: string,
  text: string,
  max: number
): { lines: string[]; unclosed: boolean } {
  const ext = extname(path);
  if (!JS_EXT.has(ext) && ext !== '.py')
    throw new ScanFailure(
      'unsupported-file',
      path,
      'Selected file has no supported leading-comment syntax.'
    );
  const out: string[] = [];
  let block = false;
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .slice(0, max);
  for (let i = 0; i < lines.length; i++) {
    let s = lines[i].trim();
    if (!block && !s) continue;
    if (i === 0 && s.startsWith('#!')) continue;
    if (ext === '.py') {
      if (!s.startsWith('#')) break;
      out.push(s.slice(1).trim());
      continue;
    }
    if (!block && s.startsWith('//')) {
      out.push(s.slice(2).trim());
      continue;
    }
    if (!block && s.startsWith('/*')) {
      block = true;
      s = s.slice(2);
    } else if (!block) break;
    const end = s.indexOf('*/');
    if (end >= 0) {
      out.push(
        s
          .slice(0, end)
          .replace(/^\s*\*?/, '')
          .trim()
      );
      block = false;
      if (s.slice(end + 2).trim()) break;
    } else out.push(s.replace(/^\s*\*?/, '').trim());
  }
  return { lines: out, unclosed: block };
}

function inspect(
  root: string,
  path: string,
  required: string[],
  optional: string[],
  max: number
): HeaderDiagnostic[] {
  const diagnostics: HeaderDiagnostic[] = [];
  const add = (code: string, detail: string, field?: string) =>
    diagnostics.push({ path, code, detail, ...(field ? { field } : {}) });
  const filename = safeFile(root, path);
  const fd = openSync(filename, constants.O_RDONLY | constants.O_NOFOLLOW);
  let text: string;
  try {
    if (!fstatSync(fd).isFile())
      throw new ScanFailure(
        'unsafe-path',
        path,
        'Selected path is not a regular file.'
      );
    const buffer = readPrefix(fd, HEADER_BYTES);
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer, {
      stream: buffer.length === HEADER_BYTES,
    });
  } finally {
    closeSync(fd);
  }
  const { lines, unclosed } = commentLines(path, text, max);
  if (unclosed)
    add(
      'malformed-comment',
      'Leading block comment did not close within header search window.'
    );
  const fields = [...required, ...optional],
    seen = new Set<string>();
  for (const line of lines) {
    const field = fields.find(
      (f) => line === f || line.startsWith(f + ':') || line.startsWith(f + ' ')
    );
    if (!field) continue;
    if (seen.has(field))
      add('duplicate-field', 'Field appears more than once.', field);
    seen.add(field);
    if (!line.startsWith(field + ':') || !line.slice(field.length + 1).trim())
      add(
        'malformed-field',
        'Expected field name, colon and nonempty value.',
        field
      );
  }
  for (const field of required)
    if (!seen.has(field))
      add(
        'missing-field',
        'Required field missing from leading comments.',
        field
      );
  return diagnostics;
}

export function checkHeaders(
  rootPath: string,
  config: HeadersConfig
): HeadersResult {
  const c = parseHeadersConfig(config),
    root = realpathSync(rootPath);
  const diagnostics: HeaderDiagnostic[] = [],
    chosen = new Map<string, Rule>(),
    scanned: string[] = [],
    exempted: HeadersResult['exempted'] = [];
  let visited = 0,
    bounded = false;
  const addFailure = (error: unknown, path: string) => {
    if (error instanceof ScanFailure) {
      diagnostics.push({
        path: error.path,
        code: error.code,
        detail: error.message,
      });
      if (error.code === 'scan-bound') bounded = true;
    } else
      diagnostics.push({
        path,
        code: 'scan-error',
        detail: error instanceof Error ? error.message : String(error),
      });
  };
  const enumerate = (glob: string): string[] => {
    const segments = parts(glob),
      i = segments.findIndex((s) => s.includes('*') || s.includes('?'));
    const prefix = i === -1 ? segments : segments.slice(0, i);
    const prefixPath = prefix.join('/');
    let start = root;
    for (const s of prefix) {
      start = join(start, s);
      try {
        if (lstatSync(start).isSymbolicLink())
          throw new ScanFailure(
            'unsafe-path',
            prefixPath,
            'Glob prefix crosses a symbolic link.'
          );
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
        throw error;
      }
    }
    const paths = new Set<string>(),
      memo = new Set<string>();
    const charge = (path: string, count = 1) => {
      visited += count;
      if (visited > c.maxVisitedEntries)
        throw new ScanFailure(
          'scan-bound',
          path || glob,
          'Workspace traversal exceeded configured bound.'
        );
    };
    const boundedNames = (directory: string, rel: string): string[] => {
      const handle = opendirSync(directory);
      const names: string[] = [];
      try {
        for (;;) {
          const entry = handle.readSync();
          if (entry === null) break;
          charge(rel);
          names.push(entry.name);
        }
      } finally {
        handle.closeSync();
      }
      return names.sort(order);
    };
    const walk = (file: string, index: number) => {
      const rel = relative(root, file).split(sep).join('/'),
        key = rel + ':' + index;
      if (memo.has(key)) return;
      memo.add(key);
      charge(rel);
      let stat;
      try {
        stat = lstatSync(file);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
      if (stat.isSymbolicLink()) {
        addFailure(
          new ScanFailure(
            'unsafe-path',
            rel,
            'Selected traversal encountered a symbolic link.'
          ),
          rel
        );
        return;
      }
      if (index === segments.length) {
        if (stat.isFile()) paths.add(rel);
        else if (!stat.isDirectory())
          addFailure(
            new ScanFailure(
              'unsafe-path',
              rel,
              'Selected path is not regular.'
            ),
            rel
          );
        return;
      }
      const segment = segments[index];
      if (segment === '**') {
        walk(file, index + 1);
        if (stat.isDirectory()) {
          const names = boundedNames(file, rel);
          for (const name of names) walk(join(file, name), index);
        }
      } else if (stat.isDirectory()) {
        if (segment.includes('*') || segment.includes('?')) {
          const names = boundedNames(file, rel);
          for (const name of names)
            if (segmentMatch(segment, name)) walk(join(file, name), index + 1);
        } else walk(join(file, segment), index + 1);
      }
    };
    walk(start, prefix.length);
    return [...paths];
  };
  for (const rule of c.rules) {
    const picked = new Set<string>();
    for (const glob of rule.globs) {
      if (bounded) break;
      try {
        for (const file of enumerate(glob)) picked.add(file);
      } catch (error) {
        addFailure(error, glob);
      }
    }
    if (bounded) break;
    if (!picked.size)
      diagnostics.push({
        path: rule.id,
        code: 'unmatched-rule',
        detail: 'No regular file matched the configured rule.',
      });
    for (const path of [...picked].sort(order)) {
      if (chosen.has(path))
        diagnostics.push({
          path,
          code: 'overlapping-rules',
          detail: 'File matched multiple policy rules.',
        });
      else chosen.set(path, rule);
    }
  }
  if (!bounded)
    for (const path of [...chosen.keys()].sort(order)) {
      const exemptions = c.exemptions.filter((e) => matches(e.glob, path));
      if (exemptions.length > 1) {
        diagnostics.push({
          path,
          code: 'overlapping-exemptions',
          detail: 'Multiple exemption reasons apply.',
        });
        continue;
      }
      if (exemptions.length) {
        exempted.push({ path, reason: exemptions[0].reason });
        continue;
      }
      const rule = chosen.get(path)!;
      const required = [...c.requiredFields, ...rule.promoteOptionalFields];
      try {
        diagnostics.push(
          ...inspect(
            root,
            path,
            required,
            c.optionalFields.filter((f) => !required.includes(f)),
            c.maxHeaderSearchLines
          )
        );
        scanned.push(path);
      } catch (error) {
        addFailure(error, path);
      }
    }
  diagnostics.sort(
    (a, b) =>
      order(a.path, b.path) ||
      order(a.code, b.code) ||
      order(a.field ?? '', b.field ?? '')
  );
  const uniqueDiagnostics = diagnostics.filter(
    (d, i) =>
      i === 0 || JSON.stringify(d) !== JSON.stringify(diagnostics[i - 1])
  );
  return {
    success: uniqueDiagnostics.length === 0,
    scanned,
    exempted,
    diagnostics: uniqueDiagnostics,
  };
}
