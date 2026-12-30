import {
  ADMISSION_CONTEXT,
  admissionDescription,
  bindOpenPull,
  collectContractInputs,
  inspectCloseout,
  publishAdmission,
  reconcileMerge,
} from './contract-closeout.mjs';

const SHA = /^[a-f0-9]{40}$/i;
const id = (value) => Number.isSafeInteger(value) && value > 0;
const signalPath = '.github/workflows/pr-closeout-signal.yml';
const trustedPath = '.github/workflows/pr-closeout.yml';
const CA = 'Closeout authority: ';
const require = (test, message) => {
  if (!test) throw new Error(CA + message);
};
const equalBinding = (a, b) =>
  Object.keys(a).every((key) => a[key] === b?.[key]);

// The webhook chooses when to look, not what to trust. Only the workflow's
// provider-supplied repository/default-ref context identifies executable code.
function trustedScope(context, allowed) {
  const { eventName, ref, sha, payload, repo } = context;
  const repository = payload?.repository;
  require(allowed.includes(eventName) &&
    id(repository?.id) &&
    repository.full_name?.toLowerCase() ===
      (repo.owner + '/' + repo.repo).toLowerCase() &&
    typeof repository.default_branch === 'string' &&
    repository.default_branch &&
    ref === 'refs/heads/' + repository.default_branch &&
    SHA.test(sha ?? ''), 'trusted default-branch event required.');
  return {
    ...repo,
    repoId: repository.id,
    defaultBranch: repository.default_branch,
  };
}

// Bounded pages with a terminal short page. No silent truncation or
// reliance on the untrusted signal workflow's artifacts, logs or conclusion.
async function boundedList(fn, request, limit = 10) {
  const rows = [];
  for (let page = 1; page <= limit; page++) {
    const { data } = await fn({ ...request, per_page: 100, page });
    require(Array.isArray(data) &&
      data.length <= 100, 'malformed provider page.');
    rows.push(...data);
    if (data.length < 100) return rows;
  }
  throw new Error(
    CA +
      'provider listing exceeds bounded inspection; explicit recovery required.'
  );
}

const apiRequest = (scope) => ({ owner: scope.owner, repo: scope.repo });
async function relevantOpenPulls(scope, api, sha) {
  const rows = await boundedList(api.pulls.list, {
    ...apiRequest(scope),
    state: 'open',
    base: scope.defaultBranch,
  });
  require(new Set(rows.map((row) => row.id)).size ===
    rows.length, 'open PR pagination was unstable.');
  return rows
    .filter((row) => row.head?.sha === sha)
    .map((row) => {
      const result = bindOpenPull(row);
      require(result.baseRepo === scope.repoId &&
        result.baseRef ===
          scope.defaultBranch, 'open candidate base identity mismatch.');
      return result;
    });
}

async function readRun(context, scope, api) {
  const event = context.payload.workflow_run;
  require(['requested', 'completed'].includes(context.payload.action) &&
    id(event?.id), 'invalid signal event.');
  const request = apiRequest(scope);
  const { data: workflow } = await api.actions.getWorkflow({
    ...request,
    workflow_id: 'pr-closeout-signal.yml',
  });
  const { data: run } = await api.actions.getWorkflowRun({
    ...request,
    run_id: event.id,
  });
  require(id(workflow.id) &&
    workflow.path === signalPath &&
    run.id === event.id &&
    run.workflow_id === workflow.id &&
    event.workflow_id === run.workflow_id &&
    run.path === signalPath &&
    run.event === 'pull_request' &&
    event.event === run.event &&
    run.repository?.id === scope.repoId &&
    event.repository?.id === scope.repoId &&
    id(run.run_attempt) &&
    run.run_attempt === event.run_attempt &&
    SHA.test(run.head_sha ?? '') &&
    run.head_sha === event.head_sha &&
    id(run.head_repository?.id) &&
    run.head_repository.id === event.head_repository?.id &&
    typeof run.head_branch === 'string' &&
    run.head_branch &&
    run.head_branch === event.head_branch &&
    Array.isArray(
      run.pull_requests
    ), 'signal identity, repository, attempt or exact head did not match provider readback.');
  // Producer success/failure and content confer no authority; provider
  // execution state only decides whether validation waits for completion.
  return run;
}

// Provider execution state is used only to keep an unapproved/not-yet-complete
// signal pending. A producer success, failure, or supplied artifact never
// supplies admission evidence.
function sourceComplete(run) {
  return run.status === 'completed' && run.conclusion !== 'action_required';
}

