import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';
const root=fileURLToPath(new URL('../../',import.meta.url));
const aliases=Object.fromEntries(['rosetta-canon','rosetta-cid','rosetta-core','rosetta-tile','rosetta-pipeline'].map(name=>['@entif-ai/'+name,path.join(root,'packages',name,'src/index.ts')]));
const jiti=createJiti(import.meta.url,{alias:aliases,moduleCache:false});
const {canonicalizeJson,buildCanonicalJsonVector}=await jiti.import(path.join(root,'packages/rosetta-canon/src/index.ts'));
const {createObservation,createEvaluation,createEpisteme,createMatrix,verifyTileIntegrity}=await jiti.import(path.join(root,'packages/rosetta-core/src/index.ts'));
const {runPipeline,PipelineContext,runFormLayer,runLexemeLayer,runConceptLayer,runFrameLayer}=await jiti.import(path.join(root,'packages/rosetta-pipeline/src/index.ts'));
const cid=x=>buildCanonicalJsonVector(x).cid;
const valid=t=>t&&verifyTileIntegrity(t).ok;
const source=createObservation('fixture:932','fern');
const ambiguitySource=createObservation('fixture:932','Light bank 2026-04-24!');
const options={runId:'fixture:932:plain',emitConjectures:false,language:'en'};
const actual=runPipeline(source,options);const again=runPipeline(source,options);assert.deepEqual(actual,again);assert.equal(actual.errors.length,0);assert(actual.layers.L4?.episteme&&actual.layers.L4?.matrix);assert.equal(actual.layers.L2?.conjectures.length,0);assert.equal(actual.layers.L3?.conjectures.length,0);assert.equal(actual.layers.L4.conjecture,undefined);assert.equal(actual.layers.L4.matrix.payload.subjectCid,source.cid);
const ctx=new PipelineContext(source,options);runFormLayer(ctx);runLexemeLayer(ctx);runConceptLayer(ctx);runFrameLayer(ctx);assert.equal(ctx.L4,undefined);for(const layer of ['L0','L1','L2','L3'])assert.deepEqual(ctx[layer],actual.layers[layer]);
const ordinary=createEvaluation('Fixture: bounded ordinary observation check','pass',[source.cid]);assert(valid(ordinary));
const ambiguous=runPipeline(ambiguitySource,{runId:'fixture:932:ambiguous',emitConjectures:true});assert.equal(ambiguous.errors.length,0);assert(ambiguous.layers.L3.conjectures.length>0);assert(ambiguous.layers.L4.episteme&&ambiguous.layers.L4.matrix);assert.equal(ambiguous.layers.L4.conjecture,undefined);assert.equal(ambiguous.layers.L4.episteme.payload.contestability,'high');assert.equal(ambiguous.layers.L4.matrix.payload.subjectCid,ambiguitySource.cid);assert.deepEqual(ambiguous.layers.L4.episteme.payload.supportingEvidenceCids,[...ambiguous.layers.L3.concepts,...ambiguous.layers.L3.frames,...ambiguous.layers.L3.latticeEdges].map(x=>x.cid));assert.equal(ambiguous.evaluationTile,undefined);
const support=createEvaluation('Fixture check A: supports scoped interpretation','pass',[ambiguitySource.cid]);
const oppose=createEvaluation('Fixture check B: contradicts scoped interpretation','fail',[ambiguitySource.cid]);
const support2=createEvaluation('Fixture check C: independently supplied supporting check','pass',[ambiguitySource.cid]);
const cross=createEvaluation('Fixture wrong subject','pass',[source.cid]);
const candidate=createEpisteme('Fixture disputed interpretation','INFERENTIAL',[support.cid],[oppose.cid],0.5,{contestability:'high',parents:[ambiguitySource.cid]});
const matrix=createMatrix(ambiguitySource.cid,{logos:{value:0.5,errorBars:[0.2,0.2],method:'fixture:synthetic-dispute'}},'1.0.0',[candidate.cid,support.cid,oppose.cid]);
assert([source,ambiguitySource,ordinary,support,oppose,support2,cross,candidate,matrix,actual.layers.L4.episteme,actual.layers.L4.matrix].every(valid));assert(candidate.parents.includes(support.cid)&&candidate.parents.includes(oppose.cid));assert.deepEqual(candidate.payload.supportingEvidenceCids,[support.cid]);assert.deepEqual(candidate.payload.contradictingEvidenceCids,[oppose.cid]);assert.equal(matrix.payload.subjectCid,ambiguitySource.cid);
// This is a proposed fixture policy, not a runtime option or an accepted profile declaration.
const profile=(role,extension)=>({role,extension});
function decision(p,request,subject,evaluations=[],ambiguities=[],distinctEvidence=false){
 const answer=(outcome,reason)=>({outcome,reason,subjectCid:subject.cid,evaluationCids:evaluations.map(e=>e.cid),conjectureCids:ambiguities.map(e=>e.cid),declarationCid:cid(p)});
 if(!['Light','Full','Auditor','Forge'].includes(p.role)||!['omitted','permitted','required_on_trigger'].includes(p.extension)||!['none','inspect','generate'].includes(request))return answer('UNRESOLVED','profile_or_request_unknown');
 if(!valid(subject)||evaluations.some(e=>!valid(e)||e.kind!=='rosetta.evaluation'||!e.parents.includes(subject.cid))||new Set(evaluations.map(e=>e.cid)).size!==evaluations.length||ambiguities.some(e=>!valid(e)||e.kind!=='rosetta.conjecture'||!ambiguous.layers.L3.conjectures.some(x=>x.cid===e.cid)||subject.cid!==ambiguitySource.cid))return answer('UNRESOLVED','evidence_scope_or_integrity_invalid');
 if(request==='inspect')return answer('INSPECTION_CANDIDATE','read_only_existing_artifact');
 if(p.role==='Light'||p.role==='Auditor')return request==='generate'?answer('REFUSED','profile_generation_omitted'):answer('OMIT','profile_generation_omitted');
 if(p.extension==='omitted')return request==='generate'?answer('REFUSED','extension_not_selected'):answer('OMIT','extension_not_selected');
 const conflict=evaluations.some(e=>e.payload.verdict==='pass')&&evaluations.some(e=>e.payload.verdict==='fail');
 const trigger=ambiguities.length>0||conflict||(evaluations.length>1&&distinctEvidence===true);
 if(!trigger)return answer('OMIT','ordinary_evaluation_suffices');
 if(request!=='generate')return p.extension==='required_on_trigger'?answer('REQUIRED_EVIDENCE_MISSING','trigger_requires_selected_profile_artifact'):answer('OMIT','no_generation_request');
 return answer('GENERATION_CANDIDATE','explicit_extension_trigger_not_authority');
}
const L=profile('Light','omitted'),A=profile('Auditor','omitted'),F=profile('Full','permitted'),R=profile('Full','required_on_trigger'),O=profile('Full','omitted'),G=profile('Forge','required_on_trigger');
const cases=[
 ['light-no-layer',L,'none',source,[ordinary],[],false,'OMIT','profile_generation_omitted'],['light-read-layer',L,'inspect',source,[ordinary],[],false,'INSPECTION_CANDIDATE','read_only_existing_artifact'],['light-explicit-generate',L,'generate',source,[ordinary],[],false,'REFUSED','profile_generation_omitted'],['auditor-read',A,'inspect',ambiguitySource,[support,oppose],[],false,'INSPECTION_CANDIDATE','read_only_existing_artifact'],['auditor-no-generation',A,'generate',ambiguitySource,[support,oppose],[],false,'REFUSED','profile_generation_omitted'],['full-not-selected',O,'generate',ambiguitySource,[support,oppose],[],false,'REFUSED','extension_not_selected'],['full-ordinary-no-aggregate',F,'generate',source,[ordinary],[],false,'OMIT','ordinary_evaluation_suffices'],['full-conflicting-evaluation',F,'generate',ambiguitySource,[support,oppose],[],false,'GENERATION_CANDIDATE','explicit_extension_trigger_not_authority'],['full-unresolved-ambiguity',F,'generate',ambiguitySource,[],ambiguous.layers.L3.conjectures,false,'GENERATION_CANDIDATE','explicit_extension_trigger_not_authority'],['full-explicit-independent-aggregate',F,'generate',ambiguitySource,[support,support2],[],true,'GENERATION_CANDIDATE','explicit_extension_trigger_not_authority'],['distinct-ids-not-independence',F,'generate',ambiguitySource,[support,support2],[],false,'OMIT','ordinary_evaluation_suffices'],['permitted-no-request',F,'none',ambiguitySource,[support,oppose],[],false,'OMIT','no_generation_request'],['required-no-output',R,'none',ambiguitySource,[support,oppose],[],false,'REQUIRED_EVIDENCE_MISSING','trigger_requires_selected_profile_artifact'],['required-no-trigger',R,'none',source,[ordinary],[],false,'OMIT','ordinary_evaluation_suffices'],['forge-trigger-no-authority',G,'generate',ambiguitySource,[support,oppose],[],false,'GENERATION_CANDIDATE','explicit_extension_trigger_not_authority'],['wrong-source-evaluation',F,'generate',ambiguitySource,[cross],[],false,'UNRESOLVED','evidence_scope_or_integrity_invalid'],['duplicate-evaluation',F,'generate',ambiguitySource,[support,support],[],true,'UNRESOLVED','evidence_scope_or_integrity_invalid'],['unknown-profile',{role:'Other',extension:'permitted'},'generate',ambiguitySource,[support],[],false,'UNRESOLVED','profile_or_request_unknown']
];
const results=cases.map(([id,p,req,s,e,c,d,outcome,reason])=>{const actual=decision(p,req,s,e,c,d);assert.equal(actual.outcome,outcome,id);assert.equal(actual.reason,reason,id);assert.deepEqual(actual,decision(p,req,s,e,c,d),id+' repeat');return {id,expected:{outcome,reason},actual};});
console.log(JSON.stringify({scope:'candidate Layer4 profile/trigger fixture; no production profile or authority',actualRunner:{unambiguousDefaultLayer4:actual.layers.L4,unambiguousConjectureCount:0,explicitLowerOnlyLayer4Absent:ctx.L4===undefined,lowerStagesExactlyEqual:true,ambiguousDefaultLayer4:ambiguous.layers.L4,ambiguousConjectureCids:ambiguous.layers.L3.conjectures.map(x=>x.cid),separateEvaluationAbsent:ambiguous.evaluationTile===undefined},example:{source:ambiguitySource,support,oppose,episteme:candidate,matrix,ordinary},cases:results,repeatEqual:true}));
