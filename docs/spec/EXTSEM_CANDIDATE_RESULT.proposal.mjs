import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Ajv } from 'ajv';

// Reference implementation for the proposed fixture contract, not a registered
// Rosetta validator or a canonicalization/admission path.
const schema = JSON.parse(readFileSync(new URL('./EXTSEM_CANDIDATE_RESULT.proposal.schema.json', import.meta.url), 'utf8'));
const validateShape = new Ajv({ strict: false, allErrors: false, coerceTypes: false, useDefaults: false, removeAdditional: false }).compile(schema);
const CID = /^cidv1-sha256-[a-f0-9]{64}$/u;
export class CandidateResultError extends Error {
  constructor(code) { super(code); this.name = 'CandidateResultError'; this.code = code; }
}
function requireCondition(ok, code) { if (!ok) throw new CandidateResultError(code); }
const notBlank = v => typeof v === 'string' && v.trim().length > 0;
const equalOrder = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => item === b[index]);
function positiveLimit(value) { return Number.isSafeInteger(value) && value > 0; }

// Scan string tokens before accepting JSON.parse's last-key-wins semantics.
// The final JSON.parse still owns full syntax validation. Depth is a caller
// budget, rather than a protocol-wide restriction on expressive content.
function scan(raw, maxDepth) {
  const frames = [];
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw[i];
    if (c === '{' || c === '[') {
      frames.push(c === '{' ? new Set() : null);
      requireCondition(frames.length <= maxDepth, 'depth-budget');
    } else if (c === '}' || c === ']') frames.pop();
    else if (c === '"') {
      const start = i;
      i += 1;
      for (; i < raw.length; i += 1) {
        if (raw[i] === '\\') i += 1;
        else if (raw[i] === '"') break;
      }
      requireCondition(i < raw.length, 'invalid-json');
      let next = i + 1;
      while (next < raw.length && /[ \t\r\n]/u.test(raw[next])) next += 1;
      const frame = frames.at(-1);
      if (raw[next] === ':' && frame instanceof Set) {
        let key;
        try { key = JSON.parse(raw.slice(start, i + 1)); } catch { throw new CandidateResultError('invalid-json'); }
        requireCondition(!frame.has(key), 'duplicate-json-key');
        frame.add(key);
      }
    }
  }
}
function decode(raw, limits) {
  requireCondition(typeof raw === 'string' && raw.isWellFormed(), 'invalid-unicode');
  requireCondition(Buffer.byteLength(raw, 'utf8') <= limits.maxBytes, 'byte-budget');
  scan(raw, limits.maxDepth);
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new CandidateResultError('invalid-json'); }
  requireCondition(validateShape(parsed), 'shape-invalid');
  const stack = [parsed];
  while (stack.length) {
    const value = stack.pop();
    if (typeof value === 'string') requireCondition(value.isWellFormed(), 'invalid-unicode');
    else if (typeof value === 'number') requireCondition(Number.isFinite(value), 'invalid-json-number');
    else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        requireCondition(key.isWellFormed(), 'invalid-unicode');
        stack.push(item);
      }
    }
  }
  return parsed;
}
function freezeTree(value) {
  const stack = [value];
  while (stack.length) {
    const object = stack.pop();
    if (object && typeof object === 'object') {
      for (const child of Object.values(object)) if (child && typeof child === 'object') stack.push(child);
      Object.freeze(object);
    }
  }
  return value;
}

/**
 * Caller supplies its own locally verified package, pinned contract, exact
 * assigned source spans and prior/receipt bindings. Never populate this object
 * from the returned worker JSON. The resolver is a fixture seam for the upstream
 * export/support owners; this function performs no I/O, canonicalization or
 * authorization and does not assert that a correspondence is semantically true.
 */