async function completedForkSignal(scope, api, candidate) {
  const request = apiRequest(scope);
  const { data: workflow } = await api.actions.getWorkflow({
    ...request,
    workflow_id: 'pr-closeout-signal.yml',
  });
  require(id(workflow.id) &&
    workflow.path === signalPath, 'signal workflow identity missing.');
  const { data } = await api.actions.listWorkflowRuns({
    ...request,
    workflow_id: workflow.id,
    event: 'pull_request',
    head_sha: candidate.head,
    status: 'completed',
    per_page: 100,
    page: 1,
  });
  require(Number.isSafeInteger(data.total_count) &&
    data.total_count <= 100 &&
    Array.isArray(data.workflow_runs) &&
    data.workflow_runs.length ===
      data.total_count, 'fork signal history is incomplete.');
  return data.workflow_runs.some(
    (run) =>
      id(run.id) &&
      run.workflow_id === workflow.id &&
      run.path === signalPath &&
      run.event === 'pull_request' &&
      run.repository?.id === scope.repoId &&
      run.head_sha === candidate.head &&
      run.head_repository?.id === candidate.headRepo &&
      run.head_branch === candidate.headRef &&
      sourceComplete(run)
  );
}

async function publishPending(scope, api, candidate, runUrl, verifyCurrent) {
  const { data: actual } = await api.pulls.get({
    ...apiRequest(scope),
    pull_number: candidate.number,
  });
  require(equalBinding(
    candidate,
    bindOpenPull(actual)
  ), 'candidate changed before pending publication.');
  await verifyCurrent(candidate);
  await api.repos.createCommitStatus({
    ...apiRequest(scope),
    sha: candidate.head,
    context: ADMISSION_CONTEXT,
    state: 'pending',
    description: 'Waiting for the unprivileged PR signal to complete.',
    target_url: runUrl,
  });
  return {
    candidateHead: candidate.head,
    pullNumber: candidate.number,
    pending: true,
    errors: [],
    refs: [],
    contract: null,
    semanticGateRequired: false,
  };
}

function manualInput(context, operation) {
  const input = context.payload.inputs;
  require(input?.operation === operation &&
    /^[1-9][0-9]*$/.test(input.pull_number ?? '') &&
    id(Number(input.pull_number)) &&
    SHA.test(
      input.expected_sha ?? ''
    ), 'explicit recovery needs an exact PR number and SHA.');
  return { number: Number(input.pull_number), sha: input.expected_sha };
}

async function failAmbiguous(scope, api, sha, runUrl) {
  await api.repos.createCommitStatus({
    ...apiRequest(scope),
    sha,
    context: ADMISSION_CONTEXT,
    state: 'failure',
    description:
      'Ambiguous PRs share this commit; unique closeout binding required.',
    target_url: runUrl,
  });
  throw new Error(
    CA + 'multiple open default-branch PRs share the same status SHA.'
  );
}

export async function runAdmission({ context, api, runUrl }) {
  const scope = trustedScope(context, ['workflow_run', 'workflow_dispatch']);
  const run =
    context.eventName === 'workflow_run'
      ? await readRun(context, scope, api)
      : null;
  const manual = run ? null : manualInput(context, 'admission');
  const sha = run ? run.head_sha : manual.sha;
  const candidates = await relevantOpenPulls(scope, api, sha);
  const own = candidates.filter((candidate) =>
    run
      ? candidate.headRepo === run.head_repository.id &&
        candidate.headRef === run.head_branch
      : candidate.number === manual.number
  );
  if (own.length > 1) return failAmbiguous(scope, api, sha, runUrl);
  require(own.length === 1, 'signal does not uniquely bind a current PR head.');
  const candidate = own[0];
  if (run?.pull_requests.length) {
    const matched = run.pull_requests.filter(
      (entry) =>
        entry.id === candidate.id &&
        entry.number === candidate.number &&
        entry.head?.sha === candidate.head &&
        entry.head?.ref === candidate.headRef &&
        entry.head?.repo?.id === candidate.headRepo &&
        entry.base?.repo?.id === candidate.baseRepo &&
        entry.base?.ref === candidate.baseRef
    );
    require(matched.length ===
      1, 'signal PR association contradicts live candidate.');
  }
  // Commit statuses are shared by SHA, not PR number. An exact but ambiguous
  // live binding must revoke an earlier success instead of blessing either PR.
  if (candidates.length !== 1) return failAmbiguous(scope, api, sha, runUrl);
  const verifyCurrent = async (binding) => {
    const now = await relevantOpenPulls(scope, api, binding.head);
    require(now.length === 1 &&
      equalBinding(
        binding,
        now[0]
      ), 'candidate was no longer uniquely current.');
  };
  const signalReady = run
    ? sourceComplete(run)
    : candidate.headRepo === scope.repoId ||
      (await completedForkSignal(scope, api, candidate));
  if (!signalReady)
    return publishPending(scope, api, candidate, runUrl, verifyCurrent);
  return publishAdmission({
    ...apiRequest(scope),
    binding: candidate,
    api,
    runUrl,
    verifyCurrent,
  });
}

