import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it, vi } from 'vitest';
import {
  buildTile,
  createAction,
  createEvaluation,
  createPolicy,
  createRun,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createLifecycleReceipt,
  createPromotionGenesis,
  createPromotionTransition,
  createPromotionTransitionRefusal,
  createReceipt,
  digestTile,
  type ReceiptPayload,
} from '@entif-ai/rosetta-receipts';
import {
  compileReceiptBundleTapestry,
  readOwnerScopedReceiptBundleTapestry,
  type CurrentTapestryOwnerSnapshot,
  type ScopedTapestryReadRequest,
} from '@entif-ai/rosetta-tapestry';
import { normalizeDomainRef } from '@entif-ai/rosetta-schemas';
import { InMemoryTileStore } from '@entif-ai/rosetta-store';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
  createSourceEpisodeTile,
} from '@entif-ai/source-substrate';
import {
  createParseOnlySourceEpisode,
  refineTextToObservationArtifacts,
  refineSuppliedTextFamily,
} from '@entif-ai/ingress-refinery';
import {
  projectTextCoreEnglishAccompaniment,
  readOwnerScopedTextCoreEnglishAccompaniment,
  type CurrentTextCorePresentationOwnerRead,
  type TextCoreEnglishAccompanimentInput,
  type TextCoreWholeManifestationReadRequest,
} from './text-core-english-accompaniment.js';

const sha256 = (raw: string | Uint8Array) =>
  createHash('sha256').update(raw).digest('hex');
const scope = 'tenant:fictional-text-core-English';
const exampleText = {
  'chat-transcript': [
    'Turn 001 — user\r\nCompare β.\r\n',
    'Turn 002 — assistant\r\nA fictional draft 🚀.\r\n',
  ],
  'arxiv-paper': [
    '## Abstract\nA β sample.\n',
    '## Methods\nFictional measurement 🧪.\n',
  ],
} as const;
type Family = keyof typeof exampleText;
type Outcome = 'pass' | 'deny' | 'unknown';
type Corruption =
  | 'extract-detail'
  | 'normalized-observation'
  | 'episode-hash'
  | 'transform-span'
  | 'transform-policy'
  | undefined;
const policy = createPolicy(
  'Synthetic source-only fixture policy',
  'allow',
  [{ field: 'scope', operator: 'eq', value: scope }],
  ['fixture.text-core']
);

