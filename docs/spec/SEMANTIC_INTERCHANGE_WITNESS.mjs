import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Resolve the five public package names to their checked-in TypeScript sources.
// Node 24 strips erasable TypeScript types; a package installation is not required.
const packages = new Map(['rosetta-core', 'rosetta-tile', 'rosetta-canon', 'rosetta-cid', 'source-substrate'].map(name => [
  '@entif-ai/' + name,
  new URL('../../packages/' + name + '/src/lib/' + name + '.ts', import.meta.url).href,
]));
registerHooks({
  resolve(specifier, context, next) {
    return packages.has(specifier)
      ? { url: packages.get(specifier), shortCircuit: true }
      : next(specifier, context);
  },
});
const { createSourceObservation, verifyTileIntegrity, createConcept, createFrame, createRun, createAction, createToolCall, createObservation, createEvaluation } =
  await import('@entif-ai/rosetta-core');
const { createSourceSystemProfileTile, createSourceRecordTile, createSourceManifestationTile, createCorrectionEventTile } =
  await import('@entif-ai/source-substrate');

const fixture = JSON.parse(readFileSync(new URL('./SEMANTIC_INTERCHANGE_WITNESSES.json', import.meta.url), 'utf8'));
const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');
const key = s => s.id + '@' + s.revision;
const results = [];
const check = (name, fn) => { fn(); results.push(name); };
const system = createSourceSystemProfileTile({
  sourceSystemId: 'synthetic-research-1911',
  canonicalName: 'Issue 1911 synthetic witness fixture',
  sourceRoles: ['synthetic-fixture'],
  capabilityFacets: ['text'],
  curationPosture: 'fixture',
  reviewPosture: 'research-proposal',
  preservationPosture: 'fixture-revision',
  rightsPosture: 'public-research',
  evidenceRefs: [],
});
const entries = new Map();
for (const source of fixture.sources) {
  const prior = entries.get(source.id + '@' + (source.revision - 1));
  const sha256 = digest(source.text);
  assert.equal(source.sourceDigest, 'sha256:' + sha256);
  assert.deepEqual(source.span, { unit: 'utf8-byte', start: 0, endExclusive: Buffer.byteLength(source.text, 'utf8') });
  const locator = source.xid;
  const record = createSourceRecordTile({
    sourceSystemId: system.payload.sourceSystemId,
    recordLocalId: source.id,
    stableLocators: [locator],
    recordType: 'synthetic-excerpt',
    publicationStatus: 'research-fixture',
    claimedVersion: 'fixture-r' + source.revision,
    metadataBlob: { sourceDigest: source.sourceDigest, language: source.language, ...(source.sourceAuthority ? { excerptAuthority: source.sourceAuthority } : {}) },
    ...(prior ? { lineageRefs: [prior.record.cid] } : {}),
  }, [system.cid, ...(prior ? [prior.record.cid] : [])]);
  const manifestation = createSourceManifestationTile({
    sourceRecordCid: record.cid,
    manifestationId: key(source),
    manifestationKind: 'synthetic-fixture-text',
    mediaType: 'text/plain',
    byteHashes: { sha256 },
    accessRequirements: ['public'],
    structureProfile: 'synthetic-utf8-text',
  }, [record.cid]);
  // This witness explicitly converts a UTF-8 byte span into the JS string-index
  // convention observed in the inspected ingress-refinery path. That convention
  // is a fixture assumption, not a newly introduced protocol-wide offset unit.
  const span = {
    sourceRecordCid: record.cid,
    sourceManifestationCid: manifestation.cid,
    startOffset: 0,
    endOffset: source.text.length,
    textHash: sha256,
  };
  const observation = createSourceObservation('synthetic-research-1911', source.text, [span]);
  assert(!entries.has(key(source)));
  entries.set(key(source), { source, record, manifestation, observation });
}
const byObservation = new Map([...entries.values()].map(entry => [entry.observation.cid, entry]));
assert.equal(byObservation.size, entries.size);
function recover(entry, obs = entry.observation) {
  assert(verifyTileIntegrity(obs).ok, 'observation integrity');
  assert(verifyTileIntegrity(entry.record).ok, 'record integrity');
  assert(verifyTileIntegrity(entry.manifestation).ok, 'manifestation integrity');
  const [span] = obs.payload.sourceSpans;
  assert.equal(obs.payload.sourceSpans.length, 1);
  assert.equal(span.sourceRecordCid, entry.record.cid, 'record binding');
  assert.equal(span.sourceManifestationCid, entry.manifestation.cid, 'manifestation binding');
  assert.equal(entry.manifestation.payload.sourceRecordCid, entry.record.cid);
  assert(obs.parents.includes(entry.record.cid) && obs.parents.includes(entry.manifestation.cid));
  assert(entry.manifestation.parents.includes(entry.record.cid));
  const text = obs.payload.signal;
  assert.equal(span.startOffset, 0);
  assert.equal(span.endOffset, text.length, 'explicit whole-text JS string-index interpretation');
  const slice = text.slice(span.startOffset, span.endOffset);
  assert.equal(digest(slice), span.textHash, 'span text digest');
  assert.equal(span.textHash, entry.manifestation.payload.byteHashes.sha256, 'manifestation bytes digest');
  assert.equal('sha256:' + digest(slice), entry.source.sourceDigest, 'fixture source-byte digest');
  assert.deepEqual(Buffer.from(slice, 'utf8'), Buffer.from(entry.source.text, 'utf8'));
  return slice;
}
check('all source record/manifestation/Observation tiles close over exact bytes', () => {
  assert(verifyTileIntegrity(system).ok);
  for (const e of entries.values()) assert.equal(recover(e), e.source.text);
});
const views = fixture.mappings.map(m => {
  const s = entries.get(m.from);
  const t = m.to === null ? null : entries.get(m.to);
  assert(s && (m.to === null || t));
  // Research inspection object only: not a registered mapping Tile/Profile.
  return { ...m, sourceObservationCid: s.observation.cid, targetObservationCid: t?.observation.cid ?? null };
});
function validateView(view, expected) {
  // Replaying this fixed fixture requires exact preservation of its approved
  // candidate assertions (scope and losses are fixture claims, not ontology).
  assert.deepEqual(view, expected, 'candidate mapping contract changed');
  const s = byObservation.get(view.sourceObservationCid);
  assert(s && key(s.source) === view.from);
  assert.equal(view.fromDigest, 'sha256:' + digest(recover(s)));
  if (view.targetObservationCid === null) {
    assert.equal(view.kind, 'unavailable-mapping');
    assert.equal(view.to, null);
    assert.equal(view.toDigest, null);
  } else {
    const t = byObservation.get(view.targetObservationCid);
    assert(t && key(t.source) === view.to);
    assert.equal(view.toDigest, 'sha256:' + digest(recover(t)));
  }
}
check('all candidate mapping views retain exact named endpoint and loss fields', () => {
  for (const v of views) validateView(v, v);
  assert.equal(views.length, 17);
});
const mapping = id => views.find(v => v.id === id);
const entry = id => entries.get(id);
const raw = entry('attempt-original@1');
const ja = entry('ja-add@1');
check('same scoped proposition is not interchangeable source identity', () => {
  assert.notEqual(entry('en-add@1').observation.cid, ja.observation.cid);
  assert.throws(() => validateView({ ...mapping('M1'), sourceObservationCid: ja.observation.cid }, mapping('M1')));
});
check('identical source bytes from separate occurrences retain distinct native identity', () => {
  const e = entry('en-add@1');
  const distinct = createSourceRecordTile({ ...e.record.payload, recordLocalId: 'en-add-second-occurrence' }, [system.cid]);
  const manifest = createSourceManifestationTile({ ...e.manifestation.payload, sourceRecordCid: distinct.cid, manifestationId: 'second-occurrence@1' }, [distinct.cid]);
  assert.equal(manifest.payload.byteHashes.sha256, e.manifestation.payload.byteHashes.sha256);
  const candidate = createSourceObservation('synthetic-research-1911', e.source.text, [{
    ...e.observation.payload.sourceSpans[0], sourceRecordCid: distinct.cid, sourceManifestationCid: manifest.cid,
  }]);
  assert.notEqual(candidate.cid, e.observation.cid);
  assert(verifyTileIntegrity(candidate).ok);
  assert.throws(() => recover(e, candidate), /record binding/);
});
check('stale attempted-expression payload fails actual Core integrity', () => {
  const stale = structuredClone(raw.observation);
  stale.payload.signal = '1 + red';
  assert.equal(verifyTileIntegrity(stale).ok, false);
  assert.throws(() => recover(raw, stale));
});
check('rehashed observation with mismatched source still fails bounded witness admission', () => {
  const mismatched = createSourceObservation('synthetic-research-1911', '1 + gold', raw.observation.payload.sourceSpans);
  assert.equal(mismatched.payload.signal.length, raw.observation.payload.signal.length);
  assert(verifyTileIntegrity(mismatched).ok);
  assert.throws(() => recover(raw, mismatched), /span text digest/);
});
check('UTF-8 byte offsets are not silently accepted as JS string indices', () => {
  assert.notEqual(ja.source.span.endExclusive, ja.source.text.length);
  const wrong = structuredClone(ja.observation.payload.sourceSpans[0]);
  wrong.endOffset = ja.source.span.endExclusive;
  const newObs = createSourceObservation('synthetic-research-1911', ja.source.text, [wrong]);
  assert(verifyTileIntegrity(newObs).ok);
  assert.throws(() => recover(ja, newObs), /explicit whole-text JS string-index interpretation/);
});
check('mapping scope/loss and unavailable target cannot disappear', () => {
  assert.throws(() => validateView({ ...mapping('M5'), loss: [] }, mapping('M5')));
  assert.throws(() => validateView({ ...mapping('M5'), scope: '' }, mapping('M5')));
  assert.throws(() => validateView({ ...mapping('M16'), targetObservationCid: ja.observation.cid, to: key(ja.source) }, mapping('M16')));
});
check('unexecuted checker cannot become observed verdict', () => {
  function admitAttempt(a) {
    assert.deepEqual(a.observed, { executed: false, exit: null, stdout: null, stderr: null, outputDigest: null });
  }
  admitAttempt(fixture.attempt);
  assert.throws(() => admitAttempt({ ...fixture.attempt, observed: { ...fixture.attempt.observed, executed: true, exit: 1 } }));
});
const old = entry('ambiguous@1');
const fresh = entry('ambiguous@2');
const glyph = createConcept('depicted numeral mark', 'research.synthetic.1911', { parents: [old.observation.cid] });
const indexed = createConcept('object indexed as one', 'research.synthetic.1911', { parents: [old.observation.cid] });
const blue = createConcept('blue color', 'research.synthetic.1911', { parents: [old.observation.cid] });
const colorFrame = target => createFrame('proposed color attribution', [
  { roleName: 'depicted or indexed target', required: true, filledBy: [target.cid] },
  { roleName: 'color', required: true, filledBy: [blue.cid] },
], [target.cid, blue.cid], { parents: [old.observation.cid] });
const alternatives = [colorFrame(glyph), colorFrame(indexed)];
const clarification = createCorrectionEventTile({
  subjectCid: old.observation.cid,
  eventKind: 'correction',
  recordedAt: '2026-12-30T00:00:00.000Z',
  summary: 'Synthetic source revision chooses depicted numeral glyph.',
}, [old.observation.cid, fresh.observation.cid]);
const resolvedFrame = createFrame('clarified glyph color attribution', alternatives[0].payload.roles,
  alternatives[0].payload.conceptCids, { parents: [alternatives[0].cid, alternatives[1].cid, fresh.observation.cid, clarification.cid] });
