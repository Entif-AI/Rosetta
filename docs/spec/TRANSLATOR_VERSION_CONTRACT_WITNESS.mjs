import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root=fileURLToPath(new URL('../../',import.meta.url));
const aliases=Object.fromEntries(['rosetta-canon','rosetta-cid','rosetta-core','rosetta-tile'].map(name=>['@entif-ai/'+name,path.join(root,'packages',name,'src/index.ts')]));
const jiti=createJiti(import.meta.url,{alias:aliases,moduleCache:false});
const {canonicalizeJson,buildCanonicalJsonVector}=await jiti.import(path.join(root,'packages/rosetta-canon/src/index.ts'));
const {createAxisTranslator,verifyTileIntegrity}=await jiti.import(path.join(root,'packages/rosetta-core/src/index.ts'));
const cid=value=>buildCanonicalJsonVector(value).cid;
const equal=(a,b)=>canonicalizeJson(a)===canonicalizeJson(b);
const fixtureState=(familyRid,version)=>({familyRid,version,stateCid:cid({fixture:'934-state',familyRid,version})});
const A=fixtureState('fixture:matrix-family','v1'),B=fixtureState('fixture:matrix-family','v2'),C=fixtureState('fixture:matrix-family','v3');
const Bother=fixtureState('fixture:other-matrix-family','v2');
const Bshadow={...B,stateCid:cid({fixture:'934-distinct-state',familyRid:B.familyRid,version:B.version})};
const tile=(from,to,formula)=>createAxisTranslator(from.version,to.version,[{fromAxis:'score',toAxis:'score',formula}],['rosetta.matrix']);
const ab=tile(A,B,'x'),abAlternate=tile(A,B,'x * 2'),bc=tile(B,C,'x + 1'),bcOther=tile(Bother,C,'x - 1'),bcShadow=tile(Bshadow,C,'x + 3'),ba=tile(B,A,'x'),abSuccessor=tile(A,B,'x * 1.5');
assert.equal(ab.payload.translatorId,abAlternate.payload.translatorId);
assert.notEqual(ab.cid,abAlternate.cid);
assert(verifyTileIntegrity(ab).ok && verifyTileIntegrity(abAlternate).ok);

function candidate(familyRid,translator,source,target,{modes=['read_projection','migration_proposal'],state='active',supersedes=[],supersededBy=[]}={}) {
  const body={proposalVersion:1,familyRid,translatorRevisionCid:translator.cid,artifactFamily:'rosetta.matrix',sourceWindow:[source],targetWindow:[target],transitions:[{source,target}],applicationModes:modes,chainComposition:'explicit_exact_join',lifecycle:{state,supersedes,supersededBy},ownerEvidenceRef:'fixture:unratified-owner-observation'};
  return {declaration:{...body,declarationCid:cid(body)},translator};
}
const AB=candidate('fixture:translator-family:ab',ab,A,B),ALT=candidate('fixture:translator-family:alternate',abAlternate,A,B),BC=candidate('fixture:translator-family:bc',bc,B,C),OTHER=candidate('fixture:translator-family:other-bc',bcOther,Bother,C),SHADOW=candidate('fixture:translator-family:shadow-bc',bcShadow,Bshadow,C),BA=candidate('fixture:translator-family:ba',ba,B,A),DEPRECATED=candidate('fixture:translator-family:ab',ab,A,B,{state:'deprecated',supersededBy:[abSuccessor.cid]}),SUCCESSOR=candidate('fixture:translator-family:ab',abSuccessor,A,B,{supersedes:[ab.cid]}),READONLY=candidate('fixture:translator-family:bc',bc,B,C,{modes:['read_projection']});
const catalog=(entries,complete=true)=>({entries,complete,snapshotCid:cid({complete,declarations:entries.map(x=>x.declaration.declarationCid).sort()})});
const request=(source,target,{mode='read_projection',artifactFamily='rosetta.matrix',chain=[]}={})=>({source,target,mode,artifactFamily,chain});
const result=(outcome,detail,refs=[])=>({outcome,detail,selectedDeclarationCids:refs});

