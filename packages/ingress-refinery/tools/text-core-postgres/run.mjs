packages/ingress-refinery/tools/text-core-postgres/run.mjs[2K[1Gimport assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import process from 'node:process';
import console from 'node:console';
import { spawn, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  openSync,
  closeSync,
  statSync,
} from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { here, pgEnv } from './common.mjs';
assert.equal(
  process.argv.length,
  3,
  'Usage: node run.mjs /absolute/postgresql/bin'
);
const bindir = process.argv[2];
assert(
  path.isAbsolute(bindir) && statSync(path.join(bindir, 'postgres')).isFile()
);
assert(
  typeof process.getuid === 'function' && process.getuid() !== 0,
  'Run disposable DB as nonroot'
);
const user = os.userInfo().username;
assert(/^[A-Za-z_][A-Za-z0-9_-]*$/.test(user));
const directory = mkdtempSync(path.join(os.tmpdir(), 'rtc-')),
  data = path.join(directory, 'pgdata'),
  socket = path.join(directory, 'socket');
mkdirSync(data, { mode: 0o700 });
mkdirSync(socket, { mode: 0o700 });
let owned;
const env = { ...pgEnv(), PATH: bindir + ':' + pgEnv().PATH };
function run(bin, args, extra = {}) {
  const r = spawnSync(bin, args, {
    encoding: 'utf8',
    timeout: 45000,
    maxBuffer: 4 * 1024 * 1024,
    env,
    ...extra,
  });
  if (r.error || r.status !== 0)
    throw new Error('Disposable proof command failed: ' + path.basename(bin), {
      cause: r.error ?? r.stderr,
    });
  return r.stdout;
}
function pg(bin, args) {
  return run(path.join(bindir, bin), args);
}
function control() {
  return pg('pg_controldata', ['-D', data]);
}
async function start() {
  const fd = openSync(path.join(directory, 'postgres.log'), 'a', 0o600);
  try {
    const child = spawn(
      path.join(bindir, 'postgres'),
      [
        '-D',
        data,
        '-c',
        'listen_addresses=',
        '-c',
        'unix_socket_directories=' + socket,
        '-c',
        'unix_socket_permissions=0700',
        '-c',
        'port=6543',
        '-c',
        'max_connections=8',
        '-c',
        'shared_buffers=16MB',
        '-c',
        'work_mem=1MB',
        '-c',
        'maintenance_work_mem=16MB',
        '-c',
        'temp_file_limit=16MB',
        '-c',
        'max_wal_size=96MB',
        '-c',
        'min_wal_size=32MB',
        '-c',
        'dynamic_shared_memory_type=mmap',
        '-c',
        'jit=off',
        '-c',
        'fsync=on',
        '-c',
        'synchronous_commit=on',
        '-c',
        'logging_collector=off',
      ],
      { env, stdio: ['ignore', fd, fd] }
    );
    const done = new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => resolve({ code, signal }));
    });
    owned = { child, done };
  } finally {
    closeSync(fd);
  }
  for (let i = 0; i < 30; i++) {
    assert(owned.child.exitCode === null, 'Postmaster exited before readiness');
    const ready = spawnSync(
      path.join(bindir, 'pg_isready'),
      ['-q', '-h', socket, '-p', '6543', '-U', user, '-d', 'postgres'],
      { env, timeout: 2000 }
    );
    if (ready.status === 0) return owned.child.pid;
    await delay(200);
  }
  throw new Error('Private Unix socket startup did not complete');
}
async function stop() {
  assert(owned);
  const { child, done } = owned,
    pid = child.pid;
  child.kill('SIGINT');
  const result = await Promise.race([done, delay(20000, null, { ref: false })]);
  assert(
    result && result.code === 0 && result.signal === null,
    'Postmaster did not stop cleanly'
  );
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
  assert.match(control(), /Database cluster state:\s+shut down/);
  owned = undefined;
  return pid;
}
try {
  assert.match(
    pg('postgres', ['--version']),
    /^postgres \(PostgreSQL\) 17\.12/
  );
  pg('initdb', [
    '-D',
    data,
    '--username=' + user,
    '--auth-local=peer',
    '--auth-host=reject',
    '--encoding=UTF8',
    '--locale=C',
    '--no-instructions',
    '-c',
    'dynamic_shared_memory_type=mmap',
    '-c',
    'shared_buffers=16MB',
    '-c',
    'max_connections=8',
  ]);
  const first = await start();
  const produced = run(process.execPath, [
    path.join(here, 'produce.mjs'),
    directory,
    bindir,
    user,
  ]);
  console.log(produced.trim());
  assert.equal(await stop(), first);
  const second = await start();
  assert.notEqual(second, first);
  const readback = run(process.execPath, [
    path.join(here, 'read.mjs'),
    directory,
    bindir,
    user,
  ]);
  console.log(readback.trim());
  assert.equal(await stop(), second);
  console.log(
    'TEXT_CORE_PG_RESTART ' +
      JSON.stringify({
        firstPostmaster: first,
        secondPostmaster: second,
        oldAbsent: true,
        bothClean: true,
        samePgdata: true,
        privateSocket: true,
        noTcp: true,
      })
  );
} finally {
  if (owned) {
    // Stop only the exact process started by this fixture. No host service.
    const { child, done } = owned;
    child.kill('SIGINT');
    if (!(await Promise.race([done, delay(5000, null, { ref: false })]))) {
      child.kill('SIGKILL');
      await done;
    }
  }
  rmSync(directory, { recursive: true, force: true });
}
