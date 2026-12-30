import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runAdmission, runReconciliation } from './closeout-trigger.mjs';
import {
  ADMISSION_CONTEXT,
  admissionDescription,
  approvalMarker,
} from './contract-closeout.mjs';

const head = 'a'.repeat(40),
  base = 'b'.repeat(40),
  merge = 'c'.repeat(40),
  drift = 'd'.repeat(40);
const repository = {
  id: 123,
  full_name: 'Entif-AI/Rosetta',
  default_branch: 'main',
};
const owner = 'Entif-AI',
  repo = 'Rosetta';
const sourceId = 11,
  trustedId = 12,
  sourceRunId = 21,
  trustedRunId = 22;
const runUrl = 'https://github.com/Entif-AI/Rosetta/actions/runs/22';
const signalPath = '.github/workflows/pr-closeout-signal.yml',
  trustedPath = '.github/workflows/pr-closeout.yml';
const created = '2026-12-30T09:00:00Z',
  mergedAt = '2026-12-30T10:00:00Z',
  after = '2026-12-30T11:00:00Z';
const pending = {
  number: 1911,
  disposition: 'pending_human',
  reason: 'Maintainer acceptance remains independently pending.',
};
const accepted = {
  number: 1911,
  disposition: 'accepted',
  closureAuthority: 'explicit-merge-closeout',
  evidence: ['https://github.com/Entif-AI/Rosetta/actions/runs/99'],
};
const contract = (entry = pending) => ({
  version: 1,
  program: 'general',
  issues: [entry],
});
const fence = String.fromCharCode(96).repeat(3);
const body = (entry = pending) =>
  'Refs #1911\n\n' +
  fence +
  'closeout-contract\n' +
  JSON.stringify(contract(entry)) +
  '\n' +
  fence;
const clone = (x) => structuredClone(x);
const sourcePull = (fork = false) => ({
  id: 555,
  number: 1914,
  state: 'open',
  merged: false,
  body: body(),
  head: { sha: head, ref: 'candidate', repo: { id: fork ? 321 : 123 } },
  base: { sha: base, ref: 'main', repo: { id: 123 } },
  changed_files: 1,
  commits: 1,
});
const actualFiles = [
  { filename: 'docs/spec/proposal.md', status: 'added', sha: drift },
];
const actualCommits = [
  { sha: head, commit: { message: 'test: normal change' } },
];
const inputs = {
  files: actualFiles,
  commitIds: [head],
  commitMessages: ['test: normal change'],
};
const contextBase = {
  repo: { owner, repo },
  sha: base,
  ref: 'refs/heads/main',
  serverUrl: 'https://github.com',
};

