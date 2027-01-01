packages/ingress-refinery/tools/text-core-postgres/common.mjs[2K[1Gimport assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
export {
  root,
  source,
  loadCache,
  loadReadback,
} from '../../../canonical-cache/tools/reopen-fixtures.mjs';

export const here = fileURLToPath(new URL('.', import.meta.url));
export const scenarios = [
  'allowed',
  'missing_member',
  'store_denied',
  'missing_root',
  'no_recall',
];
export const digest = (bytes) =>
  createHash('sha256').update(bytes).digest('hex');
export const bytes = (value) => Buffer.from(JSON.stringify(value), 'utf8');
export const hex = (value) => bytes(value).toString('hex');
export const sql = (name) => readFileSync(path.join(here, name), 'utf8');
export const pgEnv = () => ({
  PATH: process.env.PATH ?? '/usr/bin:/bin',
  HOME: process.env.HOME ?? '/tmp',
  LANG: 'C',
  LC_ALL: 'C',
  TZ: 'UTC',
  ...(process.env.LD_LIBRARY_PATH
    ? { LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH }
    : {}),
});
export function stageArgs() {
  const [directory, bindir, user] = process.argv.slice(2);
  assert.equal(process.argv.length, 5);
  assert(path.isAbsolute(directory) && path.isAbsolute(bindir));
  assert(/^rtc-[A-Za-z0-9]+$/.test(path.basename(directory)));
  assert(statSync(path.join(directory, 'socket')).isDirectory());
  assert(statSync(path.join(directory, 'pgdata', 'PG_VERSION')).isFile());
  assert(/^[A-Za-z_][A-Za-z0-9_-]*$/.test(user));
  return { directory, bindir, user };
}
export function psql(ctx, input, variables = {}) {
  assert(
    typeof input === 'string' && Buffer.byteLength(input) < 4 * 1024 * 1024
  );
  const args = [
    '-X',
    '-w',
    '-q',
    '-A',
    '-t',
    '-v',
    'ON_ERROR_STOP=1',
    '-h',
    path.join(ctx.directory, 'socket'),
    '-p',
    '6543',
    '-U',
    ctx.user,
    '-d',
    'postgres',
    ...Object.entries(variables).flatMap(([key, value]) => {
      assert(/^[a-z]+$/.test(key) && typeof value === 'string');
      return ['-v', key + '=' + value];
    }),
    '-f',
    '-',
  ];
  const result = spawnSync(path.join(ctx.bindir, 'psql'), args, {
    input,
    encoding: 'utf8',
    timeout: 25000,
    maxBuffer: 4 * 1024 * 1024,
    env: pgEnv(),
  });
  if (result.error || result.status !== 0) {
    // Do not print SQL diagnostics with a protected identifier in an outward
    // unavailable result. Here a fixture runner error aborts the proof.
    throw new Error('PostgreSQL fixture command failed', {
      cause: result.error ?? result.stderr,
    });
  }
  return result.stdout.trim();
}
