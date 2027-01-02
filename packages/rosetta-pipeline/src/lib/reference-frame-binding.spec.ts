import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  createConcept, createFormToken, createLexeme, createObservation,
  createSourceObservation, verifyTileIntegrity,
} from '@entif-ai/rosetta-core';
import {
  createSourceRecordTile, createSourceManifestationTile, createSourcePackageTile,
} from '@entif-ai/source-substrate';
import { readEnglishFormPackReferenceCandidates, type EnglishFormReferenceOwners } from './reference-candidate-lookup.js';
import {
  readConditionalReferenceFrame,
  type ConditionalReferenceFrameInput, type ReferenceFrameOwner,
} from './reference-frame-binding.js';
const bytes = (s: string) => new TextEncoder().encode(s);
const sha = (s: string) => createHash('sha256').update(bytes(s)).digest('hex');
/** Explicit synthetic fixture-only owner pins, not actual source claims. */
const hex = (c: string) => c.repeat(64);
const fixturePackId = (c: string) => 'cidv1-sha256-' + hex(c);
function source(id: string, raw: string) {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture.local', recordLocalId: id, stableLocators: ['https://example.test/' + id],
    recordType: 'local-fixture', publicationStatus: 'draft', metadataBlob: {},
  });
  const manifestation = createSourceManifestationTile({
    sourceRecordCid: record.cid, manifestationId: id, manifestationKind: 'fixture',
    mediaType: 'text/plain', byteHashes: { sha256: sha(raw) }, accessRequirements: [], structureProfile: 'fixture',
  }, [record.cid]);
  const sourcePackage = createSourcePackageTile({
    sourceRecordCid: record.cid, packageId: id, packageKind: 'source-record-manifestations',
    members: [manifestation.cid], profileRefs: [], lineageRole: 'record-scoped-package',
  }, [record.cid, manifestation.cid]);
  return { record, manifestation, sourcePackage };
}
function fixture() {
  const rawText = 'π: Hold a note', signal = 'Hold a note';
  const raw = source('source', rawText), lex = source('lexical-fixture', 'synthetic original vocabulary fixture'),
    skos = source('skos-fixture', 'synthetic independent source'), registry = source('frame-fixture', 'synthetic original role registry fixture');
  const observation = createSourceObservation('fixture', signal, [{
    startOffset: 4, endOffset: 15, sourceRecordCid: raw.record.cid,
    sourceManifestationCid: raw.manifestation.cid, textHash: sha(signal),
  }]);
  const pin = { releaseTag: 'fixture-lex-v1', sourceCommit: 'a'.repeat(40), archiveSha256: hex('b') };
  const skosPin = { atlasBundleId: hex('c'), semanticReleaseSha256: hex('d'), sourceBundleId: hex('e'), canonicalRdfSha256: hex('f'), coverageSha256: hex('1') };
  const context = { pack_id: fixturePackId('2'), doc_id: 'fixture-lex', namespace: 'fixture-lex', version: 'fixture', sourceRecordCid: lex.record.cid, sourcePackageCid: lex.sourcePackage.cid, source: pin };
  const contexts = { oewn: context, bilqisSkos: { pack_id: fixturePackId('3'), doc_id: 'fixture-skos', namespace: 'fixture-skos', version: 'fixture', sourceRecordCid: skos.record.cid, sourcePackageCid: skos.sourcePackage.cid, source: skosPin } };
  const packEvidence = createObservation('fixture:independent Pack evidence', JSON.stringify(context), [lex.record.cid, lex.sourcePackage.cid]);
  const owners: EnglishFormReferenceOwners = {
    oewn: { source: pin, lookup: (lemma) => [
      { source: pin, lemma, sourcePos: lemma === 'hold' ? 'v' : 'n', senseKey: lemma + ':candidate-a',
        synsetKey: lemma + ':synset-a',
        entryRecord: { memberPath: 'fixture.json', memberSha256: hex('4'), recordKey: lemma, recordSha256: hex('5') },
        synsetRecord: { memberPath: 'fixture.json', memberSha256: hex('4'), recordKey: lemma + ':synset-a', recordSha256: hex('6') } },
      { source: pin, lemma, sourcePos: lemma === 'hold' ? 'v' : 'n', senseKey: lemma + ':candidate-b',
        synsetKey: lemma + ':synset-b',
        entryRecord: { memberPath: 'fixture.json', memberSha256: hex('4'), recordKey: lemma, recordSha256: hex('5') },
        synsetRecord: { memberPath: 'fixture.json', memberSha256: hex('4'), recordKey: lemma + ':synset-b', recordSha256: hex('7') } },
    ] },
    bilqisSkos: { source: skosPin, lookup: () => [] },
  };
  const bind = (word: string, offset: number, pos: 'verb' | 'noun') => {
    const form = createFormToken(word, offset, bytes(word).length, 'word', observation.cid);
    const reference = readEnglishFormPackReferenceCandidates(observation, form, owners, contexts);
    if (!reference) throw new Error('fixture unavailable');
    const lemma = word.toLowerCase();
    // Synthetic unit test weights only; real research witness supplies actual retained corpus priors.
    const lexeme = createLexeme(lemma, pos, 'en', [{ senseId: 's1', lexId: lemma + ':candidate-a', definition: 'fixture candidate', weight: 0.25 }], [form.cid], [lex.sourcePackage.cid, packEvidence.cid]);
    const concept = createConcept(lemma + ' fixture candidate', context.namespace, { xid: lemma + ':synset-a', xidPack: context.pack_id, parents: [lexeme.cid, lex.sourcePackage.cid, packEvidence.cid] });
    return { form, reference, lexeme, concept };
  };
  const predicate = bind('Hold', 0, 'verb'), filler = bind('note', 7, 'noun');
  const evidence = createObservation('fixture:source registry observation', 'synthetic conditional frame owner evidence', [registry.sourcePackage.cid, lex.sourcePackage.cid]);
  const entry = { predicateSenseKey: 'hold:candidate-a', predicateSynsetKey: 'hold:synset-a', predicatePackId: context.pack_id, frameType: 'fixture:holder', roleNames: ['Theme', 'Agent'], sourcePackageCid: registry.sourcePackage.cid, evidence };
  const owner: ReferenceFrameOwner = { record: registry.record, manifestations: [registry.manifestation], sourcePackage: registry.sourcePackage, lookup: () => [entry] };
  const input: ConditionalReferenceFrameInput = { observation, source: { record: raw.record, manifestation: raw.manifestation, rawText },
    packEvidence, predicate, filler, frameType: entry.frameType, roleName: 'Theme', fillerObservationRange: { startOffset: 5, endOffset: 11 } };
  return { input, owner, entry };
}