function fixture({ fork = false, acceptedIssue = false } = {}) {
  const f = {
    pull: sourcePull(fork),
    openRows: null,
    writes: [],
    issueWrites: [],
    files: clone(actualFiles),
    commits: clone(actualCommits),
    statusHistory: [],
    comments: new Map([
      [1911, []],
      [1914, []],
    ]),
    issueState: 'open',
    trustedJobs: {
      total_count: 1,
      jobs: [
        {
          name: 'contract-admission',
          status: 'completed',
          conclusion: 'success',
          completed_at: '2026-12-30T09:10:00Z',
        },
      ],
    },
    getCount: 0,
    getHook: null,
    openCount: 0,
    openHook: null,
    pushRange: {
      status: 'ahead',
      behind_by: 0,
      ahead_by: 1,
      total_commits: 1,
      base_commit: { sha: base },
      merge_base_commit: { sha: base },
      commits: [{ sha: merge }],
    },
  };
  if (acceptedIssue) f.pull.body = body(accepted);
  f.signal = {
    id: sourceRunId,
    workflow_id: sourceId,
    path: signalPath,
    event: 'pull_request',
    repository,
    run_attempt: 1,
    head_sha: head,
    head_branch: 'candidate',
    head_repository: { id: f.pull.head.repo.id },
    pull_requests: fork
      ? []
      : [
          {
            id: f.pull.id,
            number: f.pull.number,
            head: f.pull.head,
            base: f.pull.base,
          },
        ],
    status: 'completed',
    conclusion: 'failure',
    artifacts: [
      { path: '../../trusted.mjs', candidateHead: drift, approval: 'forged' },
    ],
  };
  f.trustedRun = {
    id: trustedRunId,
    workflow_id: trustedId,
    path: trustedPath,
    event: 'workflow_run',
    repository,
    head_branch: 'main',
    display_title: 'Closeout admission ' + head,
    head_sha: base,
    conclusion: 'success',
  };
  f.event = {
    ...contextBase,
    eventName: 'workflow_run',
    payload: { repository, action: 'completed', workflow_run: clone(f.signal) },
  };
  f.dispatch = (operation, sha = head, number = '1914') => ({
    ...contextBase,
    eventName: 'workflow_dispatch',
    payload: {
      repository,
      inputs: { operation, pull_number: number, expected_sha: sha },
    },
  });
  f.push = {
    ...contextBase,
    sha: merge,
    eventName: 'push',
    payload: {
      repository,
      ref: 'refs/heads/main',
      before: base,
      after: merge,
      forced: false,
      created: false,
      deleted: false,
    },
  };
  const result = (data) => ({ data: clone(data) });
  f.api = {
    actions: {
      getWorkflow: async ({ workflow_id }) =>
        result(
          workflow_id === 'pr-closeout-signal.yml'
            ? { id: sourceId, path: signalPath }
            : { id: trustedId, path: trustedPath }
        ),
      getWorkflowRun: async ({ run_id }) =>
        result(run_id === sourceRunId ? f.signal : f.trustedRun),
      listWorkflowRuns: async () =>
        result({
          total_count: f.signal.status === 'completed' ? 1 : 0,
          workflow_runs: f.signal.status === 'completed' ? [f.signal] : [],
        }),
      listJobsForWorkflowRun: async ({ run_id }) => {
        assert.equal(run_id, trustedRunId);
        return result(f.trustedJobs);
      },
      downloadArtifact: async () => {
        throw Error('UNTRUSTED ARTIFACT ACCESS');
      },
    },
    pulls: {
      get: async ({ pull_number }) => {
        assert.equal(pull_number, f.pull.number);
        f.getCount++;
        if (f.getHook) f.getHook(f);
        return result(f.pull);
      },
      list: async ({ state, base: branch, page }) => {
        assert.equal(state, 'open');
        assert.equal(branch, 'main');
        f.openCount++;
        if (f.openHook) f.openHook(f);
        return result(
          page === 1
            ? f.openRows ?? (f.pull.state === 'open' ? [f.pull] : [])
            : []
        );
      },
      listFiles: async () => {
        throw Error('use paginate');
      },
      listCommits: async () => {
        throw Error('use paginate');
      },
    },
    repos: {
      createCommitStatus: async (write) => {
        f.writes.push(clone(write));
      },
      listCommitStatusesForRef: async ({ ref, page }) => {
        assert.equal(ref, head);
        return result(page === 1 ? f.statusHistory : []);
      },
      compareCommitsWithBasehead: async ({ basehead }) => {
        if (basehead === base + '...' + merge) return result(f.pushRange);
        if (basehead === merge + '...' + merge)
          return result({
            status: 'identical',
            behind_by: 0,
            base_commit: { sha: merge },
            merge_base_commit: { sha: merge },
          });
        throw Error('unexpected history comparison ' + basehead);
      },
      getBranch: async ({ branch }) => {
        assert.equal(branch, 'main');
        return result({ commit: { sha: merge } });
      },
      listPullRequestsAssociatedWithCommit: async ({ commit_sha, page }) => {
        assert.equal(commit_sha, merge);
        return result(page === 1 ? [{ number: f.pull.number }] : []);
      },
    },
    issues: {
      get: async ({ issue_number }) => {
        assert.equal(issue_number, 1911);
        return result({
          number: 1911,
          state: f.issueState,
          body: f.issueBody ?? 'Original source issue contract.',
          state_reason: f.issueState === 'closed' ? 'completed' : null,
        });
      },
      listComments: async () => {
        throw Error('use paginate');
      },
      createComment: async ({ issue_number, body: text }) => {
        f.issueWrites.push({ type: 'comment', issue_number, body: text });
        f.comments.get(issue_number).push({
          body: text,
          user: { login: 'github-actions[bot]', type: 'Bot' },
        });
      },
      update: async ({ issue_number, state }) => {
        f.issueWrites.push({ type: 'state', issue_number, state });
        f.issueState = state;
      },
    },
    paginate: async (fn, args) => {
      if (fn === f.api.pulls.listFiles) return clone(f.files);
      if (fn === f.api.pulls.listCommits) return clone(f.commits);
      if (fn === f.api.issues.listComments)
        return clone(f.comments.get(args.issue_number));
      if (typeof fn === 'string' && fn.includes('sub_issues')) return [];
      throw Error('unexpected provider pagination');
    },
  };
  f.admission = (context = f.event) =>
    runAdmission({ context, api: f.api, runUrl });
  f.reconciliation = (context = f.push) =>
    runReconciliation({ context, api: f.api });
  f.merge = ({ status = true, approval = true } = {}) => {
    Object.assign(f.pull, {
      state: 'closed',
      merged: true,
      merged_at: mergedAt,
      merge_commit_sha: merge,
      merged_by: { id: 456, login: 'maintainer', type: 'User' },
    });
    if (status)
      f.statusHistory = [
        {
          id: 51,
          context: ADMISSION_CONTEXT,
          state: 'success',
          creator: { login: 'github-actions[bot]', type: 'Bot' },
          description: admissionDescription(f.pull, inputs),
          target_url: runUrl,
          created_at: created,
        },
      ];
    if (acceptedIssue && approval)
      f.comments.get(1914).push({
        body: approvalMarker(f.pull, contract(accepted)),
        user: { login: 'maintainer', type: 'User' },
        created_at: created,
        updated_at: created,
      });
  };
  return f;
}