function sourceFixture(family: Family, indexed = false, sourceScope = scope) {
  const parts = exampleText[family];
  const rawText = parts.join('');
  const locator = `local://fictional-accompaniment/${family}`;
  const record = createSourceRecordTile({
    sourceSystemId:
      family === 'arxiv-paper' ? 'arxiv' : 'fictional-chat-export',
    recordLocalId: family,
    stableLocators: [locator],
    recordType: family,
    publicationStatus: 'fictional-fixture',
    metadataBlob: { title: 'Fictional source example' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: `${family}-fictional-text`,
      manifestationKind: 'supplied-fictional-text',
      mediaType: 'text/plain',
      byteHashes: { sha256: sha256(rawText) },
      accessRequirements: [sourceScope],
      structureProfile:
        family === 'chat-transcript' ? 'chat/plain-text' : 'paper/plain-text',
    },
    [record.cid]
  );
  const episodeRequest = {
    chronology: {
      primary: {
        date: '2000-01-01',
        kind: 'fictional-fixture',
        source: 'synthetic',
      },
    },
    locator,
    rawEvidenceRefs: [
      {
        evidenceId: `${family}-evidence`,
        evidenceKind: 'generated-fixture' as const,
        locator,
        sha256: sha256(rawText),
      },
    ],
    rightsScope: [sourceScope],
  };
  if (indexed) {
    let offset = 0;
    const units = parts.map((part) => {
      const bytes = Buffer.from(part, 'utf8');
      const startOffset = offset;
      offset += bytes.length;
      return {
        kind:
          family === 'chat-transcript'
            ? ('turn' as const)
            : ('section' as const),
        nativeHeader: part.split(/\r?\n/u)[0],
        startOffset,
        endOffset: offset,
        textHash: sha256(bytes),
      };
    });
    const actual = refineSuppliedTextFamily({
      family,
      record,
      manifestation,
      rawText,
      episode: episodeRequest,
      units,
      intakeAt: '2000-01-02T01:00:00.000Z',
      evaluatedAt: '2000-01-02T01:00:01.000Z',
    });
    const refined = { ...actual, ...actual.units[1] };
    expect(refined.observation.payload.sourceSpans?.[0].startOffset).toBe(
      units[1].startOffset
    );
    expect(units[1].startOffset).toBeGreaterThan(0);
    const expectedExcerpt =
      family === 'chat-transcript'
        ? 'Turn 002 — assistant A fictional draft 🚀.'
        : '## Methods Fictional measurement 🧪.';
    return {
      record,
      manifestation,
      episode: actual.episode,
      refined,
      rawText,
      expectedExcerpt,
    };
  }
  // This actual signed-base producer already supplies the source span and episode.
  // The independent stack qualification also substitutes the real #12 two-unit producer.
  const episode = createParseOnlySourceEpisode(
    record,
    manifestation,
    episodeRequest
  );
  const refined = refineTextToObservationArtifacts(
    record,
    manifestation,
    rawText
  );
  const expectedExcerpt =
    family === 'chat-transcript'
      ? 'Turn 001 — user Compare β.'
      : '## Abstract A β sample.';
  return { record, manifestation, episode, refined, rawText, expectedExcerpt };
}

function fixture(
  family: Family,
  outcome: Outcome = 'pass',
  corruption?: Corruption,
  indexed = false,
  sourceScope = scope
) {
  const source = sourceFixture(family, indexed, sourceScope);
  const { record, manifestation, refined, rawText } = source;
  const original = refined.derivedArtifacts.find(
    (item) => item.payload.derivationKind === 'extract'
  );
  if (!original)
    throw new Error('Existing refinery did not emit a structured extract.');
  const observation =
    corruption === 'normalized-observation'
      ? buildTile(
          'rosetta.observation',
          {
            ...refined.observation.payload,
            signal: original.payload.payloadText,
          },
          {
            pack: refined.observation.pack,
            parents: refined.observation.parents,
          }
        )
      : refined.observation;
  const extract =
    corruption === 'normalized-observation'
      ? buildTile(
          'source.derived_artifact',
          { ...original.payload, sourceObservationCid: observation.cid },
          { pack: original.pack, parents: [observation.cid] }
        )
      : corruption === 'extract-detail'
      ? buildTile(
          'source.derived_artifact',
          {
            ...original.payload,
            payloadText: 'Unsupported invented conclusion.',
          },
          { pack: original.pack, parents: original.parents }
        )
      : original;
  const episode =
    corruption === 'episode-hash'
      ? createSourceEpisodeTile(
          {
            ...source.episode.payload,
            rawEvidenceRefs: [
              {
                ...source.episode.payload.rawEvidenceRefs[0],
                sha256: '0'.repeat(64),
              },
            ],
          },
          source.episode.parents
        )
      : source.episode;
  const transform =
    corruption === 'normalized-observation'
      ? createReceipt({
          ...refined.transformReceipt.payload,
          subjects: refined.transformReceipt.payload.subjects.map((subject) =>
            subject.cid === refined.observation.cid
              ? { ...subject, cid: observation.cid }
              : subject
          ),
          digests: [digestTile(observation, 'observation.canonical')],
        })
      : corruption === 'transform-span'
      ? createReceipt({
          ...refined.transformReceipt.payload,
          claims: refined.transformReceipt.payload.claims.map((claim) => ({
            ...claim,
            evidence: claim.evidence.map((evidence) =>
              evidence.cid === manifestation.cid
                ? { ...evidence, span: 'bytes:0-1' }
                : evidence
            ),
          })),
        })
      : corruption === 'transform-policy'
      ? createReceipt({
          ...refined.transformReceipt.payload,
          policyRefs: [policy.cid],
        })
      : refined.transformReceipt;
  const sourceTiles: TileEnvelope[] = [
    record,
    manifestation,
    episode,
    refined.fetchReceipt,
    refined.normalizationReceipt,
    refined.evaluationReceipt,
    refined.trustMatrix,
    refined.canonicalArtifact,
    observation,
    transform,
    extract,
  ];
  const run = createRun('Fictional source accompaniment');
  const step = createAction(run.cid, 'Inspect the existing extract');
  const check = createEvaluation('Fixture source check', 'pass', [
    step.cid,
    extract.cid,
    observation.cid,
  ]);
  const lifecycle = createLifecycleReceipt({
    run,
    step,
    artifacts: [extract],
    check,
    policies: [policy],
    outcome: 'pass',
    statement: 'Fictional source check, no real authority.',
  });
  const prior = createPromotionGenesis(extract, 'active');
  const attempt = {
    subject: extract,
    priorStateTile: prior,
    kind: 'promote' as const,
    evidenceRefs:
      outcome === 'unknown'
        ? []
        : [
            ...sourceTiles.filter((value) => value.cid !== extract.cid),
            run,
            step,
            check,
            lifecycle,
          ],
    policies: outcome === 'deny' ? [] : [policy],
  };
  const result = createPromotionTransition(attempt);
  const receipt =
    'block' in result
      ? createPromotionTransitionRefusal(attempt, result.block, result.reason)
      : result.receipt;
  const state = 'block' in result ? prior : result.nextStateTile;
  const all: TileEnvelope[] = [
    ...sourceTiles,
    run,
    step,
    check,
    policy,
    lifecycle,
    prior,
    receipt,
    ...('block' in result ? [] : [result.nextStateTile]),
  ];
  const bundle = buildReceiptBundle(receipt);
  const tapestry = compileReceiptBundleTapestry(
    bundle.receiptCid,
    bundle.subjectCids,
    bundle.evidenceCids,
    bundle.policyCids,
    scope
  );
  // Deliberately fake fixture owner only, not proof of real current authorization.
  const members = [
    tapestry,
    ...bundle.closureCids.map((cid) => {
      const value = all.find((item) => item.cid === cid);
      if (!value) throw new Error('Missing actual fixture member');
      return value;
    }),
  ];
  const input: TextCoreEnglishAccompanimentInput = {
    admittedMembers: members,
    subjectCid: extract.cid,
    tapestryCid: tapestry.cid,
    currentPromotionStateCid: state.cid,
    sourceEpisodeCid: episode.cid,
    transformReceiptCid: transform.cid,
    scope,
    rawText,
  };
  return {
    source,
    extract,
    episode,
    transform,
    prior,
    receipt,
    result,
    state,
    all,
    input,
    attempt,
    tapestry,
  };
}

function replacePromotionReceipt(
  value: ReturnType<typeof fixture>,
  mutate: (receipt: ReceiptPayload) => ReceiptPayload
) {
  const receipt = createReceipt(mutate(structuredClone(value.receipt.payload)));
  const bundle = buildReceiptBundle(receipt);
  const tapestry = compileReceiptBundleTapestry(
    bundle.receiptCid,
    bundle.subjectCids,
    bundle.evidenceCids,
    bundle.policyCids,
    scope
  );
  const all = [
    ...value.all.filter((item) => item.cid !== value.receipt.cid),
    receipt,
  ];
  const members = [
    tapestry,
    ...bundle.closureCids.map((cid) => {
      const member = all.find((item) => item.cid === cid);
      if (!member) throw new Error('Missing replacement fixture member');
      return member;
    }),
  ];
  return {
    ...value.input,
    tapestryCid: tapestry.cid,
    admittedMembers: members,
  };
}

const families = ['chat-transcript', 'arxiv-paper'] as const;
const unavailable = { status: 'unavailable' };

describe('TC-009 source-linked English accompaniment', () => {
  it.each(families)(
    'consumes actual %s promoted source, receipt and Tapestry evidence as plain English',
    (family) => {
      const value = fixture(family);
      const before = structuredClone(value.input);
      const result = projectTextCoreEnglishAccompaniment(value.input);
      expect(result.status).toBe('available');
      if (result.status !== 'available')
        throw new Error('Expected actual admitted fixture projection.');
      expect(result).toMatchObject({
        language: 'en',
        mutable: false,
        nonAuthoritative: true,
        subjectCid: value.extract.cid,
      });
      expect(result.sections.map((section) => section.kind)).toEqual([
        'observation-summary',
        'extract-explanation',
        'tapestry-intro',
      ]);
      expect(result.sections[0].text).toContain(
        JSON.stringify(value.source.expectedExcerpt)
      );
      expect(result.sections[1].text).toBe(
        'The structured extract preserves the cited source passage after plain-text normalization. It does not replace the original source.'
      );
      expect(result.sections[2].text).toContain('promoted extract');
      const actualSpan = value.extract.payload.sourceSpans[0];
      const raw = Buffer.from(value.input.rawText, 'utf8');
      expect(
        sha256(raw.subarray(actualSpan.startOffset, actualSpan.endOffset))
      ).toBe(actualSpan.textHash);
      for (const section of result.sections) {
        expect(section.uncertain).toBe(false);
        expect(section.text).not.toMatch(/cidv1-sha256/);
        expect(section.citation).toMatchObject({
          sourceEpisodeCid: value.episode.cid,
          sourceSpan: actualSpan,
          extractCid: value.extract.cid,
        });
        expect(section.citation.references).toEqual(
          expect.arrayContaining([
            value.source.refined.observation.cid,
            value.transform.cid,
          ])
        );
        for (const cid of section.citation.references)
          expect(
            value.input.admittedMembers.some((member) => member.cid === cid)
          ).toBe(true);
      }
      expect(result.sections[2].citation.references).toEqual(
        expect.arrayContaining([
          value.receipt.cid,
          value.tapestry.cid,
          value.state.cid,
        ])
      );
      expect(projectTextCoreEnglishAccompaniment(value.input)).toEqual(result);
      expect(value.input).toEqual(before);
      console.log(
        'TEXT_CORE_ENGLISH_POSITIVE',
        JSON.stringify({
          family,
          scope,
          span: actualSpan,
          sections: result.sections.map(({ kind, text, uncertain }) => ({
            kind,
            text,
            uncertain,
          })),
          sourceEpisodeCid: value.episode.cid,
          extractCid: value.extract.cid,
          tapestryCid: value.tapestry.cid,
          currentStateCid: value.state.cid,
          admittedReferences: value.input.admittedMembers.length,
        })
      );
    }
  );
  it.each(families)(
    'explains actual hard refusal for %s without claiming source truth or a promoted result',
    (family) => {
      const value = fixture(family, 'deny');
      expect(value.result).toMatchObject({ block: 'hard' });
      expect(value.receipt.payload.claims[0].verdict).toBe('deny');
      const before = structuredClone(value.input);
      const result = projectTextCoreEnglishAccompaniment(value.input);
      expect(result.status).toBe('available');
      if (result.status !== 'available')
        throw new Error(
          'Expected actual denial explanation of a separately admitted source.'
        );
      expect(result.sections.map((section) => section.kind)).toEqual([
        'observation-summary',
        'extract-explanation',
        'tapestry-intro',
        'refusal-explanation',
      ]);
      expect(result.sections[3].text).toBe(
        'The cited receipt records a denied promotion. It establishes no promoted result for this attempt.'
      );
      expect(result.sections[3].citation.references).toEqual(
        expect.arrayContaining([
          value.receipt.cid,
          value.tapestry.cid,
          value.state.cid,
        ])
      );
      expect(result.sections[3].citation.sourceSpan).toEqual(
        value.extract.payload.sourceSpans[0]
      );
      expect(result.sections[2].text).toContain('not a promoted result');
      expect(value.input).toEqual(before);
      console.log(
        'TEXT_CORE_ENGLISH_REFUSAL',
        JSON.stringify({
          family,
          verdict: value.receipt.payload.claims[0].verdict,
          receipt: value.receipt.cid,
          text: result.sections[3].text,
          sourceSpan: result.sections[3].citation.sourceSpan,
          noPromotionClaim: true,
        })
      );
    }
  );
  it('does not invent a source explanation for an actual soft-block unknown receipt lacking source evidence', () => {
    const value = fixture('chat-transcript', 'unknown');
    expect(value.result).toMatchObject({ block: 'soft' });
    expect(value.receipt.payload.claims[0].verdict).toBe('unknown');
    expect(projectTextCoreEnglishAccompaniment(value.input)).toEqual(
      unavailable
    );
    console.log(
      'TEXT_CORE_ENGLISH_UNCERTAIN_UNAVAILABLE',
      JSON.stringify({
        receiptVerdict: 'unknown',
        result: unavailable,
        noFalseCertainty: true,
      })
    );
  });
  const badInputs: [
    string,
    (
      input: TextCoreEnglishAccompanimentInput,
      f: ReturnType<typeof fixture>
    ) => void
  ][] = [
    [
      'missing member',
      (input, f) => {
        input.admittedMembers = input.admittedMembers.filter(
          (member) => member.cid !== f.source.manifestation.cid
        );
      },
    ],
    [
      'duplicate member',
      (input) => {
        input.admittedMembers = [
          ...input.admittedMembers,
          input.admittedMembers[0],
        ];
      },
    ],
    [
      'extra member',
      (input) => {
        input.admittedMembers = [
          ...input.admittedMembers,
          createRun('unrelated'),
        ];
      },
    ],
    [
      'wrong scope',
      (input) => {
        input.scope = 'tenant:unrelated';
      },
    ],
    [
      'wrong raw bytes',
      (input) => {
        input.rawText += '!';
      },
    ],
    [
      'missing raw bytes',
      (input) => {
        input.rawText = '';
      },
    ],
    [
      'wrong episode pointer',
      (input) => {
        input.sourceEpisodeCid = input.subjectCid;
      },
    ],
    [
      'wrong transform pointer',
      (input, f) => {
        input.transformReceiptCid = f.receipt.cid;
      },
    ],
    [
      'wrong subject pointer',
      (input, f) => {
        input.subjectCid = f.source.refined.observation.cid;
      },
    ],
    [
      'stale predecessor instead of promoted current state',
      (input, f) => {
        input.currentPromotionStateCid = f.prior.cid;
      },
    ],
    [
      'stale after actual supersession',
      (input, f) => {
        const superseded = createPromotionTransition({
          ...f.attempt,
          priorStateTile: f.state,
          kind: 'supersede',
        });
        if ('block' in superseded)
          throw new Error('Expected fixture supersession');
        input.currentPromotionStateCid = superseded.nextStateTile.cid;
      },
    ],
    [
      'mutated source Tile',
      (input, f) => {
        input.admittedMembers = input.admittedMembers.map((member) =>
          member.cid === f.extract.cid
            ? {
                ...member,
                payload: { ...f.extract.payload, payloadText: 'tampered' },
              }
            : member
        );
      },
    ],
  ];
  it.each(badInputs)('returns only unavailable for %s', (_name, change) => {
    const value = fixture('chat-transcript');
    const input = structuredClone(value.input);
    change(input, value);
    expect(projectTextCoreEnglishAccompaniment(input)).toEqual(unavailable);
  });
  it.each([
    'extract-detail',
    'episode-hash',
    'transform-span',
    'transform-policy',
  ] as const)(
    'rejects integrity-valid but misbound %s even in actual promotion output',
    (corruption) => {
      const value = fixture('chat-transcript', 'pass', corruption);
      expect(value.result).not.toHaveProperty('block');
      expect(projectTextCoreEnglishAccompaniment(value.input)).toEqual(
        unavailable
      );
    }
  );
  it('rejects a new, integrity-valid receipt and manifest with a false canonical digest', () => {
    const value = fixture('chat-transcript');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      digests: receipt.digests.map((digest, index) =>
        index === 0 ? { ...digest, digest: '0'.repeat(64) } : digest
      ),
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it('rejects an integrity-valid receipt with mismatched subject roles', () => {
    const value = fixture('chat-transcript');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      subjects: receipt.subjects.map((subject, index) =>
        index === 1 ? { ...subject, role: 'rrp:subject.artifact' } : subject
      ),
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it('rejects a new integrity-valid receipt that relabels a correct digest as the wrong role', () => {
    const value = fixture('chat-transcript');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      digests: receipt.digests.map((digest, index) =>
        index === 0 ? { ...digest, of: 'rrp:promotion.evidence' } : digest
      ),
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it('rejects an impossible source-complete denial carrying verified policy backing', () => {
    const value = fixture('chat-transcript', 'deny');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      policyRefs: [policy.cid],
      digests: [...receipt.digests, digestTile(policy, 'rrp:promotion.policy')],
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it('rejects a duplicate correct digest even in a new integrity-valid receipt', () => {
    const value = fixture('chat-transcript');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      digests: [...receipt.digests, receipt.digests[0]],
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it('rejects a source-complete denial receipt arbitrarily relabeled as soft unknown', () => {
    const value = fixture('chat-transcript', 'deny');
    const altered = replacePromotionReceipt(value, (receipt) => ({
      ...receipt,
      claims: receipt.claims.map((claim) => ({
        ...claim,
        claimType: 'rrp:promotion.transition.promote.blocked',
        verdict: 'unknown',
      })),
    }));
    expect(projectTextCoreEnglishAccompaniment(altered)).toEqual(unavailable);
  });
  it.each(['foreign-pack', 'missing-subject-parent'] as const)(
    'rejects an integrity-valid but misbound %s refusal predecessor',
    (mode) => {
      const value = fixture('chat-transcript', 'deny');
      const prior = buildTile('rosetta.observation', value.prior.payload, {
        pack: mode === 'foreign-pack' ? 'fictional.other' : value.prior.pack,
        parents: mode === 'missing-subject-parent' ? [] : value.prior.parents,
      });
      const receipt = createReceipt({
        ...value.receipt.payload,
        claims: value.receipt.payload.claims.map((claim) => ({
          ...claim,
          evidence: claim.evidence.map((ref) =>
            ref.cid === value.prior.cid ? { cid: prior.cid } : ref
          ),
        })),
      });
      const bundle = buildReceiptBundle(receipt);
      const tapestry = compileReceiptBundleTapestry(
        bundle.receiptCid,
        bundle.subjectCids,
        bundle.evidenceCids,
        bundle.policyCids,
        scope
      );
      const all: TileEnvelope[] = [
        ...value.all.filter(
          (item) =>
            item.cid !== value.prior.cid && item.cid !== value.receipt.cid
        ),
        prior,
        receipt,
      ];
      const members = [
        tapestry,
        ...bundle.closureCids.map((cid) => {
          const member = all.find((item) => item.cid === cid);
          if (!member) throw new Error('Missing adversarial evidence');
          return member;
        }),
      ];
      expect(
        projectTextCoreEnglishAccompaniment({
          ...value.input,
          tapestryCid: tapestry.cid,
          currentPromotionStateCid: prior.cid,
          admittedMembers: members,
        })
      ).toEqual(unavailable);
    }
  );
  it('returns independent citation snapshots rather than exposing mutable source or other sections', () => {
    const value = fixture('chat-transcript');
    const original = structuredClone(value.input);
    const result = projectTextCoreEnglishAccompaniment(value.input);
    if (result.status !== 'available') throw new Error('Expected available');
    result.sections[0].citation.sourceSpan.startOffset = 999;
    result.sections[0].citation.references.length = 0;
    expect(result.sections[1].citation.sourceSpan).toEqual(
      value.extract.payload.sourceSpans[0]
    );
    expect(value.input).toEqual(original);
  });
});

describe('TC-006C actual #12 indexed source through owner-scoped read and #1160 English consumer', () => {
  it.each(families)(
    'reads exact authorized %s members then projects the actual second native unit',
    (family) => {
      const value = fixture(family, 'pass', undefined, true);
      const request: ScopedTapestryReadRequest = {
        manifestCid: value.tapestry.cid,
        consumerRef: 'urn:fixture:consumer:reader',
        taskRef: 'urn:fixture:task:english',
        purposeRef: 'urn:fixture:purpose:inspect',
        scope,
        rightsDomainRef: 'urn:fixture:domain:english',
        domain: {
          tenantId: 'fictional-tenant',
          classification: 'internal',
          abacLabels: [{ key: 'project', value: 'english' }],
          vendorRoute: 'offline',
        },
        policyVersion: 'fictional-policy-v1',
        sourceBundleHash: sha256(
          JSON.stringify(value.input.admittedMembers.map((tile) => tile.cid))
        ),
        semanticIntent: 'read-english',
      };
      const snapshot: CurrentTapestryOwnerSnapshot = {
        ...request,
        receiptCid: value.receipt.cid,
        policyRef: policy.cid,
        memberDecisions: value.input.admittedMembers.map((tile, index) => ({
          memberCid: tile.cid,
          decisionRef: 'urn:fixture:decision:' + index,
          allowed: true,
          consumerRef: request.consumerRef,
          taskRef: request.taskRef,
          purposeRef: request.purposeRef,
          scope,
          rightsDomainRef: request.rightsDomainRef,
          policyRef: policy.cid,
        })),
      };
      const owner = () => ({
        snapshot,
        manifest: value.tapestry,
        receipt: value.receipt,
      });
      const store = new InMemoryTileStore();
      for (const tile of value.input.admittedMembers) store.put(tile, [scope]);
      const read = vi.spyOn(store, 'resolveMany');
      const current = vi.fn(owner);
      const first = readOwnerScopedReceiptBundleTapestry(
        request,
        current,
        store
      );
      if (first.status !== 'available')
        throw new Error('Expected current owner-admitted complete Tapestry.');
      expect(current).toHaveBeenCalledExactlyOnceWith(request);
      expect(read).toHaveBeenCalledExactlyOnceWith(
        value.input.admittedMembers.map((tile) => tile.cid),
        [scope]
      );
      expect(first.tiles).toEqual(value.input.admittedMembers);
      expect(first.tiles).toHaveLength(20);
      expect(first.tiles[0]).not.toBe(value.tapestry);
      const view = projectTextCoreEnglishAccompaniment({
        ...value.input,
        admittedMembers: first.tiles,
      });
      if (view.status !== 'available')
        throw new Error('Expected actual second source unit projection.');
      expect(view.sections[0].text).toContain(
        JSON.stringify(value.source.expectedExcerpt)
      );
      expect(view.sections[0].citation.sourceSpan.startOffset).toBeGreaterThan(
        0
      );
      expect(first.cacheLookup.canonicalization).toBe('RFC8785_JCS');
      expect(first.cacheLookup.identity.manifestCid).toBe(request.manifestCid);
      expect(first.cacheLookup.lookupFingerprint).toMatch(/^[0-9a-f]{64}$/u);
      expect(
        first.cacheLookup.identity.compoundCacheKey.lookupKey
      ).toBeTruthy();
      expect(first.cacheLookup.lookupFingerprint).not.toBe(
        first.cacheLookup.identity.compoundCacheKey.lookupKey
      );
      // Owner denial, changed scope, stale task/snapshot, and unavailable owner
      // never expose the Tapestry or trigger a consumer content read.
      read.mockClear();
      const denied = structuredClone(snapshot);
      denied.memberDecisions[1].allowed = false;
      const deniedOwner = () => ({ ...owner(), snapshot: denied });
      expect(
        readOwnerScopedReceiptBundleTapestry(request, deniedOwner, store)
      ).toEqual(unavailable);
      expect(
        readOwnerScopedReceiptBundleTapestry(
          { ...request, taskRef: 'urn:wrong-task' },
          owner,
          store
        )
      ).toEqual(unavailable);
      expect(
        readOwnerScopedReceiptBundleTapestry(
          { ...request, scope: 'other-scope' },
          owner,
          store
        )
      ).toEqual(unavailable);
      expect(
        readOwnerScopedReceiptBundleTapestry(request, () => undefined, store)
      ).toEqual(unavailable);
      expect(
        readOwnerScopedReceiptBundleTapestry(
          request,
          () => {
            throw Error('private owner failure');
          },
          store
        )
      ).toEqual(unavailable);
      expect(read).not.toHaveBeenCalled();
      // The real store can deny even an independently supplied affirmative owner claim.
      const deniedStore = new InMemoryTileStore();
      for (const tile of value.input.admittedMembers)
        deniedStore.put(tile, [
          tile.cid === value.input.subjectCid ? 'other-scope' : scope,
        ]);
      expect(
        readOwnerScopedReceiptBundleTapestry(request, owner, deniedStore)
      ).toEqual(unavailable);
      // A validly hashed different compiler result is still not the exact representation.
      for (const payload of [
        {
          ...value.tapestry.payload,
          totalTokens: value.tapestry.payload.totalTokens + 1,
        },
        { ...value.tapestry.payload, tenant: 'different-tenant' },
        {
          ...value.tapestry.payload,
          stablePrefix: [...value.tapestry.payload.stablePrefix]
            .reverse()
            .slice(1),
        },
      ]) {
        const changed = buildTile('rosetta.tapestry', payload, {
          pack: value.tapestry.pack,
        });
        const replacement = { ...request, manifestCid: changed.cid };
        const forgedSnapshot = {
          ...snapshot,
          manifestCid: changed.cid,
          memberDecisions: snapshot.memberDecisions.map((decision) =>
            decision.memberCid === value.tapestry.cid
              ? { ...decision, memberCid: changed.cid }
              : decision
          ),
        };
        expect(
          readOwnerScopedReceiptBundleTapestry(
            replacement,
            () => ({ ...owner(), snapshot: forgedSnapshot, manifest: changed }),
            store
          )
        ).toEqual(unavailable);
        expect(
          projectTextCoreEnglishAccompaniment({
            ...value.input,
            tapestryCid: changed.cid,
            admittedMembers: [changed, ...value.input.admittedMembers.slice(1)],
          })
        ).toEqual(unavailable);
      }
      expect(read).not.toHaveBeenCalled();
      // An owner callback receives a detached request; modifying it cannot
      // substitute another request for this actual authorized read.
      const changingOwner = (copy: ScopedTapestryReadRequest) => {
        copy.taskRef = 'urn:wrong-task';
        return { ...owner(), snapshot: { ...snapshot, taskRef: copy.taskRef } };
      };
      expect(
        readOwnerScopedReceiptBundleTapestry(request, changingOwner, store)
      ).toEqual(unavailable);
      expect(read).not.toHaveBeenCalled();
      expect(request.taskRef).toBe('urn:fixture:task:english');
      const mismatched = structuredClone(first.tiles);
      mismatched.reverse();
      read.mockReturnValueOnce(mismatched);
      expect(
        readOwnerScopedReceiptBundleTapestry(request, owner, store)
      ).toEqual(unavailable);
      const corrupted = structuredClone(first.tiles);
      corrupted[0].canonical = 'wrong canonical representation';
      read.mockReturnValueOnce(corrupted);
      expect(
        readOwnerScopedReceiptBundleTapestry(request, owner, store)
      ).toEqual(unavailable);
      // A consumer cannot rewrite the independently stored canonical object.
      first.tiles[0].canonical = 'caller mutation';
      expect(store.get(value.tapestry.cid, [scope])).toEqual(value.tapestry);

      console.log(
        'TEXT_CORE_TAPESTRY_CONSUMER',
        JSON.stringify({
          family,
          members: first.tiles.length,
          exactStablePrefix: value.tapestry.payload.stablePrefix.length,
          exactDynamicTail: value.tapestry.payload.dynamicTail.length,
          estimate: value.tapestry.payload.totalTokens,
          sourceSpan: view.sections[0].citation.sourceSpan,
          ownerAndStoreRefusals: true,
        })
      );
    }
  );
});

describe('TC-006E current owner source-linked consumer', () => {
  function rig(value: ReturnType<typeof fixture>) {
    const request: ScopedTapestryReadRequest = {
      manifestCid: value.tapestry.cid,
      consumerRef: 'urn:fixture:consumer:reader',
      taskRef: 'urn:fixture:task:english',
      purposeRef: 'urn:fixture:purpose:inspect',
      scope,
      rightsDomainRef: 'urn:fixture:domain:english',
      domain: {
        tenantId: 'fictional-tenant',
        classification: 'internal',
        abacLabels: [{ key: 'project', value: 'english' }],
        vendorRoute: 'offline',
      },
      policyVersion: 'fictional-policy-v1',
      sourceBundleHash: sha256(
        JSON.stringify(value.input.admittedMembers.map((tile) => tile.cid))
      ),
      semanticIntent: 'read-english',
    };
    const selection = {
      subjectCid: value.input.subjectCid,
      currentPromotionStateCid: value.input.currentPromotionStateCid,
      sourceEpisodeCid: value.input.sourceEpisodeCid,
      transformReceiptCid: value.input.transformReceiptCid,
    };
    const current: CurrentTextCorePresentationOwnerRead = {
      snapshot: {
        ...request,
        receiptCid: value.receipt.cid,
        policyRef: policy.cid,
        memberDecisions: value.input.admittedMembers.map((member, index) => ({
          memberCid: member.cid,
          decisionRef: 'urn:fixture:decision:' + index,
          allowed: true,
          consumerRef: request.consumerRef,
          taskRef: request.taskRef,
          purposeRef: request.purposeRef,
          scope,
          rightsDomainRef: request.rightsDomainRef,
          policyRef: policy.cid,
        })),
      },
      manifest: value.tapestry,
      receipt: value.receipt,
      selection,
    };
    const store = new InMemoryTileStore();
    for (const member of value.input.admittedMembers)
      store.put(member, [scope]);
    const expectedSourceRequest: TextCoreWholeManifestationReadRequest = {
      request: { ...request, domain: normalizeDomainRef(request.domain) },
      selection,
      sourceSpan: value.extract.payload.sourceSpans[0],
      policyRef: policy.cid,
      wholeTextSha256: sha256(value.source.rawText),
    };
    // Fictional independent whole-source owner; its authorization/preflight
    // must precede the actual access to its separately retained original text.
    const sourceBytes = new Map([
      [value.source.manifestation.cid, value.source.rawText],
    ]);
    const readBytes = vi.fn((cid: string) => sourceBytes.get(cid));
    const sourceOwner = vi.fn((actual: TextCoreWholeManifestationReadRequest) =>
      isDeepStrictEqual(actual, expectedSourceRequest)
        ? readBytes(actual.sourceSpan.sourceManifestationCid)
        : undefined
    );
    const currentOwner = vi.fn(() => current);
    return {
      request,
      current,
      currentOwner,
      store,
      sourceOwner,
      readBytes,
      expectedSourceRequest,
    };
  }

  it.each(families)(
    'composes actual indexed %s promotion, scoped Tapestry and whole-source owner into unchanged presentation',
    (family) => {
      const value = fixture(family, 'pass', undefined, true);
      const r = rig(value);
      const original = structuredClone({
        request: r.request,
        owner: r.current,
      });
      const storeRead = vi.spyOn(r.store, 'resolveMany');
      const result = readOwnerScopedTextCoreEnglishAccompaniment(
        r.request,
        r.currentOwner,
        r.store,
        r.sourceOwner
      );
      expect(result.status).toBe('available');
      expect(result).toEqual(projectTextCoreEnglishAccompaniment(value.input));
      expect(r.currentOwner).toHaveBeenCalledExactlyOnceWith(r.request);
      expect(storeRead).toHaveBeenCalledExactlyOnceWith(
        value.input.admittedMembers.map((member) => member.cid),
        [scope]
      );
      expect(r.sourceOwner).toHaveBeenCalledExactlyOnceWith(
        r.expectedSourceRequest
      );
      expect(r.readBytes).toHaveBeenCalledExactlyOnceWith(
        value.source.manifestation.cid
      );
      expect(storeRead.mock.invocationCallOrder[0]).toBeLessThan(
        r.sourceOwner.mock.invocationCallOrder[0]
      );
      expect(r.sourceOwner.mock.invocationCallOrder[0]).toBeLessThan(
        r.readBytes.mock.invocationCallOrder[0]
      );
      expect({ request: r.request, owner: r.current }).toEqual(original);
      if (result.status !== 'available')
        throw new Error('Expected composed evidence.');
      expect(
        result.sections[0].citation.sourceSpan.startOffset
      ).toBeGreaterThan(0);
      expect(result.sections[0].text).toContain(
        JSON.stringify(value.source.expectedExcerpt)
      );
      expect(result).not.toHaveProperty('rawText');
      expect(result).not.toHaveProperty('tiles');
      expect(result).not.toHaveProperty('cacheLookup');
      console.log(
        'TEXT_CORE_CURRENT_SOURCE_CONSUMER',
        JSON.stringify({
          family,
          members: value.input.admittedMembers.length,
          sourceBytes: Buffer.byteLength(value.source.rawText, 'utf8'),
          sourceSpan: result.sections[0].citation.sourceSpan,
          currentOwnerCalls: r.currentOwner.mock.calls.length,
          admittedWholeSourceReads: r.readBytes.mock.calls.length,
          existingViewEqual: true,
        })
      );
    }
  );

  it.each([
    'denied member',
    'missing owner',
    'throwing owner',
    'wrong purpose',
  ] as const)('refuses %s before Tile or raw source access', (mode) => {
    const r = rig(fixture('chat-transcript', 'pass', undefined, true));
    const read = vi.spyOn(r.store, 'resolveMany');
    const current = structuredClone(r.current);
    if (mode === 'denied member')
      current.snapshot.memberDecisions[1].allowed = false;
    const owner = () => {
      if (mode === 'missing owner') return undefined;
      if (mode === 'throwing owner') throw new Error('Private owner failure.');
      return current;
    };
    const request =
      mode === 'wrong purpose'
        ? { ...r.request, purposeRef: 'other-purpose' }
        : r.request;
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        request,
        owner,
        r.store,
        r.sourceOwner
      )
    ).toEqual(unavailable);
    expect(read).not.toHaveBeenCalled();
    expect(r.sourceOwner).not.toHaveBeenCalled();
    expect(r.readBytes).not.toHaveBeenCalled();
  });

  it('refuses an actually denied stored member without calling the raw source owner', () => {
    const value = fixture('chat-transcript', 'pass', undefined, true);
    const r = rig(value);
    r.store.put(value.extract, ['other-scope']);
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        r.request,
        r.currentOwner,
        r.store,
        r.sourceOwner
      )
    ).toEqual(unavailable);
    expect(r.sourceOwner).not.toHaveBeenCalled();
    expect(r.readBytes).not.toHaveBeenCalled();
  });

  it.each([
    'currentPromotionStateCid',
    'sourceEpisodeCid',
    'transformReceiptCid',
    'subjectCid',
  ] as const)(
    'refuses independently supplied but misbound current %s before raw access',
    (field) => {
      const value = fixture('chat-transcript', 'pass', undefined, true);
      const r = rig(value);
      const misbound = structuredClone(r.current);
      misbound.selection[field] =
        field === 'currentPromotionStateCid'
          ? value.prior.cid
          : value.receipt.cid;
      expect(
        readOwnerScopedTextCoreEnglishAccompaniment(
          r.request,
          () => misbound,
          r.store,
          r.sourceOwner
        )
      ).toEqual(unavailable);
      expect(r.sourceOwner).not.toHaveBeenCalled();
      expect(r.readBytes).not.toHaveBeenCalled();
    }
  );

  it.each([
    'episode-hash',
    'transform-span',
    'transform-policy',
    'extract-detail',
    'normalized-observation',
  ] as const)(
    'refuses integrity-valid but misbound %s source metadata before raw access',
    (corruption) => {
      const value = fixture('arxiv-paper', 'pass', corruption, true);
      if (corruption === 'normalized-observation') {
        expect(projectTextCoreEnglishAccompaniment(value.input).status).toBe(
          'available'
        );
      }
      const r = rig(value);
      const read = vi.spyOn(r.store, 'resolveMany');
      expect(
        readOwnerScopedTextCoreEnglishAccompaniment(
          r.request,
          r.currentOwner,
          r.store,
          r.sourceOwner
        )
      ).toEqual(unavailable);
      expect(read).toHaveBeenCalledTimes(1);
      expect(r.sourceOwner).not.toHaveBeenCalled();
      expect(r.readBytes).not.toHaveBeenCalled();
    }
  );

  it('refuses source owner declared scope mismatch despite affirmative Tapestry and store decisions', () => {
    const r = rig(
      fixture('chat-transcript', 'pass', undefined, true, 'tenant:other-source')
    );
    const read = vi.spyOn(r.store, 'resolveMany');
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        r.request,
        r.currentOwner,
        r.store,
        r.sourceOwner
      )
    ).toEqual(unavailable);
    expect(read).toHaveBeenCalledTimes(1);
    expect(r.sourceOwner).not.toHaveBeenCalled();
    expect(r.readBytes).not.toHaveBeenCalled();
  });

  it('keeps the prior already-admitted whole-text API while the new indexed path requires episode binding', () => {
    const value = fixture('chat-transcript');
    const r = rig(value);
    expect(projectTextCoreEnglishAccompaniment(value.input).status).toBe(
      'available'
    );
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        r.request,
        r.currentOwner,
        r.store,
        r.sourceOwner
      )
    ).toEqual(unavailable);
    expect(r.sourceOwner).not.toHaveBeenCalled();
  });

  it.each(['denied', 'throwing', 'wrong bytes'] as const)(
    'refuses an independent whole-source owner %s without partial presentation',
    (mode) => {
      const value = fixture('arxiv-paper', 'pass', undefined, true);
      const r = rig(value);
      const wholeOwner = vi.fn(
        (request: TextCoreWholeManifestationReadRequest) => {
          expect(request).toEqual(r.expectedSourceRequest);
          if (mode === 'throwing') throw new Error('Private source failure.');
          if (mode === 'denied') return undefined;
          return 'Wrong original raw manifestation.';
        }
      );
      expect(
        readOwnerScopedTextCoreEnglishAccompaniment(
          r.request,
          r.currentOwner,
          r.store,
          wholeOwner
        )
      ).toEqual(unavailable);
      expect(wholeOwner).toHaveBeenCalledExactlyOnceWith(
        r.expectedSourceRequest
      );
      expect(r.readBytes).not.toHaveBeenCalled();
    }
  );

  it('takes current state and raw source only from the two trusted callbacks', () => {
    const value = fixture('chat-transcript', 'pass', undefined, true);
    const r = rig(value);
    const attemptedConsumerOverride = {
      ...r.request,
      currentPromotionStateCid: value.prior.cid,
      admittedMembers: [],
      rawText: 'Invented consumer source bytes.',
    };
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        attemptedConsumerOverride,
        r.currentOwner,
        r.store,
        r.sourceOwner
      )
    ).toEqual(projectTextCoreEnglishAccompaniment(value.input));
    expect(r.currentOwner).toHaveBeenCalledExactlyOnceWith(r.request);
    expect(r.sourceOwner).toHaveBeenCalledExactlyOnceWith(
      r.expectedSourceRequest
    );
  });

  it('does not let the whole-source callback mutate the verified scope, selection or span', () => {
    const value = fixture('arxiv-paper', 'pass', undefined, true);
    const r = rig(value);
    const before = structuredClone({ request: r.request, owner: r.current });
    const wholeOwner = (request: TextCoreWholeManifestationReadRequest) => {
      const raw = r.sourceOwner(request);
      request.request.scope = 'other-scope';
      request.selection.currentPromotionStateCid = value.prior.cid;
      request.sourceSpan.startOffset = 0;
      return raw;
    };
    expect(
      readOwnerScopedTextCoreEnglishAccompaniment(
        r.request,
        r.currentOwner,
        r.store,
        wholeOwner
      )
    ).toEqual(projectTextCoreEnglishAccompaniment(value.input));
    expect({ request: r.request, owner: r.current }).toEqual(before);
  });
});
