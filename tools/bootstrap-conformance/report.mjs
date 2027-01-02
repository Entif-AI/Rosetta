#!/usr/bin/env node
import { createJiti } from 'jiti';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import console from 'node:console';
import process from 'node:process';
import { validateWorkspacePacks } from '../pack-conformance/validate-packs.mjs';

const sourceRoot = fileURLToPath(new URL('../../', import.meta.url));
const modules = [
  'rosetta-canon',
  'rosetta-cid',
  'rosetta-core',
  'rosetta-tile',
  'rosetta-guard',
  'rosetta-receipts',
  'rosetta-schemas',
  'rosetta-store',
  'rosetta-tapestry',
  'source-substrate',
  'source-registry',
  'source-refinement',
  'ingress-refinery',
];
const alias = Object.fromEntries(
  modules.map((name) => [
    '@entif-ai/' + name,
    path.join(sourceRoot, 'packages', name, 'src/index.ts'),
  ])
);
// Cache loaded source modules, not any proof results. Each report invokes the owner helpers again.
const jiti = createJiti(import.meta.url, { alias, moduleCache: true });
const scenarios = ['pass', 'missing-policy', 'deny', 'fail'];
const source = {
  workspace:
    'packages/rosetta-schemas/src/lib/workspace-contract.ts#inspectWorkspaceBootstrapContract',
  packs: 'tools/pack-conformance/validate-packs.mjs#validateWorkspacePacks',
  schema:
    'packages/ingress-refinery/src/lib/ingress-refinery.ts#buildBootstrapDemoSnapshot -> packages/rosetta-schemas/src/lib/rosetta-schemas.ts#emitConformanceBundle',
  guard:
    'packages/ingress-refinery/src/lib/ingress-refinery.ts#buildBootstrapGateSnapshot (existing inspection scenarios via bootstrap-gate-inspection.ts)',
};
const stable = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const portable = (root, text) =>
  typeof text === 'string' ? text.split(root).join('<workspace>') : text;
const relative = (root, p) =>
  path.relative(root, p).split(path.sep).join('/') || '.';
const makeRow = (id, helper, ownership, result) => ({
  id,
  source: helper,
  ownership,
  ...result,
});
async function consume(id, helper, ownership, execute) {
  try {
    return makeRow(id, helper, ownership, await execute());
  } catch (caught) {
    return makeRow(id, helper, ownership, {
      status: 'error',
      errors: [
        {
          code: 'proof-source-unavailable',
          detail:
            typeof caught?.code === 'string' && /^[A-Z0-9_]+$/.test(caught.code)
              ? caught.code
              : 'Consumed proof could not be executed or decoded; inspect its named helper.',
        },
      ],
      evidenceRefs: [],
      observed: null,
    });
  }
}

