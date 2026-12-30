import { compileEvidenceContract, evidenceRefSchema as ref, evidenceRefsSchema as refs, supportedEvidenceSchema as support, evidenceIdentitySchema as identity, evidenceObjectSchema as object, evidenceProfileSchema as profile, evidenceTimestampSchema as timestamp, nullableEvidenceSchema as nullable, type EvidenceIdentity } from './evidence-contract-validation.js';
import { createGovernedRecord, verifyGovernedRecord, governedArray as array, governedEnum as enumeration, governedRecordIdSchema as recordId } from './governed-evidence-identity.js';

export const ACTIVATION_CANDIDATE_PROFILE = 'activation.candidate-evaluation.v1';
const freshness = ['current', 'stale', 'superseded', 'unknown'] as const;
const rights = ['admissible', 'restricted', 'denied', 'unknown'] as const;
const hydration = ['not_required', 'required', 'unknown'] as const;
const hydrationOutcomes = ['avoided', 'completed', 'failed', 'declined', 'unmeasured'] as const;
const ambiguity = ['clear', 'near_tie', 'ambiguous', 'insufficient_evidence'] as const;
const dispositions = ['selected', 'rejected', 'suppressed', 'deferred', 'abstained'] as const;
export interface ActivationCandidateEvaluation {
  recordId: string;
  profile: { id: typeof ACTIVATION_CANDIDATE_PROFILE; version: '1.0.0' };
  evaluationRef: string;
  queryRef: string | null;
  taskRef: string | null;
  conceptSignatureRefs: string[];
  candidate: EvidenceIdentity;
  candidateProfileRef: string | null;
  observations: { dimensionRef: string; state: 'observed' | 'unknown'; value: number | string | boolean | null; unitRef: string | null; evidenceRefs: string[]; reasonRefs: string[] }[];
  freshness: { state: typeof freshness[number]; evidenceRefs: string[] };
  rights: { outcome: typeof rights[number]; scopeRef: string; policyRef: string | null; evidenceRefs: string[] };
  hydration: { requirement: typeof hydration[number]; outcome: typeof hydrationOutcomes[number]; tokenEstimate: number | null; latencyMs: number | null; costRef: string | null; evidenceRefs: string[] };
  ambiguity: { state: typeof ambiguity[number]; comparisonRefs: string[]; evidenceRefs: string[] };
  disposition: typeof dispositions[number];
  reasonRefs: string[];
  rationaleRef: string | null;
  evidenceRefs: string[];
  evaluationRefs: string[];
  policyRefs: string[];
  provenanceRefs: string[];
  receiptRefs: string[];
  observedAt: string;
  recordedAt: string;
  supersedesRef: string | null;
}
const scalar = { anyOf: [{ type: 'number' }, { type: 'string', minLength: 1, maxLength: 2048 }, { type: 'boolean' }] };
const nonNegative = { type: 'number', minimum: 0 };
export const ACTIVATION_CANDIDATE_EVALUATION_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#', $id: 'urn:rosetta:activation.candidate-evaluation.v1',
  title: 'Candidate public activation evaluation evidence v1',
  ...object({
    recordId, profile: profile(ACTIVATION_CANDIDATE_PROFILE), evaluationRef: ref,
    queryRef: nullable(ref), taskRef: nullable(ref), conceptSignatureRefs: refs, candidate: identity, candidateProfileRef: nullable(ref),
    observations: array(object({ dimensionRef: ref, state: enumeration(['observed', 'unknown']), value: nullable(scalar), unitRef: nullable(ref), evidenceRefs: refs, reasonRefs: support })),
    freshness: object({ state: enumeration(freshness), evidenceRefs: refs }),
    rights: object({ outcome: enumeration(rights), scopeRef: ref, policyRef: nullable(ref), evidenceRefs: refs }),
    hydration: object({ requirement: enumeration(hydration), outcome: enumeration(hydrationOutcomes), tokenEstimate: nullable({ type: 'integer', minimum: 0 }), latencyMs: nullable(nonNegative), costRef: nullable(ref), evidenceRefs: refs }),
    ambiguity: object({ state: enumeration(ambiguity), comparisonRefs: refs, evidenceRefs: refs }),
    disposition: enumeration(dispositions), reasonRefs: support, rationaleRef: nullable(ref), evidenceRefs: refs, evaluationRefs: refs, policyRefs: refs, provenanceRefs: support, receiptRefs: support,
    observedAt: timestamp, recordedAt: timestamp, supersedesRef: nullable(recordId)
  })
};
const admit = compileEvidenceContract<ActivationCandidateEvaluation>(ACTIVATION_CANDIDATE_EVALUATION_SCHEMA);
export function parseActivationCandidateEvaluation(input: unknown): ActivationCandidateEvaluation {
  const v = verifyGovernedRecord(admit(input));
  if (!v.queryRef && !v.taskRef && !v.conceptSignatureRefs.length) throw new Error('Activation evaluation requires a query, task or concept signature.');
  if (v.candidate.version === null && v.candidate.cid === null) throw new Error('Candidate requires an exact version or CID.');
  if (Date.parse(v.observedAt) > Date.parse(v.recordedAt) || v.supersedesRef === v.recordId) throw new Error('Invalid evaluation time or supersession.');
  if (new Set(v.observations.map(o => o.dimensionRef)).size !== v.observations.length) throw new Error('Duplicate observation dimension.');
  for (const o of v.observations) {
    if (o.state === 'observed' && (o.value === null || !o.evidenceRefs.length || (typeof o.value === 'number' && o.unitRef === null))) throw new Error('Observed dimensions require a value, evidence and numeric unit.');
    if (o.state === 'unknown' && (o.value !== null || o.unitRef !== null)) throw new Error('Unknown dimension cannot assert a measured value or unit.');
  }
  if (v.freshness.state !== 'unknown' && !v.freshness.evidenceRefs.length) throw new Error('Freshness claim requires evidence.');
  if (v.rights.outcome !== 'unknown' && (!v.rights.policyRef || !v.rights.evidenceRefs.length)) throw new Error('Rights outcome requires scoped policy and evidence.');
  if (v.rights.policyRef !== null && !v.policyRefs.includes(v.rights.policyRef)) throw new Error('Rights policy not bound to the record.');
  const h = v.hydration;
  if ((h.outcome !== 'unmeasured' || h.requirement !== 'unknown' || h.tokenEstimate !== null || h.latencyMs !== null || h.costRef !== null) && !h.evidenceRefs.length) throw new Error('Hydration posture or resource observations require evidence.');
  if ((h.requirement === 'required' && h.outcome === 'avoided') || (h.requirement === 'not_required' && ['completed','failed','declined'].includes(h.outcome))) throw new Error('Hydration requirement and outcome disagree.');
  if (['near_tie', 'ambiguous'].includes(v.ambiguity.state) && (!v.ambiguity.comparisonRefs.length || !v.ambiguity.evidenceRefs.length)) throw new Error('Comparative ambiguity requires attributed alternatives and evidence.');
  if (v.ambiguity.state === 'clear' && !v.ambiguity.evidenceRefs.length) throw new Error('Clear evaluation needs evidence.');
  if (v.disposition === 'selected' && (v.rights.outcome !== 'admissible' || v.ambiguity.state === 'insufficient_evidence' || h.requirement === 'unknown' || ['failed','declined'].includes(h.outcome) || (h.requirement === 'required' && h.outcome !== 'completed'))) throw new Error('Selected disposition conflicts with declared rights, evidence or hydration.');
  return v;
}
export function createActivationCandidateEvaluation(body: Omit<ActivationCandidateEvaluation, 'recordId'>): ActivationCandidateEvaluation {
  return createGovernedRecord(body, parseActivationCandidateEvaluation);
}
