import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { inspectCandidateResult } from './EXTSEM_CANDIDATE_RESULT.proposal.mjs';
const root = new URL('../../', import.meta.url);
const aliases = new Map(['rosetta-core','rosetta-canon','rosetta-cid','source-substrate'].map(name => [
  '@entif-ai/' + name, new URL('packages/' + name + '/src/lib/' + name + '.ts', root).href,
]));
registerHooks({ resolve(specifier, context, next) {
  return aliases.has(specifier) ? { url: aliases.get(specifier), shortCircuit: true } : next(specifier, context);
} });
const { createSourceRecordTile, createSourceManifestationTile, createSourcePackageTile } = await import('@entif-ai/source-substrate');
const { createSourceObservation, createObservation, verifyTileIntegrity } = await import('@entif-ai/rosetta-core');
const sha = value => createHash('sha256').update(value, 'utf8').digest('hex');
const entries = new Map();
function source(id, text, role) {
  const record = createSourceRecordTile({
    sourceSystemId: 'synthetic-extsem-1778', recordLocalId: id,
    stableLocators: ['urn:rosetta-research:1778:' + id], recordType: 'synthetic-excerpt',
    publicationStatus: 'research-fixture', metadataBlob: { textSha256: sha(text) },
  });
  const manifestation = createSourceManifestationTile({
    sourceRecordCid: record.cid, manifestationId: id + '@1', manifestationKind: 'fixture-text',
    mediaType: 'text/plain', byteHashes: { sha256: sha(text) }, accessRequirements: ['public'], structureProfile: 'fixture-text',
  }, [record.cid]);
  const span = { sourceRecordCid: record.cid, sourceManifestationCid: manifestation.cid, startOffset: 0, endOffset: text.length, textHash: sha(text) };
  const observation = createSourceObservation('synthetic-extsem-1778', text, [span]);
  const item = { text, record, manifestation, observation, role };
  entries.set(id, item);return item;
}
const en = source('en', 'In the natural numbers, one plus two is three.', 'source');
const ja = source('ja', '自然数では、一足す二は三です。', 'source');
source('lean-sum', 'example : (1 : Nat) + 2 = 3 := rfl', 'target');
source('attempt', '1 + blue', 'source');
const leanAttempt = source('lean-attempt', 'inductive Colour where | blue\n#check (1 : Nat) + Colour.blue', 'target');
source('ambiguous', 'Make the one blue.', 'source');
source('clarification', 'Correction: paint the numeral glyph blue; do not change the number one.', 'source');

// Use native source membership and a separately identified synthetic contract
// Observation. These are fixtures, not delivered #1776 or #1777 artifacts.
const pkg = createSourcePackageTile({
  packageId: 'synthetic-candidate-fixture', packageKind: 'research-fixture',
  members: [...entries.values()].flatMap(e => [e.record.cid, e.manifestation.cid, e.observation.cid]),
  profileRefs: [],
});
const contract = createObservation('synthetic-pinned-assignment', 'EXTSEM-004 proposal fixture bindings r1');
assert(verifyTileIntegrity(pkg).ok && verifyTileIntegrity(contract).ok);

