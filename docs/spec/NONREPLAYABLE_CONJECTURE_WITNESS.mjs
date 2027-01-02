import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';
const root=fileURLToPath(new URL('../../',import.meta.url));
const aliases=Object.fromEntries(['rosetta-canon','rosetta-cid','rosetta-core','rosetta-tile'].map(name=>['@entif-ai/'+name,path.join(root,'packages',name,'src/index.ts')]));
const jiti=createJiti(import.meta.url,{alias:aliases,moduleCache:false});
const {canonicalizeJson,buildCanonicalJsonVector}=await jiti.import(path.join(root,'packages/rosetta-canon/src/index.ts'));
const {createObservation,createConcept,createConjecture,createEvaluation,verifyTileIntegrity}=await jiti.import(path.join(root,'packages/rosetta-core/src/index.ts'));
const cid=value=>buildCanonicalJsonVector(value).cid;
const record=body=>({...body,cid:cid(body)});
const validRecord=value=>{if(!value)return false;const {cid:claimed,...body}=value;return claimed===cid(body);};
const validTile=t=>t&&verifyTileIntegrity(t).ok;
const source=createObservation('fixture:563','a luminous bank');
const targetA=createConcept('river bank','fixture:563'),targetB=createConcept('financial bank','fixture:563');
const options=[{targetCid:targetA.cid,weight:0.6,evidence:'fixture:context-a'},{targetCid:targetB.cid,weight:0.4,evidence:'fixture:context-b'}];
const method='fixture:model-interpretation',version='fixture:v1';
const original=createConjecture(source.cid,'L2_lexeme_concept',options,method,true,targetA.cid);
const replayable=createConjecture(source.cid,'L2_lexeme_concept',options,method,false,targetA.cid);
const later=createConjecture(source.cid,'L2_lexeme_concept',[{...options[0],weight:0.45},{...options[1],weight:0.55}],method,true,targetB.cid,[original.cid]);
assert(validTile(original)&&validTile(replayable)&&validTile(later));assert.notEqual(original.cid,replayable.cid);assert.equal(original.payload.conjectureId,later.payload.conjectureId);assert.notEqual(original.cid,later.cid);assert(!Object.hasOwn(original.payload,'justification'));
const snapshot=record({kind:'fixture:input-snapshot',sourceCid:source.cid,method,methodVersion:version,input:'a luminous bank'});
const wrongSnapshot=record({kind:'fixture:input-snapshot',sourceCid:targetA.cid,method,methodVersion:version,input:'different source'});
const dependency=record({kind:'fixture:dependency-observation',method,methodVersion:version,evidenceRef:'fixture:dependency-check',observedAvailable:['input_snapshot','method_version']});
const reasonComponent={external_model_dependency:'exact_model_revision_bytes',randomized_sampler:'sampler_entropy_state',missing_reproducible_environment:'environment_lock',unavailable_transient_context:'transient_context'};
const evidence=record({kind:'fixture:unavailability-observation',dependencyCid:dependency.cid,reason:'observed unavailable synthetic inputs',missingComponents:Object.values(reasonComponent)});
const independent=createEvaluation('Independent fixture check of source-text existence only','pass',[source.cid]);
const records=new Map([snapshot,wrongSnapshot,dependency,evidence].map(r=>[r.cid,r]));
function justification(conjecture,reasonClass,extra={}){return record({scope:'fixture:563-candidate',conjectureCid:conjecture.cid,sourceCid:conjecture.payload.sourceCid,method:conjecture.payload.method,methodVersion:version,reasonClass,inputSnapshotCid:snapshot.cid,dependencyRef:dependency.cid,unavailabilityEvidenceRef:evidence.cid,missingComponent:reasonComponent[reasonClass],explanation:'Exact reproducibility input unavailable in synthetic fixture',...extra});}
const good=Object.keys(reasonComponent).map(reason=>justification(original,reason));
const evalFor=(conjecture,j,verdict,parents=[])=>createEvaluation('Fixture audit of replayability, not semantic correctness',verdict,[conjecture.cid,j.cid,...parents]);
function inspect(conjecture,j,{material=true,evaluation=null,independentCheck=null}={}){
 const result=(outcome,reason)=>({outcome,reason,conjectureCid:conjecture?.cid??null,justificationCid:j?.cid??null,evaluationCid:evaluation?.cid??null,independentCheckCid:independentCheck?.cid??null});
 if(!validTile(conjecture)||conjecture.kind!=='rosetta.conjecture')return result('REFUSED','conjecture_integrity');
 if(conjecture.payload.nonReplayable!==true)return result('REFUSED','not_nonreplayable');
 if(!j||!validRecord(j))return result('REFUSED','justification_missing_or_invalid');
 if(j.scope!=='fixture:563-candidate'||j.conjectureCid!==conjecture.cid||j.sourceCid!==conjecture.payload.sourceCid||j.method!==conjecture.payload.method)return result('REFUSED','conjecture_binding');
 if(!Object.hasOwn(reasonComponent,j.reasonClass)||j.missingComponent!==reasonComponent[j.reasonClass]||typeof j.methodVersion!=='string'||!j.methodVersion||typeof j.explanation!=='string'||!j.explanation.trim())return result('REFUSED','reason_invalid');
 const s=records.get(j.inputSnapshotCid),d=records.get(j.dependencyRef),e=records.get(j.unavailabilityEvidenceRef);
 if(!validRecord(s)||s.kind!=='fixture:input-snapshot'||s.sourceCid!==j.sourceCid||s.method!==j.method||s.methodVersion!==j.methodVersion)return result('REFUSED','snapshot_binding');
 if(!validRecord(d)||d.kind!=='fixture:dependency-observation'||d.method!==j.method||d.methodVersion!==j.methodVersion||!validRecord(e)||e.kind!=='fixture:unavailability-observation'||e.dependencyCid!==d.cid||!e.missingComponents.includes(j.missingComponent))return result('REFUSED','dependency_evidence_binding');
 if(!material)return result('HISTORICAL_ONLY','no_material_audit_dependency');
 if(!validTile(evaluation)||evaluation.kind!=='rosetta.evaluation'||!evaluation.parents.includes(conjecture.cid)||!evaluation.parents.includes(j.cid))return result('REFUSED','direct_audit_binding');
 const verdict=evaluation.payload.verdict;
 if(verdict==='unknown')return result('AUDIT_FALLBACK','unknown');
 if(verdict!=='partial')return result('REFUSED','fallback_verdict');
 if(!validTile(independentCheck)||independentCheck.kind!=='rosetta.evaluation'||independentCheck.payload.verdict!=='pass'||!independentCheck.parents.includes(j.sourceCid)||!evaluation.parents.includes(independentCheck.cid))return result('REFUSED','independent_partial_evidence_required');
 return result('AUDIT_FALLBACK','partial');
}
const unknown=j=>evalFor(original,j,'unknown');
const partial=evalFor(original,good[0],'partial',[independent.cid]);
const cases=[
 ...good.map(j=>[j.reasonClass,original,j,{evaluation:unknown(j)},'AUDIT_FALLBACK','unknown']),
 ['bounded-independent-partial',original,good[0],{evaluation:partial,independentCheck:independent},'AUDIT_FALLBACK','partial'],
 ['history-without-material-dependency',original,good[0],{material:false},'HISTORICAL_ONLY','no_material_audit_dependency'],
 ['bare-boolean-core-integrity-not-admission',original,null,{},'REFUSED','justification_missing_or_invalid'],
 ['wrong-source-snapshot',original,justification(original,good[0].reasonClass,{inputSnapshotCid:wrongSnapshot.cid}),{},'REFUSED','snapshot_binding'],
 ['missing-snapshot',original,justification(original,good[0].reasonClass,{inputSnapshotCid:'fixture:missing'}),{},'REFUSED','snapshot_binding'],
 ['runtime-gap-alone',original,justification(original,'missing_runtime_capture',{missingComponent:'execution_tape'}),{},'REFUSED','reason_invalid'],
 ['missing-method-version',original,justification(original,good[0].reasonClass,{methodVersion:''}),{},'REFUSED','reason_invalid'],
 ['wrong-dependency-evidence',original,justification(original,good[0].reasonClass,{unavailabilityEvidenceRef:'fixture:missing'}),{},'REFUSED','dependency_evidence_binding'],
 ['changed-justification-bytes',original,{...good[0],explanation:'changed'},{},'REFUSED','justification_missing_or_invalid'],
 ['missing-fallback',original,good[0],{},'REFUSED','direct_audit_binding'],
 ['wrong-original-direct-link',original,good[0],{evaluation:evalFor(later,good[0],'unknown')},'REFUSED','direct_audit_binding'],
 ['unsupported-full-pass',original,good[0],{evaluation:evalFor(original,good[0],'pass')},'REFUSED','fallback_verdict'],
 ['partial-without-independent-check',original,good[0],{evaluation:evalFor(original,good[0],'partial')},'REFUSED','independent_partial_evidence_required'],
 ['old-justification-cannot-bind-new-revision',later,good[0],{evaluation:unknown(good[0])},'REFUSED','conjecture_binding'],
 ['replayable-is-distinct',replayable,good[0],{},'REFUSED','not_nonreplayable'],
 ['tampered-conjecture', {...original,payload:{...original.payload,selectedCid:targetB.cid}},good[0],{},'REFUSED','conjecture_integrity']
];
const results=cases.map(([id,c,j,context,outcome,reason])=>{const actual=inspect(c,j,context);assert.equal(actual.outcome,outcome,id);assert.equal(actual.reason,reason,id);assert.deepEqual(actual,inspect(c,j,context));return {id,expected:{outcome,reason},actual};});
assert.deepEqual(inspect(original,good[0],{evaluation:unknown(good[0])}),results[0].actual);assert(validTile(original)&&validTile(later));
console.log(JSON.stringify({scope:'fixture-only candidate nonReplayable justification and audit fallback',actualCore:{originalCID:original.cid,replayableCID:replayable.cid,laterCID:later.cid,originalId:original.payload.conjectureId,laterId:later.payload.conjectureId,bareFlagIntegrityVerified:true,justificationAbsent:true},source,original,replayable,later,snapshot,dependency,evidence,justifications:good,independentCheck:independent,partialEvaluation:partial,cases:results,repeatEqual:true,historicalOriginalPreserved:true}));