async function compare(scope, api, before, after) {
  require(SHA.test(before ?? '') &&
    SHA.test(after ?? ''), 'invalid ancestry SHA.');
  const { data } = await api.repos.compareCommitsWithBasehead({
    ...apiRequest(scope),
    basehead: before + '...' + after,
    per_page: 100,
    page: 1,
  });
  require(['ahead', 'identical'].includes(data.status) &&
    data.behind_by === 0 &&
    data.base_commit?.sha === before &&
    data.merge_base_commit?.sha ===
      before, 'non-descendant default-branch history; explicit recovery required.');
  return data;
}

async function liveDefaultContains(scope, api, sha) {
  const { data: branch } = await api.repos.getBranch({
    ...apiRequest(scope),
    branch: scope.defaultBranch,
  });
  await compare(scope, api, sha, branch.commit?.sha);
}

async function findPushMerges(context, scope, api) {
  const event = context.payload;
  require(event.ref === context.ref &&
    event.after === context.sha &&
    event.forced === false &&
    event.created === false &&
    event.deleted === false &&
    SHA.test(event.before ?? '') &&
    event.before !== event.after, 'not an ordinary default-branch advance.');
  const comparison = await compare(scope, api, event.before, event.after);
  const commits = comparison.commits;
  require(comparison.status === 'ahead' &&
    Number.isSafeInteger(comparison.total_commits) &&
    comparison.total_commits > 0 &&
    comparison.total_commits <= 100 &&
    comparison.total_commits === comparison.ahead_by &&
    Array.isArray(commits) &&
    commits.length === comparison.total_commits &&
    commits.every((c) => SHA.test(c.sha ?? '')) &&
    new Set(commits.map((c) => c.sha)).size === commits.length &&
    commits.at(-1).sha ===
      event.after, 'push range is not completely inspectable; recover explicitly by merged PR and SHA.');
  const byNumber = new Map();
  for (const commit of commits) {
    for (const row of await boundedList(
      api.repos.listPullRequestsAssociatedWithCommit,
      {
        ...apiRequest(scope),
        commit_sha: commit.sha,
      }
    )) {
      require(id(row.number), 'malformed associated PR.');
      if (!byNumber.has(row.number)) {
        const { data: pull } = await api.pulls.get({
          ...apiRequest(scope),
          pull_number: row.number,
        });
        byNumber.set(row.number, pull);
      }
    }
  }
  return [...byNumber.values()]
    .filter(
      (pull) =>
        pull.merged === true &&
        pull.state === 'closed' &&
        pull.base?.repo?.id === scope.repoId &&
        pull.base?.ref === scope.defaultBranch &&
        commits.some((c) => c.sha === pull.merge_commit_sha)
    )
    .map((pull) => ({ number: pull.number, sha: pull.merge_commit_sha }));
}

function requireMerged(pull, scope, expected) {
  require(pull.number === expected.number &&
    pull.state === 'closed' &&
    pull.merged === true &&
    pull.merge_commit_sha === expected.sha &&
    SHA.test(pull.head?.sha ?? '') &&
    Number.isFinite(Date.parse(pull.merged_at)) &&
    pull.base?.repo?.id === scope.repoId &&
    pull.base?.ref === scope.defaultBranch &&
    pull.merged_by?.type === 'User' &&
    id(pull.merged_by.id), 'not the exact human-merged default-branch PR.');
}

