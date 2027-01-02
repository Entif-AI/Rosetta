/** Local operator adapter for provisional reference-only Pack exports.
 * Existing owner constructors and Pack validator determine identities;
 * reference metadata does not itself authorize source access or interpretation. */
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import {
  createSourceRecordTile,
  createSourceManifestationTile,
  createSourcePackageTile,
} from '@entif-ai/source-substrate';
import { verifyTileIntegrity } from '@entif-ai/rosetta-core';
import { validatePayload } from '@entif-ai/rosetta-schemas';
import { validatePackRoot } from '../pack-conformance/validate-packs.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const hex = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/u.test(v);
const isRecordedAt = (v) =>
  typeof v === 'string' &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
const fail = () => {
  throw new Error('reference Pack or source evidence unavailable');
};

/** Exact local source-owner metadata is supplied independently of Pack export. */
export function createSourceReferenceEvidence(expected) {
  const {
    pin,
    locator,
    recordLocalId,
    claimedVersion,
    members,
    rightsReference,
    sourceCommit,
    recordedAt,
  } = expected;
  if (!isRecordedAt(recordedAt)) fail();
  const mintOptions = { createdAt: recordedAt };
  if (
    !members.length ||
    new Set(members.map((m) => m.name)).size !== members.length ||
    !members.every(
      (m) => hex(m.sha256) && Number.isSafeInteger(m.bytes) && m.bytes > 0
    )
  )
    fail();
  const record = createSourceRecordTile(
    {
      sourceSystemId: 'github',
      recordLocalId,
      stableLocators: [locator],
      recordType: 'release',
      publicationStatus: 'published',
      claimedVersion,
      metadataBlob: { sourcePin: pin, sourceCommit, rightsReference, members },
    },
    [],
    mintOptions
  );
  const manifestations = members.map((m) =>
    createSourceManifestationTile(
      {
        sourceRecordCid: record.cid,
        manifestationId: m.name,
        manifestationKind: 'release-export',
        mediaType: m.mediaType,
        byteHashes: { sha256: m.sha256 },
        accessRequirements: [rightsReference],
        structureProfile: 'source-owner-export',
        fetchableUrl: m.url,
      },
      [record.cid],
      mintOptions
    )
  );
  const ids = manifestations.map((m) => m.cid).sort();
  const pkg = createSourcePackageTile(
    {
      sourceRecordCid: record.cid,
      packageId: pin.archiveSha256 ?? pin.atlasBundleId,
      packageKind: 'source-record-manifestations',
      members: ids,
      profileRefs: [],
      lineageRole: 'record-scoped-package',
    },
    [record.cid, ...ids],
    mintOptions
  );
  return [record, ...manifestations, pkg];
}
function exactSourceClosure(tiles, expected) {
  if (!Array.isArray(tiles) || tiles.length !== expected.members.length + 2)
    fail();
  // Rebuild from the independently known exact owner metadata with native constructors.
  // This validates all fields and closed member identities rather than matching a bare hash.
  const native = createSourceReferenceEvidence(expected);
  const byCid = new Map(native.map((t) => [t.cid, t]));
  const seen = new Set();
  for (const t of tiles) {
    if (
      !t ||
      !byCid.has(t.cid) ||
      seen.has(t.cid) ||
      t.createdAt !== expected.recordedAt ||
      !verifyTileIntegrity(t).ok ||
      !validatePayload(t.kind, t.payload).ok ||
      t.canonical !== byCid.get(t.cid).canonical
    )
      fail();
    seen.add(t.cid);
  }
  return {
    sourceRecordCid: native[0].cid,
    sourcePackageCid: native[native.length - 1].cid,
  };
}

/** Candidate Pack root and exact independently qualified owner metadata;
 * no source fetch. The caller's expected Pack identity is from its selected
 * owner-reviewed catalog row, never inferred from a candidate or 'latest'. */
export async function readSourceReferencePack(
  root,
  expectedPack,
  expectedSource
) {
  try {
    const expectedPackSnapshot = {
      pack_id: expectedPack.pack_id,
      doc_id: expectedPack.doc_id,
      namespace: expectedPack.namespace,
      version: expectedPack.version,
    };
    const expectedSourceSnapshot = globalThis.structuredClone(expectedSource);
    const verified = await validatePackRoot(root),
      m = verified.manifest;
    if (
      !verified.ok ||
      verified.computedPackId !== expectedPackSnapshot.pack_id ||
      m.pack_id !== expectedPackSnapshot.pack_id ||
      m.doc_id !== expectedPackSnapshot.doc_id ||
      m.namespace !== expectedPackSnapshot.namespace ||
      m.version !== expectedPackSnapshot.version ||
      m.kind !== 'vocabpack' ||
      m.category !== 'VocabPack' ||
      m.status !== 'draft' ||
      m.exports.length !== 1
    )
      fail();
    const exp = m.exports[0];
    if (
      exp.kind !== 'source-evidence' ||
      exp.path !== 'references/source-evidence.json' ||
      exp.version !== m.version ||
      typeof exp.hash !== 'string' ||
      !exp.hash.startsWith('sha256-') ||
      !hex(exp.hash.slice(7))
    )
      fail();
    const bytes = await readFile(join(root, exp.path));
    if (sha(bytes) !== exp.hash.slice(7)) fail();
    const closure = exactSourceClosure(
      JSON.parse(bytes.toString('utf8')),
      expectedSourceSnapshot
    );
    return {
      pack_id: m.pack_id,
      doc_id: m.doc_id,
      namespace: m.namespace,
      version: m.version,
      ...closure,
      source: globalThis.structuredClone(expectedSourceSnapshot.pin),
    };
  } catch {
    return undefined;
  }
}
