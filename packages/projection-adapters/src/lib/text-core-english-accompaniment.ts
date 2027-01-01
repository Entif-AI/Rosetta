import { createHash } from 'node:crypto';
import { normalizePlainText, splitSentences } from '@entif-ai/rosetta-canon';
import {
  verifyTileIntegrity,
  type ObservationPayload,
  type SourceSpanRef,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  digestTile,
  type ReceiptPayload,
} from '@entif-ai/rosetta-receipts';
import {
  isPromotionStatePayload,
  unavailableQueryResponse,
  validatePayload,
  type PromotionStateObservationPayload,
} from '@entif-ai/rosetta-schemas';
import type { ReceiptBundleTapestryPayload } from '@entif-ai/rosetta-tapestry';
import type {
  CanonicalArtifact,
  DerivedTextArtifact,
} from '@entif-ai/ingress-refinery';
import type {
  SourceEpisode,
  SourceManifestation,
  SourceRecord,
} from '@entif-ai/source-substrate';

/** The caller has already resolved the whole scoped Tapestry and raw source through its current owner. */
export interface TextCoreEnglishAccompanimentInput {
  admittedMembers: readonly TileEnvelope[];
  tapestryCid: string;
  subjectCid: string;
  currentPromotionStateCid: string;
  sourceEpisodeCid: string;
  transformReceiptCid: string;
  scope: string;
  rawText: string;
}

// Local read-only presentation, not a Tile kind, protocol schema, authorization or truth claim.
export interface TextCoreEnglishSection {
  kind:
    | 'observation-summary'
    | 'extract-explanation'
    | 'tapestry-intro'
    | 'refusal-explanation';
  text: string;
  uncertain: boolean;
  citation: {
    sourceEpisodeCid: string;
    sourceSpan: SourceSpanRef;
    extractCid: string;
    references: string[];
  };
}

export interface TextCoreEnglishAccompanimentView {
  status: 'available';
  language: 'en';
  mutable: false;
  nonAuthoritative: true;
  subjectCid: string;
  sections: TextCoreEnglishSection[];
}

export type TextCoreEnglishAccompanimentResult =
  | TextCoreEnglishAccompanimentView
  | ReturnType<typeof unavailableQueryResponse>;

type TileIndex = Map<string, TileEnvelope>;
const sha256 = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');
const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);
function requireEvidence(condition: unknown): asserts condition {
  if (!condition) throw new Error('Accompaniment evidence unavailable.');
}
function tile<P>(
  members: TileIndex,
  cid: string,
  kind: string
): TileEnvelope<P> {
  const value = members.get(cid);
  requireEvidence(value && value.kind === kind);
  return value as TileEnvelope<P>;
}
function indexMembers(values: readonly TileEnvelope[]): TileIndex {
  const members: TileIndex = new Map();
  for (const value of values) {
    requireEvidence(
      !members.has(value.cid) &&
        typeof value.payload === 'object' &&
        value.payload !== null &&
        !Array.isArray(value.payload)
    );
    requireEvidence(
      verifyTileIntegrity(value).ok &&
        validatePayload(value.kind, value.payload as object).ok
    );
    members.set(value.cid, value);
  }
  return members;
}
function verifyDigests(
  members: TileIndex,
  receipt: TileEnvelope<ReceiptPayload>,
  required: readonly string[]
) {
  const seen = new Set<string>();
  for (const digest of receipt.payload.digests) {
    const member = digest.cidRef && members.get(digest.cidRef);
    requireEvidence(
      member &&
        digest.alg === 'sha256' &&
        digest.digest === digestTile(member, digest.of).digest
    );
    seen.add(member.cid);
  }
  requireEvidence(required.every((cid) => seen.has(cid)));
}
function sameSpan(a: SourceSpanRef, b: SourceSpanRef) {
  return (
    a.startOffset === b.startOffset &&
    a.endOffset === b.endOffset &&
    a.sourceRecordCid === b.sourceRecordCid &&
    a.sourceManifestationCid === b.sourceManifestationCid &&
    a.textHash === b.textHash
  );
}

