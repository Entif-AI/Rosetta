import { createHash } from 'node:crypto';
import { normalizePlainText, splitSentences } from '@entif-ai/rosetta-canon';
import {
  verifyTileIntegrity,
  type ObservationPayload,
  type SourceSpanRef,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import { digestTile, type ReceiptPayload } from '@entif-ai/rosetta-receipts';
import {
  isPromotionStatePayload,
  unavailableQueryResponse,
  validatePayload,
  type PromotionStateObservationPayload,
} from '@entif-ai/rosetta-schemas';
import type { InMemoryTileStore } from '@entif-ai/rosetta-store';
import {
  readOwnerScopedReceiptBundleTapestry,
  validateReceiptBundleTapestry,
  type CurrentTapestryOwnerRead,
  type CurrentTapestryOwnerSnapshot,
  type ReceiptBundleTapestryPayload,
  type ScopedTapestryReadRequest,
} from '@entif-ai/rosetta-tapestry';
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

type TextCoreEvidenceInput = Omit<TextCoreEnglishAccompanimentInput, 'rawText'>;

type CurrentTextCoreSelection = Pick<
  TextCoreEnglishAccompanimentInput,
  | 'subjectCid'
  | 'currentPromotionStateCid'
  | 'sourceEpisodeCid'
  | 'transformReceiptCid'
>;

/** The trusted application resolves current promotion/source locators along
 * with the already existing current Tapestry owner decision. */
export interface CurrentTextCorePresentationOwnerRead
  extends CurrentTapestryOwnerRead {
  selection: CurrentTextCoreSelection;
}

export type ReadCurrentTextCorePresentationOwner = (
  request: ScopedTapestryReadRequest
) => CurrentTextCorePresentationOwnerRead | undefined;

/** Local callback input for independently admitting the entire exact raw
 * manifestation, not just the selected span or its derived Tile. */
export interface TextCoreWholeManifestationReadRequest {
  request: ScopedTapestryReadRequest;
  selection: CurrentTextCoreSelection;
  sourceSpan: SourceSpanRef;
  policyRef: CurrentTapestryOwnerSnapshot['policyRef'];
  wholeTextSha256: string;
}

export type ReadCurrentTextCoreWholeManifestation = (
  request: TextCoreWholeManifestationReadRequest
) => string | undefined;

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
function verifyExactDigests(
  members: TileIndex,
  receipt: TileEnvelope<ReceiptPayload>,
  expected: readonly (readonly [cid: string, role: string])[]
) {
  requireEvidence(receipt.payload.digests.length === expected.length);
  const seen = new Set<string>();
  for (const [index, digest] of receipt.payload.digests.entries()) {
    const [cid, role] = expected[index];
    const key = JSON.stringify([cid, role]);
    const member = members.get(cid);
    requireEvidence(
      member &&
        !seen.has(key) &&
        digest.cidRef === cid &&
        digest.of === role &&
        digest.alg === 'sha256' &&
        digest.digest === digestTile(member, role).digest
    );
    seen.add(key);
  }
}
function copySourceSpan(span: SourceSpanRef): SourceSpanRef {
  return {
    startOffset: span.startOffset,
    endOffset: span.endOffset,
    sourceRecordCid: span.sourceRecordCid,
    sourceManifestationCid: span.sourceManifestationCid,
    textHash: span.textHash,
  };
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

function checkPromotion(input: TextCoreEvidenceInput, members: TileIndex) {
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
  const bundle = validateReceiptBundleTapestry(tapestry, receipt, input.scope);
  requireEvidence(bundle);
  const exact = new Set([tapestry.cid, ...bundle.closureCids]);
  requireEvidence(
    exact.size === members.size && [...exact].every((cid) => members.has(cid))
  );
  const claim = receipt.payload.claims[0];
  requireEvidence(
    receipt.pack === 'rrp' &&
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
    current.pack === 'rrp' &&
      current.payload.source === 'rrp.promotion' &&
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
  requireEvidence(
    prior.pack === 'rrp' &&
      prior.payload.source === 'rrp.promotion' &&
      prior.payload.state === 'active' &&
      prior.parents.includes(input.subjectCid) &&
      (prior.payload.previousStateCid === null ||
        prior.parents.includes(prior.payload.previousStateCid))
  );
  // The verified Text-Core producer supplies ordinary evidence only (no independent evaluationVectors).
  requireEvidence(
    claim.evidence[0]?.cid === prior.cid &&
      claim.evidence.every((ref) => ref.span === undefined)
  );
  const evidenceRoles = claim.evidence
    .slice(1)
    .map((ref) => [ref.cid, 'rrp:promotion.evidence'] as const);
  const policyRoles = receipt.payload.policyRefs.map(
    (cid) => [cid, 'rrp:promotion.policy'] as const
  );
  const pass =
    claim.claimType === 'rrp:promotion.transition.promote' &&
    claim.verdict === 'pass';
  const denied =
    claim.claimType === 'rrp:promotion.transition.promote.denied' &&
    claim.verdict === 'deny';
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
    verifyExactDigests(members, receipt, [
      [input.subjectCid, 'rrp:promotion.subject'],
      [current.cid, 'rrp:promotion.next_state'],
      [prior.cid, 'rrp:promotion.previous_state'],
      ...policyRoles,
      ...evidenceRoles,
    ]);
  } else {
    // Actual soft unknown has no source-complete evidence in the current constructor path.
    requireEvidence(
      denied &&
        bundle.policyCids.length === 0 &&
        receipt.payload.subjects.length === 1 &&
        current.cid === prior.cid
    );
    // The existing refusal constructor does not digest the predecessor separately.
    verifyExactDigests(members, receipt, [
      [input.subjectCid, 'rrp:promotion.subject'],
      ...evidenceRoles,
      ...policyRoles,
    ]);
  }
  return { receipt, tapestry, bundle, current, pass };
}

function checkSourceBinding(input: TextCoreEvidenceInput, members: TileIndex) {
  const extract = tile<DerivedTextArtifact>(
    members,
    input.subjectCid,
    'source.derived_artifact'
  );
  requireEvidence(
    extract.pack === 'ingress-refinery' &&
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
  const rawHash = manifestation.payload.byteHashes.sha256;
  requireEvidence(
    record.pack === 'source-substrate' &&
      manifestation.pack === 'source-substrate' &&
      episode.pack === 'source-substrate' &&
      manifestation.payload.sourceRecordCid === record.cid &&
      typeof rawHash === 'string' &&
      /^[0-9a-f]{64}$/u.test(rawHash) &&
      Array.isArray(manifestation.payload.accessRequirements) &&
      manifestation.payload.accessRequirements.includes(input.scope)
  );
  requireEvidence(
    episode.payload.mode === 'parse-only' &&
      ['chat-transcript', 'arxiv-paper'].includes(episode.payload.family) &&
      episode.payload.sourceRecordCid === record.cid &&
      episode.payload.sourceManifestationCid === manifestation.cid &&
      Array.isArray(episode.payload.rightsScope) &&
      episode.payload.rightsScope.includes(input.scope) &&
      (record.payload.stableLocators.includes(episode.payload.locator) ||
        manifestation.payload.fetchableUrl === episode.payload.locator) &&
      episode.payload.rawEvidenceRefs.length === 1 &&
      episode.payload.rawEvidenceRefs[0].locator === episode.payload.locator &&
      episode.payload.rawEvidenceRefs[0].sha256 === rawHash
  );
  requireEvidence(
    Number.isSafeInteger(span.startOffset) &&
      Number.isSafeInteger(span.endOffset) &&
      span.startOffset >= 0 &&
      span.endOffset > span.startOffset &&
      span.endOffset <= 1_000_000 &&
      typeof span.textHash === 'string' &&
      /^[0-9a-f]{64}$/u.test(span.textHash)
  );
  const transform = tile<ReceiptPayload>(
    members,
    input.transformReceiptCid,
    'rosetta.receipt'
  );
  const claim = transform.payload.claims[0];
  requireEvidence(
    transform.pack === 'rrp' &&
      transform.payload.policyRefs.length === 0 &&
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
    canonical.pack === 'ingress-refinery' &&
      canonical.payload.sourceRecordCid === record.cid &&
      canonical.payload.sourceManifestationCid === manifestation.cid &&
      canonical.payload.byteHash === rawHash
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
  requireEvidence(
    claim.evidence.length === 2 + episodeEvidence.length &&
      claim.evidence[0].cid === manifestation.cid &&
      claim.evidence[0].span ===
        `bytes:${span.startOffset}-${span.endOffset}` &&
      claim.evidence[1].cid === canonical.cid &&
      claim.evidence[1].span === undefined &&
      (episodeEvidence.length === 0 ||
        (claim.evidence[2].cid === episode.cid &&
          claim.evidence[2].span === undefined))
  );
  verifyExactDigests(members, transform, [
    [observation.cid, 'observation.canonical'],
  ]);
  return {
    extract,
    observation,
    span,
    episode,
    transform,
    canonical,
    rawHash,
    hasEpisodeBinding: episodeEvidence.length === 1,
  };
}

/** The current indexed producer retains the raw selected unit in its
 * Observation; reject a known mismatch before whole-manifestation access. */
function checkIndexedUnit(source: ReturnType<typeof checkSourceBinding>) {
  const signal = source.observation.payload.signal;
  const extract = source.extract.payload.payloadText;
  requireEvidence(
    typeof signal === 'string' &&
      typeof extract === 'string' &&
      extract.length > 0 &&
      typeof source.canonical.payload.normalizedText === 'string'
  );
  const bytes = Buffer.from(signal, 'utf8');
  requireEvidence(
    bytes.toString('utf8') === signal &&
      bytes.length === source.span.endOffset - source.span.startOffset &&
      sha256(bytes) === source.span.textHash &&
      normalizePlainText(signal) === extract
  );
}

function verifyRawSource(
  rawText: string,
  source: ReturnType<typeof checkSourceBinding>
) {
  const raw = Buffer.from(rawText, 'utf8');
  requireEvidence(
    raw.length > 0 &&
      raw.length <= 1_000_000 &&
      raw.toString('utf8') === rawText &&
      sha256(raw) === source.rawHash &&
      source.canonical.payload.normalizedText === normalizePlainText(rawText) &&
      source.span.endOffset <= raw.length
  );
  const selected = raw.subarray(source.span.startOffset, source.span.endOffset);
  const signal = selected.toString('utf8');
  const normalized = normalizePlainText(signal);
  requireEvidence(
    Buffer.from(signal, 'utf8').equals(selected) &&
      sha256(selected) === source.span.textHash &&
      normalized.length > 0 &&
      (source.observation.payload.signal === signal ||
        source.observation.payload.signal === normalized) &&
      source.extract.payload.payloadText === normalized
  );
  return { ...source, normalized };
}

function checkEvidence(input: TextCoreEvidenceInput) {
  const members = indexMembers(input.admittedMembers);
  const promotion = checkPromotion(input, members);
  const source = checkSourceBinding(input, members);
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
  return { promotion, source };
}

function projectVerifiedEvidence(
  evidence: ReturnType<typeof checkEvidence>,
  rawText: string
): TextCoreEnglishAccompanimentView {
  const { promotion } = evidence;
  const source = verifyRawSource(rawText, evidence.source);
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
      sourceSpan: copySourceSpan(source.span),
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
      `Source excerpt (normalized for reading): ${JSON.stringify(excerpt)}`,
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
      false,
      outcomeRefs
    ),
  ];
  if (!promotion.pass)
    sections.push(
      section(
        'refusal-explanation',
        'The cited receipt records a denied promotion. It establishes no promoted result for this attempt.',
        false,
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
}

/**
 * Deterministic first-wave English projection of an independently admitted scoped
 * closure and raw source. Does not decide access, currentness, promotion or truth.
 */
export function projectTextCoreEnglishAccompaniment(
  input: TextCoreEnglishAccompanimentInput
): TextCoreEnglishAccompanimentResult {
  try {
    return projectVerifiedEvidence(checkEvidence(input), input.rawText);
  } catch {
    return unavailableQueryResponse();
  }
}

/** Compose the existing current-owner scoped Tile read with the separately
 * authorized whole-manifestation read for the current indexed source path.
 * Both owner callbacks are supplied by the trusted application, not a caller.
 * A span or derived-artifact grant never grants access to whole-source bytes. */
export function readOwnerScopedTextCoreEnglishAccompaniment(
  input: ScopedTapestryReadRequest,
  readCurrentOwner: ReadCurrentTextCorePresentationOwner,
  store: InMemoryTileStore,
  readCurrentWholeManifestation: ReadCurrentTextCoreWholeManifestation
): TextCoreEnglishAccompanimentResult {
  try {
    const request: ScopedTapestryReadRequest = structuredClone({
      manifestCid: input.manifestCid,
      consumerRef: input.consumerRef,
      taskRef: input.taskRef,
      purposeRef: input.purposeRef,
      scope: input.scope,
      rightsDomainRef: input.rightsDomainRef,
      domain: input.domain,
      policyVersion: input.policyVersion,
      sourceBundleHash: input.sourceBundleHash,
      semanticIntent: input.semanticIntent,
    });
    const ownerSelection: { current?: CurrentTextCoreSelection } = {};
    const read = readOwnerScopedReceiptBundleTapestry(
      request,
      (currentRequest) => {
        const current = structuredClone(readCurrentOwner(currentRequest));
        if (!current?.selection) return undefined;
        ownerSelection.current = {
          subjectCid: current.selection.subjectCid,
          currentPromotionStateCid: current.selection.currentPromotionStateCid,
          sourceEpisodeCid: current.selection.sourceEpisodeCid,
          transformReceiptCid: current.selection.transformReceiptCid,
        };
        if (
          !Object.values(ownerSelection.current).every(
            (value) => typeof value === 'string' && value.trim().length > 0
          )
        )
          return undefined;
        return {
          snapshot: current.snapshot,
          manifest: current.manifest,
          receipt: current.receipt,
        };
      },
      store
    );
    const selection = ownerSelection.current;
    if (read.status !== 'available' || !selection)
      return unavailableQueryResponse();

    const evidence = checkEvidence({
      ...selection,
      admittedMembers: read.tiles,
      tapestryCid: read.cacheLookup.identity.manifestCid,
      scope: request.scope,
    });
    // This new read path is the existing independently scoped, indexed
    // promoted source family, not the older source-complete refusal input.
    requireEvidence(
      evidence.promotion.pass &&
        evidence.source.hasEpisodeBinding &&
        Array.isArray(evidence.source.canonical.payload.rightsScopes) &&
        evidence.source.canonical.payload.rightsScopes.includes(request.scope)
    );
    checkIndexedUnit(evidence.source);
    const rawText = readCurrentWholeManifestation(
      structuredClone({
        request: {
          ...request,
          // The existing typed local identity has already validated this exact
          // resource domain; only the admitted normalized domain is forwarded.
          domain: {
            ...read.cacheLookup.identity.domain,
            abacLabels: read.cacheLookup.identity.domain.abacLabels.map(
              (label) => ({ ...label })
            ),
          },
        },
        selection,
        sourceSpan: copySourceSpan(evidence.source.span),
        policyRef: read.cacheLookup.identity.policyRef,
        wholeTextSha256: evidence.source.rawHash,
      })
    );
    if (typeof rawText !== 'string') return unavailableQueryResponse();
    return projectVerifiedEvidence(evidence, rawText);
  } catch {
    return unavailableQueryResponse();
  }
}
