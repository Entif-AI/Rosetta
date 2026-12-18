import { citationPopover } from './editorial-citations.mjs';

const reports = new Set([
  'NTF-2026-09',
  'NTF-2026-10',
  'NTF-2026-11',
  'NTF-2026-12',
  'NTF-2026-13',
]);
const text = (value) => ({ type: 'text', value });
const plain = (node) =>
  node.type === 'raw'
    ? ''
    : node.value ?? (node.children ?? []).map(plain).join('');
const internal = (url) => /^https?:\/\/(?:www\.)?entif\.ai(?:\/|$)/i.test(url);
const links = (node) => [
  ...(node.tagName === 'a' ? [node.properties.href] : []),
  ...(node.type === 'raw'
    ? [...node.value.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    : []),
  ...(node.children ?? []).flatMap(links),
];
const clean = (value) => value.trim().replace(/\s+/g, ' ');
const normalizeURL = (url) => url.replace(/\/$/, '');

function bibliography(nodes, headingEntries, authorDate) {
  const byKey = new Map();
  const byURL = new Map();
  const entries = [];
  const add = (node, notes = []) => {
    const value = clean(plain(node));
    const prefix = value.match(
      /^((?:\[[A-Z][A-Za-z0-9-]*\]\s*)+|[NPR]\d+\.)\s*/
    );
    if (!prefix && !authorDate) return;
    if (!prefix && !links(node).length) return;
    const keys = prefix
      ? [...prefix[0].matchAll(/\[([^\]]+)\]|([NPR]\d+)\./g)].map(
          (m) => m[1] ?? m[2]
        )
      : [];
    const urls = [...links(node), ...notes.flatMap(links)].filter(Boolean);
    if (urls.some(internal)) return;
    const key = keys[0] ?? `reference-${entries.length + 1}`;
    const anchor = `research-source-${key}`;
    const label = clean(value.slice(prefix?.[0].length ?? 0));
    const detail = clean(notes.map(plain).filter(Boolean).join(' '));
    node.properties = {
      ...node.properties,
      id: anchor,
      tabIndex: -1,
      'data-test-id': anchor,
    };
    const source = {
      key: keys[0] ?? '',
      title: label,
      details: detail ? [detail] : [],
      href: '#' + anchor,
    };
    entries.push(source);
    for (const k of keys) byKey.set(k, { ...source, key: k });
    for (const url of urls) byURL.set(normalizeURL(url), source);
  };
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (headingEntries && node.tagName === 'h3' && /^\[/.test(plain(node))) {
      const notes = [];
      while (
        i + 1 < nodes.length &&
        !/^h[1-6]$/.test(nodes[i + 1].tagName ?? '')
      )
        notes.push(nodes[++i]);
      add(node, notes);
    } else if (node.tagName === 'ul' || node.tagName === 'ol') {
      for (const item of node.children ?? [])
        if (item.tagName === 'li') add(item);
    } else if (node.tagName === 'p') add(node);
  }
  return { byKey, byURL };
}

function resolveToken(token, byKey) {
  const exact = byKey.get(token);
  if (exact) return [exact];
  const range = token.match(/^([A-Z][A-Z0-9-]*?)(\d+)[–-](?:\1)?(\d+)$/);
  if (!range) return [];
  const [, prefix, from, to] = range;
  const start = Number(from),
    end = Number(to);
  if (end < start || end - start > 100) return [];
  const entries = [];
  for (let n = start; n <= end; n++) {
    const source = byKey.get(prefix + String(n).padStart(from.length, '0'));
    if (!source) return [];
    entries.push(source);
  }
  return entries;
}

export function rehypeResearchCitations() {
  return (tree, file) => {
    const meta = file.data.astro?.frontmatter;
    if (!reports.has(meta?.report)) return;
    const boundary = tree.children.findIndex(
      (node) => node.tagName === 'h2' && /^References\b/i.test(plain(node))
    );
    if (boundary < 0) return;
    const { byKey, byURL } = bibliography(
      tree.children.slice(boundary + 1),
      meta.report === 'NTF-2026-12',
      meta.report === 'NTF-2026-13'
    );
    let sequence = 0;
    const popover = (label, sources) =>
      citationPopover({
        id: `research-citation-${++sequence}`,
        label,
        sources: [
          ...new Map(
            sources.map((source) => [source.key || source.href, source])
          ).values(),
        ],
      });
    const walk = (node) => {
      if (
        !node.children ||
        ['a', 'code', 'pre', 'math', 'script', 'style'].includes(node.tagName)
      )
        return;
      let bracket = false;
      node.children = node.children.flatMap((child) => {
        if (child.tagName === 'a') {
          const url = child.properties?.href ?? '';
          const label = plain(child);
          if (internal(url)) return [child];
          const source = byKey.get(label) ?? byURL.get(normalizeURL(url));
          return source ? [popover(label, [source])] : [child];
        }
        if (child.type !== 'text') {
          walk(child);
          return [child];
        }
        const out = [];
        const input = child.value;
        // Full bracket groups share one panel. For mixed groups containing direct
        // Entif links, keep the authored separators and wrap only external keys.
        for (const part of input.split(/(\[[^\[\]]+\]|\[|\])/g)) {
          if (!part) continue;
          if (part.startsWith('[') && part.endsWith(']')) {
            const tokens = part.slice(1, -1).split(/\s*[,;]\s*/);
            const resolved = tokens.flatMap((token) =>
              resolveToken(token, byKey)
            );
            // Citation locators such as “Part I” or “lines 1–9” remain
            // in the visible label without being mistaken for source IDs.
            if (resolved.length) {
              out.push(popover(part, resolved));
            } else out.push(text(part));
            continue;
          }
          if (part === '[' || part === ']') {
            bracket = part === '[';
            out.push(text(part));
            continue;
          }
          if (!bracket) {
            out.push(text(part));
            continue;
          }
          let end = 0;
          for (const match of part.matchAll(
            /[A-Z][A-Za-z0-9]*(?:[-–][A-Za-z0-9]+)*/g
          )) {
            const sources = resolveToken(match[0], byKey);
            if (!sources.length) continue;
            if (match.index > end) out.push(text(part.slice(end, match.index)));
            out.push(popover(match[0], sources));
            end = match.index + match[0].length;
          }
          if (end < part.length) out.push(text(part.slice(end)));
        }
        return out;
      });
    };
    for (const node of tree.children.slice(0, boundary)) walk(node);
  };
}