function checkPromotion(
  input: TextCoreEnglishAccompanimentInput,
  members: TileIndex
) {
  const tapestry = tile<ReceiptBundleTapestryPayload>(
    members,
    input.tapestryCid,
    'rosetta.tapestry'
  );
  const manifest = tapestry.payload;
  const receipt = tile<ReceiptPayload>(
    members,
    manifest.receiptCid,
    'rosetta.receipt'
  );
  const bundle = buildReceiptBundle(receipt);
  requireEvidence(
    input.scope.trim() &&
      manifest.requiredScope === input.scope &&
      same(manifest.tapestries, [receipt.cid]) &&
      same(manifest.subjectCids, bundle.subjectCids) &&
      same(manifest.stablePrefix, bundle.subjectCids) &&
      same(manifest.dynamicTail, [...bundle.evidenceCids, ...bundle.policyCids])
  );
  const exact = new Set([tapestry.cid, ...bundle.closureCids]);
  requireEvidence(
    exact.size === members.size && [...exact].every((cid) => members.has(cid))
  );
  const claim = receipt.payload.claims[0];
  requireEvidence(
    receipt.payload.receiptType === 'rrp:promotion.transition.v1' &&
      receipt.payload.claims.length === 1
  );
  const subject = receipt.payload.subjects[0];
  requireEvidence(
    subject?.role === 'rrp:promotion.subject' &&
      subject.cid === input.subjectCid
  );
  const current = tile<PromotionStateObservationPayload>(
    members,
    input.currentPromotionStateCid,
    'rosetta.observation'
  );
  requireEvidence(
    isPromotionStatePayload(current.payload) &&
      current.payload.subjectCid === input.subjectCid
  );
  const priorCandidates = bundle.evidenceCids
    .map((cid) => members.get(cid))
    .filter(
      (value): value is TileEnvelope<PromotionStateObservationPayload> =>
        !!value &&
        value.kind === 'rosetta.observation' &&
        isPromotionStatePayload(value.payload) &&
        value.payload.subjectCid === input.subjectCid
    );
  requireEvidence(priorCandidates.length === 1);
  const prior = priorCandidates[0];
  requireEvidence(prior.payload.state === 'active');
  const pass =
    claim.claimType === 'rrp:promotion.transition.promote' &&
    claim.verdict === 'pass';
  const denied =
    claim.claimType === 'rrp:promotion.transition.promote.denied' &&
    claim.verdict === 'deny';
  const blocked =
    claim.claimType === 'rrp:promotion.transition.promote.blocked' &&
    claim.verdict === 'unknown';
  if (pass) {
    requireEvidence(
      receipt.payload.subjects.length === 2 &&
        receipt.payload.subjects[1].role === 'rrp:promotion.next_state' &&
        receipt.payload.subjects[1].cid === current.cid &&
        current.payload.state === 'promoted' &&
        current.payload.transitionKind === 'promote' &&
        current.payload.previousStateCid === prior.cid &&
        same(current.parents, [input.subjectCid, prior.cid].sort()) &&
        bundle.policyCids.length > 0
    );
    verifyDigests(
      members,
      receipt,
      bundle.closureCids.filter((cid) => cid !== receipt.cid)
    );
  } else {
    requireEvidence(
      (denied || blocked) &&
        receipt.payload.subjects.length === 1 &&
        current.cid === prior.cid
    );
    // The existing refusal receipt doesn't digest the predecessor unless it is also supplied as evidence.
    verifyDigests(
      members,
      receipt,
      bundle.closureCids.filter(
        (cid) => cid !== receipt.cid && cid !== prior.cid
      )
    );
  }
  return { receipt, tapestry, bundle, current, pass, denied, blocked };
}

