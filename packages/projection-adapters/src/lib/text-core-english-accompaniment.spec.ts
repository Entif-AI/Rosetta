import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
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
import { compileReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
  createSourceEpisodeTile,
} from '@entif-ai/source-substrate';
import {
  createParseOnlySourceEpisode,
  refineTextToObservationArtifacts,
} from '@entif-ai/ingress-refinery';
import {
  projectTextCoreEnglishAccompaniment,
  type TextCoreEnglishAccompanimentInput,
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

function sourceFixture(family: Family) {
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
      accessRequirements: [scope],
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
    rightsScope: [scope],
  };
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
  corruption?: Corruption
) {
  const source = sourceFixture(family);
  const { record, manifestation, refined, rawText } = source;
  const original = refined.derivedArtifacts.find(
    (item) => item.payload.derivationKind === 'extract'
  );
  if (!original)
    throw new Error('Existing refinery did not emit a structured extract.');
  const extract =
    corruption === 'extract-detail'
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
    corruption === 'transform-span'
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
    refined.observation,
    transform,
    extract,
  ];
  const run = createRun('Fictional source accompaniment');
  const step = createAction(run.cid, 'Inspect the existing extract');
  const check = createEvaluation('Fixture source check', 'pass', [
    step.cid,
    extract.cid,
    refined.observation.cid,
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
