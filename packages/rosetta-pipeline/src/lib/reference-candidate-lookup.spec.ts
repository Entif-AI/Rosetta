import { describe, expect, it } from 'vitest';
import { createFormToken, createObservation } from '@entif-ai/rosetta-core';
import { PipelineContext } from './pipeline-context.js';
import { runFormLayer } from './form-layer.js';
import {
  readEnglishFormReferenceCandidates,
  readEnglishFormPackReferenceCandidates,
  type EnglishFormReferenceOwners,
  type OewnLexicalReferenceCandidate,
  type BilqisSkosReferenceCandidate,
} from './reference-candidate-lookup.js';

// Synthetic owner input only. Actual local owner-exported corpus qualification
// is separate and no donor text, source artifact or learner data is embedded.
const oewnSource = {
  releaseTag: 'fixture',
  sourceCommit: 'a'.repeat(40),
  archiveSha256: 'b'.repeat(64),
};
const skosSource = {
  atlasBundleId: 'c'.repeat(64),
  semanticReleaseSha256: 'd'.repeat(64),
  sourceBundleId: 'e'.repeat(64),
  canonicalRdfSha256: 'f'.repeat(64),
  coverageSha256: '1'.repeat(64),
};
const lemma = 'fixture';
function lexical(key: string): OewnLexicalReferenceCandidate {
  const synsetKey = 'ns-' + key;
  return {
    source: oewnSource,
    lemma,
    sourcePos: 'n',
    senseKey: key,
    synsetKey,
    entryRecord: {
      memberPath: 'entries.json',
      memberSha256: '2'.repeat(64),
      recordKey: lemma,
      recordSha256: '3'.repeat(64),
    },
    synsetRecord: {
      memberPath: 'synsets.json',
      memberSha256: '4'.repeat(64),
      recordKey: synsetKey,
      recordSha256: '5'.repeat(64),
    },
  };
}
function concept(key: string): BilqisSkosReferenceCandidate {
  return {
    source: skosSource,
    conceptIri: 'https://example.invalid/fixture/' + key,
    schemeIris: ['https://example.invalid/fixture/scheme'],
    matchedLabel: 'FIXTURE',
    language: 'en',
    labelRole: 'pref',
    recordSha256: '6'.repeat(64),
    sourceRows: [{ domain: 'fixture', table: 'table', key }],
    sourceLoci: ['fixture locus'],
  };
}
function sourceForm() {
  const observation = createObservation('synthetic', 'é FIXTURE?');
  const form = runFormLayer(new PipelineContext(observation)).forms.find(
    (item) => (item.payload as { surface?: string }).surface === 'FIXTURE'
  )!;
  return { observation, form };
}
describe('local English Form external-reference candidates', () => {
  it('keeps distinct actual-source-family candidates, exact UTF8 range and source query casing', () => {
    const { observation, form } = sourceForm();
    const calls: string[] = [];
    const owners: EnglishFormReferenceOwners = {
      oewn: {
        source: oewnSource,
        lookup: (value) => {
          calls.push('lexical:' + value);
          return [lexical('b'), lexical('a')];
        },
      },
      bilqisSkos: {
        source: skosSource,
        lookup: (value, language) => {
          calls.push('scheme:' + value + ':' + language);
          return [concept('z')];
        },
      },
    };
    const result = readEnglishFormReferenceCandidates(
      observation,
      form,
      owners
    )!;
    expect(calls).toEqual(['lexical:fixture', 'scheme:FIXTURE:en']);
    expect(result.formCid).toBe(form.cid);
    expect(result.observationCid).toBe(observation.cid);
    expect(result.sourceRange).toEqual({ offset: 3, length: 7 });
    expect(result.oewn.status).toBe('available');
    expect(result.bilqisSkos.status).toBe('available');
    if (
      result.oewn.status !== 'available' ||
      result.bilqisSkos.status !== 'available'
    )
      throw new Error('unavailable');
    expect(result.oewn.candidates.map((item) => item.senseKey)).toEqual([
      'a',
      'b',
    ]);
    expect(result.bilqisSkos.candidates.map((item) => item.conceptIri)).toEqual(
      ['https://example.invalid/fixture/z']
    );
    expect(result.oewn.candidates.every((item) => !('weight' in item))).toBe(
      true
    );
    expect(
      result.bilqisSkos.candidates.every((item) => !('senseKey' in item))
    ).toBe(true);
    expect(result).not.toHaveProperty('selected');
  });

  it('refuses an integrity-valid mismatched source Form before either external lookup', () => {
    const { observation } = sourceForm();
    const wrong = createFormToken('FIXTURE', 2, 7, 'word', observation.cid);
    const owners: EnglishFormReferenceOwners = {
      oewn: {
        source: oewnSource,
        lookup: () => {
          throw new Error('must not query');
        },
      },
      bilqisSkos: {
        source: skosSource,
        lookup: () => {
          throw new Error('must not query');
        },
      },
    };
    expect(
      readEnglishFormReferenceCandidates(observation, wrong, owners)
    ).toBeUndefined();
  });

  it('keeps source unavailable separate from a verified empty lookup', () => {
    const { observation, form } = sourceForm();
    const result = readEnglishFormReferenceCandidates(observation, form, {
      oewn: { source: oewnSource, lookup: () => undefined },
      bilqisSkos: { source: skosSource, lookup: () => [] },
    })!;
    expect(result.oewn).toEqual({ status: 'unavailable' });
    expect(result.bilqisSkos).toEqual({
      status: 'available',
      source: skosSource,
      candidates: [],
    });
  });

  it.each(['release', 'join', 'duplicate', 'sparse'] as const)(
    'refuses malformed OEWN %s without dropping valid independent SKOS evidence',
    (defect) => {
      const { observation, form } = sourceForm();
      const item = lexical('a');
      if (defect === 'release')
        item.source = { ...oewnSource, releaseTag: 'other' };
      if (defect === 'join') item.synsetRecord.recordKey = 'wrong';
      const result = readEnglishFormReferenceCandidates(observation, form, {
        oewn: {
          source: oewnSource,
          lookup: () =>
            defect === 'sparse'
              ? new Array<OewnLexicalReferenceCandidate>(1)
              : defect === 'duplicate'
              ? [item, item]
              : [item],
        },
        bilqisSkos: { source: skosSource, lookup: () => [concept('a')] },
      })!;
      expect(result.oewn).toEqual({ status: 'unavailable' });
      expect(result.bilqisSkos.status).toBe('available');
    }
  );

  it.each([
    'release',
    'label',
    'scheme',
    'locus',
    'sparse-scheme',
    'sparse-row',
    'sparse-locus',
    'sparse-candidate',
  ] as const)(
    'refuses malformed SKOS %s without choosing a lexical sense',
    (defect) => {
      const { observation, form } = sourceForm();
      const item = concept('a');
      if (defect === 'release')
        item.source = { ...skosSource, atlasBundleId: '0'.repeat(64) };
      if (defect === 'label') item.matchedLabel = 'fixture';
      if (defect === 'scheme') item.schemeIris = [];
      if (defect === 'locus') item.sourceLoci = [];
      if (defect === 'sparse-scheme') item.schemeIris = new Array<string>(1);
      if (defect === 'sparse-row')
        item.sourceRows = new Array<
          BilqisSkosReferenceCandidate['sourceRows'][number]
        >(1);
      if (defect === 'sparse-locus') item.sourceLoci = new Array<string>(1);
      const result = readEnglishFormReferenceCandidates(observation, form, {
        oewn: {
          source: oewnSource,
          lookup: () => [lexical('a'), lexical('b')],
        },
        bilqisSkos: {
          source: skosSource,
          lookup: () =>
            defect === 'sparse-candidate'
              ? new Array<BilqisSkosReferenceCandidate>(1)
              : [item],
        },
      })!;
      expect(result.bilqisSkos).toEqual({ status: 'unavailable' });
      expect(result.oewn.status).toBe('available');
      if (result.oewn.status === 'available')
        expect(result.oewn.candidates).toHaveLength(2);
    }
  );

  it('captures exact Form surface and independent source pins before any owner read', () => {
    const { observation, form } = sourceForm();
    const pin = { ...skosSource };
    const expected = concept('a');
    const owners: EnglishFormReferenceOwners = {
      oewn: {
        source: oewnSource,
        lookup: () => {
          (form.payload as { surface: string }).surface = 'changed';
          pin.atlasBundleId = '0'.repeat(64);
          return [lexical('a')];
        },
      },
      bilqisSkos: {
        source: pin,
        lookup: (value) => {
          expect(value).toBe('FIXTURE');
          return [expected];
        },
      },
    };
    const result = readEnglishFormReferenceCandidates(
      observation,
      form,
      owners
    )!;
    expect(result.bilqisSkos.status).toBe('available');
    if (result.bilqisSkos.status === 'available')
      expect(result.bilqisSkos.source).toEqual(skosSource);
    expect(result.sourceRange).toEqual({ offset: 3, length: 7 });
  });

  it('detaches source records, so request-time source or return mutation cannot rewrite the other representation', () => {
    const { observation, form } = sourceForm();
    const l = lexical('a');
    const c = concept('a');
    const result = readEnglishFormReferenceCandidates(observation, form, {
      oewn: { source: oewnSource, lookup: () => [l] },
      bilqisSkos: { source: skosSource, lookup: () => [c] },
    })!;
    if (
      result.oewn.status !== 'available' ||
      result.bilqisSkos.status !== 'available'
    )
      throw new Error('unavailable');
    l.entryRecord.recordKey = 'changed';
    (c.sourceRows[0] as { key: string }).key = 'changed';
    expect(result.oewn.candidates[0].entryRecord.recordKey).toBe(lemma);
    expect(result.bilqisSkos.candidates[0].sourceRows[0].key).toBe('a');
  });
});

