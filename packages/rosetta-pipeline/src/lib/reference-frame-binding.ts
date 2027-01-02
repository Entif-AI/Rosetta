/** Local, source-owner-qualified conditional Frame binding specimen.
 * This is not a general parser, semantic selection, source authorization,
 * canonical registry, or wire type. Existing source/lexical owners must have
 * independently admitted the exact inputs before this boundary is invoked.
 */
import { createHash } from 'node:crypto';
import { canonicalizeJson } from '@entif-ai/rosetta-canon';
import {
  createFrame,
  createObservation,
  createSourceObservation,
  verifyTileIntegrity,
  type ConceptPayload,
  type FormTokenPayload,
  type FramePayload,
  type FrameRole,
  type LexemePayload,
  type ObservationPayload,
  type SourceSpanRef,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import type {
  SourceRecord,
  SourceManifestation,
  SourcePackage,
} from '@entif-ai/source-substrate';
import type {
  EnglishFormPackReferenceCandidates,
  OewnLexicalReferenceCandidate,
  OewnSourcePin,
  ReferencePackContext,
} from './reference-candidate-lookup.js';

export interface ConditionalLexicalConcept {
  readonly form: TileEnvelope<FormTokenPayload>;
  readonly reference: EnglishFormPackReferenceCandidates;
  readonly lexeme: TileEnvelope<LexemePayload>;
  readonly concept: TileEnvelope<ConceptPayload>;
}
export interface ReferenceFrameEntry {
  readonly predicateSenseKey: string;
  readonly predicateSynsetKey: string;
  readonly predicatePackId: string;
  readonly frameType: string;
  readonly roleNames: readonly string[];
  readonly sourcePackageCid: string;
  readonly evidence: TileEnvelope<ObservationPayload>;
}
export interface ReferenceFrameOwner {
  readonly record: TileEnvelope<SourceRecord>;
  readonly manifestations: readonly TileEnvelope<SourceManifestation>[];
  readonly sourcePackage: TileEnvelope<SourcePackage>;
  /** Source-specific lookup must independently bind frame/role fields to the
   * actual retained source rows. This local consumer checks exact native
   * evidence/package lineage, not the source-specific row decoder.
   * Not a scorer or an authorization grant. */
  lookup(
    predicate: OewnLexicalReferenceCandidate,
    context: ReferencePackContext<OewnSourcePin>
  ): readonly ReferenceFrameEntry[] | undefined;
}
export interface ConditionalReferenceFrameInput {
  readonly observation: TileEnvelope<ObservationPayload>;
  readonly source: {
    readonly record: TileEnvelope<SourceRecord>;
    readonly manifestation: TileEnvelope<SourceManifestation>;
    readonly rawText: string;
  };
  readonly packEvidence: TileEnvelope<ObservationPayload>;
  readonly predicate: ConditionalLexicalConcept;
  readonly filler: ConditionalLexicalConcept;
  /** Authored conditional candidate, not an inferred/selected interpretation. */
  readonly frameType: string;
  readonly roleName: string;
  /** Half-open offsets relative to exact Observation bytes, not JS code units. */
  readonly fillerObservationRange: {
    readonly startOffset: number;
    readonly endOffset: number;
  };
}
export interface ConditionalReferenceFrame {
  readonly frame: TileEnvelope<FramePayload>;
  readonly spanEvidence: TileEnvelope<ObservationPayload>;
  readonly bindingEvidence: TileEnvelope<ObservationPayload>;
  readonly predicateSpan: SourceSpanRef;
  readonly fillerSpan: SourceSpanRef;
  readonly fillerHeadSpan: SourceSpanRef;
}
const sha = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex');
const utf8 = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const refuse = (): never => {
  throw new Error('conditional source Frame unavailable');
};
function requireThat(condition: unknown): asserts condition {
  if (!condition) refuse();
}
const has = (tile: TileEnvelope<unknown>, ...parents: string[]) =>
  parents.every((cid) => tile.parents.includes(cid));
const name = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length > 0 &&
  value.trim() === value &&
  [...value].every((ch) => {
    const n = ch.codePointAt(0);
    return (
      n !== undefined && n >= 32 && n !== 127 && !(n >= 0xd800 && n <= 0xdfff)
    );
  });
function validTile(tile: TileEnvelope<unknown>, kind: string): void {
  requireThat(tile.kind === kind && verifyTileIntegrity(tile).ok);
}
function sourcePair(
  record: TileEnvelope<SourceRecord>,
  manifestation: TileEnvelope<SourceManifestation>
): void {
  validTile(record, 'source.record');
  validTile(manifestation, 'source.manifestation');
  requireThat(
    record.pack === 'source-substrate' &&
      manifestation.pack === 'source-substrate' &&
      manifestation.payload.sourceRecordCid === record.cid &&
      has(manifestation, record.cid)
  );
}
function exactSlice(bytes: Uint8Array, start: number, end: number): Uint8Array {
  requireThat(
    Number.isSafeInteger(start) &&
      Number.isSafeInteger(end) &&
      start >= 0 &&
      end > start &&
      end <= bytes.length
  );
  const selected = bytes.subarray(start, end);
  decoder.decode(selected);
  return selected;
}
function samePin(left: OewnSourcePin, right: OewnSourcePin): boolean {
  return (
    left.releaseTag === right.releaseTag &&
    left.sourceCommit === right.sourceCommit &&
    left.archiveSha256 === right.archiveSha256
  );
}
function sameContext(
  left: ReferencePackContext<OewnSourcePin>,
  right: ReferencePackContext<OewnSourcePin>
): boolean {
  return (
    left.pack_id === right.pack_id &&
    left.doc_id === right.doc_id &&
    left.namespace === right.namespace &&
    left.version === right.version &&
    left.sourceRecordCid === right.sourceRecordCid &&
    left.sourcePackageCid === right.sourcePackageCid &&
    samePin(left.source, right.source)
  );
}
/** Consume existing exact lexical reference lookup, not arbitrary lexId or label. */
function lexicalBinding(
  binding: ConditionalLexicalConcept,
  obs: TileEnvelope<ObservationPayload>,
  bytes: Uint8Array,
  packEvidence: TileEnvelope<ObservationPayload>,
  pos: 'v' | 'n'
) {
  const { form, lexeme, concept, reference } = binding;
  validTile(form, 'rosetta.form.token');
  validTile(lexeme, 'rosetta.lexeme');
  validTile(concept, 'rosetta.concept');
  const f = form.payload,
    r = reference.oewn;
  requireThat(
    f.tokenType === 'word' &&
      f.observationCid === obs.cid &&
      has(form, obs.cid) &&
      reference.observationCid === obs.cid &&
      reference.formCid === form.cid &&
      reference.sourceRange.offset === f.offset &&
      reference.sourceRange.length === f.length &&
      decoder.decode(exactSlice(bytes, f.offset, f.offset + f.length)) ===
        f.surface &&
      r.status === 'available'
  );
  const context = r.context,
    senses = lexeme.payload.senses;
  requireThat(
    lexeme.payload.language === 'en' &&
      lexeme.payload.pos === (pos === 'v' ? 'verb' : 'noun') &&
      lexeme.payload.formCids.length === 1 &&
      lexeme.payload.formCids[0] === form.cid &&
      senses.length === 1 &&
      Number.isFinite(senses[0].weight) &&
      senses[0].weight >= 0 &&
      senses[0].weight <= 1
  );
  const matches = r.candidates.filter(
    (candidate) =>
      candidate.sourcePos === pos &&
      candidate.lemma === f.surface.toLowerCase() &&
      lexeme.payload.lemma === candidate.lemma &&
      candidate.senseKey === senses[0].lexId &&
      candidate.synsetKey === concept.payload.xid &&
      samePin(candidate.source, context.source)
  );
  requireThat(
    matches.length === 1 &&
      concept.payload.rid === undefined &&
      concept.payload.xidPack === context.pack_id &&
      concept.payload.namespace === context.namespace &&
      has(lexeme, form.cid, context.sourcePackageCid, packEvidence.cid) &&
      has(concept, lexeme.cid, context.sourcePackageCid, packEvidence.cid)
  );
  const manifest: unknown = JSON.parse(packEvidence.payload.signal);
  requireThat(typeof manifest === 'object' && manifest !== null);
  const m = manifest as Record<string, unknown>;
  requireThat(
    m.pack_id === context.pack_id &&
      m.doc_id === context.doc_id &&
      m.namespace === context.namespace &&
      m.version === context.version &&
      has(packEvidence, context.sourcePackageCid, context.sourceRecordCid)
  );
  return {
    candidate: matches[0],
    context,
    start: f.offset,
    end: f.offset + f.length,
  };
}

/** One exact authored conditional role, with unknown source cardinality retained.
 * For this fixture-only bound role required:true means the authored hypothesis
 * requires this filler; it does NOT declare a source-wide cardinality.
 * The registry, source bytes and lexical owner remain separately admitted.
 */
export function readConditionalReferenceFrame(
  supplied: ConditionalReferenceFrameInput,
  owner: ReferenceFrameOwner
): ConditionalReferenceFrame | undefined {
  try {
    const input = structuredClone(supplied);
    const record = structuredClone(owner.record),
      manifestations = structuredClone(owner.manifestations),
      sourcePackage = structuredClone(owner.sourcePackage);
    const lookup = owner.lookup.bind(owner);
    const { observation, source, packEvidence } = input;
    validTile(observation, 'rosetta.observation');
    validTile(packEvidence, 'rosetta.observation');
    sourcePair(source.record, source.manifestation);
    const raw = utf8.encode(source.rawText);
    requireThat(
      decoder.decode(raw) === source.rawText &&
        source.manifestation.payload.byteHashes.sha256 === sha(raw)
    );
    const spans = observation.payload.sourceSpans;
    requireThat(
      spans?.length === 1 &&
        has(observation, source.record.cid, source.manifestation.cid)
    );
    const span = spans[0];
    requireThat(
      span.sourceRecordCid === source.record.cid &&
        span.sourceManifestationCid === source.manifestation.cid
    );
    const signal = exactSlice(raw, span.startOffset, span.endOffset);
    requireThat(
      decoder.decode(signal) === observation.payload.signal &&
        sha(signal) === span.textHash
    );
    const predicate = lexicalBinding(
      input.predicate,
      observation,
      signal,
      packEvidence,
      'v'
    );
    const filler = lexicalBinding(
      input.filler,
      observation,
      signal,
      packEvidence,
      'n'
    );
    requireThat(
      sameContext(predicate.context, filler.context) &&
        input.predicate.concept.cid !== input.filler.concept.cid
    );
    const range = input.fillerObservationRange;
    exactSlice(signal, range.startOffset, range.endOffset);
    requireThat(
      range.startOffset <= filler.start &&
        range.endOffset >= filler.end &&
        (predicate.end <= range.startOffset ||
          range.endOffset <= predicate.start) &&
        name(input.frameType) &&
        name(input.roleName)
    );
    validTile(sourcePackage, 'source.package');
    requireThat(
      sourcePackage.pack === 'source-substrate' &&
        sourcePackage.payload.lineageRole === 'record-scoped-package' &&
        sourcePackage.payload.sourceRecordCid === record.cid &&
        manifestations.length > 0
    );
    const ids = Array.from(manifestations, (item) => {
      sourcePair(record, item);
      return item.cid;
    });
    requireThat(
      new Set(ids).size === ids.length &&
        sourcePackage.payload.members.length === ids.length &&
        new Set(sourcePackage.payload.members).size === ids.length &&
        ids.every((cid) => sourcePackage.payload.members.includes(cid)) &&
        has(sourcePackage, record.cid, ...ids)
    );
    const entries = lookup(
      structuredClone(predicate.candidate),
      structuredClone(predicate.context)
    );
    requireThat(Array.isArray(entries));
    const matches = Array.from(structuredClone(entries)).filter(
      (entry) =>
        entry.predicateSenseKey === predicate.candidate.senseKey &&
        entry.predicateSynsetKey === predicate.candidate.synsetKey &&
        entry.predicatePackId === predicate.context.pack_id &&
        entry.frameType === input.frameType
    );
    requireThat(matches.length === 1);
    const entry = matches[0];
    validTile(entry.evidence, 'rosetta.observation');
    requireThat(
      entry.sourcePackageCid === sourcePackage.cid &&
        has(
          entry.evidence,
          sourcePackage.cid,
          predicate.context.sourcePackageCid
        ) &&
        Array.isArray(entry.roleNames) &&
        entry.roleNames.length > 0 &&
        Array.from(entry.roleNames).every(name) &&
        new Set(entry.roleNames).size === entry.roleNames.length &&
        entry.roleNames.includes(input.roleName)
    );
    const ref = (start: number, end: number): SourceSpanRef => ({
      sourceRecordCid: source.record.cid,
      sourceManifestationCid: source.manifestation.cid,
      startOffset: span.startOffset + start,
      endOffset: span.startOffset + end,
      textHash: sha(exactSlice(signal, start, end)),
    });
    const predicateSpan = ref(predicate.start, predicate.end);
    const fillerSpan = ref(range.startOffset, range.endOffset);
    const fillerHeadSpan = ref(filler.start, filler.end);
    const parents = [
      ...new Set([
        observation.cid,
        input.predicate.form.cid,
        input.filler.form.cid,
        input.predicate.lexeme.cid,
        input.filler.lexeme.cid,
        input.predicate.concept.cid,
        input.filler.concept.cid,
        sourcePackage.cid,
        entry.evidence.cid,
        packEvidence.cid,
      ]),
    ];
    const spanEvidence = createSourceObservation(
      'observed:conditional reference Frame source spans',
      observation.payload.signal,
      [predicateSpan, fillerSpan, fillerHeadSpan],
      parents
    );
    // Preserve the exact authored conditional decision separately from the
    // documentary source span. This is an existing Observation signal, not
    // a new semantic identity, wire record, source-role assertion, or score.
    const decision = {
      conditional: true,
      frameType: entry.frameType,
      roleName: input.roleName,
      predicateSenseKey: predicate.candidate.senseKey,
      predicateSynsetKey: predicate.candidate.synsetKey,
      predicateConceptCid: input.predicate.concept.cid,
      predicateLexemeCid: input.predicate.lexeme.cid,
      fillerSenseKey: filler.candidate.senseKey,
      fillerSynsetKey: filler.candidate.synsetKey,
      fillerConceptCid: input.filler.concept.cid,
      fillerLexemeCid: input.filler.lexeme.cid,
      lexicalPackId: predicate.context.pack_id,
      sourcePackageCid: sourcePackage.cid,
      sourceEvidenceCid: entry.evidence.cid,
      spanEvidenceCid: spanEvidence.cid,
    };
    const bindingEvidence = createObservation(
      'authored:local conditional reference Frame binding fixture',
      canonicalizeJson(decision),
      [spanEvidence.cid, ...parents]
    );
    const role: FrameRole = {
      roleName: input.roleName,
      required: true,
      filledBy: [input.filler.concept.cid],
    };
    const frame = createFrame(
      entry.frameType,
      [role],
      [input.predicate.concept.cid, input.filler.concept.cid],
      {
        parents: [
          bindingEvidence.cid,
          spanEvidence.cid,
          observation.cid,
          sourcePackage.cid,
          entry.evidence.cid,
          packEvidence.cid,
        ],
      }
    );
    requireThat(
      verifyTileIntegrity(spanEvidence).ok &&
        verifyTileIntegrity(bindingEvidence).ok &&
        verifyTileIntegrity(frame).ok
    );
    return {
      frame,
      spanEvidence,
      bindingEvidence,
      predicateSpan,
      fillerSpan,
      fillerHeadSpan,
    };
  } catch {
    return undefined;
  }
}