test('unprivileged producer conclusion/artifacts confer no authority; actual exact contract passes', async () => {
  const f = fixture();
  const result = await f.admission();
  assert.deepEqual(result.errors, []);
  assert.deepEqual(
    f.writes.map((x) => x.state),
    ['pending', 'success']
  );
  assert.ok(
    f.writes.every((x) => x.sha === head && x.context === ADMISSION_CONTEXT)
  );
  assert.equal(
    f.writes.at(-1).description,
    admissionDescription(f.pull, inputs)
  );
  assert.equal(result.snapshotSha256.length, 64);
  assert.equal(f.issueWrites.length, 0);
});

test('fork signal with no provider association binds unique exact live fork/head/ref', async () => {
  const f = fixture({ fork: true });
  assert.deepEqual((await f.admission()).errors, []);
  assert.equal(f.writes.at(-1).sha, head);
});

test('fork awaiting approval remains pending, including manual recovery without a completed exact signal', async () => {
  const f = fixture({ fork: true });
  f.event.payload.action = 'requested';
  f.signal.status = 'waiting';
  assert.equal((await f.admission()).pending, true);
  assert.deepEqual(
    f.writes.map((x) => x.state),
    ['pending']
  );
  assert.equal((await f.admission(f.dispatch('admission'))).pending, true);
  assert.deepEqual(
    f.writes.map((x) => x.state),
    ['pending', 'pending']
  );
  f.signal.status = 'completed';
  // Producer failure still wakes independent validation; it is not acceptance evidence.
  assert.deepEqual((await f.admission()).errors, []);
  assert.deepEqual(
    f.writes.map((x) => x.state),
    ['pending', 'pending', 'pending', 'success']
  );
});

test('same-head edit and restoration with reversed notifications always inspect current body', async () => {
  const f = fixture();
  const first = await f.admission();
  const original = f.pull.body;
  assert.equal(f.writes.at(-1).state, 'success');
  f.pull.body = 'Refs #1911';
  f.signal.status = 'queued';
  f.event.payload.action = 'requested';
  const blocked = await f.admission();
  assert.equal(blocked.pending, true);
  assert.equal(f.writes.at(-1).state, 'pending');
  f.signal.status = 'completed';
  f.event.payload.action = 'completed';
  assert.ok((await f.admission()).errors.length);
  assert.equal(f.writes.at(-1).state, 'failure');
  f.pull.body = original;
  // An older requested notification arrives after completion. Its current
  // provider-run state and current body, not delivery order, govern the result.
  f.event.payload.action = 'requested';
  const restored = await f.admission();
  assert.deepEqual(restored.errors, []);
  assert.equal(restored.snapshotSha256, first.snapshotSha256);
  assert.equal(f.writes.at(-1).state, 'success');
  assert.ok(f.writes.every((x) => x.sha === head));
});

test('manual admission recovery checks exact default-branch PR and SHA', async () => {
  const f = fixture();
  assert.deepEqual((await f.admission(f.dispatch('admission'))).errors, []);
  const bad = fixture();
  await assert.rejects(
    bad.admission(bad.dispatch('admission', drift)),
    /uniquely bind/
  );
  assert.equal(bad.writes.length, 0);
});

test('stale signal, foreign repo, wrong workflow, rerun attempt, spoofed association and nondefault context cannot write status', async () => {
  const cases = [
    (f) => {
      f.pull.head.sha = drift;
    },
    (f) => {
      f.signal.repository = { id: 888 };
    },
    (f) => {
      f.signal.workflow_id = 999;
    },
    (f) => {
      f.signal.path = '.github/workflows/forged.yml';
    },
    (f) => {
      f.signal.run_attempt = 2;
    },
    (f) => {
      f.signal.head_repository.id = 999;
    },
    (f) => {
      f.signal.pull_requests[0].number = 999;
    },
    (f) => {
      f.event.ref = 'refs/heads/feature';
    },
    (f) => {
      f.event.payload.action = 'in_progress';
    },
  ];
  for (const tamper of cases) {
    const f = fixture();
    tamper(f);
    await assert.rejects(f.admission(), /Closeout authority:/);
    assert.equal(f.writes.length, 0);
  }
});