check('competing frames and attributed correction survive without overwriting history', () => {
  assert.notEqual(alternatives[0].cid, alternatives[1].cid);
  for (const tile of [...alternatives, clarification, resolvedFrame]) assert(verifyTileIntegrity(tile).ok);
  assert(fresh.record.payload.lineageRefs.includes(old.record.cid));
  assert(clarification.parents.includes(old.observation.cid) && clarification.parents.includes(fresh.observation.cid));
  assert(resolvedFrame.parents.includes(alternatives[0].cid) && resolvedFrame.parents.includes(alternatives[1].cid));
  assert.throws(() => recover(old, fresh.observation));
  assert.equal(recover(old), old.source.text);
  assert.equal(recover(fresh), fresh.source.text);
});
check('native invalid expression round-trips without performing its type judgment', () => {
  assert.equal(recover(raw), '1 + blue');
  assert.equal(recover(entry('attempt-lean@1')), fixture.sources.find(s => key(s) === 'attempt-lean@1').text);
  assert.equal(mapping('M10').kind, 'contextual-interpretation');
});
const checkerReceipt = JSON.parse(readFileSync(new URL('./SEMANTIC_INTERCHANGE_CHECKER_RECEIPT.json', import.meta.url), 'utf8'));
const checkerRun = createRun('Reconstruct observed Lean checks: ' + checkerReceipt.executionId, ['research', 'recorded-tool-outcome']);
const checkerTrace = [];
check('actual checker receipt reconstructs separate canonical ToolCall, Observation and witness Evaluation', () => {
  assert.equal(checkerReceipt.checker.versionExit, 0);
  assert.match(checkerReceipt.checker.versionStdout, /Lean \(version 4\.37\.1, aarch64-unknown-linux-gnu/);
  assert(verifyTileIntegrity(checkerRun).ok);
  assert.equal(checkerReceipt.cases.length, 5);
  for (const native of checkerReceipt.cases) {
    const e = entry(native.sourceRef);
    assert(e && native.observed === true);
    assert.equal(digest(recover(e)), native.inputSha256);
    assert.equal(digest(native.stdout), native.stdoutSha256);
    assert.equal(digest(native.stderr), native.stderrSha256);
    const expected = native.id === 'attempt-lean' ? 1 : 0;
    assert.equal(native.exit, expected);
    if (expected) assert.match(native.stdout + native.stderr, /HAdd Nat Colour/);
    const action = createAction(checkerRun.cid, 'record checker result for ' + native.sourceRef);
    const call = createToolCall('lean.v4.37.1', {
      executionReceipt: checkerReceipt.executionId,
      args: native.command,
      version: checkerReceipt.checker.versionStdout,
      inputSha256: native.inputSha256,
      artifactSha256: checkerReceipt.checker.artifactSha256,
    }, [action.cid, e.observation.cid]);
    const outcome = createObservation('recorded-lean-checker-output', JSON.stringify({
      exit: native.exit, stdout: native.stdout, stderr: native.stderr,
    }), [call.cid, e.observation.cid]);
    const assessment = createEvaluation('Observed checker outcome matches fixture expectation for ' + native.sourceRef, 'pass', [outcome.cid, call.cid]);
    for (const tile of [action, call, outcome, assessment]) assert(verifyTileIntegrity(tile).ok);
    assert(action.parents.includes(checkerRun.cid));
    assert(call.parents.includes(e.observation.cid));
    assert(outcome.parents.includes(call.cid) && assessment.parents.includes(outcome.cid));
    assert.equal(JSON.parse(outcome.payload.signal).exit, expected);
    // The Evaluation pass means the predicted outcome was observed, not that
    // the attempted ill-typed term checked successfully.
    checkerTrace.push({ source: native.sourceRef, exit: native.exit, action: action.cid, toolCall: call.cid, observation: outcome.cid, evaluation: assessment.cid });
  }
});

console.log(JSON.stringify({
  sourceEntries: entries.size,
  actualSourceTiles: 1 + entries.size * 3,
  candidateMappingViews: views.length,
  sourceCidPairs: [...entries.values()].map(e => ({ key: key(e.source), record: e.record.cid, manifestation: e.manifestation.cid, observation: e.observation.cid })),
  clarification: { alternatives: alternatives.map(t => t.cid), correction: clarification.cid, resolvedFrame: resolvedFrame.cid },
  checkerTrace: { run: checkerRun.cid, cases: checkerTrace, posture: 'canonical reconstruction of actual captured checker receipt' },
  passed: results,
  boundary: 'Exact source constructors and local fixed-fixture assertions only; recorded native Lean outcome reconstructed from exact receipt; no admitted mapping Profile, full schema conformance or independent adapter.',
}, null, 2));
