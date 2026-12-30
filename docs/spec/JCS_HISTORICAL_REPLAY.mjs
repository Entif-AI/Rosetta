import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [prePath, repairedPath] = process.argv.slice(2);
assert(prePath && repairedPath, 'Supply both exact historical source files.');
const digest = value => createHash('sha256').update(value).digest('hex');
assert.equal(digest(readFileSync(prePath)), 'd3915eb95e173257df805c9b74e2c02d5386319ca5dffbec9d052a80d359ee5a');
assert.equal(digest(readFileSync(repairedPath)), '2f9b0493c1136725ca02156bf78454310767d7941210259472f832c5450b26fd');
const { canonicalizeJson: pre } = await import(pathToFileURL(resolve(prePath)).href);
const { canonicalizeJson: repair } = await import(pathToFileURL(resolve(repairedPath)).href);
const { canonicalizeJson: current } = await import('../../packages/rosetta-canon/src/lib/rosetta-canon.ts');

const value = JSON.parse('{"2":"two","10":"ten"}');
const expected = '{"10":"ten","2":"two"}';
const original = pre(value), repaired = repair(value), now = current(value);
assert.equal(original, '{"2":"two","10":"ten"}');
assert.notEqual(original, expected);
assert.equal(repaired, expected);
assert.equal(now, expected);
for (let i = 0; i < 10; i += 1) {
  assert.equal(current(JSON.parse(i % 2 ? '{"10":"ten","2":"two"}' : '{"2":"two","10":"ten"}')), expected);
}
console.log('JCS_HISTORICAL ' + JSON.stringify({
  preFix: { json: original, sha256: digest(original) },
  repair: { json: repaired, sha256: digest(repaired) },
  current: { json: now, sha256: digest(now) },
  repeated: 10,
}));
