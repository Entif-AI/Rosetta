import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  createAction,
  createEvaluation,
  createPolicy,
  createRun,
  verifyTileIntegrity,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createLifecycleReceipt,
  createPromotionGenesis,
  createPromotionTransition,
  createPromotionTransitionRefusal,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import { validatePayload } from '@entif-ai/rosetta-schemas';
import { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';
import {
  refineSuppliedTextFamily,
  type SuppliedTextFamilyInput,
  type SuppliedTextUnit,
  type TextCoreFamily,
} from './supplied-text-family.js';

const hash = (bytes: string | Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
const fixtures = {
  'chat-transcript': {
    raw: 'Turn 001 — user\r\nPlease compare β.\r\nTurn 002 — assistant\r\nDraft 🚀 together.\r\n',
    exactHash:
      '67f556d3341520734ca085390cdac2104768ada5a40a33ad6b65b2d4b73d323f',
    bytes: 85,
    units: [
      {
        kind: 'turn',
        nativeHeader: 'Turn 001 — user',
        startOffset: 0,
        endOffset: 39,
        textHash:
          '9911c4f3278f6542c9737c4e8014e8a73948bbb6b52f497de13e0d9c16d2854f',
      },
      {
        kind: 'turn',
        nativeHeader: 'Turn 002 — assistant',
        startOffset: 39,
        endOffset: 85,
        textHash:
          'f242419c83356c2c15034db9a5ae05f9330c5f9bbb55f67e52c379705afff199',
      },
    ],
    extracts: [
      'Turn 001 — user\nPlease compare β.',
      'Turn 002 — assistant\nDraft 🚀 together.',
    ],
  },
  'arxiv-paper': {
    raw: '## Abstract\nA β sample.\n## Methods\nMeasured 🧪 twice.\n',
    exactHash:
      '2cddc2ddcdc3522ffc630a666ee5331fa19fbbbf38a76a0f889110e36a5f22d5',
    bytes: 57,
    units: [
      {
        kind: 'section',
        nativeHeader: '## Abstract',
        startOffset: 0,
        endOffset: 25,
        textHash:
          'd3fb8f048e30f642f2db35dbea62b9fb4bdd16e5cbdf644dc93ce895e9b4c774',
      },
      {
        kind: 'section',
        nativeHeader: '## Methods',
        startOffset: 25,
        endOffset: 57,
        textHash:
          'e36ac9fb09a13f8842099008d6f417056879367eed48d8a37a18a7b7eeda3a86',
      },
    ],
    extracts: ['## Abstract\nA β sample.', '## Methods\nMeasured 🧪 twice.'],
  },
} satisfies Record<
  TextCoreFamily,
  {
    raw: string;
    exactHash: string;
    bytes: number;
    units: SuppliedTextUnit[];
    extracts: string[];
  }
>;

const familyCases = ['chat-transcript', 'arxiv-paper'] as const;
const scope = 'tenant:synthetic-text-core-12';

function inputFor(family: TextCoreFamily): SuppliedTextFamilyInput {
  const fixture = fixtures[family];
  const locator = `local://fictional-fixture/${family}`;
  const record = createSourceRecordTile({
    sourceSystemId:
      family === 'arxiv-paper' ? 'arxiv' : 'synthetic-chat-export',
    recordLocalId: `synthetic-${family}`,
    stableLocators: [locator],
    recordType: family,
    publicationStatus: 'generated-fictional-fixture',
    metadataBlob: { title: 'Fictional source structure proof' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: `synthetic-${family}-text`,
      manifestationKind: 'supplied-fixture-text',
      mediaType: 'text/plain',
      byteHashes: { sha256: fixture.exactHash },
      accessRequirements: [scope],
      structureProfile:
        family === 'chat-transcript' ? 'chat/plain-text' : 'paper/plain-text',
    },
    [record.cid]
  );
  return {
    family,
    record,
    manifestation,
    rawText: fixture.raw,
    episode: {
      chronology: {
        primary: {
          date: '2000-01-01',
          kind: 'generated-fixture',
          source: 'synthetic',
        },
      },
      locator,
      rawEvidenceRefs: [
        {
          evidenceId: `synthetic-${family}-raw`,
          evidenceKind: 'generated-fixture',
          locator,
          sha256: fixture.exactHash,
        },
      ],
      rightsScope: [scope],
    },
    units: structuredClone(fixture.units),
    intakeAt: '2000-01-02T01:00:00.000Z',
    evaluatedAt: '2000-01-02T01:00:01.000Z',
  };
}

function assertValid(tiles: TileEnvelope[]) {
  for (const tile of tiles) {
    expect(verifyTileIntegrity(tile).ok).toBe(true);
    const validated = validatePayload(tile.kind, tile.payload as object);
    expect(validated.errors).toEqual([]);
    expect(validated.ok).toBe(true);
  }
}

function sourceTiles(
  input: SuppliedTextFamilyInput,
  output: ReturnType<typeof refineSuppliedTextFamily>
): TileEnvelope[] {
  return [
    input.record,
    input.manifestation,
    output.job,
    output.episode,
    output.fetchReceipt,
    output.normalizationReceipt,
    output.evaluationReceipt,
    output.trustMatrix,
    output.canonicalArtifact,
    ...output.units.flatMap((unit) => [
      unit.observation,
      ...unit.derivedArtifacts,
      unit.transformReceipt,
    ]),
  ];
}

const policy = createPolicy(
  'Fictional Text-Core 12 test policy',
  'allow',
  [{ field: 'scope', operator: 'eq', value: scope }],
  ['fixture.text-core']
);

describe('Text-Core supplied chat/paper source-family proof', () => {
  it.each(familyCases)(
    'retains exact native %s units and common typed source/receipt lineage',
    (family) => {
      const input = inputFor(family);
      const fixture = fixtures[family];
      const before = structuredClone(input);
      const output = refineSuppliedTextFamily(input);
      const raw = Buffer.from(input.rawText, 'utf8');
      expect(raw.length).toBe(fixture.bytes);
      expect(hash(raw)).toBe(fixture.exactHash);
      expect(output.episode.payload).toMatchObject({
        family,
        mode: 'parse-only',
        sourceRecordCid: input.record.cid,
        sourceManifestationCid: input.manifestation.cid,
        rawEvidenceRefs: input.episode.rawEvidenceRefs,
        rightsScope: [scope],
      });
      expect(output.episode.parents).toEqual(
        expect.arrayContaining([input.record.cid, input.manifestation.cid])
      );
      expect(output.job.payload.mode).toBe('parse-only');
      expect(output.fetchReceipt.payload).toMatchObject({
        method: 'supplied-text',
        fetchedAt: input.intakeAt,
        snapshotHash: fixture.exactHash,
        requestedLocator: input.episode.locator,
        resolvedLocator: input.episode.locator,
        sourceManifestationCid: input.manifestation.cid,
      });
      expect(output.normalizationReceipt.parents).toContain(
        output.fetchReceipt.cid
      );
      expect(output.evaluationReceipt.parents).toContain(
        output.trustMatrix.cid
      );
      expect(output.evaluationReceipt.payload.evaluatedAt).toBe(
        input.evaluatedAt
      );
      expect(output.evaluationReceipt.payload.policyRefs).toEqual(
        output.job.payload.policyRefs
      );
      expect(output.canonicalArtifact.payload).toMatchObject({
        sourceRecordCid: input.record.cid,
        sourceManifestationCid: input.manifestation.cid,
        byteHash: fixture.exactHash,
        rightsScopes: [scope],
        provenanceRefs: {
          fetchReceiptCid: output.fetchReceipt.cid,
          normalizationReceiptCid: output.normalizationReceipt.cid,
          evaluationReceiptCid: output.evaluationReceipt.cid,
        },
      });
      expect(output.units.map((unit) => unit.nativeHeader)).toEqual(
        fixture.units.map((unit) => unit.nativeHeader)
      );
      const tiles = sourceTiles(input, output);
      expect(new Set(tiles.map((tile) => tile.cid)).size).toBe(tiles.length);
      const store = new InMemoryTileStore();
      tiles.forEach((tile) => store.put(tile));
      assertValid(tiles);
      for (const [index, unit] of output.units.entries()) {
        const expected = fixture.units[index];
        const span = {
          sourceRecordCid: input.record.cid,
          sourceManifestationCid: input.manifestation.cid,
          startOffset: expected.startOffset,
          endOffset: expected.endOffset,
          textHash: expected.textHash,
        };
        const selected = raw.subarray(expected.startOffset, expected.endOffset);
        expect(hash(selected)).toBe(expected.textHash);
        expect(unit.kind).toBe(expected.kind);
        expect(unit.observation.payload.sourceSpans).toEqual([span]);
        expect(unit.observation.payload.signal).toBe(selected.toString('utf8'));
        expect(unit.observation.parents).toEqual(
          expect.arrayContaining([
            input.record.cid,
            input.manifestation.cid,
            output.episode.cid,
            output.canonicalArtifact.cid,
          ])
        );
        expect(
          unit.derivedArtifacts.map((item) => item.payload.derivationKind)
        ).toEqual(['summary', 'extract']);
        expect(unit.derivedArtifacts[1].payload.payloadText).toBe(
          fixture.extracts[index]
        );
        for (const derived of unit.derivedArtifacts) {
          expect(derived.payload.sourceObservationCid).toBe(
            unit.observation.cid
          );
          expect(derived.payload.sourceSpans).toEqual([span]);
          expect(derived.parents).toEqual([unit.observation.cid]);
          expect(derived.cid).not.toBe(unit.observation.cid);
        }
        expect(unit.transformReceipt.payload.claims[0].evidence).toEqual([
          {
            cid: input.manifestation.cid,
            span: `bytes:${span.startOffset}-${span.endOffset}`,
          },
          { cid: output.canonicalArtifact.cid },
          { cid: output.episode.cid },
        ]);
        expect(unit.transformReceipt.payload.subjects).toEqual([
          { cid: unit.observation.cid, role: 'rrp:subject.observation' },
        ]);
        expect(verifyReceiptBundle(unit.transformReceiptBundle, store).ok).toBe(
          true
        );
      }
      expect(
        Buffer.concat(
          output.units.map((unit) =>
            Buffer.from(unit.observation.payload.signal, 'utf8')
          )
        )
      ).toEqual(raw);
      expect(input).toEqual(before);
      expect(refineSuppliedTextFamily(input)).toEqual(output);
      console.log(
        'TEXT_CORE_FAMILY_SOURCE',
        JSON.stringify({
          family,
          bytes: raw.length,
          sha256: hash(raw),
          units: output.units.map((unit) => ({
            header: unit.nativeHeader,
            span: unit.observation.payload.sourceSpans?.[0],
            observation: unit.observation.cid,
            extract: unit.derivedArtifacts[1].cid,
            receipt: unit.transformReceipt.cid,
          })),
          canonical: output.canonicalArtifact.cid,
          episode: output.episode.cid,
          sourceTileCount: tiles.length,
          replay: true,
        })
      );
    }
  );

  it.each(familyCases)(
    'hands %s evidence to existing promotion-adjacent receipts; absent policy stays refused',
    (family) => {
      const input = inputFor(family);
      const output = refineSuppliedTextFamily(input);
      const original = structuredClone(output);
      const tiles = sourceTiles(input, output);
      const extract = output.units[0].derivedArtifacts[1];
      const run = createRun(`Fictional ${family} source-span proof`);
      const step = createAction(
        run.cid,
        'Check source unit and derived extract'
      );
      const check = createEvaluation('Fixture span evidence verified', 'pass', [
        step.cid,
        extract.cid,
        output.units[0].observation.cid,
      ]);
      const lifecycle = createLifecycleReceipt({
        run,
        step,
        artifacts: [extract],
        check,
        policies: [policy],
        outcome: 'pass',
        statement:
          'Fixture extract provenance verified; not an operational grant.',
      });
      const prior = createPromotionGenesis(extract, 'active');
      const evidenceRefs = [
        ...tiles.filter((tile) => tile.cid !== extract.cid),
        run,
        step,
        check,
        lifecycle,
      ];
      const promotionInput = {
        subject: extract,
        priorStateTile: prior,
        kind: 'promote' as const,
        evidenceRefs,
        policies: [policy],
      };
      const promoted = createPromotionTransition(promotionInput);
      if ('block' in promoted) throw new Error(promoted.reason);
      expect(promoted.nextState).toBe('promoted');
      expect(
        promoted.receipt.payload.claims[0].evidence.map((item) => item.cid)
      ).toEqual([prior.cid, ...evidenceRefs.map((tile) => tile.cid)]);
      const noPolicy = { ...promotionInput, policies: [] };
      const denied = createPromotionTransition(noPolicy);
      expect(denied).toMatchObject({ block: 'hard' });
      if (!('block' in denied))
        throw new Error('Missing policy unexpectedly promoted.');
      const refusal = createPromotionTransitionRefusal(
        noPolicy,
        denied.block,
        denied.reason
      );
      expect(refusal.payload.claims[0].verdict).toBe('deny');
      expect(denied).not.toHaveProperty('nextStateTile');
      const store = new InMemoryTileStore();
      const receipts = [lifecycle, promoted.receipt, refusal];
      const closure: TileEnvelope[] = [
        ...tiles,
        run,
        step,
        check,
        policy,
        prior,
        promoted.nextStateTile,
        ...receipts,
      ];
      closure.forEach((tile) => store.put(tile, [scope]));
      assertValid(closure);
      for (const receipt of receipts)
        expect(verifyReceiptBundle(buildReceiptBundle(receipt), store).ok).toBe(
          true
        );
      // Consume the existing #11 Tapestry and direct scoped store APIs. No new
      // availability/rights law or durable backend is introduced here.
      const bundle = buildReceiptBundle(promoted.receipt);
      const tapestry = compileReceiptBundleTapestry(
        bundle.receiptCid,
        bundle.subjectCids,
        bundle.evidenceCids,
        bundle.policyCids,
        scope
      );
      store.put(tapestry, [scope]);
      const requested = [
        tapestry.cid,
        ...tapestry.payload.tapestries,
        ...tapestry.payload.stablePrefix,
        ...tapestry.payload.dynamicTail,
      ];
      expect(new Set(requested.slice(1))).toEqual(new Set(bundle.closureCids));
      expect(tapestry.payload.requiredScope).toBe(scope);
      assertValid([tapestry]);
      const returned = store.resolveMany(requested, [scope]);
      expect(returned.map((tile) => tile.cid)).toEqual(requested);
      expect(returned).toEqual(
        requested.map((cid) =>
          [...closure, tapestry].find((tile) => tile.cid === cid)
        )
      );
      expect(
        returned.find((tile) => tile.cid === input.manifestation.cid)
      ).toEqual(input.manifestation);
      expect(
        returned.find((tile) => tile.cid === output.units[1].observation.cid)
      ).toEqual(output.units[1].observation);
      const deniedMember = output.units[1].observation.cid;
      const deniedScope = 'tenant:synthetic-other';
      const deniedStore = new InMemoryTileStore();
      const missingStore = new InMemoryTileStore();
      for (const tile of [...closure, tapestry]) {
        deniedStore.put(tile, [
          tile.cid === deniedMember ? deniedScope : scope,
        ]);
        if (tile.cid !== deniedMember) missingStore.put(tile, [scope]);
      }
      expect(deniedStore.get(tapestry.cid, [scope])).toEqual(tapestry);
      expect(verifyReceiptBundle(bundle, deniedStore).ok).toBe(true);
      expect(verifyReceiptBundle(bundle, missingStore).ok).toBe(false);
      for (const [source, rights] of [
        [store, [deniedScope]],
        [deniedStore, [scope]],
        [missingStore, [scope]],
      ] as const) {
        let refusedResult: TileEnvelope[] | undefined;
        expect(() => {
          refusedResult = source.resolveMany(requested, [...rights]);
        }).toThrow();
        expect(refusedResult).toBeUndefined();
      }
      console.log(
        'TEXT_CORE_FAMILY_COMPOSED',
        JSON.stringify({
          family,
          tapestry: tapestry.cid,
          referencesRequested: requested.length,
          referencesReturned: returned.length,
          missingMemberRefuses: true,
          presentDeniedMemberRefuses: true,
          wrongScopeRefuses: true,
        })
      );
      expect(output).toEqual(original);
      console.log(
        'TEXT_CORE_FAMILY_PROMOTION_ADJACENT',
        JSON.stringify({
          family,
          lifecycle: lifecycle.cid,
          fixtureTransition: promoted.receipt.cid,
          refusal: refusal.cid,
          denied: 'deny',
          realAuthority: false,
        })
      );
    }
  );

  const negativeCases: [string, (input: SuppliedTextFamilyInput) => void][] = [
    [
      'valid-CID manifestation with wrong declared whole hash',
      (input) => {
        input.manifestation = createSourceManifestationTile(
          {
            ...input.manifestation.payload,
            byteHashes: { sha256: '0'.repeat(64) },
          },
          [input.record.cid]
        );
      },
    ],
    [
      'blank raw evidence identifier',
      (input) => {
        input.episode.rawEvidenceRefs[0].evidenceId = ' ';
      },
    ],
    [
      'unbound but matching raw and episode locator',
      (input) => {
        input.episode.locator = 'local://unbound';
        input.episode.rawEvidenceRefs[0].locator = input.episode.locator;
      },
    ],
    [
      'missing intake instant',
      (input) => {
        input.intakeAt = '';
      },
    ],
    [
      'invalid evaluation instant',
      (input) => {
        input.evaluatedAt = 'not-a-date';
      },
    ],
    [
      'chronologically inconsistent evaluation',
      (input) => {
        input.evaluatedAt = '2000-01-01T00:00:00.000Z';
      },
    ],
    [
      'missing exact raw evidence',
      (input) => {
        input.episode.rawEvidenceRefs = [];
      },
    ],
    [
      'wrong whole digest',
      (input) => {
        input.rawText += '!';
      },
    ],
    [
      'wrong raw locator',
      (input) => {
        input.episode.rawEvidenceRefs[0].locator += '/other';
      },
    ],
    [
      'wrong raw digest',
      (input) => {
        input.episode.rawEvidenceRefs[0].sha256 = '0'.repeat(64);
      },
    ],
    [
      'source-family mismatch',
      (input) => {
        input.family = 'arxiv-paper';
        input.units = input.units.map((unit) => ({ ...unit, kind: 'section' }));
      },
    ],
    [
      'missing unit index',
      (input) => {
        input.units = [];
      },
    ],
    [
      'wrong native header',
      (input) => {
        input.units = input.units.map((unit, index) =>
          index === 1 ? { ...unit, nativeHeader: 'unbacked-index-label' } : unit
        );
      },
    ],
    [
      'unit omitted',
      (input) => {
        input.units = input.units.slice(0, 1);
      },
    ],
    [
      'noncontiguous unit',
      (input) => {
        input.units = input.units.map((unit, index) =>
          index === 1 ? { ...unit, startOffset: unit.startOffset + 1 } : unit
        );
      },
    ],
    [
      'duplicate header',
      (input) => {
        input.units = input.units.map((unit, index) =>
          index === 1
            ? { ...unit, nativeHeader: input.units[0].nativeHeader }
            : unit
        );
      },
    ],
    [
      'wrong unit digest',
      (input) => {
        input.units = input.units.map((unit, index) =>
          index === 1 ? { ...unit, textHash: '0'.repeat(64) } : unit
        );
      },
    ],
    [
      'unit kind mismatch',
      (input) => {
        input.units = input.units.map((unit) => ({ ...unit, kind: 'section' }));
      },
    ],
    [
      'non-parse-only mode',
      (input) => {
        input.episode.requestedMode = 'side-effect';
      },
    ],
    [
      'misbound rights declaration',
      (input) => {
        input.episode.rightsScope = ['unbound-tenant'];
      },
    ],
    [
      'mutated manifestation',
      (input) => {
        input.manifestation.payload.byteHashes.sha256 = '0'.repeat(64);
      },
    ],
    [
      'misbound immutable record',
      (input) => {
        input.record = createSourceRecordTile({
          ...input.record.payload,
          recordLocalId: 'different-record',
        });
      },
    ],
    [
      'invalid UTF-16 source',
      (input) => {
        input.rawText += '\ud800';
      },
    ],
    [
      'unbound package',
      (input) => {
        input.episode.sourcePackageCid = 'unprovided-package';
      },
    ],
    [
      'split UTF-8 codepoint with recomputed span digests',
      (input) => {
        const raw = Buffer.from(input.rawText, 'utf8');
        const split = raw.indexOf(Buffer.from('β', 'utf8')) + 1;
        input.units = [
          {
            ...input.units[0],
            endOffset: split,
            textHash: hash(raw.subarray(0, split)),
          },
          {
            ...input.units[1],
            startOffset: split,
            textHash: hash(raw.subarray(split)),
          },
        ];
      },
    ],
  ];
  it.each(negativeCases)(
    'refuses %s without issuing any reusable handoff',
    (_name, change) => {
      const input = inputFor('chat-transcript');
      change(input);
      let result: ReturnType<typeof refineSuppliedTextFamily> | undefined;
      expect(() => {
        result = refineSuppliedTextFamily(input);
      }).toThrow();
      expect(result).toBeUndefined();
    }
  );

  it('takes independent custody of source and unit admission metadata', () => {
    const input = inputFor('chat-transcript');
    const output = refineSuppliedTextFamily(input);
    const original = structuredClone(output);
    input.manifestation.payload.accessRequirements[0] = 'changed';
    input.episode.rightsScope[0] = 'changed';
    input.episode.rawEvidenceRefs[0].locator = 'changed';
    input.units[0].nativeHeader = 'changed';
    expect(output).toEqual(original);
    assertValid([
      output.episode,
      output.canonicalArtifact,
      ...output.units.flatMap((unit) => [
        unit.observation,
        ...unit.derivedArtifacts,
        unit.transformReceipt,
      ]),
    ]);
  });
});
