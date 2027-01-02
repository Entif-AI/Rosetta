import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const root = new URL('../../', import.meta.url);
const source = path => new URL(path, root).href;
const schemaNormalization = source('packages/rosetta-schemas/src/lib/trace-normalization.ts');
const schemaProjection = source('packages/rosetta-schemas/src/lib/trace-projection.ts');
// Re-export only the two actual schema modules used by the existing producer.
// This bypasses the workspace's build aliases, not its implementation or Ajv.
const schemaExports = 'data:text/javascript,' + encodeURIComponent(
  'export * from ' + JSON.stringify(schemaNormalization) + ';export * from ' + JSON.stringify(schemaProjection) + ';',
);
const files = new Map(['rosetta-core', 'rosetta-tile', 'rosetta-canon', 'rosetta-cid', 'source-substrate'].map(name => [
  '@entif-ai/' + name, source('packages/' + name + '/src/lib/' + name + '.ts'),
]));
files.set('@entif-ai/rosetta-schemas', schemaExports);
registerHooks({
  resolve(specifier, context, next) {
    if (files.has(specifier)) return { url: files.get(specifier), shortCircuit: true };
    if (specifier === './trace-normalization.js' && context.parentURL === schemaProjection) {
      return { url: schemaNormalization, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { normalizeTrace } = await import(source('packages/ingress-refinery/src/lib/trace-normalizer.ts'));
const { buildTraceProjection } = await import(source('packages/projection-adapters/src/lib/trace-projection.ts'));
const { canonicalTraceJson, traceHash, parseTraceNormalization, parseTraceProjection } = await import('@entif-ai/rosetta-schemas');
const { createSourceRecordTile, createSourceManifestationTile } = await import('@entif-ai/source-substrate');
const { verifyTileIntegrity } = await import('@entif-ai/rosetta-core');
const h = value => createHash('sha256').update(value).digest('hex');
function load(name) {
  const bytes = readFileSync(new URL(name, import.meta.url));
  return { bytes, value: JSON.parse(bytes.toString('utf8')) };
}
const fixture = load('./SEMANTIC_INTERCHANGE_WITNESSES.json');
const native = load('./SEMANTIC_INTERCHANGE_WITNESS_RECEIPT.json');
assert.equal(h(fixture.bytes), native.value.sourcePacket.file_sha256['docs/spec/SEMANTIC_INTERCHANGE_WITNESSES.json']);
const key = s => s.id + '@' + s.revision;
const originals = new Map(fixture.value.sources.map(s => [key(s), s]));
const nativeCids = new Map(native.value.deterministicResult.sourceCidPairs.map(({ key, ...refs }) => [key, refs]));
const mappingFixture = new Map(fixture.value.mappings.map(m => [m.id, m]));
assert.equal(originals.size, 22);
assert.equal(nativeCids.size, originals.size);
assert.equal(mappingFixture.size, 17);
const sourcePayload = ref => {
  const s = originals.get(ref);
  return {
    ref, xid: s.xid, language: s.language, text: s.text, digest: s.sourceDigest,
    byteSpan: s.span, cids: nativeCids.get(ref),
    predecessor: fixture.value.corrections.find(c => c.current === ref)?.previous ?? null,
  };
};
const candidatePayload = m => ({
  mapping: m,
  source: { ref: m.from, ...nativeCids.get(m.from) },
  target: m.to === null ? null : { ref: m.to, ...nativeCids.get(m.to) },
  posture: 'candidate-research-observation',
});
const objects = [
  ...[...originals.keys()].map(ref => ({ id: 'source:' + ref, kind: 'research-source-evidence', content: sourcePayload(ref) })),
  ...fixture.value.mappings.map(m => ({ id: 'mapping:' + m.id, kind: 'research-correspondence-candidate', content: candidatePayload(m) })),
];
const projectionId = 'research-1911-graph';
function project(snapshotObjects) {
  // An explicit, synthetic trace snapshot, never an invented native capture.
  const raw = 'event: trace_snapshot\ndata: ' + JSON.stringify({
    type: 'trace_snapshot', run_id: 'synthetic-1911', window_id: 'candidate-inspection',
    objects: snapshotObjects, emitted_ids: snapshotObjects.map(o => o.id),
  }) + '\n\n';
  // Real native Source Substrate identity for the complete physical trace bytes.
  const record = createSourceRecordTile({
    sourceSystemId: 'synthetic-research-1911',
    recordLocalId: 'candidate-correspondence-trace',
    stableLocators: ['urn:rosetta-research:1911:synthetic:correspondence-trace'],
    recordType: 'synthetic-trace',
    publicationStatus: 'research-fixture',
    metadataBlob: { nativeWitnessReceiptSha256: h(native.bytes), fixtureSha256: h(fixture.bytes), traceSha256: h(raw) },
  });
  const artifact = createSourceManifestationTile({
    sourceRecordCid: record.cid, manifestationId: 'trace:' + h(raw), manifestationKind: 'synthetic-sse',
    mediaType: 'text/event-stream', byteHashes: { sha256: h(raw) },
    accessRequirements: ['public'], structureProfile: 'trace-snapshot-fixture',
  }, [record.cid]);
  assert(verifyTileIntegrity(record).ok && verifyTileIntegrity(artifact).ok);
  const normalized = normalizeTrace(raw, {
    sourceFixtureRef: 'research-1911', recordedAt: '2000-01-01T00:00:00.000Z',
  });
  assert.equal(normalized.sourceDigest, h(raw));
  parseTraceNormalization(normalized);
  const graph = buildTraceProjection(normalized, { projectionId, sourceArtifactCid: artifact.cid });
  parseTraceProjection(graph);
  return {
    graph, anchor: { sourceRecordCid: record.cid, sourceArtifactCid: artifact.cid, sourceDigest: h(raw) },
    normalizedDigest: normalized.normalizedDigest,
    dictionaryCount: normalized.payloadDictionary.length,
  };
}

// Independent read side: use the serialized graph's inspection surface, not
// the producer's normalized record array, object list or payload dictionary.
function inspect(graphBytes, anchor) {
  const graph = parseTraceProjection(JSON.parse(graphBytes));
  assert.equal(graph.projectionId, projectionId);
  assert.equal(graph.sourceDigest, anchor.sourceDigest, 'trace source digest');
  const nodes = new Map(graph.nodes.map(n => [n.id, n]));
  const select = label => graph.nodes.filter(n => n.label === label);
  const normalized = select('NormalizedTrace');
  const sources = select('SourceArtifact');
  assert.equal(normalized.length, 1);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].properties.cid, anchor.sourceArtifactCid, 'trace manifestation CID');
  const lineage = graph.edges.filter(e => e.type === 'DERIVED_FROM' && e.from === normalized[0].id);
  assert.equal(lineage.length, 1, 'exact trace source lineage');
  assert.equal(lineage[0].to, sources[0].id, 'trace source lineage target');
  const snapshots = select('TraceSnapshot');
  assert.equal(snapshots.length, 1);
  const contains = graph.edges.filter(e => e.type === 'CONTAINS' && e.from === snapshots[0].id);
  assert.equal(contains.length, originals.size + mappingFixture.size, 'complete declared snapshot coverage');
  const values = new Map();
  for (const e of contains) {
    const node = nodes.get(e.to);
    assert(node && node.label === 'TraceObject');
    const state = JSON.parse(e.properties.stateJson);
    assert.equal(state.objectId, node.properties.objectId, 'state object identity');
    assert.equal(state.objectKind, node.properties.objectKind, 'state object kind');
    assert(!values.has(state.objectId), 'duplicate recovered object');
    let payload;
    if (state.content.kind === 'inline') payload = state.content.value;
    else {
      assert.equal(state.content.kind, 'dictionary');
      const links = graph.edges.filter(x => x.type === 'PAYLOAD_REF' && x.from === node.id);
      assert.equal(links.length, 1, 'dictionary link cardinality');
      const data = nodes.get(links[0].to);
      assert(data && data.label === 'TracePayload');
      assert.equal('sha256:' + data.properties.sha256, state.content.payloadRef, 'dictionary reference identity');
      payload = JSON.parse(data.properties.valueJson);
      const canonical = canonicalTraceJson(payload);
      assert.equal(h(canonical), data.properties.sha256, 'dictionary payload digest');
      assert.equal(Buffer.byteLength(canonical), data.properties.byteLength, 'dictionary payload length');
    }
    values.set(state.objectId, { kind: state.objectKind, payload });
  }
  const actualSources = new Map();
  for (const [ref, original] of originals) {
    const state = values.get('source:' + ref);
    assert(state && state.kind === 'research-source-evidence', 'source evidence missing');
    const p = state.payload;
    assert.equal(p.ref, ref, 'source revision identity');
    assert.equal(p.xid, original.xid, 'source external anchor');
    assert.deepEqual(p.cids, nativeCids.get(ref), 'native source evidence identity');
    assert.equal(p.byteSpan.unit, 'utf8-byte', 'explicit source span unit');
    assert.equal(p.byteSpan.start, 0, 'source span start');
    const bytes = Buffer.from(p.text, 'utf8');
    assert.equal(p.byteSpan.endExclusive, bytes.length, 'source byte span endpoint');
    assert.equal('sha256:' + h(bytes), p.digest, 'source digest');
    assert.equal(p.digest, original.sourceDigest, 'independently retained original digest');
    assert.deepEqual(bytes, Buffer.from(original.text, 'utf8'), 'exact independently retained original bytes');
    assert.equal(p.predecessor, fixture.value.corrections.find(c => c.current === ref)?.previous ?? null, 'source correction lineage');
    actualSources.set(ref, p);
  }
  const actualMappings = new Map();
  for (const m of mappingFixture.values()) {
    const state = values.get('mapping:' + m.id);
    assert(state && state.kind === 'research-correspondence-candidate', 'candidate missing');
    const p = state.payload;
    assert.equal(p.posture, 'candidate-research-observation', 'candidate authority posture');
    assert.equal(p.mapping.from, m.from, 'candidate source identity');
    assert.equal(p.mapping.to, m.to, 'candidate target identity');
    assert.equal(p.mapping.scope, m.scope, 'candidate mapping scope');
    assert.deepEqual(p.mapping.loss, m.loss, 'candidate semantic loss');
    assert.deepEqual(p.mapping, m, 'entire candidate assertion');
    const s = actualSources.get(m.from);
    assert.deepEqual(p.source, { ref: m.from, ...s.cids }, 'candidate source CID binding');
    assert.equal(p.mapping.fromDigest, s.digest, 'candidate source digest binding');
    if (m.to === null) {
      assert.equal(p.target, null, 'unavailable candidate target');
      assert.equal(p.mapping.toDigest, null, 'unavailable target digest');
    } else {
      const t = actualSources.get(m.to);
      assert.deepEqual(p.target, { ref: m.to, ...t.cids }, 'candidate target CID binding');
      assert.equal(p.mapping.toDigest, t.digest, 'candidate target digest binding');
    }
    actualMappings.set(m.id, p);
  }
  assert.equal(actualSources.get('ambiguous@2').predecessor, 'ambiguous@1');
  assert.notEqual(actualSources.get('ambiguous@2').cids.observation, actualSources.get('ambiguous@1').cids.observation);
  return {
    sourceCount: actualSources.size,
    candidateCount: actualMappings.size,
    exactRecoveredDigest: h(canonicalTraceJson({ sources: [...actualSources.values()], candidates: [...actualMappings.values()] })),
  };
}
const encode = graph => JSON.stringify(graph);
const valid = project(objects);
const recovery = inspect(encode(valid.graph), valid.anchor);
assert.equal(recovery.sourceCount, 22);
assert.equal(recovery.candidateCount, 17);
assert(valid.dictionaryCount > 0);
assert.deepEqual(project(objects), valid, 'native normalized and projected result reproducibility');
const checks = ['actual trace.normalization.v1 and trace.projection.v1 accepted the physical snapshot', 'independent graph readback recovered 22 exact source byte/identity records and all 17 candidate assertions', 'native projection deterministic for exact physical input'];
const attack = (name, change, error) => {
  const inputs = structuredClone(objects);
  change(inputs);
  const fresh = project(inputs); // new source identity, normalized and closed graph are legitimate
  assert.throws(() => inspect(encode(fresh.graph), fresh.anchor), error);
  checks.push(name);
};
attack('valid rehashed trace rejected when a Japanese UTF-8 span uses JS code units', x => {
  const p = x.find(o => o.id === 'source:ja-add@1').content;
  p.byteSpan.endExclusive = p.text.length;
}, /source byte span endpoint/);
attack('valid rehashed trace rejected when same-proposition source is substituted', x => {
  const p = x.find(o => o.id === 'mapping:M1').content;
  p.mapping.from = 'ja-add@1';p.mapping.fromDigest = originals.get('ja-add@1').sourceDigest;
  p.source = { ref: 'ja-add@1', ...nativeCids.get('ja-add@1') };
}, /candidate source identity/);
attack('valid rehashed trace rejected when source evidence carries an unrelated canonical Observation CID', x => {
  x.find(o => o.id === 'source:ambiguous@1').content.cids.observation = nativeCids.get('ambiguous@2').observation;
}, /native source evidence identity/);
attack('valid rehashed trace rejected when partial mapping loses its declared loss', x => {
  x.find(o => o.id === 'mapping:M5').content.mapping.loss = [];
}, /candidate semantic loss/);
attack('valid rehashed trace rejected when unavailable candidate gets an invented target', x => {
  x.find(o => o.id === 'mapping:M16').content.target = { ref: 'ja-add@1', ...nativeCids.get('ja-add@1') };
}, /unavailable candidate target/);
attack('valid rehashed trace rejected when candidate becomes an asserted authority', x => {
  x.find(o => o.id === 'mapping:M10').content.posture = 'adopted';
}, /candidate authority posture/);
attack('valid rehashed trace rejected when correction lineage is replaced', x => {
  x.find(o => o.id === 'source:ambiguous@2').content.predecessor = 'en-add@1';
}, /source correction lineage/);
function rehash(graph) {
  const { closureDigest, ...body } = graph;
  return { ...body, closureDigest: traceHash(canonicalTraceJson(body)) };
}
const stale = structuredClone(valid.graph);
stale.nodes[0].properties.cid = 'stale';
assert.throws(() => parseTraceProjection(stale), /closure digest/);
checks.push('native parser rejects stale graph closure');
const severed = structuredClone(valid.graph);
severed.edges = severed.edges.filter(e => e.type !== 'DERIVED_FROM');
const severedClosed = rehash(severed);
parseTraceProjection(severedClosed);
assert.throws(() => inspect(encode(severedClosed), valid.anchor), /exact trace source lineage/);
checks.push('independent reader rejects rehashed graph with severed native source lineage');
const changedPayload = structuredClone(valid.graph);
const data = changedPayload.nodes.find(n => n.label === 'TracePayload');
assert(data);
data.properties.valueJson = '"tampered"';
const changedClosed = rehash(changedPayload);
parseTraceProjection(changedClosed);
assert.throws(() => inspect(encode(changedClosed), valid.anchor), /dictionary payload digest/);
checks.push('independent reader rejects rehashed graph with corrupted dictionary payload');
const omitted = structuredClone(valid.graph);
const firstContains = omitted.edges.find(e => e.type === 'CONTAINS');
omitted.edges = omitted.edges.filter(e => e !== firstContains);
const omittedClosed = rehash(omitted);
parseTraceProjection(omittedClosed);
assert.throws(() => inspect(encode(omittedClosed), valid.anchor), /complete declared snapshot coverage/);
checks.push('independent reader rejects structurally valid graph with incomplete source/candidate coverage');

console.log(JSON.stringify({
  profile: { normalization: 'trace.normalization.v1', projection: 'trace.projection.v1' },
  anchor: valid.anchor,
  normalizedDigest: valid.normalizedDigest,
  closureDigest: valid.graph.closureDigest,
  payloadDictionaryEntries: valid.dictionaryCount,
  graphNodes: valid.graph.nodes.length,
  graphEdges: valid.graph.edges.length,
  readback: recovery,
  checks,
  ...(process.argv.includes('--emit-graph') ? { graph: valid.graph } : {}),
  boundary: 'Executed native normalizer and graph projection with independent bounded JSON graph reader against the earlier native source/checker receipt; no live graph database, independent vendor implementation or adopted semantic correspondence Profile.',
}, null, 2));