test('head shared by multiple default-branch PRs is explicitly failed', async () => {
  const f = fixture();
  f.openRows = [
    f.pull,
    {
      ...clone(f.pull),
      id: 777,
      number: 777,
      head: { ...f.pull.head, ref: 'other' },
    },
  ];
  await assert.rejects(f.admission(), /multiple open/);
  assert.deepEqual(
    f.writes.map((s) => [s.sha, s.state]),
    [[head, 'failure']]
  );
});

test('malformed contract fails even when producer says success', async () => {
  const f = fixture();
  f.signal.conclusion = 'success';
  f.pull.body = 'Refs #1911';
  const result = await f.admission();
  assert.match(result.errors.join(' '), /require a closeout-contract/);
  assert.deepEqual(
    f.writes.map((s) => s.state),
    ['pending', 'failure']
  );
});

test('native closers, missing files, duplicate commits and over-limit metadata fail closed', async () => {
  for (const tamper of [
    (f) => {
      f.commits[0].commit.message = 'Fixes #1911';
    },
    (f) => {
      f.files.length = 0;
    },
    (f) => {
      f.pull.commits = 2;
      f.commits.push(clone(f.commits[0]));
    },
    (f) => {
      f.pull.commits = 251;
    },
    (f) => {
      f.pull.changed_files = 3001;
    },
  ]) {
    const f = fixture();
    tamper(f);
    assert.ok((await f.admission()).errors.length);
    assert.deepEqual(
      f.writes.map((s) => s.state),
      ['pending', 'failure']
    );
  }
});

test('head, base, body and unique-candidate drift during inspection revoke pending admission', async () => {
  for (const mutate of [
    (f) => {
      f.pull.head.sha = drift;
    },
    (f) => {
      f.pull.base.sha = drift;
    },
    (f) => {
      f.pull.body = 'Refs #999';
    },
  ]) {
    const f = fixture();
    f.getHook = (x) => {
      if (x.getCount === 2) mutate(x);
    };
    assert.ok((await f.admission()).errors.length);
    assert.deepEqual(
      f.writes.map((s) => s.state),
      ['pending', 'failure']
    );
    assert.equal(f.writes.at(-1).sha, head);
  }
  const f = fixture();
  f.openHook = (x) => {
    if (x.openCount === 2)
      x.openRows = [x.pull, { ...clone(x.pull), id: 777, number: 777 }];
  };
  assert.ok((await f.admission()).errors.length);
  assert.deepEqual(
    f.writes.map((s) => s.state),
    ['pending', 'failure']
  );
});

test('metadata drift during status publication revokes the success on the exact head', async () => {
  const f = fixture();
  f.getHook = (x) => {
    if (x.getCount === 3) x.pull.body = 'Refs #999';
  };
  assert.ok((await f.admission()).errors.length);
  assert.deepEqual(
    f.writes.map((s) => s.state),
    ['pending', 'success', 'failure']
  );
  assert.ok(f.writes.every((s) => s.sha === head));
});

test('confirmed default push plus exact prior trusted admission retains pending issue; replay idempotent', async () => {
  const f = fixture();
  f.merge();
  const outcome = await f.reconciliation();
  assert.equal(outcome.outcomes[0].outcomes[0].state, 'open');
  assert.deepEqual(outcome.outcomes[0].admission, {
    statusId: 51,
    runId: trustedRunId,
  });
  assert.equal(f.issueWrites.length, 1);
  await f.reconciliation();
  assert.equal(f.issueWrites.length, 1);
  assert.equal(f.writes.length, 0);
});

test('exact human merger approval predating integration permits accepted closure', async () => {
  const f = fixture({ acceptedIssue: true });
  f.merge();
  const result = await f.reconciliation(f.dispatch('reconciliation', merge));
  assert.equal(result.outcomes[0].outcomes[0].state, 'closed');
  assert.equal(f.issueWrites.filter((x) => x.type === 'state').length, 1);
  await f.reconciliation();
  assert.equal(f.issueWrites.filter((x) => x.type === 'state').length, 1);
});