describe('source-owner-qualified authored conditional Frame binding', () => {
  it('uses current native Frame and exact half-open source spans without selecting lexical candidates', () => {
    const { input, owner } = fixture(), snapshot = structuredClone(input);
    const result = readConditionalReferenceFrame(input, owner);
    expect(result).toBeDefined();
    if (!result) throw Error('fixture');
    const { frame, spanEvidence, bindingEvidence } = result;
    expect(frame.kind).toBe('rosetta.frame');
    expect(frame.payload.frameType).toBe(input.frameType);
    expect(frame.payload.roles).toEqual([{ roleName: 'Theme', required: true, filledBy: [input.filler.concept.cid] }]);
    expect(frame.payload.conceptCids).toEqual([input.predicate.concept.cid, input.filler.concept.cid]);
    expect(frame.payload.rid).toBeUndefined();
    expect(frame.parents).toContain(bindingEvidence.cid);
    expect(frame.parents).toContain(spanEvidence.cid);
    expect(bindingEvidence.parents).toContain(spanEvidence.cid);
    expect(JSON.parse(bindingEvidence.payload.signal)).toMatchObject({ conditional: true, frameType: input.frameType, roleName: input.roleName, predicateConceptCid: input.predicate.concept.cid, fillerConceptCid: input.filler.concept.cid, spanEvidenceCid: spanEvidence.cid });
    expect(spanEvidence.payload.sourceSpans).toEqual([
      { sourceRecordCid: input.source.record.cid, sourceManifestationCid: input.source.manifestation.cid, startOffset: 4, endOffset: 8, textHash: sha('Hold') },
      { sourceRecordCid: input.source.record.cid, sourceManifestationCid: input.source.manifestation.cid, startOffset: 9, endOffset: 15, textHash: sha('a note') },
      { sourceRecordCid: input.source.record.cid, sourceManifestationCid: input.source.manifestation.cid, startOffset: 11, endOffset: 15, textHash: sha('note') },
    ]);
    expect(verifyTileIntegrity(frame).ok && verifyTileIntegrity(spanEvidence).ok && verifyTileIntegrity(bindingEvidence).ok).toBe(true);
    expect(input).toEqual(snapshot);
    if (input.predicate.reference.oewn.status !== 'available') throw Error('fixture');
    expect(input.predicate.reference.oewn.candidates).toHaveLength(2);
    expect(readConditionalReferenceFrame(input, owner)).toEqual(result);
  });
  it('refuses detached source, wrong raw bytes, invalid range, wrong Frame or role, and duplicate source rows', () => {
    const { input, owner, entry } = fixture();
    expect(readConditionalReferenceFrame({ ...input, source: { ...input.source, rawText: 'x'+input.source.rawText } }, owner)).toBeUndefined();
    expect(readConditionalReferenceFrame({ ...input, fillerObservationRange: { startOffset: 5, endOffset: 10 } }, owner)).toBeUndefined();
    expect(readConditionalReferenceFrame({ ...input, frameType: 'fixture:other' }, owner)).toBeUndefined();
    expect(readConditionalReferenceFrame({ ...input, roleName: 'Destination' }, owner)).toBeUndefined();
    expect(readConditionalReferenceFrame(input, { ...owner, lookup: () => [entry, entry] })).toBeUndefined();
    expect(readConditionalReferenceFrame(input, { ...owner, lookup: () => [{ ...entry, predicatePackId: fixturePackId('9') }] })).toBeUndefined();
    expect(readConditionalReferenceFrame(input, { ...owner, lookup: () => [{ ...entry, roleNames: ['Theme', 'Theme'] }] })).toBeUndefined();
    expect(readConditionalReferenceFrame(input, { ...owner, lookup: () => [{ ...entry, sourcePackageCid: input.source.record.cid }] })).toBeUndefined();
    expect(readConditionalReferenceFrame(input, { ...owner, manifestations: [] })).toBeUndefined();
    expect(readConditionalReferenceFrame({ ...input, filler: input.predicate }, owner)).toBeUndefined();
  });
  it('keeps the native input/owner snapshot unaltered across a mutating registry callback', () => {
    const { input, owner, entry } = fixture();
    const before = readConditionalReferenceFrame(input, owner);
    expect(before).toBeDefined();
    const revised = {...owner, lookup: () => { input.predicate.form.payload.surface = 'wrong'; owner.record.payload.recordLocalId = 'mutated'; return [entry]; }};
    expect(readConditionalReferenceFrame(input, revised)).toEqual(before);
  });
});

