import {
  buildTile,
  createSourceObservation,
  type SourceSpanRef,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createReceipt,
  digestTile,
} from '@entif-ai/rosetta-receipts';
import type { CanonicalArtifact } from '@entif-ai/source-refinement';
import type {
  DerivedTextArtifact,
  SourceObservationArtifacts,
} from './ingress-refinery.js';

function firstSentence(value: string): string {
  const match = value.trim().match(/^.*?[.!?](?:\s|$)/u);
  return (match?.[0] ?? value).trim();
}

/** Compose the existing Observation, derived-artifact and transform-receipt shapes. */
export function buildObservationSpanArtifacts(
  canonicalArtifact: TileEnvelope<CanonicalArtifact>,
  sourceSpan: SourceSpanRef,
  observedSignal: string,
  normalizedText: string,
  sourceEpisodeCid?: string
): Pick<
  SourceObservationArtifacts,
  | 'observation'
  | 'derivedArtifacts'
  | 'transformReceipt'
  | 'transformReceiptBundle'
> {
  const observation = createSourceObservation(
    'ingress-refinery',
    observedSignal,
    [sourceSpan],
    [canonicalArtifact.cid, ...(sourceEpisodeCid ? [sourceEpisodeCid] : [])]
  );
  const derivedArtifacts: Array<TileEnvelope<DerivedTextArtifact>> = [
    buildTile(
      'source.derived_artifact',
      {
        artifactId: `derived.summary.${observation.cid.slice(-12)}`,
        derivationKind: 'summary',
        payloadText: firstSentence(normalizedText),
        sourceObservationCid: observation.cid,
        sourceSpans: [{ ...sourceSpan }],
      },
      { pack: 'ingress-refinery', parents: [observation.cid] }
    ),
    buildTile(
      'source.derived_artifact',
      {
        artifactId: `derived.extract.${observation.cid.slice(-12)}`,
        derivationKind: 'extract',
        payloadText: normalizedText,
        sourceObservationCid: observation.cid,
        sourceSpans: [{ ...sourceSpan }],
      },
      { pack: 'ingress-refinery', parents: [observation.cid] }
    ),
  ];
  const transformReceipt = createReceipt({
    claims: [
      {
        claimType: 'rrp:claim.transformed',
        confidence: 1,
        evidence: [
          {
            cid: sourceSpan.sourceManifestationCid,
            span: `bytes:${sourceSpan.startOffset}-${sourceSpan.endOffset}`,
          },
          { cid: canonicalArtifact.cid },
          ...(sourceEpisodeCid ? [{ cid: sourceEpisodeCid }] : []),
        ],
        statement:
          'Source manifestation span transformed into a Rosetta observation tile.',
        verdict: 'pass',
      },
    ],
    digests: [digestTile(observation, 'observation.canonical')],
    policyRefs: [],
    receiptType: 'rrp:transform.source-observation',
    subjects: [{ cid: observation.cid, role: 'rrp:subject.observation' }],
  });
  return {
    derivedArtifacts,
    observation,
    transformReceipt,
    transformReceiptBundle: buildReceiptBundle(transformReceipt),
  };
}