// Candidate-only, read-only characterization. The caller supplies exact catalog/lifecycle evidence.
function evaluate(cat,req){
  if(cat.snapshotCid!==cid({complete:cat.complete,declarations:cat.entries.map(x=>x.declaration.declarationCid).sort()}))return result('INVALID_EVIDENCE','catalog digest mismatch');
  const seen=new Map();
  for(const entry of cat.entries){
    const d=entry.declaration,{declarationCid,...body}=d,t=entry.translator;
    if(declarationCid!==cid(body)||seen.has(declarationCid)||!verifyTileIntegrity(t).ok||d.translatorRevisionCid!==t.cid||!d.familyRid||!d.ownerEvidenceRef||d.chainComposition!=='explicit_exact_join'||!t.payload.applicability.includes(d.artifactFamily))return result('INVALID_EVIDENCE','declaration or translator binding mismatch');
    if(d.sourceWindow.length!==1||d.targetWindow.length!==1||d.transitions.length!==1||!equal(d.transitions[0].source,d.sourceWindow[0])||!equal(d.transitions[0].target,d.targetWindow[0])||d.sourceWindow[0].version!==t.payload.fromVersion||d.targetWindow[0].version!==t.payload.toVersion)return result('INVALID_EVIDENCE','finite transition window inconsistent with exact translator tile');
    seen.set(declarationCid,d);
  }
  function admits(d,source,target){return d.lifecycle.state==='active'&&d.artifactFamily===req.artifactFamily&&d.applicationModes.includes(req.mode)&&d.transitions.some(x=>equal(x.source,source)&&equal(x.target,target));}
  if(!req.chain.length){
    if(!cat.complete)return result('UNKNOWN','incomplete supplied candidate catalog');
    const matches=[...seen.values()].filter(d=>admits(d,req.source,req.target)).map(d=>d.declarationCid).sort();
    if(matches.length===0)return result('NO_MATCH','no eligible direct declaration');
    if(matches.length>1)return result('AMBIGUOUS','multiple eligible declarations; no implicit selection',matches);
    return result('APPLICABLE_CANDIDATE','one eligible direct declaration in this bounded supplied catalog',matches);
  }
  if(req.chain.length>4)return result('UNSUPPORTED','candidate chain bound exceeded');
  let current=req.source;const visited=new Set([canonicalizeJson(current)]);
  for(const ref of req.chain){
    const d=seen.get(ref);if(!d)return result('UNKNOWN','exact pinned declaration absent');
    if(d.lifecycle.state!=='active')return result('INELIGIBLE','lifecycle excludes new application; no implicit successor');
    const next=d.transitions[0].target;
    if(!admits(d,current,next))return result('INELIGIBLE','artifact, application mode or exact source state mismatch');
    const key=canonicalizeJson(next);if(visited.has(key))return result('UNSUPPORTED','candidate bounded acyclic chain only');
    visited.add(key);current=next;
  }
  return equal(current,req.target)?result('APPLICABLE_CANDIDATE','exact pinned chain applicable in supplied evidence',req.chain):result('INELIGIBLE','chain does not terminate in exact requested state');
}
const pin=(...xs)=>xs.map(x=>x.declaration.declarationCid);
const cases=[
 ['unique',catalog([AB]),request(A,B),'APPLICABLE_CANDIDATE'],
 ['same version label different revision',catalog([AB,ALT]),request(A,B),'AMBIGUOUS'],
 ['incomplete catalog',catalog([AB],false),request(A,B),'UNKNOWN'],
 ['complete no match',catalog([AB]),request(B,C),'NO_MATCH'],
 ['pinned chain',catalog([AB,BC],false),request(A,C,{chain:pin(AB,BC)}),'APPLICABLE_CANDIDATE'],
 ['cross-family same version label',catalog([AB,OTHER]),request(A,C,{chain:pin(AB,OTHER)}),'INELIGIBLE'],
 ['same family and version with different state CID',catalog([AB,SHADOW]),request(A,C,{chain:pin(AB,SHADOW)}),'INELIGIBLE'],
 ['wrong terminal',catalog([AB]),request(A,C,{chain:pin(AB)}),'INELIGIBLE'],
 ['missing pinned declaration',catalog([AB]),request(A,C,{chain:pin(AB,BC)}),'UNKNOWN'],
 ['deprecated no automatic successor',catalog([DEPRECATED,SUCCESSOR]),request(A,B,{chain:pin(DEPRECATED)}),'INELIGIBLE'],
 ['explicit active successor',catalog([DEPRECATED,SUCCESSOR]),request(A,B,{chain:pin(SUCCESSOR)}),'APPLICABLE_CANDIDATE'],
 ['application mode mismatch',catalog([AB,READONLY]),request(A,C,{chain:pin(AB,READONLY),mode:'migration_proposal'}),'INELIGIBLE'],
 ['artifact family mismatch',catalog([AB]),request(A,B,{chain:pin(AB),artifactFamily:'rosetta.concept'}),'INELIGIBLE'],
 ['cycle',catalog([AB,BA]),request(A,A,{chain:pin(AB,BA)}),'UNSUPPORTED'],
 ['bound',catalog([AB]),request(A,C,{chain:Array(5).fill(AB.declaration.declarationCid)}),'UNSUPPORTED'],
 ['duplicate declaration',catalog([AB,AB]),request(A,B),'INVALID_EVIDENCE'],
];
const forged=structuredClone(AB);forged.declaration.familyRid='fixture:forged-family';cases.push(['forged declaration hash',catalog([forged]),request(A,B),'INVALID_EVIDENCE']);
const wrongVersion=structuredClone(AB);const {declarationCid:omitted,...bad}=wrongVersion.declaration;bad.sourceWindow=[B];bad.transitions=[{source:B,target:B}];wrongVersion.declaration={...bad,declarationCid:cid(bad)};cases.push(['version window exceeds exact tile',catalog([wrongVersion]),request(B,B),'INVALID_EVIDENCE']);
const corrupt=structuredClone(AB);corrupt.translator.payload.mappings[0].formula='changed';cases.push(['forged translator content',catalog([corrupt]),request(A,B),'INVALID_EVIDENCE']);
const results=cases.map(([id,cat,req,expected])=>{const actual=evaluate(cat,req);assert.equal(actual.outcome,expected,id);assert.equal(canonicalizeJson(actual),canonicalizeJson(evaluate(cat,req)),id+' repeat');return {id,expected,actual}});
const reversed=evaluate(catalog([ALT,AB]),request(A,B));assert.deepEqual(reversed,results[1].actual);
console.log(JSON.stringify({proposalVersion:1,scope:'candidate applicability only; no execution or governance authority',actualCoreWitness:{versionTupleLabel:ab.payload.translatorId,revisionCids:[ab.cid,abAlternate.cid],distinct:true,integrityVerified:true},fixtureDeclarations:[AB,ALT,BC,OTHER,SHADOW,BA,DEPRECATED,SUCCESSOR,READONLY].map(x=>x.declaration),cases:results,repeatAndDiscoveryPermutationEqual:true}));