test('missing, stale or forged admission cannot authorize issue mutation', async () => {
  for (const tamper of [
    (f) => {
      f.statusHistory = [];
    },
    (f) => {
      f.statusHistory[0].description = admissionDescription(
        { ...f.pull, body: 'forged' },
        inputs
      );
    },
    (f) => {
      f.statusHistory[0].description = admissionDescription(
        { ...f.pull, number: 777, id: 999 },
        inputs
      );
    },
    (f) => {
      f.statusHistory[0].creator = { login: 'fork-attacker', type: 'User' };
    },
    (f) => {
      f.statusHistory[0].target_url = 'https://evil.example/actions/runs/22';
    },
    (f) => {
      f.statusHistory[0].created_at = after;
    },
    (f) => {
      f.statusHistory[0].created_at = mergedAt;
    },
    (f) => {
      f.statusHistory.unshift({
        ...f.statusHistory[0],
        id: 52,
        state: 'pending',
        created_at: '2026-12-30T09:59:00Z',
      });
    },
    (f) => {
      f.trustedRun.event = 'pull_request';
    },
    (f) => {
      f.trustedRun.path = signalPath;
    },
    (f) => {
      f.trustedRun.head_branch = 'feature';
    },
    (f) => {
      f.trustedRun.conclusion = 'failure';
    },
    (f) => {
      f.trustedRun.display_title = 'Closeout admission ' + drift;
    },
    (f) => {
      f.trustedJobs.jobs[0].conclusion = 'skipped';
    },
    (f) => {
      f.trustedJobs.jobs[0].completed_at = after;
    },
    (f) => {
      f.pull.base.sha = drift;
    },
    (f) => {
      f.files[0].filename = 'docs/spec/tampered.md';
    },
  ]) {
    const f = fixture({ acceptedIssue: true });
    f.merge();
    tamper(f);
    await assert.rejects(f.reconciliation(), /Closeout authority:/);
    assert.equal(f.issueWrites.length, 0);
  }
});

test('nondefault, non-descendant, over-limit or nonhuman merge cannot mutate issues', async () => {
  for (const tamper of [
    (f) => {
      f.pull.merged_by.type = 'Bot';
    },
    (f) => {
      f.push.payload.forced = true;
    },
    (f) => {
      f.push.payload.after = drift;
    },
    (f) => {
      f.pushRange.status = 'diverged';
    },
    (f) => {
      f.pushRange.total_commits = 101;
    },
    (f) => {
      f.pushRange.commits = [];
    },
    (f) => {
      f.push.ref = 'refs/heads/feature';
    },
  ]) {
    const f = fixture({ acceptedIssue: true });
    f.merge();
    tamper(f);
    await assert.rejects(f.reconciliation(), /Closeout authority:/);
    assert.equal(f.issueWrites.length, 0);
  }
  const f = fixture({ acceptedIssue: true });
  f.merge();
  await assert.rejects(
    f.reconciliation(f.dispatch('reconciliation', drift)),
    /exact human-merged/
  );
  assert.equal(f.issueWrites.length, 0);
});

test('actual merger approval is required; late/edited approval cannot authorize closure', async () => {
  for (const tamper of [
    (f) => {
      f.comments.get(1914).length = 0;
    },
    (f) => {
      f.comments.get(1914)[0].user.login = 'contributor';
    },
    (f) => {
      f.comments.get(1914)[0].created_at = after;
    },
    (f) => {
      f.comments.get(1914)[0].updated_at = after;
    },
    (f) => {
      f.comments.get(1914)[0].body += ' altered';
    },
  ]) {
    const f = fixture({ acceptedIssue: true });
    f.merge();
    tamper(f);
    await assert.rejects(
      f.reconciliation(),
      /No authenticated merger approval/
    );
    assert.equal(f.issueWrites.length, 0);
  }
});

test('workflow sources retain execution/data/token boundaries', () => {
  const read = (name) =>
    readFileSync(
      new URL('../../.github/workflows/' + name, import.meta.url),
      'utf8'
    );
  const signal = read('pr-closeout-signal.yml'),
    trusted = read('pr-closeout.yml');
  assert.match(signal, /pull_request:\n/);
  assert.match(signal, /permissions: \{\}/);
  assert.doesNotMatch(
    signal,
    /checkout|upload-artifact|secrets\.|statuses: write|issues: write/
  );
  assert.match(trusted, /workflow_run:\n/);
  assert.match(trusted, /push:\n    branches: \[main\]/);
  assert.doesNotMatch(
    trusted,
    /pull_request_target:|download-artifact|actions\/cache|secrets\./
  );
  const [admit, reconcile] = trusted.split('  post-merge-reconcile:');
  assert.match(admit, /statuses: write/);
  assert.doesNotMatch(admit, /issues: write/);
  assert.match(reconcile, /issues: write/);
  assert.doesNotMatch(reconcile, /statuses: write/);
  assert.equal(
    (trusted.match(/ref: \$\{\{ github\.sha \}\}/g) ?? []).length,
    2
  );
  assert.equal((trusted.match(/persist-credentials: false/g) ?? []).length, 2);
  assert.equal(
    (trusted.match(/uses: actions\/[^@\n]+@[0-9a-f]{40}/g) ?? []).length,
    4
  );
});

