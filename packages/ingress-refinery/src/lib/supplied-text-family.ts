import { normalizePlainText } from '@entif-ai/rosetta-canon';
import { sha256Hex } from '@entif-ai/rosetta-cid';
import {
  verifyTileIntegrity,
  type SourceSpanRef,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import { validatePayload } from '@entif-ai/rosetta-schemas';
import type {
  SourceManifestation,
  SourceRecord,
} from '@entif-ai/source-substrate';
import {
  createIngressJob,
  createParseOnlySourceEpisode,
  type SourceEpisodeRequest,
} from './ingress-refinery.js';
import { refineTextArtifact } from '@entif-ai/source-refinement';
import { buildObservationSpanArtifacts } from './source-observation-artifacts.js';

export type TextCoreFamily = 'chat-transcript' | 'arxiv-paper';

/** Local supplied-source index, not a new Tile kind or external identifier scheme. */
export interface SuppliedTextUnit {
  kind: 'turn' | 'section';
  nativeHeader: string;
  startOffset: number;
  endOffset: number;
  textHash: string;
}

export interface SuppliedTextFamilyInput {
  family: TextCoreFamily;
  record: TileEnvelope<SourceRecord>;
  manifestation: TileEnvelope<SourceManifestation>;
  rawText: string;
  episode: SourceEpisodeRequest;
  units: readonly SuppliedTextUnit[];
  intakeAt: string;
  evaluatedAt: string;
}

const MAX_SOURCE_BYTES = 1_000_000;
const MAX_SOURCE_UNITS = 1024;

function isCanonicalUtcInstant(value: string): boolean {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

/**
 * First-wave parse-only supplied chat/paper text. The source adapter supplies a
 * complete ordered native header/span index over the exact original bytes.
 * No remote reads, live authority, promotion, persistence or retrieval.
 */
export function refineSuppliedTextFamily(input: SuppliedTextFamilyInput) {
  const { family, rawText } = input;
  const record = structuredClone(input.record);
  const manifestation = structuredClone(input.manifestation);
  const episodeRequest = structuredClone(input.episode);
  const { intakeAt, evaluatedAt } = input;
  if (
    !isCanonicalUtcInstant(intakeAt) ||
    !isCanonicalUtcInstant(evaluatedAt) ||
    Date.parse(evaluatedAt) < Date.parse(intakeAt)
  ) {
    throw new Error(
      'Missing or inconsistent supplied intake/evaluation timestamps.'
    );
  }
  const bytes = Buffer.from(rawText, 'utf8');
  if (
    bytes.length === 0 ||
    bytes.length > MAX_SOURCE_BYTES ||
    bytes.toString('utf8') !== rawText
  ) {
    throw new Error('Invalid or over-bound supplied UTF-8 text.');
  }
  if (
    record.kind !== 'source.record' ||
    manifestation.kind !== 'source.manifestation' ||
    !verifyTileIntegrity(record).ok ||
    !verifyTileIntegrity(manifestation).ok ||
    !validatePayload(record.kind, record.payload).ok ||
    !validatePayload(manifestation.kind, manifestation.payload).ok ||
    manifestation.payload.sourceRecordCid !== record.cid
  ) {
    throw new Error('Invalid supplied source identity.');
  }
  const hash = sha256Hex(bytes);
  const [rawEvidence] = episodeRequest.rawEvidenceRefs;
  if (
    manifestation.payload.byteHashes.sha256 !== hash ||
    episodeRequest.rawEvidenceRefs.length !== 1 ||
    !rawEvidence ||
    !rawEvidence.evidenceId.trim() ||
    !['generated-fixture', 'inline-text', 'local-file'].includes(
      rawEvidence.evidenceKind
    ) ||
    !episodeRequest.locator?.trim() ||
    !(
      record.payload.stableLocators.includes(episodeRequest.locator) ||
      manifestation.payload.fetchableUrl === episodeRequest.locator
    ) ||
    rawEvidence.locator !== episodeRequest.locator ||
    rawEvidence.sha256 !== hash
  ) {
    throw new Error('Missing or mismatched supplied source byte evidence.');
  }
  if (
    episodeRequest.sourcePackageCid !== undefined ||
    episodeRequest.rightsScope.length === 0 ||
    episodeRequest.rightsScope.some((scope) => !scope.trim()) ||
    JSON.stringify(episodeRequest.rightsScope) !==
      JSON.stringify(manifestation.payload.accessRequirements)
  ) {
    throw new Error(
      'Supplied source scope or package is outside the bounded input contract.'
    );
  }
  if (
    input.units.length === 0 ||
    input.units.length > MAX_SOURCE_UNITS ||
    (family !== 'chat-transcript' && family !== 'arxiv-paper')
  ) {
    throw new Error('Missing or unsupported source-family units.');
  }
  const kind = family === 'chat-transcript' ? 'turn' : 'section';
  let nextOffset = 0;
  const headers = new Set<string>();
  const units = input.units.map((unit) => {
    const { startOffset, endOffset, nativeHeader, textHash } = unit;
    if (
      unit.kind !== kind ||
      !Number.isSafeInteger(startOffset) ||
      !Number.isSafeInteger(endOffset) ||
      startOffset !== nextOffset ||
      endOffset <= startOffset ||
      endOffset > bytes.length ||
      !nativeHeader.trim() ||
      /[\r\n]/u.test(nativeHeader) ||
      headers.has(nativeHeader)
    ) {
      throw new Error(
        'Invalid, duplicate or noncontiguous source-family unit.'
      );
    }
    const selected = bytes.subarray(startOffset, endOffset);
    const signal = selected.toString('utf8');
    const headerEnd = signal.indexOf('\n');
    const header = signal.slice(0, headerEnd).replace(/\r$/u, '');
    if (
      !Buffer.from(signal, 'utf8').equals(selected) ||
      sha256Hex(selected) !== textHash ||
      headerEnd < 0 ||
      header !== nativeHeader ||
      !signal.slice(headerEnd + 1).trim()
    ) {
      throw new Error(
        'Source-family unit does not resolve to the declared raw header and bytes.'
      );
    }
    nextOffset = endOffset;
    headers.add(nativeHeader);
    const span: SourceSpanRef = {
      startOffset,
      endOffset,
      sourceRecordCid: record.cid,
      sourceManifestationCid: manifestation.cid,
      textHash,
    };
    return { nativeHeader, kind, signal, span };
  });
  if (nextOffset !== bytes.length)
    throw new Error('Source-family unit coverage is incomplete.');
  const episode = createParseOnlySourceEpisode(
    record,
    manifestation,
    episodeRequest
  );
  if (episode.payload.family !== family)
    throw new Error('Supplied source-family classification does not match.');
  const refined = refineTextArtifact(
    record,
    manifestation,
    rawText,
    undefined,
    {
      fetchMethod: 'supplied-text',
      fetchedAt: intakeAt,
      evaluatedAt,
      requestedLocator: episode.payload.locator,
      resolvedLocator: episode.payload.locator,
    }
  );
  const job = createIngressJob(record.cid, manifestation.cid);
  return {
    ...refined,
    episode,
    job,
    units: units.map(({ nativeHeader, kind, signal, span }) => ({
      nativeHeader,
      kind,
      ...buildObservationSpanArtifacts(
        refined.canonicalArtifact,
        span,
        signal,
        normalizePlainText(signal),
        episode.cid
      ),
    })),
  };
}
