# Native form-token UTF-8 source coordinates (#1936)

The existing [FormToken payload](../../packages/rosetta-core/src/lib/rosetta-core.ts) defines `surface` as the exact substring of an observation and `offset` and `length` as byte coordinates. The [native Layer 0 to Layer 1 projector](../../packages/rosetta-pipeline/src/lib/form-layer.ts) uses JavaScript UTF-16 code-unit positions for string traversal and a separate UTF-8 byte cursor for the emitted token coordinates. It advances both cursors after every consumed substring, including datetimes, omitted whitespace and existing skipped characters. Token selection, ordering, observation parents and datetime payloads remain unchanged.

For synthetic observation `A🙂B`, A occupies bytes `[0,1)`, the emoji `[1,5)`, and B `[5,6)`. An independent UTF-8 byte slice `[offset, offset + length)` recovers the corresponding `surface`. Ascii coordinates remain identical. Reprojecting previously incorrect non-ASCII token coordinates creates a corrected content-addressed artifact and preserves historical artifact identity; this change does not migrate or rewrite prior artifacts. It applies to the UTF-8 encoding of the native observation's text, not a general claim about imported source bytes or another adapter's offset units.

## Verify from a lockfile-prepared checkout

```sh
pnpm exec vitest run packages/rosetta-pipeline/src/lib/rosetta-pipeline.spec.ts packages/rosetta-core/src/lib/rosetta-core.spec.ts
```

The exact-source fixture covers supplementary-plane emoji, multi-byte BMP text, non-ASCII whitespace followed by a datetime and skipped character, and ASCII compatibility. Byte-slice reconstruction is independent of the projector's cursor arithmetic. Parent #341 retains the broader prototype protocol reconciliation; #1068 owns imported source-manifestation spans, #1221 the external projection path, and #685 / #1028 lexical resources. No new Core field/kind, tokenizer policy, operational access, rights, or security decision is introduced.