// Version 2 admission and merge exercise the real trigger and reconciler; the
// provider fixture supplies bounded Git object data, never a trust boolean.
function immutableFixture({ fork = false, parent = false } = {}) {
  const f = fixture({ fork });
  const manifestPath = 'docs/governance/closeout/contracts/fixture-1911.json';
  const declaration = {
    version: 2,
    program: 'general',
    approvalMode: 'immutable-technical-merge',
    manifestPath,
    issues: [
      {
        ...accepted,
        acceptanceScope: 'technical-implementation',
        authorityUrl: 'https://github.com/Entif-AI/Rosetta/issues/1911',
        sourceIssueBodySha256: createHash('sha256')
          .update('Original source issue contract.')
          .digest('hex'),
      },
    ],
  };
  if (parent) {
    declaration.issues[0].parent = 1912;
    declaration.issues[0].synopsis =
      'Verified completed implementation, independent parent acceptance pending.';
    declaration.issues.push({
      number: 1912,
      disposition: 'pending_human',
      reason: 'Independent parent semantic decision remains pending.',
    });
    f.comments.set(1912, []);
    const original = f.api.issues.get;
    f.api.issues.get = async (args) =>
      args.issue_number === 1912
        ? {
            data: {
              number: 1912,
              state: 'open',
              body: 'Recorded child #1911.',
            },
          }
        : original(args);
  }
  const render = () =>
    'Refs ' +
    declaration.issues.map((i) => '#' + i.number).join(', ') +
    '\n\n' +
    fence +
    'closeout-contract\n' +
    JSON.stringify(declaration, null, 2) +
    '\n' +
    fence;
  const digest = (data) => createHash('sha1').update(data).digest('hex');
  const data = Buffer.from(JSON.stringify(declaration, null, 2) + '\n');
  const blobSha = digest(
    Buffer.concat([Buffer.from('blob ' + data.length + '\0'), data])
  );
  f.pull.body = render();
  f.files.push({ filename: manifestPath, status: 'added', sha: blobSha });
  f.pull.changed_files = f.files.length;
  f.declaration = declaration;
  f.render = render;
  f.blobSha = blobSha;
  f.gitCommits = new Map();
  f.gitTrees = new Map();
  f.gitBlobs = new Map([
    [
      blobSha,
      {
        sha: blobSha,
        encoding: 'base64',
        size: data.length,
        content: data.toString('base64'),
      },
    ],
  ]);
  const parts = manifestPath.split('/');
  const install = (ref, exists, parents = [base]) => {
    const ids = parts.map((_, i) => digest(ref + ':' + i));
    f.gitCommits.set(ref, {
      sha: ref,
      tree: { sha: ids[0] },
      verification: { verified: true },
      parents: parents.map((sha) => ({ sha })),
    });
    for (let i = 0; i < parts.length; i++) {
      const entry =
        i === parts.length - 1
          ? {
              path: parts[i],
              type: 'blob',
              mode: '100644',
              sha: blobSha,
              size: data.length,
            }
          : { path: parts[i], type: 'tree', mode: '040000', sha: ids[i + 1] };
      f.gitTrees.set(ids[i], {
        sha: ids[i],
        truncated: false,
        tree: exists || i !== 3 ? [entry] : [],
      });
    }
    return f.gitTrees.get(ids.at(-1));
  };
  f.headManifest = install(head, true);
  f.baseManifest = install(base, false);
  f.mergeManifest = install(merge, true, [base, head]);
  f.api.git = {
    getCommit: async ({ owner: o, repo: r, commit_sha }) => {
      assert.equal(o, owner);
      assert.equal(r, repo);
      assert.ok(f.gitCommits.has(commit_sha));
      return { data: clone(f.gitCommits.get(commit_sha)) };
    },
    getTree: async ({ owner: o, repo: r, tree_sha }) => {
      assert.equal(o, owner);
      assert.equal(r, repo);
      assert.ok(f.gitTrees.has(tree_sha));
      return { data: clone(f.gitTrees.get(tree_sha)) };
    },
    getBlob: async ({ owner: o, repo: r, file_sha }) => {
      assert.equal(o, owner);
      assert.equal(r, repo);
      assert.ok(f.gitBlobs.has(file_sha));
      return { data: clone(f.gitBlobs.get(file_sha)) };
    },
  };
  f.integrate = async () => {
    assert.deepEqual((await f.admission()).errors, []);
    const liveStatus = f.writes.at(-1);
    assert.equal(liveStatus.state, 'success');
    f.merge({ approval: false });
    f.statusHistory[0].description = liveStatus.description;
    assert.equal(f.comments.get(1914).length, 0);
  };
  return f;
}

test('immutable technical contract closes on authenticated human merge without version 1 marker and replays idempotently', async () => {
  const f = immutableFixture();
  await f.integrate();
  const out = await f.reconciliation();
  assert.equal(out.outcomes[0].outcomes[0].state, 'closed');
  assert.equal(f.issueState, 'closed');
  assert.equal(f.issueWrites.filter((x) => x.type === 'state').length, 1);
  assert.match(
    f.issueWrites.find((x) => x.type === 'comment').body,
    /Approval: human integration of exact immutable technical contract/
  );
  const count = f.issueWrites.length;
  await f.reconciliation(f.dispatch('reconciliation', merge));
  assert.equal(f.issueWrites.length, count);
});

