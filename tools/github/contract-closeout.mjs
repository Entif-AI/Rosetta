import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { TextDecoder } from 'node:util';

export const DISPOSITIONS = [
  'accepted',
  'pending_human',
  'blocked',
  'reference_only',
];
const CONTRACT_BLOCK = /```closeout-contract\s*\n([\s\S]*?)\n```/g;
const REFERENCE_GROUP =
  /\b(?:Refs?|Close(?:s|d)?|Fix(?:es|ed)?|Resolve(?:s|d)?)\s*:?\s+((?:(?:[\w.-]+\/[\w.-]+)?#\d+[\s,;]*)+)/gi;
const NATIVE_CLOSE_GROUP =
  /\b(?:Close(?:s|d)?|Fix(?:es|ed)?|Resolve(?:s|d)?)\s*:?\s+((?:(?:[\w.-]+\/[\w.-]+)?#\d+[\s,;]*)+)/gi;
const PACK_PATH =
  /^(?:packs\/|docs\/RFCs\/(?:ROCK-|Rosetta v3\.0\.0 Core Spine Specification\.md))/;
// The approval authority itself is never an ordinary immutable-merge child.
const CLOSEOUT_AUTHORITY_PATH =
  /^(?:\.github\/workflows\/pr-closeout(?:-signal)?\.yml|tools\/github\/(?:contract-closeout|closeout-trigger)(?:\.spec)?\.mjs|docs\/workflows\/agentic-development\/(?:PR_CLOSEOUT|SECURE_PR_CLOSEOUT|IMMUTABLE_TECHNICAL_CLOSEOUT)\.md)$/;
const HEX = /^[a-f0-9]{64}$/;
const LEGACY_ROOT_WORKLOGS = new Set(['FEATURE_LOG.md', 'FEATURE_MAP.md']);
const MANIFEST_PREFIX = 'docs/governance/closeout/contracts/';
const MANIFEST_PATH =
  /^docs\/governance\/closeout\/contracts\/[a-z0-9][a-z0-9-]{0,79}\.json$/;
const MANIFEST_LIMIT = 65536;

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const validUrl = (value) =>
  typeof value === 'string' &&
  value.length < 1024 &&
  /^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(value);

export function referencedIssues(body = '') {
  const numbers = new Set();
  for (const match of body.matchAll(REFERENCE_GROUP)) {
    for (const issue of match[1].matchAll(/#(\d+)/g))
      numbers.add(Number(issue[1]));
  }
  return [...numbers].sort((a, b) => a - b);
}

function nativeClosingIssues(body = '') {
  const numbers = new Set();
  for (const match of body.matchAll(NATIVE_CLOSE_GROUP)) {
    for (const issue of match[1].matchAll(/#(\d+)/g))
      numbers.add(Number(issue[1]));
  }
  return numbers;
}

export function readContract(body = '') {
  const matches = [...body.matchAll(CONTRACT_BLOCK)];
  if (matches.length > 1)
    throw new Error('Exactly one closeout-contract block is permitted.');
  if (!matches.length) return null;
  if (matches[0][1].length > 65536)
    throw new Error('Closeout contract exceeds 64 KiB.');
  try {
    return JSON.parse(matches[0][1]);
  } catch {
    throw new Error('The closeout-contract block must contain valid JSON.');
  }
}

const touches = (files, pattern) =>
  files.some(
    (file) =>
      pattern.test(file.filename ?? file.path ?? '') ||
      pattern.test(file.previous_filename ?? '')
  );
export function requiresSemanticGate(files = []) {
  return touches(files, PACK_PATH);
}

export function inspectCloseout({
  body = '',
  files = [],
  commitMessages = [],
  requireOnRefs = true,
  candidateHead,
} = {}) {
  const errors = [];
  // Refuse legacy tracked root worklogs even on PRs without issue references.
  if (
    files.some(
      (file) =>
        LEGACY_ROOT_WORKLOGS.has(file.filename ?? file.path) &&
        file.status !== 'removed'
    )
  ) {
    errors.push(
      'Legacy root FEATURE_LOG.md/FEATURE_MAP.md cannot be added or modified by a merge candidate; use issue-backed checkpoints.'
    );
  }
  if (
    [...body.matchAll(REFERENCE_GROUP)].some((match) =>
      /[\w.-]+\/[\w.-]+#\d+/.test(match[1])
    )
  ) {
    errors.push(
      'Qualified owner/repo#issue references are not supported by this repository-local contract; use unqualified #issue references and track cross-repository work separately.'
    );
  }
  if (commitMessages.some((message) => nativeClosingIssues(message).size)) {
    errors.push(
      'Commit messages must use non-closing issue references; native GitHub close/fix/resolve keywords bypass issue dispositions.'
    );
  }
  if (nativeClosingIssues(body).size) {
    errors.push(
      'PR bodies must use Refs instead of native GitHub closing keywords; automated reconciliation owns all issue closure transitions.'
    );
  }
  const refs = referencedIssues(body);
  let contract;
  try {
    contract = readContract(body);
  } catch (error) {
    errors.push(error.message);
  }
  if (!contract) {
    if (requireOnRefs && refs.length)
      errors.push(
        `Issue references [${refs.join(
          ', '
        )}] require a closeout-contract block.`
      );
    return {
      errors,
      refs,
      contract: null,
      semanticGateRequired: requiresSemanticGate(files),
    };
  }
  if (
    !isObject(contract) ||
    ![1, 2].includes(contract.version) ||
    !Array.isArray(contract.issues) ||
    !['general', 'core-engineering'].includes(contract.program)
  ) {
    errors.push(
      'Contract requires version: 1|2, program: general|core-engineering, and issues: [].'
    );
    return {
      errors,
      refs,
      contract,
      semanticGateRequired: requiresSemanticGate(files),
    };
  }
  if (contract.issues.length > 100)
    errors.push('At most 100 issue dispositions are permitted.');
  const seen = new Set();
  const semantic = requiresSemanticGate(files);
  if (contract.version === 2) {
    const block = [...body.matchAll(CONTRACT_BLOCK)][0]?.[1];
    if (
      Object.keys(contract).some(
        (key) =>
          ![
            'version',
            'program',
            'approvalMode',
            'manifestPath',
            'issues',
          ].includes(key)
      )
    )
      errors.push('Version 2 contract contains unsupported fields.');
    if (
      contract.program !== 'general' ||
      contract.approvalMode !== 'immutable-technical-merge' ||
      semantic ||
      touches(files, CLOSEOUT_AUTHORITY_PATH) ||
      contract.worklog !== undefined ||
      contract.checkpoint !== undefined
    )
      errors.push(
        'Immutable technical approval is restricted to general implementation contracts without semantic-gate, closeout-authority or Core-engineering changes.'
      );
    if (
      !MANIFEST_PATH.test(contract.manifestPath ?? '') ||
      typeof contract.manifestPath !== 'string'
    )
      errors.push(
        'Immutable contract needs a bounded repository-local manifest path.'
      );
    if (
      block !== JSON.stringify(contract, null, 2) ||
      Buffer.byteLength(block ?? '', 'utf8') + 1 > MANIFEST_LIMIT
    )
      errors.push(
        'Version 2 contract block must be canonical pretty JSON within 64 KiB.'
      );
    const declarations = files.filter(
      (f) =>
        (f.filename ?? f.path ?? '').startsWith(MANIFEST_PREFIX) ||
        (f.previous_filename ?? '').startsWith(MANIFEST_PREFIX)
    );
    if (
      declarations.length !== 1 ||
      declarations[0].filename !== contract.manifestPath ||
      declarations[0].status !== 'added' ||
      declarations[0].previous_filename != null ||
      !/^[a-f0-9]{40}$/.test(declarations[0].sha ?? '')
    )
      errors.push(
        'Version 2 requires exactly one new manifest with provider Git blob SHA.'
      );
    if (!contract.issues.some((issue) => issue?.disposition === 'accepted'))
      errors.push(
        'Version 2 is reserved for completed technical issue dispositions.'
      );
  }
  for (const issue of contract.issues) {
    if (
      !isObject(issue) ||
      !Number.isSafeInteger(issue.number) ||
      issue.number < 1 ||
      !DISPOSITIONS.includes(issue.disposition)
    ) {
      errors.push(
        'Every issue requires a positive integer number and known disposition.'
      );
      continue;
    }
    if (seen.has(issue.number))
      errors.push(`Duplicate issue #${issue.number}.`);
    seen.add(issue.number);
    if (!refs.includes(issue.number))
      errors.push(
        `Issue #${issue.number} has no matching Refs/Closes/Fixes/Resolves reference in the PR body.`
      );
    if (
      issue.parent !== undefined &&
      (!Number.isSafeInteger(issue.parent) ||
        issue.parent < 1 ||
        issue.parent === issue.number)
    )
      errors.push(`Invalid parent for #${issue.number}.`);
    if (
      contract.version === 2 &&
      Object.keys(issue).some(
        (key) =>
          ![
            'number',
            'disposition',
            'closureAuthority',
            'evidence',
            'parent',
            'synopsis',
            'acceptanceScope',
            'authorityUrl',
            'sourceIssueBodySha256',
            'reason',
          ].includes(key)
      )
    )
      errors.push(
        `Immutable technical issue #${issue.number} contains unsupported fields.`
      );
    if (
      contract.version === 2 &&
      (issue.semanticGate !== undefined ||
        (issue.disposition === 'accepted' &&
          (issue.acceptanceScope !== 'technical-implementation' ||
            !validUrl(issue.authorityUrl) ||
            !HEX.test(issue.sourceIssueBodySha256 ?? ''))))
    )
      errors.push(
        `Immutable technical closeout #${issue.number} requires explicit implementation-only scope and source issue authority; semantic acceptance stays on the existing path.`
      );
    if (issue.disposition === 'accepted') {
      if (
        !Array.isArray(issue.evidence) ||
        !issue.evidence.length ||
        issue.evidence.some((url) => !validUrl(url))
      )
        errors.push(`Accepted #${issue.number} needs evidence URLs.`);
      if (issue.closureAuthority !== 'explicit-merge-closeout')
        errors.push(
          `Accepted #${issue.number} needs explicit-merge-closeout authority.`
        );
      if (
        contract.program === 'core-engineering' &&
        !validUrl(issue.authorityUrl)
      )
        errors.push(
          `Core-engineering accepted #${issue.number} requires its governing authority URL.`
        );
      if (
        issue.parent &&
        (typeof issue.synopsis !== 'string' ||
          issue.synopsis.trim().length < 16 ||
          issue.synopsis.length > 1200)
      )
        errors.push(
          `Accepted child #${issue.number} needs a bounded parent synopsis.`
        );
      if (semantic) {
        const gate = issue.semanticGate;
        if (
          !isObject(gate) ||
          !['accepted', 'implementation-only'].includes(gate.disposition) ||
          !validUrl(gate.authority) ||
          !validUrl(gate.conformance) ||
          !validUrl(gate.acceptance)
        ) {
          errors.push(
            `Core/Pack-related accepted #${issue.number} needs semanticGate with explicit disposition, authority, conformance, and acceptance URLs.`
          );
        }
        if (
          gate?.disposition === 'implementation-only' &&
          !contract.issues.some(
            (other) =>
              other?.number === gate.pendingAuthorityIssue &&
              other.number !== issue.number &&
              (other.disposition === 'pending_human' ||
                other.disposition === 'blocked')
          )
        ) {
          errors.push(
            `Core/Pack implementation-only #${issue.number} must retain a separate pending_human/blocked authority issue in this contract.`
          );
        }
      }
    } else if (issue.disposition !== 'reference_only') {
      if (
        typeof issue.reason !== 'string' ||
        issue.reason.trim().length < 12 ||
        issue.reason.length > 1200
      )
        errors.push(`Unresolved #${issue.number} needs a specific reason.`);
    }
  }
  for (const number of refs)
    if (!seen.has(number))
      errors.push(`Missing disposition for referenced issue #${number}.`);
  if (
    contract.program === 'core-engineering' ||
    contract.worklog !== undefined ||
    contract.checkpoint !== undefined
  ) {
    const log = contract.worklog;
    const checkpoint = contract.checkpoint;
    const legacy =
      isObject(log) &&
      log.status === 'archived' &&
      validUrl(log.archiveUrl) &&
      HEX.test(log.sha256 ?? '');
    const v2 =
      isObject(checkpoint) &&
      checkpoint.status === 'issue-backed' &&
      validUrl(checkpoint.commentUrl) &&
      HEX.test(checkpoint.sha256 ?? '') &&
      /^[a-f0-9]{40}$/.test(checkpoint.head ?? '');
    if (legacy === v2) {
      errors.push(
        'Core-engineering work requires exactly one valid final issue-backed checkpoint or historical archived worklog.'
      );
    }
    if (v2 && candidateHead && checkpoint.head !== candidateHead) {
      errors.push(
        'Final issue-backed checkpoint is not bound to this exact PR head.'
      );
    }
  }
  return { errors, refs, contract, semanticGateRequired: semantic };
}

export const ADMISSION_CONTEXT = 'rosetta/contract-closeout';
const SHA = /^[a-f0-9]{40}$/i;
const positiveId = (value) => Number.isSafeInteger(value) && value > 0;

// The provider's bounded PR lists must be complete before a writer relies on
// their contents. GitHub caps PR commit and file lists at 250 and 3000.
export async function collectContractInputs({ owner, repo, pull, api }) {
  if (
    !positiveId(pull.number) ||
    !Number.isSafeInteger(pull.changed_files) ||
    pull.changed_files < 0 ||
    pull.changed_files > 3000 ||
    !Number.isSafeInteger(pull.commits) ||
    pull.commits < 1 ||
    pull.commits > 250
  ) {
    throw new Error('PR metadata exceeds the inspectable closeout perimeter.');
  }
  const request = { owner, repo, pull_number: pull.number, per_page: 100 };
  const files = await api.paginate(api.pulls.listFiles, request);
  const commits = await api.paginate(api.pulls.listCommits, request);
  if (
    !Array.isArray(files) ||
    files.length !== pull.changed_files ||
    !Array.isArray(commits) ||
    commits.length !== pull.commits ||
    files.some(
      (f) =>
        typeof f.filename !== 'string' ||
        !f.filename ||
        typeof f.status !== 'string'
    ) ||
    commits.some(
      (c) => !SHA.test(c.sha ?? '') || typeof c.commit?.message !== 'string'
    ) ||
    new Set(files.map((f) => f.filename)).size !== files.length ||
    new Set(commits.map((c) => c.sha.toLowerCase())).size !== commits.length
  ) {
    throw new Error('PR file/commit metadata is incomplete or ambiguous.');
  }
  return {
    files,
    commitMessages: commits.map((c) => c.commit.message),
    commitIds: commits.map((c) => c.sha),
  };
}

// These REST Git object reads are bounded, same-repository data reads. Never
// dereference a URL or execute bytes from a candidate. Walk exact commit trees
// so a symlink, submodule or renamed/pre-existing manifest cannot be authority.
async function readManifestAt({
  owner,
  repo,
  api,
  ref,
  path,
  expectedBlob,
  signedMerge = false,
  mustBeAbsent = false,
}) {
  if (
    !/^[a-f0-9]{40}$/.test(ref) ||
    !MANIFEST_PATH.test(path) ||
    !/^[a-f0-9]{40}$/.test(expectedBlob)
  )
    throw new Error('Invalid immutable contract identity.');
  const { data: commit } = await api.git.getCommit({
    owner,
    repo,
    commit_sha: ref,
  });
  if (
    commit.sha !== ref ||
    !/^[a-f0-9]{40}$/.test(commit.tree?.sha ?? '') ||
    (signedMerge && commit.verification?.verified !== true)
  )
    throw new Error(
      'Immutable contract commit identity or signed merge not verified.'
    );
  let treeSha = commit.tree.sha;
  let treeSize;
  const parts = path.split('/');
  for (const [i, name] of parts.entries()) {
    const { data: tree } = await api.git.getTree({
      owner,
      repo,
      tree_sha: treeSha,
    });
    if (
      tree.sha !== treeSha ||
      tree.truncated !== false ||
      !Array.isArray(tree.tree) ||
      tree.tree.length > 5000
    )
      throw new Error('Immutable contract tree listing incomplete.');
    const matches = tree.tree.filter((entry) => entry.path === name);
    if (mustBeAbsent && matches.length === 0) return null;
    if (matches.length !== 1)
      throw new Error('Immutable contract path absent or ambiguous.');
    const entry = matches[0];
    if (i < parts.length - 1) {
      if (
        entry.type !== 'tree' ||
        entry.mode !== '040000' ||
        !/^[a-f0-9]{40}$/.test(entry.sha ?? '')
      )
        throw new Error(
          'Immutable contract path does not traverse ordinary trees.'
        );
      treeSha = entry.sha;
    } else if (mustBeAbsent) {
      throw new Error(
        'Immutable contract manifest already exists at the base or actual integration parent.'
      );
    } else if (
      entry.type !== 'blob' ||
      entry.mode !== '100644' ||
      entry.sha !== expectedBlob ||
      !Number.isSafeInteger(entry.size) ||
      entry.size < 1 ||
      entry.size > MANIFEST_LIMIT
    ) {
      throw new Error(
        'Immutable contract is not the exact bounded regular Git blob.'
      );
    } else {
      treeSize = entry.size;
    }
  }
  const { data: blob } = await api.git.getBlob({
    owner,
    repo,
    file_sha: expectedBlob,
  });
  if (
    blob.sha !== expectedBlob ||
    blob.encoding !== 'base64' ||
    !Number.isSafeInteger(blob.size) ||
    blob.size < 1 ||
    blob.size > MANIFEST_LIMIT ||
    typeof blob.content !== 'string' ||
    blob.content.length > 2 * MANIFEST_LIMIT ||
    !/^[A-Za-z0-9+/=\r\n]+$/.test(blob.content)
  )
    throw new Error('Invalid immutable contract blob response.');
  const encoded = blob.content.replace(/[\r\n]/g, '');
  const bytes = Buffer.from(encoded, 'base64');
  if (
    bytes.length !== blob.size ||
    bytes.length !== treeSize ||
    bytes.toString('base64') !== encoded ||
    createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex') !== expectedBlob
  )
    throw new Error('Immutable contract Git blob digest mismatch.');
  return {
    text: new TextDecoder('utf-8', { fatal: true }).decode(bytes),
    parents: commit.parents,
  };
}

function verifyTechnicalIssueBody(issue, entry, mustBeOpen) {
  if (
    issue.number !== entry.number ||
    issue.pull_request ||
    (mustBeOpen && issue.state !== 'open') ||
    typeof issue.body !== 'string' ||
    Buffer.byteLength(issue.body, 'utf8') > 262144 ||
    createHash('sha256').update(issue.body, 'utf8').digest('hex') !==
      entry.sourceIssueBodySha256
  )
    throw new Error(
      `Immutable technical source issue #${entry.number} changed or is not inspectable.`
    );
}

async function verifyImmutableSourceIssues({
  owner,
  repo,
  api,
  contract,
  merged = false,
}) {
  for (const issue of contract.issues.filter(
    (i) => i.disposition === 'accepted'
  )) {
    if (
      issue.authorityUrl.toLowerCase() !==
      `https://github.com/${owner}/${repo}/issues/${issue.number}`.toLowerCase()
    )
      throw new Error(
        `Immutable technical source issue authority mismatch for #${issue.number}.`
      );
    const { data: sourceIssue } = await api.issues.get({
      owner,
      repo,
      issue_number: issue.number,
    });
    verifyTechnicalIssueBody(sourceIssue, issue, !merged);
  }
}

async function verifyImmutableTechnicalContract({
  owner,
  repo,
  pull,
  files,
  api,
  contract,
  merged = false,
}) {
  if (contract.version !== 2) return;
  if (
    !positiveId(pull.base?.repo?.id) ||
    pull.head?.repo?.id !== pull.base.repo.id
  )
    throw new Error(
      'Immutable technical closeout is same-repository only; use version 1 for forks.'
    );
  const path = contract.manifestPath;
  const expectedBlob = files.find((f) => f.filename === path)?.sha;
  const canonical = JSON.stringify(contract, null, 2) + '\n';
  await verifyImmutableSourceIssues({ owner, repo, api, contract, merged });
  await readManifestAt({
    owner,
    repo,
    api,
    ref: pull.base.sha,
    path,
    expectedBlob,
    mustBeAbsent: true,
  });
  const candidate = await readManifestAt({
    owner,
    repo,
    api,
    ref: pull.head.sha,
    path,
    expectedBlob,
  });
  if (candidate.text !== canonical)
    throw new Error(
      'Immutable candidate manifest differs from the exact typed contract.'
    );
  if (merged) {
    const integrated = await readManifestAt({
      owner,
      repo,
      api,
      ref: pull.merge_commit_sha,
      path,
      expectedBlob,
      signedMerge: true,
    });
    if (integrated.text !== candidate.text)
      throw new Error(
        'Immutable integrated manifest differs from the admitted candidate.'
      );
    const parents = integrated.parents;
    if (
      !Array.isArray(parents) ||
      ![1, 2].includes(parents.length) ||
      !/^[a-f0-9]{40}$/.test(parents[0]?.sha ?? '') ||
      (parents.length === 2 && parents[1]?.sha !== pull.head.sha)
    )
      throw new Error(
        'Immutable contract requires a signed merge or squash with exact candidate binding.'
      );
    await readManifestAt({
      owner,
      repo,
      api,
      ref: parents[0].sha,
      path,
      expectedBlob,
      mustBeAbsent: true,
    });
  }
}

export function bindOpenPull(pull) {
  const b = {
    number: pull.number,
    id: pull.id,
    head: pull.head?.sha,
    headRepo: pull.head?.repo?.id,
    headRef: pull.head?.ref,
    baseRepo: pull.base?.repo?.id,
    baseRef: pull.base?.ref,
  };
  if (
    pull.state !== 'open' ||
    !positiveId(b.number) ||
    !positiveId(b.id) ||
    !SHA.test(b.head ?? '') ||
    !positiveId(b.headRepo) ||
    !positiveId(b.baseRepo) ||
    typeof b.headRef !== 'string' ||
    !b.headRef ||
    typeof b.baseRef !== 'string' ||
    !b.baseRef
  ) {
    throw new Error('Admission requires a concrete open PR binding.');
  }
  return b;
}

export function admissionSnapshotDigest(pull, inputs) {
  if (!SHA.test(pull.base?.sha ?? '') || !SHA.test(pull.head?.sha ?? '')) {
    throw new Error('Admission snapshot needs exact base and candidate SHAs.');
  }
  const files = inputs.files.map((f) => [
    f.filename,
    f.status,
    f.previous_filename ?? null,
    f.sha ?? null,
  ]);
  files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return createHash('sha256')
    .update(
      JSON.stringify({
        number: pull.number,
        id: pull.id,
        head: pull.head.sha,
        base: pull.base.sha,
        body: pull.body ?? '',
        files,
        commits: inputs.commitIds.map((sha, i) => [
          sha,
          inputs.commitMessages[i],
        ]),
      }),
      'utf8'
    )
    .digest('hex');
}

export function admissionDescription(pull, inputs) {
  return (
    'Closeout PR #' +
    pull.number +
    ' snapshot ' +
    admissionSnapshotDigest(pull, inputs)
  );
}

// The caller has independently resolved a unique, exact candidate. Re-bind
// it before any status write; never accept a mutable PR number as authority.
export async function publishAdmission({
  owner,
  repo,
  binding,
  api,
  runUrl,
  verifyCurrent,
}) {
  const request = { owner, repo, pull_number: binding?.number };
  const { data: pull } = await api.pulls.get(request);
  const actual = bindOpenPull(pull);
  const sameBinding = (candidate) =>
    Object.keys(actual).every((key) => candidate?.[key] === actual[key]);
  if (!sameBinding(binding) || typeof verifyCurrent !== 'function') {
    throw new Error('Admission candidate changed before validation.');
  }
  const sha = actual.head;
  const unchanged = (latest) =>
    sameBinding(bindOpenPull(latest)) &&
    latest.body === pull.body &&
    latest.base?.sha === pull.base?.sha &&
    latest.changed_files === pull.changed_files &&
    latest.commits === pull.commits;
  const setStatus = (state, description) =>
    api.repos.createCommitStatus({
      owner,
      repo,
      sha,
      context: ADMISSION_CONTEXT,
      state,
      description: description.slice(0, 140),
      target_url: runUrl,
    });
  await setStatus(
    'pending',
    'Validating the current PR issue closeout contract.'
  );
  let result, inputs, snapshotSha256;
  try {
    inputs = await collectContractInputs({ owner, repo, pull, api });
    snapshotSha256 = admissionSnapshotDigest(pull, inputs);
    result = inspectCloseout({
      body: pull.body ?? '',
      ...inputs,
      candidateHead: sha,
    });
    if (!result.errors.length && result.contract?.version === 2)
      await verifyImmutableTechnicalContract({
        owner,
        repo,
        pull,
        ...inputs,
        api,
        contract: result.contract,
      });
    const { data: latest } = await api.pulls.get(request);
    if (!unchanged(latest)) {
      result.errors.push(
        'PR head/body or diff perimeter changed during validation; rerun admission.'
      );
    }
    await verifyCurrent(binding);
    if (!result.errors.length && result.contract?.version === 2)
      await verifyImmutableSourceIssues({
        owner,
        repo,
        api,
        contract: result.contract,
      });
  } catch (error) {
    result ??= {
      errors: [],
      refs: [],
      contract: null,
      semanticGateRequired: false,
    };
    result.errors.push(
      'Closeout evidence could not be fully verified: ' + error.message
    );
  }
  await setStatus(
    result.errors.length ? 'failure' : 'success',
    result.errors.length
      ? 'Closeout contract: ' + result.errors.length + ' admission error(s).'
      : admissionDescription(pull, inputs)
  );
  // This cannot make mutable PR metadata atomic with GitHub's SHA-only
  // status API, but it detects drift during the publication interval and
  // revokes the published success. The merger must still verify the snapshot.
  if (!result.errors.length) {
    try {
      const { data: after } = await api.pulls.get(request);
      if (!unchanged(after))
        throw new Error('PR changed while publishing status.');
      await verifyCurrent(binding);
      if (result.contract?.version === 2)
        await verifyImmutableSourceIssues({
          owner,
          repo,
          api,
          contract: result.contract,
        });
    } catch (error) {
      result.errors.push(
        'Closeout publication readback failed: ' + error.message
      );
      await setStatus(
        'failure',
        'Closeout snapshot changed during publication; rerun required.'
      );
    }
  }
  return {
    ...result,
    candidateHead: sha,
    pullNumber: pull.number,
    snapshotSha256,
    bodySha256: createHash('sha256')
      .update(pull.body ?? '', 'utf8')
      .digest('hex'),
  };
}

const marker = (kind, pr, issue, sha) =>
  `<!-- entif-closeout:v1 kind=${kind} pr=${pr} issue=${issue} merge=${sha} -->`;
const hasMarker = (comments, target) =>
  comments.some(
    (comment) =>
      comment.user?.login === 'github-actions[bot]' &&
      comment.user?.type === 'Bot' &&
      comment.body?.split('\n').some((line) => line.trim() === target)
  );

export function approvalMarker(pull, contract) {
  if (!/^[a-f0-9]{40}$/i.test(pull.head?.sha ?? ''))
    throw new Error('Closeout approval requires the exact PR head.');
  const digest = createHash('sha256')
    .update(JSON.stringify(contract))
    .digest('hex');
  return `<!-- entif-closeout-approval:v1 head=${pull.head.sha} contract=${digest} -->`;
}

export async function reconcileMerge({
  owner,
  repo,
  pull,
  files,
  commitMessages = [],
  api,
  defaultBranch = 'main',
}) {
  if (
    !pull.merged ||
    pull.base?.ref !== defaultBranch ||
    !/^[a-f0-9]{40}$/i.test(pull.merge_commit_sha ?? '') ||
    !Number.isFinite(Date.parse(pull.merged_at))
  )
    throw new Error('Not a verified merged default-branch PR.');
  if (!pull.merged_by?.login || pull.merged_by.type !== 'User')
    throw new Error(
      'A human merger must be identified; bot/unknown merge needs separately verified delegated closeout authority.'
    );
  const audit = inspectCloseout({
    body: pull.body ?? '',
    files,
    commitMessages,
    candidateHead: pull.head?.sha,
  });
  if (audit.errors.length)
    throw new Error(`Closeout contract invalid: ${audit.errors.join(' ')}`);
  if (!audit.contract)
    return {
      skipped: true,
      reason: 'No issue references or closeout contract.',
      outcomes: [],
    };
  // An arbitrary PR author can type closureAuthority into an untrusted PR
  // body. Only the authenticated human who actually merged this exact PR may
  // separately approve closing the exact contract at the exact feature head.
  if (audit.contract.version === 2) {
    // Ordinary technical acceptance is the actual human merge of the admitted
    // immutable declaration, not a caller-supplied boolean or mutable body.
    await verifyImmutableTechnicalContract({
      owner,
      repo,
      pull,
      files,
      api,
      contract: audit.contract,
      merged: true,
    });
  } else if (
    audit.contract.issues.some(({ disposition }) => disposition === 'accepted')
  ) {
    const approval = approvalMarker(pull, audit.contract);
    const comments = await api.paginate(api.issues.listComments, {
      owner,
      repo,
      issue_number: pull.number,
      per_page: 100,
    });
    if (
      !comments.some(
        (comment) =>
          comment.user?.login === pull.merged_by.login &&
          comment.user?.type === 'User' &&
          Number.isFinite(Date.parse(comment.created_at)) &&
          Number.isFinite(Date.parse(comment.updated_at)) &&
          Date.parse(comment.created_at) < Date.parse(pull.merged_at) &&
          Date.parse(comment.updated_at) < Date.parse(pull.merged_at) &&
          comment.body?.split('\n').some((line) => line.trim() === approval)
      )
    ) {
      throw new Error(
        `No authenticated merger approval for accepted issues at ${pull.head.sha}. ` +
          `The merger must post the exact approval marker before merging PR #${pull.number}; no issue states were changed.`
      );
    }
  }
  const outcomes = [];
  // Resolve the full issue/parent perimeter and every blocking disposition before writes.
  // Otherwise an invalid second issue could leave a first child prematurely closed.
  const resolved = [];
  for (const entry of audit.contract.issues) {
    const number = entry.number;
    const response = await api.issues.get({
      owner,
      repo,
      issue_number: number,
    });
    const issue = response.data;
    if (audit.contract.version === 2 && entry.disposition === 'accepted')
      verifyTechnicalIssueBody(issue, entry, false);
    if (issue.pull_request)
      throw new Error(`#${number} is a PR, not an issue.`);
    if (entry.disposition === 'accepted' && issue.state === 'closed') {
      const prior = await api.paginate(api.issues.listComments, {
        owner,
        repo,
        issue_number: number,
        per_page: 100,
      });
      const receipt = marker(
        'accepted',
        pull.number,
        number,
        pull.merge_commit_sha
      );
      if (issue.state_reason !== 'completed' || !hasMarker(prior, receipt)) {
        throw new Error(
          `#${number} was previously closed without a matching trusted completion receipt; manual reconciliation required.`
        );
      }
    }
    if (entry.disposition === 'accepted') {
      const heldChildren = audit.contract.issues.filter(
        (child) => child.parent === number && child.disposition !== 'accepted'
      );
      if (heldChildren.length) {
        throw new Error(
          `#${number} has unresolved children in this contract: ${heldChildren
            .map((child) => `#${child.number}`)
            .join(', ')}.`
        );
      }
      // Native GitHub sub-issues are independent acceptance contracts. A
      // parent cannot close while any of its recorded sub-issues is open.
      const subIssues = await api.paginate(
        'GET /repos/{owner}/{repo}/issues/{issue_number}/sub_issues',
        { owner, repo, issue_number: number, per_page: 100 }
      );
      const openSubIssues = subIssues.filter(
        (child) => child.state !== 'closed'
      );
      if (openSubIssues.length) {
        throw new Error(
          `#${number} has open native sub-issues: ${openSubIssues
            .map((child) => `#${child.number}`)
            .join(', ')}.`
        );
      }
    }
    if (
      (entry.disposition === 'pending_human' ||
        entry.disposition === 'blocked') &&
      issue.state === 'closed'
    ) {
      throw new Error(
        `#${number} is closed despite disposition ${entry.disposition}; manual reconciliation needed.`
      );
    }
    if (entry.parent && entry.disposition === 'accepted') {
      const parent = (
        await api.issues.get({ owner, repo, issue_number: entry.parent })
      ).data;
      if (parent.pull_request)
        throw new Error(`Parent #${entry.parent} is a PR.`);
      const parentMentionsChild = new RegExp(
        `(?:#${number}\\b|/issues/${number}\\b)`
      ).test(parent.body ?? '');
      if (!parentMentionsChild)
        throw new Error(
          `Parent #${entry.parent} has no recorded link to child #${number}.`
        );
    }
    resolved.push({ entry, issue });
  }
  for (const { entry, issue } of resolved) {
    const number = entry.number;
    const url = `https://github.com/${owner}/${repo}/pull/${pull.number}`;
    const issueComments = async (target) =>
      api.paginate(api.issues.listComments, {
        owner,
        repo,
        issue_number: target,
        per_page: 100,
      });
    if (entry.disposition === 'accepted') {
      if (audit.contract.version === 2) {
        const { data: currentIssue } = await api.issues.get({
          owner,
          repo,
          issue_number: number,
        });
        verifyTechnicalIssueBody(currentIssue, entry, false);
        if (currentIssue.state !== issue.state)
          throw new Error(
            `Immutable technical source issue #${number} state changed after preflight.`
          );
      }
      const tag = marker(
        'accepted',
        pull.number,
        number,
        pull.merge_commit_sha
      );
      if (!hasMarker(await issueComments(number), tag)) {
        await api.issues.createComment({
          owner,
          repo,
          issue_number: number,
          body: [
            tag,
            `Accepted implementation closeout for [PR #${pull.number}](${url}) at merge \`${pull.merge_commit_sha}\`.`,
            ...entry.evidence.map((item) => `- Evidence: ${item}`),
            audit.contract.version === 2
              ? `- Approval: human integration of exact immutable technical contract ${audit.contract.manifestPath} at candidate ${pull.head.sha}.`
              : '',
            audit.contract.checkpoint
              ? '- Final issue checkpoint: ' +
                audit.contract.checkpoint.commentUrl +
                ' (SHA-256 ' +
                audit.contract.checkpoint.sha256 +
                ', candidate ' +
                audit.contract.checkpoint.head +
                ').'
              : '',
            audit.contract.worklog
              ? `- Exact worklog archive: ${audit.contract.worklog.archiveUrl} (SHA-256 \`${audit.contract.worklog.sha256}\`).`
              : '',
            entry.semanticGate
              ? `- Semantic authority: ${entry.semanticGate.authority}; conformance: ${entry.semanticGate.conformance}; acceptance: ${entry.semanticGate.acceptance} (${entry.semanticGate.disposition}).`
              : '',
            'This closes the declared implementation contract, not any undeclared release or Pack acceptance gate.',
          ]
            .filter(Boolean)
            .join('\n'),
        });
      }
      if (issue.state !== 'closed') {
        if (audit.contract.version === 2) {
          const { data: currentIssue } = await api.issues.get({
            owner,
            repo,
            issue_number: number,
          });
          verifyTechnicalIssueBody(currentIssue, entry, true);
        }
        await api.issues.update({
          owner,
          repo,
          issue_number: number,
          state: 'closed',
          state_reason: 'completed',
        });
        const readback = await api.issues.get({
          owner,
          repo,
          issue_number: number,
        });
        if (readback.data.state !== 'closed')
          throw new Error(`Closeout readback failed for #${number}.`);
      }
      if (entry.parent) {
        const parentTag = marker(
          'child-synopsis',
          pull.number,
          number,
          pull.merge_commit_sha
        );
        if (!hasMarker(await issueComments(entry.parent), parentTag)) {
          await api.issues.createComment({
            owner,
            repo,
            issue_number: entry.parent,
            body: `${parentTag}\nCHILD_SYNOPSIS #${number}: ${entry.synopsis}\nAccepted PR: ${url}; merge \`${pull.merge_commit_sha}\`; child: https://github.com/${owner}/${repo}/issues/${number}.`,
          });
        }
      }
      outcomes.push({ issue: number, state: 'closed' });
    } else if (
      entry.disposition === 'pending_human' ||
      entry.disposition === 'blocked'
    ) {
      const tag = marker(
        entry.disposition,
        pull.number,
        number,
        pull.merge_commit_sha
      );
      if (!hasMarker(await issueComments(number), tag)) {
        await api.issues.createComment({
          owner,
          repo,
          issue_number: number,
          body: `${tag}\nAfter [merged PR #${pull.number}](${url}), this issue remains **${entry.disposition}**: ${entry.reason}\nThe merge does not grant completion or publication approval.`,
        });
      }
      outcomes.push({ issue: number, state: 'open', reason: entry.reason });
    } else
      outcomes.push({
        issue: number,
        state: issue.state,
        note: 'reference_only',
      });
  }
  return {
    skipped: false,
    outcomes,
    fingerprint: createHash('sha256')
      .update(
        JSON.stringify({
          pull: pull.number,
          merge: pull.merge_commit_sha,
          issues: audit.contract.issues,
        })
      )
      .digest('hex'),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.stderr.write(
    'Import inspectCloseout/reconcileMerge from a trusted GitHub Actions caller; no standalone write CLI.\n'
  );
  process.exitCode = 2;
}
