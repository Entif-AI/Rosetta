/**
 * Local reference lookup for the existing English Form stage.
 *
 * A lexical sense in OEWN and a concept label in the source-attested Bilqis
 * SKOS snapshot are different evidence. This module does not select a sense,
 * assert a cross-vocabulary mapping, mint a Rosetta identity, or admit a Pack.
 */
import { URL } from 'node:url';
import {
  verifyTileIntegrity,
  type FormTokenPayload,
  type ObservationPayload,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';

export interface OewnSourcePin {
  releaseTag: string;
  sourceCommit: string;
  archiveSha256: string;
}

export interface BilqisSkosSourcePin {
  atlasBundleId: string;
  semanticReleaseSha256: string;
  sourceBundleId: string;
  canonicalRdfSha256: string;
  coverageSha256: string;
}

export interface LexicalSourceRecord {
  memberPath: string;
  memberSha256: string;
  recordKey: string;
  recordSha256: string;
}

export interface OewnLexicalReferenceCandidate {
  source: OewnSourcePin;
  lemma: string;
  sourcePos: 'n' | 'v' | 'a' | 's' | 'r' | 'e';
  senseKey: string;
  synsetKey: string;
  entryRecord: LexicalSourceRecord;
  synsetRecord: LexicalSourceRecord;
}

export interface SkosSourceRow {
  domain: string;
  table: string;
  key: string;
}

export interface BilqisSkosReferenceCandidate {
  source: BilqisSkosSourcePin;
  conceptIri: string;
  schemeIris: readonly string[];
  matchedLabel: string;
  language: 'en';
  labelRole: 'pref';
  recordSha256: string;
  sourceRows: readonly SkosSourceRow[];
  sourceLoci: readonly string[];
}

/**
 * Owners supply already independently verified immutable source views and
 * pins. Undefined means no admitted read, not a proved empty result.
 * Candidate fields and exact source binding are checked again here; that does
 * not authenticate an arbitrary caller or establish source rights.
 */
export interface EnglishFormReferenceOwners {
  oewn: {
    source: OewnSourcePin;
    lookup: (
      lemma: string
    ) => readonly OewnLexicalReferenceCandidate[] | undefined;
  };
  bilqisSkos: {
    source: BilqisSkosSourcePin;
    lookup: (
      exactLabel: string,
      language: 'en'
    ) => readonly BilqisSkosReferenceCandidate[] | undefined;
  };
}

type Lookup<P, C> =
  | { readonly status: 'unavailable' }
  | {
      readonly status: 'available';
      readonly source: P;
      readonly candidates: readonly C[];
    };

export interface EnglishFormReferenceCandidates {
  observationCid: string;
  formCid: string;
  sourceRange: { offset: number; length: number };
  oewn: Lookup<OewnSourcePin, OewnLexicalReferenceCandidate>;
  bilqisSkos: Lookup<BilqisSkosSourcePin, BilqisSkosReferenceCandidate>;
}

const hex64 = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
const hex40 = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const exactText = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length > 0 &&
  value.trim() === value &&
  [...value].every((char) => {
    const code = char.codePointAt(0);
    return (
      code !== undefined &&
      code >= 32 &&
      code !== 127 &&
      !(code >= 0xd800 && code <= 0xdfff)
    );
  });
const unavailable = () => ({ status: 'unavailable' } as const);
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function snapshotOewnPin(pin: OewnSourcePin): OewnSourcePin {
  if (
    !pin ||
    !exactText(pin.releaseTag) ||
    !hex40(pin.sourceCommit) ||
    !hex64(pin.archiveSha256)
  )
    throw new Error('invalid OEWN source pin');
  return {
    releaseTag: pin.releaseTag,
    sourceCommit: pin.sourceCommit,
    archiveSha256: pin.archiveSha256,
  };
}

function snapshotSkosPin(pin: BilqisSkosSourcePin): BilqisSkosSourcePin {
  if (
    !pin ||
    !hex64(pin.atlasBundleId) ||
    !hex64(pin.semanticReleaseSha256) ||
    !hex64(pin.sourceBundleId) ||
    !hex64(pin.canonicalRdfSha256) ||
    !hex64(pin.coverageSha256)
  )
    throw new Error('invalid Bilqis source pin');
  return {
    atlasBundleId: pin.atlasBundleId,
    semanticReleaseSha256: pin.semanticReleaseSha256,
    sourceBundleId: pin.sourceBundleId,
    canonicalRdfSha256: pin.canonicalRdfSha256,
    coverageSha256: pin.coverageSha256,
  };
}

function copySourceRecord(
  ref: LexicalSourceRecord,
  key: string
): LexicalSourceRecord {
  if (
    !ref ||
    !exactText(ref.memberPath) ||
    ref.memberPath.startsWith('/') ||
    ref.memberPath
      .split('/')
      .some((part) => !part || part === '.' || part === '..') ||
    !hex64(ref.memberSha256) ||
    !hex64(ref.recordSha256) ||
    ref.recordKey !== key
  ) {
    throw new Error('invalid lexical source record binding');
  }
  return {
    memberPath: ref.memberPath,
    memberSha256: ref.memberSha256,
    recordKey: ref.recordKey,
    recordSha256: ref.recordSha256,
  };
}

function readOewn(
  lemma: string,
  owner: EnglishFormReferenceOwners['oewn'] | undefined
): Lookup<OewnSourcePin, OewnLexicalReferenceCandidate> {
  try {
    if (!owner) return unavailable();
    const pin = snapshotOewnPin(owner.source);
    const values = owner.lookup(lemma);
    if (!Array.isArray(values)) return unavailable();
    const seen = new Set<string>();
    const candidates = Array.from(
      values,
      (value: OewnLexicalReferenceCandidate): OewnLexicalReferenceCandidate => {
        const source = snapshotOewnPin(value.source);
        if (
          source.releaseTag !== pin.releaseTag ||
          source.sourceCommit !== pin.sourceCommit ||
          source.archiveSha256 !== pin.archiveSha256 ||
          value.lemma !== lemma ||
          !['n', 'v', 'a', 's', 'r', 'e'].includes(value.sourcePos) ||
          !exactText(value.senseKey) ||
          !exactText(value.synsetKey) ||
          seen.has(value.senseKey)
        )
          throw new Error('invalid lexical candidate');
        seen.add(value.senseKey);
        return {
          source,
          lemma,
          sourcePos: value.sourcePos,
          senseKey: value.senseKey,
          synsetKey: value.synsetKey,
          entryRecord: copySourceRecord(value.entryRecord, lemma),
          synsetRecord: copySourceRecord(value.synsetRecord, value.synsetKey),
        };
      }
    );
    candidates.sort((a, b) => compare(a.senseKey, b.senseKey));
    return { status: 'available', source: pin, candidates };
  } catch {
    return unavailable();
  }
}

function sourceIri(value: unknown): value is string {
  if (!exactText(value)) return false;
  try {
    const uri = new URL(value);
    return uri.protocol === 'https:' && !uri.username && !uri.password;
  } catch {
    return false;
  }
}

function readSkos(
  exactLabel: string,
  owner: EnglishFormReferenceOwners['bilqisSkos'] | undefined
): Lookup<BilqisSkosSourcePin, BilqisSkosReferenceCandidate> {
  try {
    if (!owner) return unavailable();
    const pin = snapshotSkosPin(owner.source);
    const values = owner.lookup(exactLabel, 'en');
    if (!Array.isArray(values)) return unavailable();
    const seen = new Set<string>();
    const candidates = Array.from(
      values,
      (value: BilqisSkosReferenceCandidate): BilqisSkosReferenceCandidate => {
        const source = snapshotSkosPin(value.source);
        if (
          source.atlasBundleId !== pin.atlasBundleId ||
          source.semanticReleaseSha256 !== pin.semanticReleaseSha256 ||
          source.sourceBundleId !== pin.sourceBundleId ||
          source.canonicalRdfSha256 !== pin.canonicalRdfSha256 ||
          source.coverageSha256 !== pin.coverageSha256 ||
          !sourceIri(value.conceptIri) ||
          seen.has(value.conceptIri) ||
          value.matchedLabel !== exactLabel ||
          value.language !== 'en' ||
          value.labelRole !== 'pref' ||
          !hex64(value.recordSha256) ||
          !Array.isArray(value.schemeIris) ||
          !value.schemeIris.length ||
          !Array.from(value.schemeIris).every(sourceIri) ||
          new Set(value.schemeIris).size !== value.schemeIris.length ||
          !Array.isArray(value.sourceRows) ||
          !value.sourceRows.length ||
          !Array.isArray(value.sourceLoci) ||
          !value.sourceLoci.length ||
          !Array.from(value.sourceLoci).every(exactText)
        )
          throw new Error('invalid SKOS candidate');
        seen.add(value.conceptIri);
        const sourceRows = Array.from(
          value.sourceRows,
          (row: SkosSourceRow): SkosSourceRow => {
            if (
              !row ||
              !exactText(row.domain) ||
              !exactText(row.table) ||
              !exactText(row.key)
            )
              throw new Error('invalid source row');
            return { domain: row.domain, table: row.table, key: row.key };
          }
        );
        return {
          source,
          conceptIri: value.conceptIri,
          schemeIris: [...value.schemeIris],
          matchedLabel: exactLabel,
          language: 'en',
          labelRole: 'pref',
          recordSha256: value.recordSha256,
          sourceRows,
          sourceLoci: [...value.sourceLoci],
        };
      }
    );
    candidates.sort((a, b) => compare(a.conceptIri, b.conceptIri));
    return { status: 'available', source: pin, candidates };
  } catch {
    return unavailable();
  }
}

/**
 * Bind a real existing Form to exactly the bytes of its Observation before
 * either source lookup. English lexical lowercasing is the existing L2
 * normalizer; the SKOS lookup uses the original exact label and language.
 * Neither changes the Form, and neither is a cross-vocabulary mapping.
 * This verifies byte membership; the input must already be an admitted actual
 * Form. It does not authenticate the tokenizer that minted the Form.
 */
export function readEnglishFormReferenceCandidates(
  observation: TileEnvelope<unknown>,
  form: TileEnvelope<unknown>,
  owners: EnglishFormReferenceOwners
): EnglishFormReferenceCandidates | undefined {
  try {
    if (
      observation.kind !== 'rosetta.observation' ||
      form.kind !== 'rosetta.form.token' ||
      !verifyTileIntegrity(observation).ok ||
      !verifyTileIntegrity(form).ok ||
      !form.parents.includes(observation.cid)
    )
      return undefined;
    const signal = (observation.payload as ObservationPayload).signal;
    const payload = form.payload as FormTokenPayload;
    if (
      typeof signal !== 'string' ||
      payload.observationCid !== observation.cid ||
      payload.tokenType !== 'word' ||
      typeof payload.surface !== 'string' ||
      !/^[A-Za-z]+$/u.test(payload.surface) ||
      !Number.isSafeInteger(payload.offset) ||
      payload.offset < 0 ||
      !Number.isSafeInteger(payload.length) ||
      payload.length <= 0 ||
      !Number.isSafeInteger(payload.offset + payload.length)
    )
      return undefined;
    const bytes = new TextEncoder().encode(signal);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    if (
      decoder.decode(bytes) !== signal ||
      payload.offset + payload.length > bytes.length ||
      decoder.decode(
        bytes.subarray(payload.offset, payload.offset + payload.length)
      ) !== payload.surface
    )
      return undefined;
    // Detach query and both expected pins before invoking any external owner.
    const observationCid = observation.cid;
    const formCid = form.cid;
    const sourceRange = { offset: payload.offset, length: payload.length };
    const surface = payload.surface;
    let oewn: EnglishFormReferenceOwners['oewn'] | undefined;
    let bilqisSkos: EnglishFormReferenceOwners['bilqisSkos'] | undefined;
    try {
      oewn = {
        source: snapshotOewnPin(owners.oewn.source),
        lookup: owners.oewn.lookup.bind(owners.oewn),
      };
    } catch {
      /* unavailable source */
    }
    try {
      bilqisSkos = {
        source: snapshotSkosPin(owners.bilqisSkos.source),
        lookup: owners.bilqisSkos.lookup.bind(owners.bilqisSkos),
      };
    } catch {
      /* unavailable source */
    }
    const result = {
      observationCid,
      formCid,
      sourceRange,
      oewn: readOewn(surface.toLowerCase(), oewn),
      bilqisSkos: readSkos(surface, bilqisSkos),
    };
    return result;
  } catch {
    return undefined;
  }
}

/** Local context from an independently verified reference Pack owner, not a
 * new Tile or wire representation and not a grant or semantic admission. */
export interface ReferencePackContext<P> {
  readonly pack_id: string;
  readonly doc_id: string;
  readonly namespace: string;
  readonly version: string;
  readonly sourceRecordCid: string;
  readonly sourcePackageCid: string;
  readonly source: P;
}
export interface EnglishFormReferencePackContexts {
  readonly oewn: ReferencePackContext<OewnSourcePin>;
  readonly bilqisSkos: ReferencePackContext<BilqisSkosSourcePin>;
}
type ContextLookup<P, C> =
  | { readonly status: 'unavailable' }
  | {
      readonly status: 'available';
      readonly context: ReferencePackContext<P>;
      readonly candidates: readonly C[];
    };
export interface EnglishFormPackReferenceCandidates {
  readonly observationCid: string;
  readonly formCid: string;
  readonly sourceRange: { readonly offset: number; readonly length: number };
  readonly oewn: ContextLookup<OewnSourcePin, OewnLexicalReferenceCandidate>;
  readonly bilqisSkos: ContextLookup<
    BilqisSkosSourcePin,
    BilqisSkosReferenceCandidate
  >;
}

const contentId = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.startsWith('cidv1-sha256-') &&
  hex64(value.slice('cidv1-sha256-'.length));
function snapshotContext<P>(
  context: ReferencePackContext<P>,
  snapshotSource: (source: P) => P
): ReferencePackContext<P> | undefined {
  try {
    if (
      !context ||
      !contentId(context.pack_id) ||
      !contentId(context.sourceRecordCid) ||
      !contentId(context.sourcePackageCid) ||
      new Set([
        context.pack_id,
        context.sourceRecordCid,
        context.sourcePackageCid,
      ]).size !== 3 ||
      !exactText(context.doc_id) ||
      !exactText(context.namespace) ||
      !exactText(context.version)
    )
      return undefined;
    return {
      pack_id: context.pack_id,
      doc_id: context.doc_id,
      namespace: context.namespace,
      version: context.version,
      sourceRecordCid: context.sourceRecordCid,
      sourcePackageCid: context.sourcePackageCid,
      source: snapshotSource(context.source),
    };
  } catch {
    return undefined;
  }
}
function equalOewn(a: OewnSourcePin, b: OewnSourcePin): boolean {
  return (
    a.releaseTag === b.releaseTag &&
    a.sourceCommit === b.sourceCommit &&
    a.archiveSha256 === b.archiveSha256
  );
}
function equalSkos(a: BilqisSkosSourcePin, b: BilqisSkosSourcePin): boolean {
  return (
    a.atlasBundleId === b.atlasBundleId &&
    a.semanticReleaseSha256 === b.semanticReleaseSha256 &&
    a.sourceBundleId === b.sourceBundleId &&
    a.canonicalRdfSha256 === b.canonicalRdfSha256 &&
    a.coverageSha256 === b.coverageSha256
  );
}
function qualify<P, C>(
  lookup: Lookup<P, C>,
  context: ReferencePackContext<P> | undefined,
  equal: (a: P, b: P) => boolean
): ContextLookup<P, C> {
  return lookup.status === 'available' &&
    context &&
    equal(lookup.source, context.source)
    ? { status: 'available', context, candidates: lookup.candidates }
    : unavailable();
}

/**
 * Attach exact verified Pack and source-package context to actual Form reference
 * candidates without asserting a selected meaning, fabricated prior or new
 * native lexical identity. The caller's independently verified Pack owner
 * must have checked actual manifest, export bytes and source Tile closure.
 * Source owners are independently authorized for local lookup; this additional
 * context qualification is not a new source access policy.
 */
export function readEnglishFormPackReferenceCandidates(
  observation: TileEnvelope<unknown>,
  form: TileEnvelope<unknown>,
  owners: EnglishFormReferenceOwners,
  contexts: EnglishFormReferencePackContexts
): EnglishFormPackReferenceCandidates | undefined {
  try {
    let oewn = snapshotContext(contexts.oewn, snapshotOewnPin);
    let bilqisSkos = snapshotContext(contexts.bilqisSkos, snapshotSkosPin);
    if (
      oewn &&
      bilqisSkos &&
      (new Set([
        oewn.pack_id,
        oewn.sourceRecordCid,
        oewn.sourcePackageCid,
        bilqisSkos.pack_id,
        bilqisSkos.sourceRecordCid,
        bilqisSkos.sourcePackageCid,
      ]).size !== 6 ||
        oewn.doc_id === bilqisSkos.doc_id ||
        oewn.namespace === bilqisSkos.namespace)
    ) {
      oewn = undefined;
      bilqisSkos = undefined;
    }
    const values = readEnglishFormReferenceCandidates(
      observation,
      form,
      owners
    );
    if (!values) return undefined;
    return {
      observationCid: values.observationCid,
      formCid: values.formCid,
      sourceRange: values.sourceRange,
      oewn: qualify(values.oewn, oewn, equalOewn),
      bilqisSkos: qualify(values.bilqisSkos, bilqisSkos, equalSkos),
    };
  } catch {
    return undefined;
  }
}