describe('local source-reference Pack context qualification', () => {
  const cid = (letter: string) => 'cidv1-sha256-' + letter.repeat(64);
  const packContexts = () => ({
    oewn: {
      pack_id: cid('1'),
      doc_id: 'PACK-FIXTURE-A',
      namespace: 'fixture-a',
      version: '0.0.1',
      sourceRecordCid: cid('2'),
      sourcePackageCid: cid('3'),
      source: oewnSource,
    },
    bilqisSkos: {
      pack_id: cid('4'),
      doc_id: 'PACK-FIXTURE-B',
      namespace: 'fixture-b',
      version: '0.0.1',
      sourceRecordCid: cid('5'),
      sourcePackageCid: cid('6'),
      source: skosSource,
    },
  });
  const packOwners = (): EnglishFormReferenceOwners => ({
    oewn: { source: oewnSource, lookup: () => [lexical('a')] },
    bilqisSkos: { source: skosSource, lookup: () => [concept('z')] },
  });
  it('retains exact distinct existing Pack and native source evidence identity, without sense selection', () => {
    const { observation, form } = sourceForm(),
      contexts = packContexts();
    const result = readEnglishFormPackReferenceCandidates(
      observation,
      form,
      packOwners(),
      contexts
    )!;
    expect(result.oewn).toMatchObject({
      status: 'available',
      context: contexts.oewn,
      candidates: [{ senseKey: 'a' }],
    });
    expect(result.bilqisSkos).toMatchObject({
      status: 'available',
      context: contexts.bilqisSkos,
      candidates: [{ conceptIri: concept('z').conceptIri }],
    });
    expect(result).not.toHaveProperty('selected');
  });
  it('refuses stale pack source pins and ambiguous duplicate Pack identity separately from lookup availability', () => {
    const { observation, form } = sourceForm(),
      contexts = packContexts();
    const wrong = {
      ...contexts,
      oewn: {
        ...contexts.oewn,
        source: { ...oewnSource, releaseTag: 'wrong' },
      },
    };
    const stale = readEnglishFormPackReferenceCandidates(
      observation,
      form,
      packOwners(),
      wrong
    )!;
    expect(stale.oewn).toEqual({ status: 'unavailable' });
    expect(stale.bilqisSkos.status).toBe('available');
    const duplicate = {
      ...contexts,
      bilqisSkos: { ...contexts.bilqisSkos, pack_id: contexts.oewn.pack_id },
    };
    const crossRole = {
      ...contexts,
      bilqisSkos: {
        ...contexts.bilqisSkos,
        sourceRecordCid: contexts.oewn.pack_id,
      },
    };
    expect(
      readEnglishFormPackReferenceCandidates(
        observation,
        form,
        packOwners(),
        crossRole
      )
    ).toMatchObject({
      oewn: { status: 'unavailable' },
      bilqisSkos: { status: 'unavailable' },
    });

    expect(
      readEnglishFormPackReferenceCandidates(
        observation,
        form,
        packOwners(),
        duplicate
      )
    ).toMatchObject({
      oewn: { status: 'unavailable' },
      bilqisSkos: { status: 'unavailable' },
    });
  });
  it('refuses aliasing native evidence CID and Pack ID, and pins actual empty results', () => {
    const { observation, form } = sourceForm(),
      contexts = packContexts();
    const wrong = {
      ...contexts,
      oewn: { ...contexts.oewn, sourcePackageCid: contexts.oewn.pack_id },
    };
    expect(
      readEnglishFormPackReferenceCandidates(
        observation,
        form,
        packOwners(),
        wrong
      )?.oewn
    ).toEqual({ status: 'unavailable' });
    const empty = packOwners();
    empty.bilqisSkos.lookup = () => [];
    expect(
      readEnglishFormPackReferenceCandidates(observation, form, empty, contexts)
        ?.bilqisSkos
    ).toEqual({
      status: 'available',
      context: contexts.bilqisSkos,
      candidates: [],
    });
  });
  it('snapshots the second context before first owner callback can change it', () => {
    const { observation, form } = sourceForm(),
      contexts = packContexts(),
      owners = packOwners();
    owners.oewn.lookup = () => {
      contexts.bilqisSkos.pack_id = cid('7');
      return [lexical('a')];
    };
    expect(
      readEnglishFormPackReferenceCandidates(
        observation,
        form,
        owners,
        contexts
      )?.bilqisSkos
    ).toMatchObject({ status: 'available', context: { pack_id: cid('4') } });
  });
});
