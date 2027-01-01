import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

assert.equal(process.argv.length, 2);
const directory = mkdtempSync(path.join(tmpdir(), 'rosetta-cache-reopen-'));
try {
  for (const name of ['reopen-produce.mjs', 'reopen-read.mjs']) {
    const script = fileURLToPath(new URL(name, import.meta.url));
    const result = spawnSync(process.execPath, [script, directory], {
      stdio: 'inherit',
      timeout: 60000,
    });
    if (result.error) throw result.error;
    assert.equal(result.status, 0);
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