function checkSource(
  input: TextCoreEnglishAccompanimentInput,
  members: TileIndex
) {
  const extract = tile<DerivedTextArtifact>(
    members,
    input.subjectCid,
    'source.derived_artifact'
  );
  requireEvidence(
    extract.payload.derivationKind === 'extract' &&
      extract.payload.sourceSpans.length === 1
  );
  const span = extract.payload.sourceSpans[0];
  const observation = tile<ObservationPayload>(
    members,
    extract.payload.sourceObservationCid,
    'rosetta.observation'
  );
  requireEvidence(
    observation.payload.sourceSpans?.length === 1 &&
      sameSpan(span, observation.payload.sourceSpans[0]) &&
      same(extract.parents, [observation.cid])
  );
  const record = tile<SourceRecord>(
    members,
    span.sourceRecordCid,
    'source.record'
  );
  const manifestation = tile<SourceManifestation>(
    members,
    span.sourceManifestationCid,
    'source.manifestation'
  );
  const episode = tile<SourceEpisode>(
    members,
    input.sourceEpisodeCid,
    'source.episode'
  );
  const raw = Buffer.from(input.rawText, 'utf8');
  requireEvidence(
    raw.length > 0 &&
      raw.length <= 1_000_000 &&
      raw.toString('utf8') === input.rawText &&
      manifestation.payload.sourceRecordCid === record.cid &&
      manifestation.payload.byteHashes.sha256 === sha256(raw) &&
      manifestation.payload.accessRequirements.includes(input.scope)
  );
  requireEvidence(
    episode.payload.mode === 'parse-only' &&
      ['chat-transcript', 'arxiv-paper'].includes(episode.payload.family) &&
      episode.payload.sourceRecordCid === record.cid &&
      episode.payload.sourceManifestationCid === manifestation.cid &&
      episode.payload.rightsScope.includes(input.scope) &&
      (record.payload.stableLocators.includes(episode.payload.locator) ||
        manifestation.payload.fetchableUrl === episode.payload.locator) &&
      episode.payload.rawEvidenceRefs.length === 1 &&
      episode.payload.rawEvidenceRefs[0].locator === episode.payload.locator &&
      episode.payload.rawEvidenceRefs[0].sha256 === sha256(raw)
  );
  requireEvidence(
    Number.isSafeInteger(span.startOffset) &&
      Number.isSafeInteger(span.endOffset) &&
      span.startOffset >= 0 &&
      span.endOffset > span.startOffset &&
      span.endOffset <= raw.length
  );
  const selected = raw.subarray(span.startOffset, span.endOffset);
  const signal = selected.toString('utf8');
  const normalized = normalizePlainText(signal);
  requireEvidence(
    Buffer.from(signal, 'utf8').equals(selected) &&
      sha256(selected) === span.textHash &&
      normalized.length > 0 &&
      (observation.payload.signal === signal ||
        observation.payload.signal === normalized) &&
      extract.payload.payloadText === normalized
  );
  const transform = tile<ReceiptPayload>(
    members,
    input.transformReceiptCid,
    'rosetta.receipt'
  );
  const claim = transform.payload.claims[0];
  requireEvidence(
    transform.payload.receiptType === 'rrp:transform.source-observation' &&
      transform.payload.claims.length === 1 &&
      claim.claimType === 'rrp:claim.transformed' &&
      claim.verdict === 'pass' &&
      transform.payload.subjects.length === 1 &&
      transform.payload.subjects[0].cid === observation.cid &&
      transform.payload.subjects[0].role === 'rrp:subject.observation'
  );
  const canonicalRefs = claim.evidence.filter(
    (ref) => members.get(ref.cid)?.kind === 'source.canonical_artifact'
  );
  requireEvidence(canonicalRefs.length === 1);
  const canonical = tile<CanonicalArtifact>(
    members,
    canonicalRefs[0].cid,
    'source.canonical_artifact'
  );
  requireEvidence(
    canonical.payload.sourceRecordCid === record.cid &&
      canonical.payload.sourceManifestationCid === manifestation.cid &&
      canonical.payload.byteHash === sha256(raw) &&
      canonical.payload.normalizedText === normalizePlainText(input.rawText)
  );
  requireEvidence(
    [record.cid, manifestation.cid, canonical.cid].every((cid) =>
      observation.parents.includes(cid)
    ) &&
      claim.evidence.some(
        (ref) =>
          ref.cid === manifestation.cid &&
          ref.span === `bytes:${span.startOffset}-${span.endOffset}`
      )
  );
  // Older whole-text transforms predate episode-parent binding; the current supplied-family path explicitly binds it.
  const episodeEvidence = claim.evidence.filter(
    (ref) => members.get(ref.cid)?.kind === 'source.episode'
  );
  requireEvidence(
    episodeEvidence.length === 0 ||
      (episodeEvidence.length === 1 &&
        episodeEvidence[0].cid === episode.cid &&
        observation.parents.includes(episode.cid))
  );
  verifyDigests(members, transform, [observation.cid]);
  return {
    extract,
    observation,
    span,
    episode,
    transform,
    canonical,
    normalized,
  };
}