export async function runBootstrapConformanceReport({
  scenario = 'pass',
  workspaceRoot = sourceRoot,
} = {}) {
  if (!scenarios.includes(scenario))
    throw new Error('Unsupported bootstrap conformance scenario.');
  const root = path.resolve(workspaceRoot);
  const workspace = await consume(
    'workspace-root',
    source.workspace,
    { role: 'consumed-proof', issues: [43] },
    async () => {
      const { inspectWorkspaceBootstrapContract } = await jiti.import(
        path.join(
          sourceRoot,
          'packages/rosetta-schemas/src/lib/workspace-contract.ts'
        )
      );
      const observed = inspectWorkspaceBootstrapContract(root);
      return {
        status: observed.ok ? 'pass' : 'fail',
        errors: observed.errors,
        evidenceRefs: observed.files
          .filter((f) => f.present)
          .map((f) => f.path),
        observed,
      };
    }
  );
  const packs = await consume(
    'pack-root-integrity',
    source.packs,
    { role: 'consumed-proof', issues: [790, 74] },
    async () => {
      const result = await validateWorkspacePacks(path.join(root, 'packs'));
      const errors = result.errors.map((e) => ({
        code: e.code,
        path: relative(root, e.root),
        detail: portable(root, e.detail),
      }));
      const observed = {
        ok: result.ok,
        packs: result.packs
          .map((p) => ({
            path: relative(root, p.root),
            id: p.manifest?.id ?? null,
            docId: p.manifest?.doc_id ?? null,
            declaredPackId: p.manifest?.pack_id ?? null,
            computedPackId: p.computedPackId,
            ok: p.ok,
          }))
          .sort((a, b) => stable(a.path, b.path)),
      };
      if (result.packs.length === 0 && result.ok)
        errors.push({
          code: 'pack-evidence-empty',
          detail: 'No repo-local Pack root was observed.',
        });
      return {
        status: errors.length ? (result.ok ? 'blocked' : 'fail') : 'pass',
        errors,
        evidenceRefs: observed.packs.map((p) => p.path + '/pack.json'),
        observed,
      };
    }
  );
  const schema = await consume(
    'schema-conformance',
    source.schema,
    { role: 'consumed-proof', issues: [680, 240] },
    async () => {
      const { buildBootstrapDemoSnapshot } = await jiti.import(
        path.join(
          sourceRoot,
          'packages/ingress-refinery/src/lib/ingress-refinery.ts'
        )
      );
      const { SUPPORTED_TILE_KIND_REQUIRED_FIELDS } = await jiti.import(
        path.join(
          sourceRoot,
          'packages/rosetta-schemas/src/lib/rosetta-schemas.ts'
        )
      );
      // Owner demo already calls emitConformanceBundle on its ten actual bootstrap tiles.
      // Only expose the deterministic bundle, excluding the demo's ephemeral signing key/signature.
      const { conformanceBundle: bundle } = buildBootstrapDemoSnapshot();
      const entries = bundle.entries.map((e) => ({
        cid: e.cid,
        kind: e.kind,
        conforms: e.conforms,
        errors: e.errors,
      }));
      const unknown = entries.filter(
        (e) => !Object.hasOwn(SUPPORTED_TILE_KIND_REQUIRED_FIELDS, e.kind)
      );
      const errors = entries
        .filter((e) => !e.conforms)
        .flatMap((e) =>
          e.errors.map((detail) => ({
            code: 'schema-violation',
            cid: e.cid,
            detail,
          }))
        );
      for (const e of unknown)
        errors.push({
          code: 'schema-kind-unregistered',
          cid: e.cid,
          detail: e.kind,
        });
      if (
        entries.length === 0 ||
        bundle.summary.conforms + bundle.summary.violations !==
          entries.length ||
        bundle.summary.violations !== entries.filter((e) => !e.conforms).length
      )
        errors.push({
          code: 'schema-coverage-unavailable',
          detail: 'Schema bundle has absent or inconsistent entry counts.',
        });
      const observed = {
        bundleId: bundle.bundleId,
        shapeGraphCid: bundle.shapeGraphCid,
        summary: bundle.summary,
        entries,
        validationScope:
          'Payload/required-field checks and emitted starter SHACL shape graph; not full RDF/SHACL execution or tile integrity certification.',
      };
      return {
        status: errors.length ? 'fail' : 'pass',
        errors,
        evidenceRefs: [bundle.shapeGraphCid, ...entries.map((e) => e.cid)],
        observed,
      };
    }
  );
  const guard = await consume(
    'guarded-bootstrap-proof',
    source.guard,
    { role: 'consumed-proof', issues: [1020, 722, 158, 801] },
    async () => {
      const { buildBootstrapGateSnapshot } = await jiti.import(
        path.join(
          sourceRoot,
          'packages/ingress-refinery/src/lib/ingress-refinery.ts'
        )
      );
      const { buildBootstrapGateInspectionReport } = await jiti.import(
        path.join(
          sourceRoot,
          'packages/ingress-refinery/src/lib/bootstrap-gate-inspection.ts'
        )
      );
      const { createPolicy } = await jiti.import(
        path.join(sourceRoot, 'packages/rosetta-core/src/index.ts')
      );
      // Reuse named source-owner pass/deny/fail scenarios; missing-policy is the existing #722 closure-member regression.
      const gate =
        scenario === 'missing-policy'
          ? buildBootstrapGateSnapshot({
              additionalPolicyCids: [
                createPolicy(
                  'bootstrap echo missing external policy',
                  'allow',
                  [],
                  ['builtin.echo']
                ).cid,
              ],
            })
          : buildBootstrapGateInspectionReport(scenario).bootstrapGate;
      const claimVerdicts =
        gate.receipt?.payload.claims.map((c) => ({
          claimType: c.claimType,
          verdict: c.verdict,
        })) ?? [];
      const observed = {
        processStatus: gate.status,
        processVerdict: gate.verdict,
        guard: gate.guard,
        steps: gate.steps,
        receiptCid: gate.receipt?.cid ?? null,
        receiptClaimVerdicts: claimVerdicts,
        receiptBundleVerification: gate.receiptBundleVerification,
        closureArtifact: gate.closureArtifact,
        bundleId: gate.receiptBundle.bundleId,
        closureCids: gate.receiptBundle.closureCids,
        validationScope:
          'Local unsigned builtin.echo receipt/closure fixture; external signed-route authority is not exercised.',
      };
      const errors = gate.errors.map((detail) => ({
        code: 'guarded-proof',
        detail,
      }));
      const closurePass =
        gate.status === 'pass' &&
        gate.verdict === 'pass' &&
        gate.steps.length > 0 &&
        gate.steps.every(
          (step) => step.status === 'pass' && Boolean(step.artifactCid)
        ) &&
        Boolean(gate.receipt?.cid) &&
        claimVerdicts.length > 0 &&
        claimVerdicts.every((c) => c.verdict === 'pass') &&
        gate.receiptBundleVerification.ok &&
        gate.closureArtifact.exists;
      if (gate.status === 'pass' && !closurePass)
        errors.push({
          code: 'required-closure-evidence-unavailable',
          detail:
            'Process pass lacks required verified receipt/closure evidence.',
        });
      return {
        status: closurePass
          ? 'pass'
          : gate.status === 'fail'
          ? 'fail'
          : 'blocked',
        errors,
        evidenceRefs: [
          ...new Set(
            gate.steps.flatMap((step) =>
              step.artifactCid ? [step.artifactCid] : []
            )
          ),
        ],
        observed,
      };
    }
  );
  const rows = [workspace, packs, schema, guard];
  return {
    reportVersion: 1,
    scope: 'local bootstrap fixture conformance evidence',
    scenario,
    ownership: {
      role: 'harness-local-composition',
      issue: 1205,
      parent: 240,
      independentReleasePolicy: [43, 790, 680],
      futureRunEvidence: 1038,
    },
    allRowsPass: rows.every((row) => row.status === 'pass'),
    rows,
  };
}

export async function cli(
  argv = process.argv.slice(2),
  { log = console.log, error = console.error } = {}
) {
  if (
    argv.length > 1 ||
    (argv.length === 1 && !argv[0].startsWith('--scenario='))
  ) {
    error(
      'Usage: node tools/bootstrap-conformance/report.mjs [--scenario=pass|missing-policy|deny|fail]'
    );
    return 2;
  }
  const scenario = argv.length ? argv[0].slice('--scenario='.length) : 'pass';
  if (!scenarios.includes(scenario)) {
    error('Unsupported bootstrap conformance scenario.');
    return 2;
  }
  const report = await runBootstrapConformanceReport({ scenario });
  log(JSON.stringify(report, null, 2));
  return report.allRowsPass ? 0 : 1;
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exitCode = await cli();
