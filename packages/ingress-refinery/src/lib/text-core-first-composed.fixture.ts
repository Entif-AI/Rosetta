import { createHash } from 'node:crypto';
import {
  createAction,
  createEvaluation,
  createPolicy,
  createRun,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createLifecycleReceipt,
  createPromotionGenesis,
  createPromotionTransition,
} from '@entif-ai/rosetta-receipts';
import { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';
import { refineTextToObservationArtifacts } from './ingress-refinery.js';

// The scopes and policy are synthetic fixture data, not operational grants.
export const allowedScope = 'tenant:fixture-alpha';
export const deniedScope = 'tenant:fixture-beta';
export const rawText = 'Alpha β. Source text.';
export const sha256 = (bytes: string | Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');

export function composeFixture() {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture.local',
    recordLocalId: 'text-core-first-proof',
    stableLocators: ['local://fixture/text-core-first-proof'],
    recordType: 'text',
    publicationStatus: 'fixture',
    metadataBlob: { title: 'Synthetic source fixture' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: 'text-core-first-proof-v1',
      manifestationKind: 'text',
      mediaType: 'text/plain',
      byteHashes: { sha256: sha256(rawText) },
      accessRequirements: [allowedScope],
      structureProfile: 'text/plain@v1',
    },
    [record.cid]
  );
  const policy = createPolicy(
    'Synthetic Text-Core fixture policy',
    'allow',
    [{ field: 'scope', operator: 'eq', value: allowedScope }],
    ['fixture.text-core']
  );
  const refined = refineTextToObservationArtifacts(
    record,
    manifestation,
    rawText,
    [policy.cid]
  );
  const extract = refined.derivedArtifacts.find(
    (item) => item.payload.derivationKind === 'extract'
  );
  if (!extract) throw new Error('Existing refinery did not emit an extract.');
  const sourceTiles: TileEnvelope[] = [
    record,
    manifestation,
    refined.fetchReceipt,
    refined.normalizationReceipt,
    refined.evaluationReceipt,
    refined.trustMatrix,
    refined.canonicalArtifact,
    refined.observation,
    refined.transformReceipt,
    extract,
  ];
  const originalSource = structuredClone(sourceTiles);

  const run = createRun('Synthetic Text-Core source proof');
  const step = createAction(run.cid, 'Inspect exact derived source extract');
  const check = createEvaluation('Fixture source and lineage check', 'pass', [
    step.cid,
    extract.cid,
    refined.observation.cid,
  ]);
  const lifecycleReceipt = createLifecycleReceipt({
    run,
    step,
    artifacts: [extract],
    check,
    policies: [policy],
    outcome: 'pass',
    statement: 'Scoped source-extract fixture check completed.',
  });
  const prior = createPromotionGenesis(extract, 'active');
  const promotionInput = {
    subject: extract,
    priorStateTile: prior,
    kind: 'promote' as const,
    evidenceRefs: [
      ...sourceTiles.filter((item) => item.cid !== extract.cid),
      run,
      step,
      check,
      lifecycleReceipt,
    ],
    policies: [policy],
  };
  const promotion = createPromotionTransition(promotionInput);
  if ('block' in promotion) throw new Error(promotion.reason);
  const bundle = buildReceiptBundle(promotion.receipt);
  const tapestry = compileReceiptBundleTapestry(
    bundle.receiptCid,
    bundle.subjectCids,
    bundle.evidenceCids,
    bundle.policyCids,
    allowedScope
  );
  const tiles: TileEnvelope[] = [
    ...sourceTiles,
    run,
    step,
    check,
    lifecycleReceipt,
    prior,
    policy,
    promotion.nextStateTile,
    promotion.receipt,
    tapestry,
  ];
  // This is an explicit read of the existing emitted manifest references.
  const requested = [
    tapestry.cid,
    ...tapestry.payload.tapestries,
    ...tapestry.payload.stablePrefix,
    ...tapestry.payload.dynamicTail,
  ];
  return {
    record,
    manifestation,
    refined,
    extract,
    sourceTiles,
    originalSource,
    run,
    step,
    check,
    policy,
    lifecycleReceipt,
    prior,
    promotionInput,
    promotion,
    bundle,
    tapestry,
    tiles,
    requested,
  };
}

export type Fixture = ReturnType<typeof composeFixture>;

export function fixtureStore(
  fixture: Fixture,
  options: { missingCid?: string; deniedCid?: string } = {}
): InMemoryTileStore {
  const store = new InMemoryTileStore();
  for (const tile of fixture.tiles) {
    if (tile.cid !== options.missingCid) {
      store.put(tile, [
        tile.cid === options.deniedCid ? deniedScope : allowedScope,
      ]);
    }
  }
  return store;
}