/**
 * Deterministic first-wave English projection of an independently admitted scoped
 * closure and raw source. Does not decide access, currentness, promotion or truth.
 */
export function projectTextCoreEnglishAccompaniment(
  input: TextCoreEnglishAccompanimentInput
): TextCoreEnglishAccompanimentResult {
  try {
    const members = indexMembers(input.admittedMembers);
    const promotion = checkPromotion(input, members);
    const source = checkSource(input, members);
    // Source-related claims must be bound by the actual promotion/refusal evidence, not merely co-present.
    requireEvidence(
      [
        source.span.sourceRecordCid,
        source.span.sourceManifestationCid,
        source.episode.cid,
        source.observation.cid,
        source.transform.cid,
        source.canonical.cid,
      ].every((cid) => promotion.bundle.evidenceCids.includes(cid))
    );
    const first = splitSentences(source.normalized)[0];
    requireEvidence(first);
    const characters = Array.from(first);
    const excerpt =
      characters.slice(0, 240).join('') + (characters.length > 240 ? '…' : '');
    const section = (
      kind: TextCoreEnglishSection['kind'],
      text: string,
      uncertain: boolean,
      refs: string[]
    ): TextCoreEnglishSection => ({
      kind,
      text,
      uncertain,
      citation: {
        sourceEpisodeCid: source.episode.cid,
        sourceSpan: { ...source.span },
        extractCid: source.extract.cid,
        references: [...new Set(refs)],
      },
    });
    const sourceRefs = [
      source.observation.cid,
      source.canonical.cid,
      source.transform.cid,
    ];
    const outcomeRefs = [
      ...sourceRefs,
      promotion.receipt.cid,
      promotion.tapestry.cid,
      promotion.current.cid,
    ];
    const sections = [
      section(
        'observation-summary',
        `Normalized source excerpt: ${JSON.stringify(excerpt)}.`,
        false,
        sourceRefs
      ),
      section(
        'extract-explanation',
        'The structured extract preserves the cited source passage after plain-text normalization. It does not replace the original source.',
        false,
        sourceRefs
      ),
      section(
        'tapestry-intro',
        promotion.pass
          ? 'This working set links the promoted extract to its source and the recorded promotion receipt.'
          : 'This working set links an attempted promotion to its source and refusal receipt; it is not a promoted result.',
        !promotion.pass && promotion.blocked,
        outcomeRefs
      ),
    ];
    if (!promotion.pass)
      sections.push(
        section(
          'refusal-explanation',
          promotion.denied
            ? 'The cited receipt records a denied promotion. It establishes no promoted result for this attempt.'
            : 'Promotion remains uncertain: the cited receipt records a blocked transition, not approval.',
          promotion.blocked,
          outcomeRefs
        )
      );
    return {
      status: 'available',
      language: 'en',
      mutable: false,
      nonAuthoritative: true,
      subjectCid: source.extract.cid,
      sections,
    };
  } catch {
    return unavailableQueryResponse();
  }
}