// Do not use a caller-provided status or any artifact. Read exact candidate
// status history independently. Match the current contract body, then verify
// the selected status's trusted workflow identity by numeric run ID.
async function requirePriorAdmission(scope, api, pull, inputs, serverUrl) {
  const request = apiRequest(scope);
  const statuses = await boundedList(api.repos.listCommitStatusesForRef, {
    ...request,
    ref: pull.head.sha,
  });
  const at = Date.parse(pull.merged_at);
  require(!statuses.some(
    (s) =>
      s.context === ADMISSION_CONTEXT &&
      (!Number.isFinite(Date.parse(s.created_at)) ||
        Date.parse(s.created_at) === at)
  ), 'status timing is missing or ambiguous at merge timestamp.');
  const prior = statuses.filter(
    (s) =>
      s.context === ADMISSION_CONTEXT &&
      Number.isFinite(Date.parse(s.created_at)) &&
      Date.parse(s.created_at) < at
  );
  // The status endpoint returns newest first. A status from the merge's
  // same-second timestamp cannot establish that it preceded the merge.
  const status = prior[0];
  require(status?.state === 'success' &&
    id(status.id) &&
    status.creator?.login === 'github-actions[bot]' &&
    status.creator?.type === 'Bot' &&
    status.description ===
      admissionDescription(
        pull,
        inputs
      ), 'no matching pre-merge successful exact-head/body closeout status.');
  const prefix =
    serverUrl + '/' + scope.owner + '/' + scope.repo + '/actions/runs/';
  require(typeof status.target_url === 'string' &&
    status.target_url
      .toLowerCase()
      .startsWith(
        prefix.toLowerCase()
      ), 'status does not identify a trusted repository run.');
  const suffix = status.target_url.slice(prefix.length);
  require(/^[1-9][0-9]*$/.test(suffix) &&
    id(Number(suffix)), 'invalid status run identity.');
  const { data: workflow } = await api.actions.getWorkflow({
    ...request,
    workflow_id: 'pr-closeout.yml',
  });
  const { data: run } = await api.actions.getWorkflowRun({
    ...request,
    run_id: Number(suffix),
  });
  require(id(workflow.id) &&
    workflow.path === trustedPath &&
    run.id === Number(suffix) &&
    run.workflow_id === workflow.id &&
    run.path === trustedPath &&
    run.repository?.id === scope.repoId &&
    run.head_branch === scope.defaultBranch &&
    ['workflow_run', 'workflow_dispatch'].includes(run.event) &&
    run.conclusion === 'success' &&
    run.display_title === 'Closeout admission ' + pull.head.sha &&
    SHA.test(
      run.head_sha ?? ''
    ), 'status source was not a successful trusted default-branch admission run.');
  const { data: jobs } = await api.actions.listJobsForWorkflowRun({
    ...request,
    run_id: run.id,
    per_page: 100,
    page: 1,
    filter: 'latest',
  });
  require(Number.isSafeInteger(jobs.total_count) &&
    jobs.total_count <= 100 &&
    Array.isArray(jobs.jobs) &&
    jobs.jobs.length ===
      jobs.total_count, 'admission run job listing is incomplete.');
  const admissions = jobs.jobs.filter(
    (job) => job.name === 'contract-admission'
  );
  require(admissions.length === 1 &&
    admissions[0].conclusion === 'success' &&
    admissions[0].status === 'completed' &&
    Number.isFinite(Date.parse(admissions[0].completed_at)) &&
    Date.parse(admissions[0].completed_at) <
      at, 'trusted admission job did not complete successfully before the merge.');
  await liveDefaultContains(scope, api, run.head_sha);
  return { statusId: status.id, runId: run.id };
}

export async function runReconciliation({ context, api }) {
  const scope = trustedScope(context, ['push', 'workflow_dispatch']);
  const targets =
    context.eventName === 'push'
      ? await findPushMerges(context, scope, api)
      : [manualInput(context, 'reconciliation')];
  const outcomes = [];
  for (const expected of targets) {
    const request = { ...apiRequest(scope), pull_number: expected.number };
    const { data: pull } = await api.pulls.get(request);
    requireMerged(pull, scope, expected);
    await liveDefaultContains(scope, api, expected.sha);
    const inputs = await collectContractInputs({
      ...apiRequest(scope),
      pull,
      api,
    });
    const audit = inspectCloseout({
      body: pull.body ?? '',
      ...inputs,
      candidateHead: pull.head.sha,
    });
    require(audit.errors.length === 0, 'merged closeout contract is invalid: ' +
      audit.errors.join(' '));
    if (!audit.contract) {
      outcomes.push({
        number: pull.number,
        skipped: true,
        reason: 'No issue relationships.',
      });
      continue;
    }
    const admission = await requirePriorAdmission(
      scope,
      api,
      pull,
      inputs,
      context.serverUrl
    );
    const { data: latest } = await api.pulls.get(request);
    requireMerged(latest, scope, expected);
    require(latest.id === pull.id &&
      latest.head.sha === pull.head.sha &&
      latest.body === pull.body &&
      latest.base.sha === pull.base.sha &&
      latest.merged_by.id === pull.merged_by.id &&
      latest.merged_at === pull.merged_at &&
      latest.changed_files === pull.changed_files &&
      latest.commits ===
        pull.commits, 'merged metadata changed during reconciliation.');
    await liveDefaultContains(scope, api, expected.sha);
    const outcome = await reconcileMerge({
      ...apiRequest(scope),
      pull: latest,
      ...inputs,
      api,
      defaultBranch: scope.defaultBranch,
    });
    outcomes.push({ number: pull.number, admission, ...outcome });
  }
  return { outcomes, noExactMergedPulls: targets.length === 0 };
}
