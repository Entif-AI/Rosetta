import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildCanonicalJsonVector, canonicalizeJson } from './rosetta-canon.js';

// RFC 8785 Appendix B, Table 1: exact binary64 bit patterns and specified
// ECMAScript JSON representations, independent of decimal-input rounding.
// https://www.rfc-editor.org/rfc/rfc8785.html#appendix-B
const finiteVectors = [
  ['0000000000000000', '0'],
  ['8000000000000000', '0'],
  ['0000000000000001', '5e-324'],
  ['8000000000000001', '-5e-324'],
  ['7fefffffffffffff', '1.7976931348623157e+308'],
  ['ffefffffffffffff', '-1.7976931348623157e+308'],
  ['4340000000000000', '9007199254740992'],
  ['c340000000000000', '-9007199254740992'],
  ['4430000000000000', '295147905179352830000'],
  ['44b52d02c7e14af5', '9.999999999999997e+22'],
  ['44b52d02c7e14af6', '1e+23'],
  ['44b52d02c7e14af7', '1.0000000000000001e+23'],
  ['444b1ae4d6e2ef4e', '999999999999999700000'],
  ['444b1ae4d6e2ef4f', '999999999999999900000'],
  ['444b1ae4d6e2ef50', '1e+21'],
  ['3eb0c6f7a0b5ed8c', '9.999999999999997e-7'],
  ['3eb0c6f7a0b5ed8d', '0.000001'],
  ['41b3de4355555553', '333333333.3333332'],
  ['41b3de4355555554', '333333333.33333325'],
  ['41b3de4355555555', '333333333.3333333'],
  ['41b3de4355555556', '333333333.3333334'],
  ['41b3de4355555557', '333333333.33333343'],
  ['becbf647612f3696', '-0.0000033333333333333333'],
  ['43143ff3c1cb0959', '1424953923781206.2'],
] as const;

function binary64(hex: string): number {
  const bytes = new DataView(new ArrayBuffer(8));
  bytes.setBigUint64(0, BigInt('0x' + hex), false);
  return bytes.getFloat64(0, false);
}

describe('RFC 8785 complete number table and canonical octets', () => {
  it.each(finiteVectors)('serializes binary64 %s as %s', (bits, text) => {
    const n = binary64(bits);
    const expectedSha = createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');
    expect(canonicalizeJson(n)).toBe(text);
    expect(canonicalizeJson([n])).toBe('[' + text + ']');
    expect(buildCanonicalJsonVector(n)).toEqual({
      canonicalization: 'RFC8785_JCS',
      canonicalJson: text,
      sha256: expectedSha,
      cid: 'cidv1-sha256-' + expectedSha,
    });
  });

  // Table 1's NaN and positive infinity, plus the negative infinity boundary.
  it.each(['7fffffffffffffff', '7ff0000000000000', 'fff0000000000000'])(
    'rejects out-of-range IEEE-754 %s before digest construction', bits => {
      expect(() => canonicalizeJson(binary64(bits))).toThrow('finite JSON numbers');
      expect(() => buildCanonicalJsonVector({ value: binary64(bits) })).toThrow('finite JSON numbers');
    },
  );

  it('emits the exact RFC 8785 section 3.2.4 UTF-8 octets and hashes those bytes', () => {
    const value = {
      numbers: [Number('333333333.33333329'), 1e30, 4.50, 2e-3, 1e-27],
      string: "€$\u000f\nA'B\"\\\\\"/",
      literals: [null, true, false],
    };
    const expected = Buffer.from([
      '7b226c69746572616c73223a5b6e756c6c2c747275',
      '652c66616c73655d2c226e756d62657273223a',
      '5b3333333333333333332e333333333333332c31',
      '652b33302c342e352c302e3030322c31652d3237',
      '5d2c22737472696e67223a22e282ac245c753030',
      '30665c6e4127425c225c5c5c5c5c222f227d',
    ].join(''), 'hex');
    const artifact = buildCanonicalJsonVector(value);
    expect(Buffer.from(artifact.canonicalJson, 'utf8')).toEqual(expected);
    expect(artifact.sha256).toBe(createHash('sha256').update(expected).digest('hex'));
    expect(artifact.cid).toBe('cidv1-sha256-' + artifact.sha256);
  });

  it('keeps the full lexical key order across the array-index boundary and special own names', () => {
    const a = JSON.parse('{"constructor":1,"4294967295":2,"2":3,"10":4,"__proto__":5,"4294967294":6,"":7,"aa":8,"a":9,"ab":10}');
    const b = JSON.parse('{"a":9,"ab":10,"__proto__":5,"aa":8,"":7,"4294967294":6,"10":4,"2":3,"4294967295":2,"constructor":1}');
    const canonical = '{"":7,"10":4,"2":3,"4294967294":6,"4294967295":2,"__proto__":5,"a":9,"aa":8,"ab":10,"constructor":1}';
    const before = JSON.stringify(a);
    expect(canonicalizeJson(a)).toBe(canonical);
    expect(canonicalizeJson(b)).toBe(canonical);
    expect(buildCanonicalJsonVector(a)).toEqual(buildCanonicalJsonVector(b));
    expect(JSON.stringify(a)).toBe(before);
    expect(Object.getPrototypeOf(a)).toBe(Object.prototype);
  });
});
