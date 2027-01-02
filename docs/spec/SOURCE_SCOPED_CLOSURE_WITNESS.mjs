import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';
const root=fileURLToPath(new URL('../../',import.meta.url));
const aliases=Object.fromEntries(['rosetta-canon','rosetta-cid','rosetta-core','rosetta-tile','rosetta-schemas'].map(name=>['@entif-ai/'+name,path.join(root,'packages',name,'src/index.ts')]));
const jiti=createJiti(import.meta.url,{alias:aliases,moduleCache:false});
const {canonicalizeJson,buildCanonicalJsonVector}=await jiti.import(path.join(root,'packages/rosetta-canon/src/index.ts'));
const {createBoundedQueryResult,queryAbsenceEvidence}=await jiti.import(path.join(root,'packages/rosetta-schemas/src/lib/bounded-query-result.ts'));
const cid=x=>buildCanonicalJsonVector(x).cid;
const equal=(a,b)=>canonicalizeJson(a)===canonicalizeJson(b);
const atom=(predicate,individual)=>({predicate,individual});
const awake=atom('awake','fern'),wet=atom('wet','fern'),lit=atom('lit','fern'),cold=atom('cold','fern');
const fact=(a,polarity='positive')=>({atom:a,polarity});
const rule=(ifAll,then)=>({kind:'ground-positive-horn',ifAll,then});
function source(ref,version,facts,rules){const body={ref,version,facts,rules};return {...body,cid:cid(body)};}
const A=source('fixture:greenhouse','v1',[fact(awake),fact(cold,'negative')],[rule([awake],lit)]);
const B=source('fixture:field-notes','v1',[fact(awake)],[rule([awake],lit)]);
const A2=source(A.ref,'v2',[fact(awake),fact(cold,'negative'),fact(wet)],[rule([awake],lit)]);
const identity=s=>({ref:s.ref,version:s.version,cid:s.cid});
function contract(s,mode,completePredicates=[],priorContractCid=null){const body={source:identity(s),mode,completePredicates,priorContractCid,evidenceRef:'fixture:asserted-completeness-not-ratified'};return {...body,cid:cid(body)};}
const owa=contract(A,'OWA'),cwa=contract(A,'CWA'),lcwa=contract(A,'LCWA',['wet','cold']),retain=contract(A,'LCWA',['wet'],lcwa.cid),reopen=contract(A,'LCWA',['cold'],retain.cid);
function emptyPage(s,q,coverage='COMPLETE'){
 return createBoundedQueryResult({profile:{id:'query.result.v1',version:'1.0.0'},queryRef:cid(q),domainProfileRef:'fixture:source-closure',admittedUniverseRef:'fixture:bounded-admitted-universe',authority:{callerRef:'fixture:caller',purposeRef:'fixture:lookup',scopeRef:'fixture:scope',policyRef:'fixture:policy',admissionRef:'fixture:unratified-admission'},source:{identity:identity(s),materializationRef:'fixture:view',frontierRef:'fixture:frontier'},bounds:{results:10,bytes:1000,tokens:null,traversals:100},observed:{results:0,bytes:0,tokens:null,traversals:1},ordering:{basisRef:'fixture:order',direction:'ASC',tieBreak:'CANDIDATE_REF_LEXICAL_ASC'},coverage,termination:coverage==='COMPLETE'?'EXHAUSTED':'RESULT_LIMIT',candidates:[],continuation:null,currentness:'CURRENT_FOR_DECLARED_FRONTIER',replayRef:null,supersedesRefs:[],invalidationRefs:[],provenanceRefs:[s.cid],receiptRefs:[]});
}
// Reference fixture only: finite unary ground atoms, positive rules; no external authority or arbitrary logic.
const validAtom=a=>a && typeof a.predicate==='string' && /^[a-z]+$/.test(a.predicate) && typeof a.individual==='string' && /^[a-z]+$/.test(a.individual) && Object.keys(a).length===2;
function evaluate(s,c,q,page=null){
 const refs={source:s?.cid??null,contract:c?.cid??null,query:cid(q),queryResult:page?.recordId??null};
 const observation=page?queryAbsenceEvidence(page):null;
 const outcome=(answer,reason)=>({answer,reason,refs,queryObservation:observation});
 if(!s)return outcome('UNKNOWN','source_missing');
 const {cid:sourceCid,...sourceBody}=s;
 if(sourceCid!==cid(sourceBody))return outcome('REFUSED','source_digest_mismatch');
 if(!validAtom(q)||!Array.isArray(s.facts)||!Array.isArray(s.rules)||s.facts.length>32||s.rules.length>16)return outcome('REFUSED','unsupported_fixture');
 if(s.facts.some(f=>!validAtom(f.atom)||!['positive','negative'].includes(f.polarity))||s.rules.some(r=>r.kind!=='ground-positive-horn'||!Array.isArray(r.ifAll)||r.ifAll.length===0||r.ifAll.length>4||!r.ifAll.every(validAtom)||!validAtom(r.then)))return outcome('REFUSED','unsupported_fixture');
 if(page&&(!equal(page.source.identity,identity(s))||page.queryRef!==cid(q)))return outcome('UNKNOWN','query_scope_mismatch');
 if(!c)return outcome('UNKNOWN','contract_missing');
 const {cid:contractCid,...contractBody}=c;
 if(contractCid!==cid(contractBody)||!['OWA','CWA','LCWA'].includes(c.mode)||!Array.isArray(c.completePredicates)||!c.completePredicates.every(p=>typeof p==='string'&&/^[a-z]+$/.test(p))||new Set(c.completePredicates).size!==c.completePredicates.length||!c.evidenceRef)return outcome('REFUSED','contract_invalid');
 if(!equal(c.source,identity(s)))return outcome('UNKNOWN','contract_scope_mismatch');
 const key=x=>canonicalizeJson(x);const positive=new Set(s.facts.filter(f=>f.polarity==='positive').map(f=>key(f.atom)));const asserted=new Set(positive);const negative=new Set(s.facts.filter(f=>f.polarity==='negative').map(f=>key(f.atom)));
 for(let changed=true;changed;){changed=false;for(const r of s.rules)if(r.ifAll.every(a=>positive.has(key(a)))&&!positive.has(key(r.then))){positive.add(key(r.then));changed=true;}}
 if([...positive].some(k=>negative.has(k)))return outcome('REFUSED','contradictory_evidence');
 const target=key(q);if(positive.has(target))return outcome('TRUE',asserted.has(target)?'asserted_positive':'derived_positive');if(negative.has(target))return outcome('FALSE','explicit_negative');
 if(page&&observation!=='OBSERVED_EMPTY_COMPLETE')return outcome('UNKNOWN','query_coverage_unestablished');
 if(c.mode==='CWA'||(c.mode==='LCWA'&&c.completePredicates.includes(q.predicate)))return outcome('FALSE','scoped_closure');
 return outcome('UNKNOWN','predicate_not_closed');
}
const empty=emptyPage(A,wet), partial=emptyPage(A,wet,'PARTIAL'), otherPage=emptyPage(B,wet);
const badSource=source(A.ref,'conflict',[fact(awake),fact(lit,'negative')],[rule([awake],lit)]);
const unsupported=source(A.ref,'unsupported',[fact(awake)],[{kind:'negation-as-failure',ifAll:[awake],then:lit}]);
const cases=[
 ['same-missing-OWA',A,owa,wet,empty,'UNKNOWN','predicate_not_closed'],['same-missing-CWA',A,cwa,wet,empty,'FALSE','scoped_closure'],['same-missing-LCWA',A,lcwa,wet,empty,'FALSE','scoped_closure'],['LCWA-other-predicate',A,lcwa,atom('dry','fern'),null,'UNKNOWN','predicate_not_closed'],['derived-positive',A,owa,lit,null,'TRUE','derived_positive'],['explicit-negative',A,owa,cold,null,'FALSE','explicit_negative'],['asserted-positive',A,owa,awake,null,'TRUE','asserted_positive'],['exhausted-query-without-closure',A,null,wet,empty,'UNKNOWN','contract_missing'],['partial-query',A,lcwa,wet,partial,'UNKNOWN','query_coverage_unestablished'],['other-source-cannot-inherit',B,lcwa,wet,otherPage,'UNKNOWN','contract_scope_mismatch'],['same-source-new-revision-cannot-inherit',A2,lcwa,wet,null,'UNKNOWN','contract_scope_mismatch'],['wrong-query-source',A,lcwa,wet,otherPage,'UNKNOWN','query_scope_mismatch'],['narrowing-retains-target',A,retain,wet,empty,'FALSE','scoped_closure'],['narrowing-reopens-target',A,reopen,wet,empty,'UNKNOWN','predicate_not_closed'],['contradiction-after-chaining',badSource,contract(badSource,'OWA'),lit,null,'REFUSED','contradictory_evidence'],['unsupported-rule',unsupported,contract(unsupported,'OWA'),lit,null,'REFUSED','unsupported_fixture'],['missing-source',null,null,wet,null,'UNKNOWN','source_missing'],['changed-contract-body',{...A}, {...lcwa,completePredicates:['cold']},wet,empty,'REFUSED','contract_invalid'],['changed-source-body',{...A,facts:[]},lcwa,wet,null,'REFUSED','source_digest_mismatch']
];
const results=cases.map(([id,s,c,q,p,answer,reason])=>{const actual=evaluate(s,c,q,p);assert.equal(actual.answer,answer,id);assert.equal(actual.reason,reason,id);assert.deepEqual(actual,evaluate(s,c,q,p),id+' repeat');return {id,expected:{answer,reason},actual};});
assert.equal(queryAbsenceEvidence(empty),'OBSERVED_EMPTY_COMPLETE');assert.equal(queryAbsenceEvidence(partial),'NOT_ESTABLISHED');assert.notEqual(lcwa.cid,retain.cid);assert.equal(retain.priorContractCid,lcwa.cid);assert.equal(reopen.priorContractCid,retain.cid);assert.deepEqual(results[2].actual,evaluate(A,lcwa,wet,empty));
console.log(JSON.stringify({scope:'clean-room finite ground fixture, no native dataset or adopted Profile',sources:[A,B,A2,badSource,unsupported],contracts:[owa,cwa,lcwa,retain,reopen],queryEvidence:[empty,partial,otherPage],cases:results,repeatEqual:true,immutableOldContractReplay:true}));