test('immutable technical child closes with one immediate-parent synopsis while independent parent remains open', async () => {
  const f = immutableFixture({ parent: true });
  await f.integrate();
  await f.reconciliation();
  assert.equal(f.issueWrites.filter((x) => x.type === 'state').length, 1);
  assert.equal(
    f.issueWrites.find((x) => x.type === 'state').issue_number,
    1911
  );
  assert.equal(
    f.comments.get(1912).filter((x) => x.body.includes('CHILD_SYNOPSIS #1911'))
      .length,
    1
  );
  assert.equal(
    f.comments
      .get(1912)
      .filter((x) => x.body.includes('remains **pending_human**')).length,
    1
  );
  const count = f.issueWrites.length;
  await f.reconciliation();
  assert.equal(f.issueWrites.length, count);
});

test('immutable technical parent-link preflight prevents partial closure', async () => {
  const f = immutableFixture({ parent: true });
  await f.integrate();
  const get = f.api.issues.get;
  f.api.issues.get = async (args) =>
    args.issue_number === 1912
      ? { data: { number: 1912, state: 'open', body: 'Unrelated issue.' } }
      : get(args);
  await assert.rejects(f.reconciliation(), /no recorded link/);
  assert.equal(f.issueWrites.length, 0);
});

test('immutable technical mode also supports signed squash with newly introduced exact manifest', async () => {
  const f = immutableFixture();
  f.gitCommits.get(merge).parents = [{ sha: base }];
  await f.integrate();
  await f.reconciliation();
  assert.equal(f.issueState, 'closed');
});

test('immutable admission fails on missing, reused, malformed and wrong-scope declarations', async () => {
  const bad = [
    (f) => {
      f.files.pop();
      f.pull.changed_files--;
    },
    (f) => {
      f.files[1].status = 'modified';
    },
    (f) => {
      f.files[1].status = 'renamed';
      f.files[1].previous_filename = 'old.json';
    },
    (f) => {
      f.files[1].sha = drift;
    },
    (f) => {
      f.files.push({
        ...f.files[1],
        filename: 'docs/governance/closeout/contracts/other.json',
      });
      f.pull.changed_files++;
    },
    (f) => {
      f.files[0].status = 'renamed';
      f.files[0].previous_filename =
        'docs/governance/closeout/contracts/old.json';
    },
    (f) => {
      f.files[0].filename = 'packs/test/pack.json';
    },
    (f) => {
      f.files[0].status = 'renamed';
      f.files[0].previous_filename = 'packs/test/pack.json';
    },
    (f) => {
      f.files[0].filename = 'tools/github/contract-closeout.mjs';
    },
    (f) => {
      f.files[0].status = 'renamed';
      f.files[0].previous_filename =
        'docs/workflows/agentic-development/PR_CLOSEOUT.md';
    },
    (f) => {
      f.declaration.program = 'core-engineering';
      f.pull.body = f.render();
    },
    (f) => {
      f.declaration.issues[0].semanticGate = { disposition: 'accepted' };
      f.pull.body = f.render();
    },
    (f) => {
      f.declaration.issues[0].acceptanceScope = 'semantic';
      f.pull.body = f.render();
    },
    (f) => {
      f.declaration.issues[0].authorityUrl =
        'https://github.com/Entif-AI/Rosetta/issues/1912';
      f.pull.body = f.render();
    },
    (f) => {
      f.declaration.manifestPath =
        'docs/governance/closeout/contracts/../fixture.json';
      f.pull.body = f.render();
    },
    (f) => {
      f.pull.body =
        'Refs #1911\n\n' +
        fence +
        'closeout-contract\n' +
        JSON.stringify(f.declaration) +
        '\n' +
        fence;
    },
    (f) => {
      f.declaration.extraAuthority = true;
      f.pull.body = f.render();
    },
  ];
  for (const tamper of bad) {
    const f = immutableFixture();
    tamper(f);
    assert.ok((await f.admission()).errors.length);
    assert.equal(f.writes.at(-1).state, 'failure');
    assert.equal(f.issueWrites.length, 0);
  }
  const fork = immutableFixture({ fork: true });
  assert.match((await fork.admission()).errors.join(' '), /same-repository/);
  assert.equal(fork.issueWrites.length, 0);
});