it('refuses valid-CID wrong native lemma with otherwise exact external candidate ancestry', () => {
  const { input, owner } = fixture(), native = input.predicate.lexeme;
  const lexeme = createLexeme('unrelated', native.payload.pos, native.payload.language,
    native.payload.senses, native.payload.formCids, native.parents);
  const old = input.predicate.concept;
  const concept = createConcept(old.payload.label, old.payload.namespace,
    { xid: old.payload.xid, xidPack: old.payload.xidPack, parents: old.parents.map(cid => cid === native.cid ? lexeme.cid : cid) });
  expect(verifyTileIntegrity(lexeme).ok && verifyTileIntegrity(concept).ok).toBe(true);
  expect(readConditionalReferenceFrame({ ...input, predicate: { ...input.predicate, lexeme, concept } }, owner)).toBeUndefined();
});
it('distinct expressly authored conditional source roles cannot alias the binding evidence', () => {
  const { input, owner } = fixture();
  const a=readConditionalReferenceFrame(input,owner), b=readConditionalReferenceFrame({...input,roleName:'Agent'},owner);
  expect(a).toBeDefined();expect(b).toBeDefined();
  expect(a?.spanEvidence.cid).toBe(b?.spanEvidence.cid);
  expect(a?.bindingEvidence.cid).not.toBe(b?.bindingEvidence.cid);
  expect(a?.frame.cid).not.toBe(b?.frame.cid);
});