// Fixture implementation of the caller-owned verification seam. Production
// source/span resolution belongs to #1068/#1221; this is not that contract.
function issueLocalSupport(id, item, obs = item.observation, fixturePackage = pkg) {
  assert(fixturePackage.payload.members.includes(item.record.cid));
  assert(fixturePackage.payload.members.includes(item.manifestation.cid));
  assert(fixturePackage.payload.members.includes(obs.cid), 'unadmitted native observation');
  for (const tile of [item.record,item.manifestation,obs]) assert(verifyTileIntegrity(tile).ok);
  const [span] = obs.payload.sourceSpans;
  assert.equal(obs.payload.sourceSpans.length, 1);
  assert.equal(span.sourceRecordCid, item.record.cid);
  assert.equal(span.sourceManifestationCid, item.manifestation.cid);
  assert.equal(item.manifestation.payload.sourceRecordCid, item.record.cid);
  assert(obs.parents.includes(item.record.cid) && obs.parents.includes(item.manifestation.cid));
  assert.equal(span.startOffset, 0);
  assert.equal(span.endOffset, item.text.length, 'native UTF-16 whole-text span');
  assert.equal(obs.payload.signal, item.text);
  assert.equal(sha(item.text), span.textHash);
  assert.equal(span.textHash, item.manifestation.payload.byteHashes.sha256);
  return {
    state: 'verified', packageCid: fixturePackage.cid,
    sourceRecordCid: item.record.cid, sourceManifestationCid: item.manifestation.cid, observationCid: obs.cid,
    roles: [item.role],
  };
}
const supportRef = id => 'support:' + id;
const supports = new Map([...entries].map(([id, item]) => [supportRef(id), issueLocalSupport(id,item)]));
const profileLean = 'fixture:lean-4.37.1';
const profileIthkuil = 'fixture:new-ithkuil-proposal';
const profileStructure = 'fixture:semantic-structure-proposal';
const targets = (profile, expected = []) => new Map([[profile,{boundSupportRefs:expected.map(supportRef)}]]);
const prior = JSON.stringify(['prior:ambiguity','earlier-reading']);
const slot = (ids, map, priors = []) => ({ sourceSupportRefs: ids.map(supportRef), targets: map, priorCandidateRefs: priors });
const local = {
  sourcePackageCid: pkg.cid, contractBundleCid: contract.cid, methodRef:'fixture:method-r1',
  limits:{maxBytes:65536,maxDepth:32,maxEntries:30,maxReferences:200},
  supports, slots:new Map([
    ['slot:sum',slot(['en'],targets(profileLean,['lean-sum']))],
    ['slot:attempt',slot(['attempt'],targets(profileLean,['lean-attempt']))],
    ['slot:unavailable',slot(['en'],targets(profileIthkuil))],
    ['slot:ambiguous',slot(['ambiguous'],targets(profileStructure))],
    ['slot:correction',slot(['clarification'],targets(profileStructure),[prior])],
    ['slot:missing',slot(['missing'],targets(profileStructure))],
  ]), priorCandidates:new Map([[prior,{state:'recorded-candidate'}]]),
  checkerReceipts:new Map(),
};
// The expected failed Lean outcome below is the exact synthetic input checked
// in #1912 at 8d5b672. This fixture supplies a local binding to that prior
// observed result; this run does not invoke Lean or mint a canonical Receipt.
assert.equal(sha(leanAttempt.text),'14cc838af13d15cbfaa3a56d4a8cd765f320b641d8d2b4edffb4b2ff12b9b4ef');
const priorChecker='fixture-ref:1912-lean-attempt';
local.checkerReceipts.set(priorChecker,{
  state:'verified',packageCid:pkg.cid,contractBundleCid:contract.cid,slotRef:'slot:attempt',
  tool:'lean',version:'4.37.1',outcome:'failed',inputSupportRefs:[supportRef('lean-attempt')],
});
const m = (kind,direction,scope,preserved=[],lost=[],unknown=[]) => ({kind,direction,scope,assumptions:[],preserved,lost,unknown});
const bound = (id,profile) => ({kind:'bound',profileRef:profile,supportRefs:[supportRef(id)]});
const proposed = representation => ({kind:'proposed',profileRef:profileStructure,representation});
const c = (id,slotRef,from,target,correspondence,extra={}) => ({
  id,slotRef,sourceSupportRefs:from.map(supportRef),target,correspondence,
  workerAssessment:null,alternativeCandidateIds:[],attempt:{status:'not-reported'},correction:null,...extra,
});
const good = {
  profile:'extsem.candidate-result.v1',posture:'candidate-only',
  resultId:'worker-local-result-1',sourcePackageCid:pkg.cid,contractBundleCid:contract.cid,
  methodRef:local.methodRef,workerReportedRef:'reported-worker-x',
  candidates:[
    c('sum','slot:sum',['en'],bound('lean-sum',profileLean),m('exact-equivalence','bidirectional','asserted Nat equation',['operation','operands','result'],['source wording'])),
    c('attempt','slot:attempt',['attempt'],bound('lean-attempt',profileLean),m('failed-mapping','not-applicable','attempt typed as Nat plus Colour',['attempted operand roles'],['no successful arithmetic judgment']),{
      attempt:{status:'worker-reported',tool:'lean',version:'4.37.1',inputSupportRefs:[supportRef('lean-attempt')],outcome:'failed',reportRef:'worker-local-attempt-report',localReceiptRef:priorChecker},
    }),
    c('unknown','slot:unavailable',['en'],{kind:'unavailable',profileRef:profileIthkuil,reason:'verified full sentence unavailable',minimumMissingEvidence:['qualified native arithmetic rendering']},m('unavailable-mapping','not-applicable','New Ithkuil phrase',[],[],['full target expression'])),
    c('glyph','slot:ambiguous',['ambiguous'],proposed({frame:'color-of-numeral-mark'}),m('contextual-interpretation','source-to-target','candidate depiction sense',['blue color']),{alternativeCandidateIds:['indexed']}),
    c('indexed','slot:ambiguous',['ambiguous'],proposed({frame:'color-of-indexed-object'}),m('contextual-interpretation','source-to-target','candidate object-index sense',['blue color']),{alternativeCandidateIds:['glyph']}),
    c('corrected','slot:correction',['clarification'],proposed({frame:'color-of-numeral-mark'}),m('contextual-interpretation','source-to-target','source-authored clarification',['glyph and color']),{
      correction:{priorResultRef:'prior:ambiguity',priorCandidateId:'earlier-reading',clarifyingSupportRefs:[supportRef('clarification')]},
    }),
  ],
  diagnostics:[
    {id:'source-gap',slotRef:'slot:missing',class:'SOURCE_SPAN_UNRESOLVED',source:{kind:'unresolved',reason:'no admitted supplied span',knownPartialSupportRefs:[]},attemptedTargetProfileRef:profileStructure,candidateIds:[],whyInsufficient:'cannot resolve a source occurrence',minimumMissingEvidence:['owner-qualified source span'],workerAssessment:null},
    {id:'ambiguity',slotRef:'slot:ambiguous',class:'SOURCE_AMBIGUITY',source:{kind:'qualified',supportRefs:[supportRef('ambiguous')]},attemptedTargetProfileRef:profileStructure,candidateIds:['glyph','indexed'],whyInsufficient:'referent not settled in first revision',minimumMissingEvidence:['source-authored clarification'],workerAssessment:null},
  ],
};
const checks=[];
const check=(name,fn)=>{fn();checks.push(name);};
const inspect=(candidate=good,context=local)=>inspectCandidateResult(JSON.stringify(candidate),context);
const reject=(name,code,mutator,context=local)=>{
  const candidate=structuredClone(good);mutator(candidate);
  check(name,()=>assert.throws(()=>inspect(candidate,context), e=>e.code===code));
};
check('valid candidate/gap result remains candidate-only and deeply immutable',()=>{
  const r=inspect();assert.equal(r.posture,'candidate-only');assert.equal(r.result.candidates.length,6);assert.equal(r.result.diagnostics.length,2);
  assert.equal(r.referenceCheck.supportRefs,6);assert.equal(r.referenceCheck.checkerReceiptRefs,1);
  assert(Object.isFrozen(r.result.candidates[0].target));assert.equal(r.result.candidates[1].attempt.outcome,'failed');
  assert(!Object.hasOwn(r,'cid'));
});
check('actual native fixture supports preserve exact source text and occurrence',()=>{
  assert.notEqual(en.observation.cid, ja.observation.cid);
  assert.notEqual(Buffer.byteLength(ja.text,'utf8'),ja.text.length);
  const forged=createSourceObservation('synthetic-extsem-1778',ja.text,[{...ja.observation.payload.sourceSpans[0],endOffset:Buffer.byteLength(ja.text,'utf8')}]);
  assert(verifyTileIntegrity(forged).ok);assert.throws(()=>issueLocalSupport('ja',ja,forged),/unadmitted native observation/);
  const selfConsistentFixturePackage=createSourcePackageTile({...pkg.payload,members:[...pkg.payload.members,forged.cid]});
  assert(verifyTileIntegrity(selfConsistentFixturePackage).ok);
  assert.throws(()=>issueLocalSupport('ja',ja,forged,selfConsistentFixturePackage),/native UTF-16 whole-text span/);
});
// A separately generated package member can be self-consistent but its offset
// semantics still require source binding checks; the real upstream resolver
// must supply this verified fact, not infer it from a worker field.
check('native fixture byte-offset counterexample remains distinct from string indexing',()=>{
  const wrong=Buffer.byteLength(ja.text,'utf8');assert.notEqual(wrong,ja.observation.payload.sourceSpans[0].endOffset);
  assert.equal(sha(ja.text),ja.manifestation.payload.byteHashes.sha256);
});
reject('same-proposition source substitution in a pinned slot is rejected','assigned-source-support-mismatch',x=>x.candidates[0].sourceSupportRefs=[supportRef('ja')]);
reject('target support substitution is rejected','assigned-target-support-mismatch',x=>x.candidates[0].target.supportRefs=[supportRef('lean-attempt')]);
reject('unknown source reference cannot enter a candidate','assigned-source-support-mismatch',x=>x.candidates[0].sourceSupportRefs=['worker-invented-span']);
reject('local unresolved support fails closed','source-support-unresolved',()=>{}, {...local,supports:new Map([...local.supports].filter(([k])=>k!==supportRef('en')))});
reject('local stale package support fails closed','source-support-unresolved',()=>{}, {...local,supports:new Map([...local.supports,[supportRef('en'),{...local.supports.get(supportRef('en')),packageCid:contract.cid}]])});
reject('wrong support role fails closed','source-support-role',()=>{}, {...local,supports:new Map([...local.supports,[supportRef('en'),{...local.supports.get(supportRef('en')),roles:['target']} ]])});
reject('worker byte offsets and native CIDs cannot extend the candidate shape','shape-invalid',x=>x.candidates[0].span={offsetUnit:'utf8-byte',endOffset:1,sourceRecordCid:en.record.cid});
reject('matching-looking external package CID is not local custody','package-binding',x=>x.sourcePackageCid=contract.cid);
reject('wrong pinned contract bundle fails','contract-binding',x=>x.contractBundleCid=pkg.cid);
reject('method not pinned fails','method-binding',x=>x.methodRef='worker-invented-method');
reject('unassigned target profile fails','target-profile-outside-contract',x=>x.candidates[0].target.profileRef='unassigned');
reject('silently promoted candidate authority fails shape','shape-invalid',x=>x.posture='adopted');
reject('claimed canonical result CID is not admitted','shape-invalid',x=>x.cid=en.observation.cid);
reject('omitted semantic loss field fails shape','shape-invalid',x=>delete x.candidates[0].correspondence.lost);
reject('explicit lossy correspondence requires nonempty loss','loss-declaration-missing',x=>{x.candidates[0].correspondence.kind='lossy-correspondence';x.candidates[0].correspondence.lost=[];});
reject('blank comparison scope fails','mapping-scope-empty',x=>x.candidates[0].correspondence.scope=' ');
reject('exact correspondence cannot silently become directional','exact-direction',x=>x.candidates[0].correspondence.direction='source-to-target');
reject('unavailable mapping cannot materialize a target','unavailable-target-conflict',x=>x.candidates[2].target={kind:'proposed',profileRef:profileIthkuil,representation:'invented'});
reject('unavailable target requires explicit unknownness','unavailable-evidence-missing',x=>x.candidates[2].correspondence.unknown=[]);
reject('worker-reported checker status cannot become locally verified','shape-invalid',x=>x.candidates[1].attempt.status='locally-verified');
reject('unrelated admitted checker input cannot support the candidate','checker-input-outside-candidate',x=>x.candidates[1].attempt.inputSupportRefs=[supportRef('lean-sum')]);
reject('caller-owned checker reference cannot be repurposed to another verdict','checker-receipt-binding',x=>x.candidates[1].attempt.outcome='passed');
reject('unknown receipt reference cannot become native proof','checker-receipt-binding',x=>x.candidates[1].attempt.localReceiptRef='worker-generated-receipt');
reject('cross-slot candidate reference cannot establish alternative identity','alternative-candidate-unresolved',x=>x.candidates[3].alternativeCandidateIds=['sum']);
reject('correction cannot substitute unrelated prior candidate','correction-prior-binding',x=>x.candidates[5].correction.priorCandidateId='sum');
reject('correction must reference scoped clarifying source','correction-source-binding',x=>x.candidates[5].correction.clarifyingSupportRefs=[supportRef('ja')]);
reject('diagnostic cannot attribute source from other slot','diagnostic-source-outside-assignment',x=>x.diagnostics[0].source={kind:'qualified',supportRefs:[supportRef('en')]});
reject('diagnostic cannot substitute unrelated candidate','diagnostic-candidate-unresolved',x=>x.diagnostics[1].candidateIds=['sum']);
reject('duplicate candidate or diagnostic local IDs are rejected','duplicate-or-blank-result-id',x=>x.diagnostics[1].id='sum');
reject('unknown diagnostic class fails shape','shape-invalid',x=>x.diagnostics[0].class='SCHEMA_MUST_CHANGE');
check('explicit directional and lossy source-to-target proposals are allowed without semantic adoption',()=>{
  const x=structuredClone(good);
  x.candidates[0].correspondence.kind='directional-refinement';x.candidates[0].correspondence.direction='source-to-target';
  assert.equal(inspect(x).posture,'candidate-only');
  x.candidates[0].correspondence.kind='lossy-correspondence';
  x.candidates[0].target={kind:'proposed',profileRef:profileLean,representation:'3'};
  x.candidates[0].correspondence.lost=['operand expressions','Nat domain','original wording'];
  assert.equal(inspect(x).result.candidates[0].target.kind,'proposed');
});
check('missing-context, candidate schema/vocabulary gap and worker uncertainty diagnostics stay distinct',()=>{
  const categories=['MISSING_CONTEXT','SCHEMA_GAP_CANDIDATE','VOCAB_GAP_CANDIDATE','WORKER_UNCERTAIN'];
  const x={...good,candidates:[],diagnostics:categories.map((category,index)=>({...good.diagnostics[0],id:'diag-'+index,class:category}))};
  const r=inspect(x);assert.deepEqual(r.result.diagnostics.map(d=>d.class),categories);assert.equal(r.posture,'candidate-only');
});
check('raw JSON digest distinguishes exact captured bytes independently of lossy parsed numeric inspection',()=>{
  const x=structuredClone(good);x.candidates[3].target.representation={wide:0};
  const raw=JSON.stringify(x).replace('"wide":0','"wide":9007199254740993');
  const other=raw.replace('9007199254740993','9007199254740992');
  const a=inspectCandidateResult(raw,local),b=inspectCandidateResult(other,local);
  assert.equal(a.result.candidates[3].target.representation.wide,b.result.candidates[3].target.representation.wide);
  assert.notEqual(a.rawResult.sha256,b.rawResult.sha256);assert.equal(a.rawResult.sha256,sha(raw));
});
check('opaque proposed content cannot grant canonical authority',()=>{
  const x=structuredClone(good);x.candidates[3].target.representation={cid:en.observation.cid,kind:'rosetta.concept',authority:'worker-claim'};
  const r=inspect(x);assert.equal(r.posture,'candidate-only');assert(!Object.hasOwn(r,'cid'));
  assert.equal(r.result.candidates[3].target.kind,'proposed');
});
check('duplicate JSON keys including escaped equivalents fail before shape validation',()=>{
  const raw=JSON.stringify(good).replace('"posture":"candidate-only"','"posture":"candidate-only","p\\u006fsture":"candidate-only"');
  assert.throws(()=>inspectCandidateResult(raw,local),e=>e.code==='duplicate-json-key');
});
check('duplicate keys inside opaque target JSON are still rejected',()=>{
  const x=structuredClone(good);x.candidates[3].target.representation={x:1};
  const raw=JSON.stringify(x).replace('"x":1','"x":1,"x":2');
  assert.throws(()=>inspectCandidateResult(raw,local),e=>e.code==='duplicate-json-key');
});
check('unpaired surrogate strings cannot enter the candidate',()=>{
  const x=structuredClone(good);x.candidates[3].target.representation={text:'\ud800'};
  assert.throws(()=>inspect(x),e=>e.code==='invalid-unicode');
});
check('caller-controlled finite resource budgets are applied',()=>{
  for(const [field,value,code] of [['maxBytes',1,'byte-budget'],['maxDepth',1,'depth-budget'],['maxEntries',1,'entry-budget'],['maxReferences',1,'reference-budget']]){
    const context={...local,limits:{...local.limits,[field]:value}};assert.throws(()=>inspect(good,context),e=>e.code===code);
  }
});
check('standalone unresolved-source diagnostic can be returned without fabricating a candidate',()=>{
  const x={...good,candidates:[],diagnostics:[good.diagnostics[0]]};const r=inspect(x);assert.equal(r.result.candidates.length,0);assert.equal(r.referenceCheck.supportRefs,0);
});
console.log(JSON.stringify({
  proposal:'extsem.candidate-result.v1',posture:'candidate-only',checks,
  fixturePackageCid:pkg.cid,fixtureContractBindingCid:contract.cid,nativeFixtureSourceCount:entries.size,
  validatedCandidateCount:6,validatedDiagnosticCount:2,
  boundary:'Synthetic locally verified binding fixture and reference validation only. No production export package/contract bundle, worker authorization, normative Profile, local canonicalization or write admission. Lean was not rerun in this packet.',
},null,2));