export function inspectCandidateResult(raw, local) {
  const limits = local?.limits;
  requireCondition(limits && ['maxBytes','maxDepth','maxEntries','maxReferences'].every(k => positiveLimit(limits[k])), 'local-limits-invalid');
  requireCondition(CID.test(local.sourcePackageCid) && CID.test(local.contractBundleCid)
    && notBlank(local.methodRef) && local.slots instanceof Map && local.supports instanceof Map
    && local.priorCandidates instanceof Map && local.checkerReceipts instanceof Map, 'local-binding-invalid');
  const value = decode(raw, limits);
  requireCondition(value.candidates.length + value.diagnostics.length <= limits.maxEntries, 'entry-budget');
  requireCondition(value.sourcePackageCid === local.sourcePackageCid, 'package-binding');
  requireCondition(value.contractBundleCid === local.contractBundleCid, 'contract-binding');
  requireCondition(value.methodRef === local.methodRef, 'method-binding');
  requireCondition(notBlank(value.resultId) && notBlank(value.workerReportedRef), 'blank-identity');
  let references = 0;
  const usedSupportRefs = new Set();
  const usedReceiptRefs = new Set();
  const use = refs => {
    for (const ref of refs) {
      requireCondition(notBlank(ref), 'blank-reference');
      references += 1;
      requireCondition(references <= limits.maxReferences, 'reference-budget');
    }
  };
  const slotFor = ref => {
    use([ref]);
    const slot = local.slots.get(ref);
    requireCondition(slot && Array.isArray(slot.sourceSupportRefs) && slot.targets instanceof Map
      && Array.isArray(slot.priorCandidateRefs), 'assignment-slot-unresolved');
    return slot;
  };
  const resolve = (refs, role) => {
    use(refs);
    for (const ref of refs) {
      const binding = local.supports.get(ref);
      requireCondition(binding?.state === 'verified' && binding.packageCid === local.sourcePackageCid
        && CID.test(binding.sourceRecordCid) && CID.test(binding.sourceManifestationCid)
        && CID.test(binding.observationCid), 'source-support-unresolved');
      requireCondition(Array.isArray(binding.roles) && binding.roles.includes(role), 'source-support-role');
      usedSupportRefs.add(ref);
    }
  };
  const targetFor = (slot, profileRef) => {
    use([profileRef]);
    const eligible = slot.targets.get(profileRef);
    requireCondition(eligible && Array.isArray(eligible.boundSupportRefs), 'target-profile-outside-contract');
    return eligible;
  };
  const candidates = new Map();
  const ids = new Set();
  for (const c of value.candidates) {
    requireCondition(notBlank(c.id) && !ids.has(c.id), 'duplicate-or-blank-result-id');
    ids.add(c.id);
    candidates.set(c.id, c);
  }
  for (const c of value.candidates) {
    const slot = slotFor(c.slotRef);
    requireCondition(equalOrder(c.sourceSupportRefs, slot.sourceSupportRefs), 'assigned-source-support-mismatch');
    resolve(c.sourceSupportRefs, 'source');
    const t = targetFor(slot, c.target.profileRef);
    if (c.target.kind === 'bound') {
      requireCondition(equalOrder(c.target.supportRefs, t.boundSupportRefs), 'assigned-target-support-mismatch');
      resolve(c.target.supportRefs, 'target');
    }
    const m = c.correspondence;
    requireCondition(notBlank(m.scope), 'mapping-scope-empty');
    for (const field of [m.assumptions,m.preserved,m.lost,m.unknown]) requireCondition(field.every(notBlank), 'blank-mapping-field');
    requireCondition((m.kind === 'unavailable-mapping') === (c.target.kind === 'unavailable'), 'unavailable-target-conflict');
    if (m.kind === 'exact-equivalence') requireCondition(m.direction === 'bidirectional', 'exact-direction');
    if (m.kind === 'directional-refinement') requireCondition(['source-to-target','target-to-source'].includes(m.direction), 'directional-refinement-direction');
    if (['failed-mapping','unavailable-mapping'].includes(m.kind)) requireCondition(m.direction === 'not-applicable', 'failed-or-unavailable-direction');
    else requireCondition(m.direction !== 'not-applicable', 'candidate-direction-missing');
    if (m.kind === 'lossy-correspondence') requireCondition(m.lost.length > 0, 'loss-declaration-missing');
    if (c.target.kind === 'unavailable') {
      requireCondition(notBlank(c.target.reason) && c.target.minimumMissingEvidence.every(notBlank) && m.unknown.length > 0, 'unavailable-evidence-missing');
    }
    use(c.alternativeCandidateIds);
    for (const ref of c.alternativeCandidateIds) requireCondition(ref !== c.id && candidates.get(ref)?.slotRef === c.slotRef, 'alternative-candidate-unresolved');
    if (c.attempt.status === 'worker-reported') {
      const a = c.attempt;
      requireCondition(notBlank(a.tool) && notBlank(a.version) && (a.reportRef === null || notBlank(a.reportRef)), 'checker-report-incomplete');
      const allowed = new Set([...c.sourceSupportRefs, ...(c.target.kind === 'bound' ? c.target.supportRefs : [])]);
      use(a.inputSupportRefs);
      requireCondition(a.inputSupportRefs.every(ref => allowed.has(ref)), 'checker-input-outside-candidate');
      if (a.localReceiptRef !== null) {
        use([a.localReceiptRef]);
        const receipt = local.checkerReceipts.get(a.localReceiptRef);
        requireCondition(receipt?.state === 'verified' && receipt.packageCid === local.sourcePackageCid
          && receipt.contractBundleCid === local.contractBundleCid && receipt.slotRef === c.slotRef
          && receipt.tool === a.tool && receipt.version === a.version && receipt.outcome === a.outcome
          && equalOrder(receipt.inputSupportRefs, a.inputSupportRefs), 'checker-receipt-binding');
        usedReceiptRefs.add(a.localReceiptRef);
      }
    }
    if (c.correction !== null) {
      const q = c.correction;
      use([q.priorResultRef, q.priorCandidateId, ...q.clarifyingSupportRefs]);
      const priorKey = JSON.stringify([q.priorResultRef, q.priorCandidateId]);
      requireCondition(q.priorResultRef !== value.resultId && slot.priorCandidateRefs.includes(priorKey)
        && local.priorCandidates.get(priorKey)?.state === 'recorded-candidate', 'correction-prior-binding');
      requireCondition(q.clarifyingSupportRefs.every(ref => c.sourceSupportRefs.includes(ref)), 'correction-source-binding');
    }
  }
  for (const d of value.diagnostics) {
    requireCondition(notBlank(d.id) && !ids.has(d.id), 'duplicate-or-blank-result-id');
    ids.add(d.id);
    const slot = slotFor(d.slotRef);
    const refs = d.source.kind === 'qualified' ? d.source.supportRefs : d.source.knownPartialSupportRefs;
    requireCondition(refs.every(ref => slot.sourceSupportRefs.includes(ref)), 'diagnostic-source-outside-assignment');
    resolve(refs, 'source');
    if (d.source.kind === 'unresolved') requireCondition(notBlank(d.source.reason), 'diagnostic-unresolved-reason');
    requireCondition(notBlank(d.whyInsufficient) && d.minimumMissingEvidence.every(notBlank), 'diagnostic-evidence-missing');
    if (d.attemptedTargetProfileRef !== null) targetFor(slot, d.attemptedTargetProfileRef);
    use(d.candidateIds);
    for (const ref of d.candidateIds) requireCondition(candidates.get(ref)?.slotRef === d.slotRef, 'diagnostic-candidate-unresolved');
  }

  // A worker-reported result ID does not become a CID. Opaque proposed target
  // JSON remains inert; no nested content is imported as canonical evidence.
  return freezeTree({
    posture: 'candidate-only',
    rawResult: { utf8Bytes: Buffer.byteLength(raw, 'utf8'), sha256: createHash('sha256').update(raw, 'utf8').digest('hex') },
    result: value,
    referenceCheck: { supportRefs: usedSupportRefs.size, checkerReceiptRefs: usedReceiptRefs.size },
  });
}