test('immutable admission verifies exact Git object path, kind, bounded data and byte-identity', async () => {
  const bad = [
    (f) => {
      f.issueBody = 'Source issue scope changed.';
    },
    (f) => {
      f.headManifest.tree[0].mode = '120000';
    },
    (f) => {
      f.headManifest.tree[0].mode = '100755';
    },
    (f) => {
      f.headManifest.tree[0].type = 'commit';
    },
    (f) => {
      f.headManifest.truncated = true;
    },
    (f) => {
      f.headManifest.tree.push(clone(f.headManifest.tree[0]));
    },
    (f) => {
      f.headManifest.tree[0].size = 65537;
    },
    (f) => {
      f.gitBlobs.get(f.blobSha).content =
        Buffer.from('tamper').toString('base64');
    },
    (f) => {
      f.gitBlobs.get(f.blobSha).encoding = 'utf8';
    },
    (f) => {
      f.gitBlobs.get(f.blobSha).size++;
    },
    (f) => {
      f.gitCommits.get(head).sha = drift;
    },
    (f) => {
      const parent = [...f.gitTrees.values()].find(
        (x) =>
          x.sha ===
          createHash('sha1')
            .update(base + ':3')
            .digest('hex')
      );
      parent.tree = [
        {
          path: 'contracts',
          mode: '040000',
          type: 'tree',
          sha: createHash('sha1')
            .update(base + ':4')
            .digest('hex'),
        },
      ];
    },
    (f) => {
      f.declaration.issues[0].evidence.push(
        'https://github.com/Entif-AI/Rosetta/actions/runs/2'
      );
      f.pull.body = f.render();
    },
  ];
  for (const tamper of bad) {
    const f = immutableFixture();
    tamper(f);
    assert.ok((await f.admission()).errors.length);
    assert.equal(f.writes.at(-1).state, 'failure');
    assert.equal(f.issueWrites.length, 0);
  }
});

test('immutable source issue drift during admission and publication revokes success', async () => {
  for (const when of [2, 3]) {
    const f = immutableFixture();
    const get = f.api.issues.get;
    let count = 0;
    f.api.issues.get = async (args) => {
      if (++count === when)
        f.issueBody = 'Source issue scope changed during admission.';
      return get(args);
    };
    const result = await f.admission();
    assert.ok(result.errors.length);
    assert.equal(f.writes.at(-1).state, 'failure');
    assert.equal(f.issueWrites.length, 0);
    assert.deepEqual(
      f.writes.map((x) => x.state),
      when === 2 ? ['pending', 'failure'] : ['pending', 'success', 'failure']
    );
  }
});

test('immutable reconciliation refuses wrong, missing, pre-existing or unsigned integrated data without issue mutation', async () => {
  const bad = [
    (f) => {
      f.mergeManifest.tree = [];
    },
    (f) => {
      f.mergeManifest.tree[0].sha = drift;
    },
    (f) => {
      f.mergeManifest.tree[0].mode = '120000';
    },
    (f) => {
      f.gitCommits.get(merge).verification.verified = false;
    },
    (f) => {
      f.gitCommits.get(merge).parents = [{ sha: base }, { sha: drift }];
    },
    (f) => {
      f.gitCommits.get(merge).parents = [{ sha: head }];
    },
    (f) => {
      f.gitCommits.get(merge).parents = [];
    },
    (f) => {
      f.issueBody = 'Source issue scope changed.';
    },
    (f) => {
      f.statusHistory = [];
    },
    (f) => {
      f.statusHistory[0].state = 'pending';
    },
    (f) => {
      f.statusHistory[0].description = 'old version 1 success';
    },
    (f) => {
      f.pull.merged_by.type = 'Bot';
    },
    (f) => {
      f.pull.body = f.pull.body.replace(
        'Refs #1911',
        'Refs #1911\nbody changed'
      );
    },
  ];
  for (const tamper of bad) {
    const f = immutableFixture();
    await f.integrate();
    tamper(f);
    await assert.rejects(f.reconciliation());
    assert.equal(f.issueWrites.length, 0);
  }
});

test('immutable source issue scope changed after preflight or after receipt cannot close', async () => {
  for (const when of [3, 4]) {
    const f = immutableFixture();
    await f.integrate();
    const get = f.api.issues.get;
    let count = 0;
    f.api.issues.get = async (args) => {
      if (++count === when)
        f.issueBody = 'Source issue changed after preflight.';
      return get(args);
    };
    await assert.rejects(f.reconciliation(), /source issue/);
    assert.equal(f.issueState, 'open');
    assert.equal(f.issueWrites.filter((x) => x.type === 'state').length, 0);
  }
});

test('version 1 approval cannot be downgraded by a caller-supplied flag', async () => {
  const f = fixture({ acceptedIssue: true });
  f.merge({ approval: false });
  f.pull.immutableTechnicalApproval = true;
  await assert.rejects(f.reconciliation(), /No authenticated merger approval/);
  assert.equal(f.issueWrites.length, 0);
});
