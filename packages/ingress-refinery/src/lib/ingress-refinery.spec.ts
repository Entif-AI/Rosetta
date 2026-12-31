import { createHash } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { createPolicy, verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-core';
import { verifyReceiptBundle } from '@entif-ai/rosetta-receipts';
import { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { createSourceManifestationTile, createSourceRecordTile } from '@entif-ai/source-substrate';

import {
  buildBootstrapDemoSnapshot,
  buildBootstrapGateSnapshot,
  acquireGitHubTextThroughRefinery,
  createIngressJob,
  createParseOnlySourceEpisode,
  refineTextArtifact,
  refineTextToObservationArtifacts
} from './ingress-refinery.js';

describe('ingress-refinery', () => {
  it('closes the bootstrap receipt bundle when the policy artifact is present', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const store = new InMemoryTileStore();

    [
      snapshot.sourceSystem,
      snapshot.record,
      snapshot.manifestation,
      snapshot.fetchReceipt,
      snapshot.normalizationReceipt,
      snapshot.evaluationReceipt,
      snapshot.trustMatrix,
      snapshot.canonicalArtifact,
      snapshot.policyTile,
      snapshot.receipt
    ].forEach((tile) => store.put(tile));

    expect(verifyReceiptBundle(snapshot.receiptBundle, store).ok).toBe(true);
  });

  it('keeps open metadata discoverable while file access remains explicit', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    expect(snapshot.manifestation.payload.accessRequirements).toContain('public');
    expect(snapshot.canonicalArtifact.payload.rightsScopes).toContain('public');
  });

  it('builds parse-only ingress jobs', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const job = createIngressJob(snapshot.record.cid, snapshot.manifestation.cid);
    expect(job.payload.mode).toBe('parse-only');
  });

  it('preserves record versus manifestation versus artifact distinctions', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const refined = refineTextArtifact(snapshot.record, snapshot.manifestation, 'alpha beta');

    expect(snapshot.record.cid).not.toBe(snapshot.manifestation.cid);
    expect(snapshot.manifestation.cid).not.toBe(refined.canonicalArtifact.cid);
  });

  it('emits source-span observations separately from source and derived artifacts', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const refined = refineTextToObservationArtifacts(snapshot.record, snapshot.manifestation, 'Alpha beta. Gamma delta.');

    expect(refined.observation.kind).toBe('rosetta.observation');
    expect(refined.observation.cid).not.toBe(snapshot.record.cid);
    expect(refined.observation.cid).not.toBe(snapshot.manifestation.cid);
    expect(refined.observation.cid).not.toBe(refined.canonicalArtifact.cid);
    expect(refined.observation.parents).toContain(snapshot.manifestation.cid);

    expect(refined.observation.payload.sourceSpans).toEqual([
      {
        endOffset: 24,
        sourceManifestationCid: snapshot.manifestation.cid,
        sourceRecordCid: snapshot.record.cid,
        startOffset: 0,
        textHash: refined.canonicalArtifact.payload.byteHash
      }
    ]);

    expect(refined.derivedArtifacts.map((artifact) => artifact.payload.derivationKind)).toEqual(['summary', 'extract']);
    expect(refined.derivedArtifacts.every((artifact) => artifact.kind === 'source.derived_artifact')).toBe(true);
    expect(refined.derivedArtifacts.every((artifact) => artifact.cid !== refined.observation.cid)).toBe(true);
    expect(refined.derivedArtifacts.every((artifact) => artifact.payload.sourceObservationCid === refined.observation.cid)).toBe(true);
  });

  it('emits a verifiable transform receipt for source-to-observation tiling', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const refined = refineTextToObservationArtifacts(snapshot.record, snapshot.manifestation, 'Alpha beta. Gamma delta.');
    const store = new InMemoryTileStore();

    const closureTiles: TileEnvelope[] = [
      snapshot.record,
      snapshot.manifestation,
      refined.canonicalArtifact,
      refined.observation,
      refined.transformReceipt
    ];
    closureTiles.forEach((tile) => store.put(tile));

    expect(refined.transformReceipt.payload.receiptType).toBe('rrp:transform.source-observation');
    expect(refined.transformReceipt.payload.subjects).toEqual([
      { cid: refined.observation.cid, role: 'rrp:subject.observation' }
    ]);
    expect(refined.transformReceipt.payload.claims[0].evidence).toEqual([
      { cid: snapshot.manifestation.cid, span: 'bytes:0-24' },
      { cid: refined.canonicalArtifact.cid }
    ]);
    expect(verifyReceiptBundle(refined.transformReceiptBundle, store).ok).toBe(true);
  });

  it.each([
    ['ascii', 'Alpha beta. Gamma delta.', 24],
    ['bmp', 'café 漢字.\r\n  α', 19],
    ['astral-combining', 'A🙂B. cafe\u0301\r\n\tß', 19]
  ] as const)('binds whole supplied %s text spans and receipt evidence to raw UTF-8 bytes', (id, rawText, byteLength) => {
    const rawBytes = new TextEncoder().encode(rawText);
    const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const rawHash = hash(rawBytes);
    expect(rawBytes.length).toBe(byteLength);

    const record = createSourceRecordTile({
      sourceSystemId: 'fixture.local',
      recordLocalId: 'span-' + id,
      stableLocators: ['local://fixture/' + id],
      recordType: 'text',
      publicationStatus: 'fixture',
      metadataBlob: { title: 'Synthetic ' + id }
    });
    const manifestation = createSourceManifestationTile({
      sourceRecordCid: record.cid,
      manifestationId: 'span-' + id + '-utf8',
      manifestationKind: 'text',
      mediaType: 'text/plain',
      byteHashes: { sha256: rawHash },
      accessRequirements: ['public'],
      structureProfile: 'text/plain@v1'
    }, [record.cid]);
    const upstream = refineTextArtifact(record, manifestation, rawText);
    const refined = refineTextToObservationArtifacts(record, manifestation, rawText);
    const span = {
      startOffset: 0,
      endOffset: byteLength,
      sourceRecordCid: record.cid,
      sourceManifestationCid: manifestation.cid,
      textHash: rawHash
    };
    expect(refined.observation.payload.sourceSpans).toEqual([span]);
    const actualSpan = refined.observation.payload.sourceSpans![0];
    const selected = rawBytes.slice(actualSpan.startOffset, actualSpan.endOffset);
    expect(new TextDecoder('utf-8', { fatal: true }).decode(selected)).toBe(rawText);
    expect(hash(selected)).toBe(actualSpan.textHash);
    expect(refined.canonicalArtifact.payload.byteHash).toBe(rawHash);
    expect(refined.canonicalArtifact).toEqual(upstream.canonicalArtifact);
    expect(refined.fetchReceipt).toEqual(upstream.fetchReceipt);
    expect(refined.normalizationReceipt).toEqual(upstream.normalizationReceipt);
    expect(refined.evaluationReceipt).toEqual(upstream.evaluationReceipt);
    expect(refined.trustMatrix).toEqual(upstream.trustMatrix);
    expect(refined.observation.payload.signal).toBe(upstream.canonicalArtifact.payload.normalizedText);
    expect(refined.observation.parents).toEqual(expect.arrayContaining([record.cid, manifestation.cid, upstream.canonicalArtifact.cid]));

    expect(refined.derivedArtifacts.map((artifact) => artifact.payload.derivationKind)).toEqual(['summary', 'extract']);
    for (const artifact of refined.derivedArtifacts) {
      expect(artifact.payload.sourceSpans).toEqual([span]);
      expect(artifact.payload.sourceObservationCid).toBe(refined.observation.cid);
      expect(verifyTileIntegrity(artifact).ok).toBe(true);
    }
    const receipt = refined.transformReceipt;
    expect(receipt.payload.claims[0].evidence).toEqual([
      { cid: manifestation.cid, span: 'bytes:0-' + byteLength },
      { cid: upstream.canonicalArtifact.cid }
    ]);
    expect(receipt.payload.subjects[0].cid).toBe(refined.observation.cid);
    expect(verifyTileIntegrity(refined.observation).ok).toBe(true);
    expect(verifyTileIntegrity(receipt).ok).toBe(true);
    const replay = refineTextToObservationArtifacts(record, manifestation, rawText);
    expect(replay.observation).toEqual(refined.observation);
    expect(replay.derivedArtifacts).toEqual(refined.derivedArtifacts);
    expect(replay.transformReceipt).toEqual(receipt);
  });

  it('stores distinct content and revision fingerprints on canonical artifacts', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const formatted = refineTextArtifact(snapshot.record, snapshot.manifestation, 'alpha   beta\r\n\r\n gamma');
    const equivalent = refineTextArtifact(snapshot.record, snapshot.manifestation, 'alpha beta\n\ngamma');
    const revised = refineTextArtifact(snapshot.record, snapshot.manifestation, 'alpha beta\n\ndelta');

    expect(formatted.canonicalArtifact.payload.contentFingerprint).toBe(equivalent.canonicalArtifact.payload.contentFingerprint);
    expect(formatted.canonicalArtifact.payload.revisionFingerprint).toBe(equivalent.canonicalArtifact.payload.revisionFingerprint);
    expect(formatted.canonicalArtifact.payload.revisionFingerprint).not.toBe(revised.canonicalArtifact.payload.revisionFingerprint);
  });

  it('retains all bootstrap pid lanes and yields a fully conformant bundle', () => {
    const snapshot = buildBootstrapDemoSnapshot();

    expect(snapshot.canonicalArtifact.payload.pidFamily).toEqual([
      '10.5281/zenodo.7189481',
      'orcid:0000-0000-0000-0000',
      'ror:03yrm5c26',
      'swh:1:dir:bootstrap-demo'
    ]);
    expect(snapshot.conformanceBundle.summary.violations).toBe(0);
  });

  it('classifies unknown source families as unresolved instead of dropping them', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const episode = createParseOnlySourceEpisode(snapshot.record, snapshot.manifestation, {
      chronology: {
        primary: {
          date: '2026-04-24',
          kind: 'declaredAt',
          source: 'top-matter'
        }
      },
      locator: 'local://mystery-source',
      rawEvidenceRefs: [{ evidenceId: 'raw.mystery', evidenceKind: 'local-file', locator: 'local://mystery-source' }],
      rightsScope: ['local-private']
    });

    expect(episode.payload.family).toBe('unresolved');
    expect(episode.payload.classification.confidence).toBeLessThan(0.5);
    expect(episode.payload.classification.reasons).toContain('No supported source-family classifier matched.');
  });

  it('rejects side-effect ingest modes before source episode creation', () => {
    const snapshot = buildBootstrapDemoSnapshot();

    expect(() =>
      createParseOnlySourceEpisode(snapshot.record, snapshot.manifestation, {
        chronology: {
          primary: {
            date: '2026-04-24',
            kind: 'declaredAt',
            source: 'top-matter'
          }
        },
        locator: 'local://mystery-source',
        rawEvidenceRefs: [{ evidenceId: 'raw.mystery', evidenceKind: 'local-file', locator: 'local://mystery-source' }],
        requestedMode: 'side-effect',
        rightsScope: ['local-private']
      })
    ).toThrow(/parse-only/iu);
  });

  it('threads bounded listing snapshot lineage through episodes, receipts, and canonical artifacts', () => {
    const snapshot = buildBootstrapDemoSnapshot();
    const listingSnapshotCid = 'cidv1-source-package-github-tree-docs';
    const episode = createParseOnlySourceEpisode(snapshot.record, snapshot.manifestation, {
      chronology: {
        primary: {
          date: '2026-05-25',
          kind: 'fetchedAt',
          source: 'github-tree'
        }
      },
      locator: 'https://github.com/entif-ai/rosetta/blob/main/README.md',
      rawEvidenceRefs: [{ evidenceId: 'raw.github.readme', evidenceKind: 'remote-fetch', locator: 'https://raw.githubusercontent.com/entif-ai/rosetta/main/README.md' }],
      rightsScope: ['public'],
      sourcePackageCid: listingSnapshotCid
    });
    const refined = refineTextArtifact(snapshot.record, snapshot.manifestation, 'GitHub markdown text.', ['policy.parse-only.default'], {
      sourcePackageCid: listingSnapshotCid
    });

    expect(episode.parents).toContain(listingSnapshotCid);
    expect(episode.payload.sourcePackageCid).toBe(listingSnapshotCid);
    expect(refined.fetchReceipt.parents).toContain(listingSnapshotCid);
    expect(refined.fetchReceipt.payload.sourcePackageCid).toBe(listingSnapshotCid);
    expect(refined.normalizationReceipt.payload.sourcePackageCid).toBe(listingSnapshotCid);
    expect(refined.evaluationReceipt.payload.sourcePackageCid).toBe(listingSnapshotCid);
    expect(refined.canonicalArtifact.parents).toContain(listingSnapshotCid);
    expect(refined.canonicalArtifact.payload.sourcePackageCid).toBe(listingSnapshotCid);
    expect(refined.canonicalArtifact.payload.provenanceRefs.sourcePackageCid).toBe(listingSnapshotCid);
  });

  it('acquires a pinned GitHub markdown file through listing snapshot and refinery lineage', () => {
    const acquired = acquireGitHubTextThroughRefinery({
      acquisitionMode: 'fixture',
      blobSha: 'blob-sha-readme',
      capturedAt: '2026-05-25T10:30:00.000Z',
      mediaType: 'text/markdown',
      owner: 'entif-ai',
      path: 'README.md',
      ref: 'main',
      repo: 'rosetta',
      text: '# rosetta\n\nRepository profiles should stay separate from records.',
      treeEntries: [{ path: 'README.md', sha: 'blob-sha-readme', size: 62, type: 'blob' }],
      treeSha: 'tree-sha-root'
    });

    expect(acquired.sourceSystem.payload.sourceSystemId).toBe('github');
    expect(acquired.listingSnapshot.payload.packageKind).toBe('bounded-listing-snapshot');
    expect(acquired.listingSnapshot.payload.scope?.scope).toMatchObject({
      owner: 'entif-ai',
      path: '',
      ref: 'main',
      repo: 'rosetta',
      treeSha: 'tree-sha-root'
    });
    expect(acquired.listingSnapshot.payload.discoveredRecordCids).toEqual([acquired.record.cid]);
    expect(acquired.record.payload.sourceSystemId).toBe('github');
    expect(acquired.record.payload.recordLocalId).toBe('entif-ai/rosetta:main:README.md');
    expect(acquired.manifestation.payload.byteHashes).toMatchObject({
      githubBlobSha: 'blob-sha-readme'
    });
    expect(acquired.episode.payload.family).toBe('github-text');
    expect(acquired.episode.payload.sourcePackageCid).toBe(acquired.listingSnapshot.cid);
    expect(acquired.fetchReceipt.payload.method).toBe('github-fixture-fetch');
    expect(acquired.fetchReceipt.payload.sourcePackageCid).toBe(acquired.listingSnapshot.cid);
    expect(acquired.canonicalArtifact.payload.sourcePackageCid).toBe(acquired.listingSnapshot.cid);
    expect(acquired.canonicalArtifact.payload.provenanceRefs.sourcePackageCid).toBe(acquired.listingSnapshot.cid);
  });

  it('fails closed when a GitHub tree listing is truncated before item fetch', () => {
    expect(() =>
      acquireGitHubTextThroughRefinery({
        acquisitionMode: 'fixture',
        blobSha: 'blob-sha-readme',
        capturedAt: '2026-05-25T10:30:00.000Z',
        mediaType: 'text/markdown',
        owner: 'entif-ai',
        path: 'README.md',
        ref: 'main',
        repo: 'rosetta',
        text: '# rosetta',
        treeEntries: [{ path: 'README.md', sha: 'blob-sha-readme', type: 'blob' }],
        treeSha: 'tree-sha-root',
        truncated: true
      })
    ).toThrow(/truncated GitHub listing/iu);
  });

  it('passes Bootstrap Green only with the ordered guarded builtin.echo proof path', () => {
    const result = buildBootstrapGateSnapshot();
    const repeated = buildBootstrapGateSnapshot();

    expect(result.status).toBe('pass');
    expect(result.verdict).toBe('pass');
    expect(result.steps.map((step) => step.id)).toEqual([
      'canonicalize-input',
      'compute-cid',
      'guard-decision',
      'execute-builtin-echo',
      'mint-observation',
      'emit-receipt',
      'compile-closure',
      'verify-chain'
    ]);
    expect(result.steps.every((step) => step.status === 'pass')).toBe(true);
    expect(result.steps.every((step) => typeof step.artifactCid === 'string' && step.artifactCid.length > 0)).toBe(true);
    expect(result.guard.effect).toBe('allow');
    expect(result.echoOutput).toBe(result.canonicalInput);
    expect(result.receiptBundleVerification.ok).toBe(true);
    expect(result.closureArtifact.exists).toBe(true);
    expect(result.tapestry).toBeDefined();
    expect(result.closureArtifact.cid).toBe(result.tapestry?.cid);
    expect(result.steps.map((step) => step.artifactCid)).toEqual(repeated.steps.map((step) => step.artifactCid));
    expect(result.receiptBundle.closureCids).toEqual(repeated.receiptBundle.closureCids);
  });

  it('preserves the actual bootstrap receipt-derived tapestry when the caller mutates bundle lists', () => {
    const snapshot = buildBootstrapGateSnapshot();
    const repeated = buildBootstrapGateSnapshot();
    const { receiptBundle, tapestry } = snapshot;
    expect(snapshot.receiptBundleVerification.ok).toBe(true);
    expect(tapestry).toBeDefined();
    if (!tapestry) throw new Error('Expected the positive fixture tapestry');

    const subjects = [...receiptBundle.subjectCids];
    const evidence = [...receiptBundle.evidenceCids];
    const policies = [...receiptBundle.policyCids];
    const canonical = tapestry.canonical;
    const cid = tapestry.cid;
    expect(tapestry.payload.receiptCid).toBe(receiptBundle.receiptCid);
    expect(tapestry.payload.tapestries).toEqual([receiptBundle.receiptCid]);
    expect(tapestry.payload.subjectCids).toEqual(subjects);
    expect(tapestry.payload.stablePrefix).toEqual(subjects);
    expect(tapestry.payload.dynamicTail).toEqual([...evidence, ...policies]);
    expect(tapestry.payload.totalTokens).toBe(subjects.length * 8 + evidence.length * 6 + policies.length * 4);
    expect(repeated.tapestry?.canonical).toBe(canonical);
    expect(repeated.tapestry?.cid).toBe(cid);

    receiptBundle.subjectCids.splice(0, 1);
    receiptBundle.evidenceCids.reverse();
    receiptBundle.policyCids.length = 0;

    expect(tapestry.payload.subjectCids).toEqual(subjects);
    expect(tapestry.payload.stablePrefix).toEqual(subjects);
    expect(tapestry.payload.dynamicTail).toEqual([...evidence, ...policies]);
    expect(tapestry.canonical).toBe(canonical);
    expect(tapestry.cid).toBe(cid);
    expect(verifyTileIntegrity(tapestry).ok).toBe(true);
  });

  it('denies Bootstrap Green when the builtin.echo guard denies execution', () => {
    const result = buildBootstrapGateSnapshot({
      guardRules: [
        {
          actionPattern: 'builtin.echo',
          effect: 'deny',
          id: 'policy.bootstrap.echo.denied',
          mode: 'parse-only',
          resourcePattern: 'builtin://echo'
        }
      ]
    });

    expect(result.status).toBe('deny');
    expect(result.verdict).toBe('deny');
    expect(result.guard.effect).toBe('deny');
    expect(result.steps.find((step) => step.id === 'guard-decision')?.status).toBe('deny');
    expect(result.steps.find((step) => step.id === 'execute-builtin-echo')?.status).toBe('block');
    expect(result.receiptBundleVerification.ok).toBe(false);
  });

  it('blocks Bootstrap Green when receipt-bundle closure verification is missing a member', () => {
    const missingPolicy = createPolicy('bootstrap echo missing external policy', 'allow', [], ['builtin.echo']);
    const result = buildBootstrapGateSnapshot({ additionalPolicyCids: [missingPolicy.cid] });

    expect(result.status).toBe('block');
    expect(result.verdict).toBe('block');
    expect(result.receiptBundle.closureCids).toContain(missingPolicy.cid);
    expect(result.receiptBundleVerification.ok).toBe(false);
    expect(result.receiptBundleVerification.errors).toContain(`Missing closure member: ${missingPolicy.cid}`);
    expect(result.steps.find((step) => step.id === 'verify-chain')?.status).toBe('block');
  });

  it.each(['rosetta.receipt', 'rosetta.tapestry'] as const)(
    'blocks Bootstrap Green when the local store loses the required %s artifact',
    (missingKind) => {
      const positive = buildBootstrapGateSnapshot();
      expect(positive.status).toBe('pass');
      const originalPut = InMemoryTileStore.prototype.put;
      const dropped = vi.spyOn(InMemoryTileStore.prototype, 'put').mockImplementation(function <P>(
        this: InMemoryTileStore,
        tile: TileEnvelope<P>,
        rights?: string[]
      ) {
        if (tile.kind !== missingKind) originalPut.call(this, tile, rights);
      });
      try {
        const result = buildBootstrapGateSnapshot();
        expect(result.receipt?.cid).toBe(positive.receipt?.cid);
        expect(result.receipt?.payload.claims[0]?.verdict).toBe('pass');
        expect(result.steps.find((step) => step.id === 'emit-receipt')?.status).toBe('pass');
        expect(result.steps.find((step) => step.id === 'compile-closure')?.status).toBe('pass');
        expect(result.status).toBe('block');
        expect(result.verdict).toBe('block');
        expect(result.steps.find((step) => step.id === 'verify-chain')?.status).toBe('block');
        if (missingKind === 'rosetta.receipt') {
          expect(result.receiptBundleVerification.ok).toBe(false);
          expect(result.receiptBundleVerification.errors).toContain(`Missing closure member: ${positive.receipt?.cid}`);
          expect(result.closureArtifact.exists).toBe(true);
        } else {
          expect(result.receiptBundleVerification.ok).toBe(true);
          expect(result.closureArtifact.exists).toBe(false);
          expect(result.errors).toContain(`Missing closure artifact: ${positive.closureArtifact.cid}`);
        }
      } finally {
        dropped.mockRestore();
      }
      expect(buildBootstrapGateSnapshot()).toEqual(positive);
    }
  );

  it('fails Bootstrap Green before receipt emission when the echo cannot execute', () => {
    const result = buildBootstrapGateSnapshot({ maxEchoBytes: 0 });
    expect(result.status).toBe('fail');
    expect(result.verdict).toBe('fail');
    expect(result.receipt).toBeUndefined();
    expect(result.receiptBundle.receiptCid).toBe('');
    expect(result.receiptBundleVerification.ok).toBe(false);
    expect(result.closureArtifact.exists).toBe(false);
    expect(result.steps.find((step) => step.id === 'emit-receipt')?.status).toBe('block');
    expect(result.steps.find((step) => step.id === 'verify-chain')?.status).toBe('block');
  });

  it('blocks Bootstrap Green when the guard allow decision falls back to an unmatched default policy', () => {
    const result = buildBootstrapGateSnapshot({ guardRules: [] });

    expect(result.guard.effect).toBe('allow');
    expect(result.status).toBe('block');
    expect(result.verdict).toBe('block');
    expect(result.errors).toContain('Guard allow decision is not backed by the bootstrap policy artifact.');
    expect(result.steps.find((step) => step.id === 'guard-decision')?.status).toBe('block');
    expect(result.steps.find((step) => step.id === 'execute-builtin-echo')?.status).toBe('block');
  });

  it('blocks Bootstrap Green when the guard allow decision references an unverified policy id', () => {
    const result = buildBootstrapGateSnapshot({
      guardRules: [
        {
          actionPattern: 'builtin.echo',
          effect: 'allow',
          id: 'policy.fake.allow',
          mode: 'parse-only',
          resourcePattern: 'builtin://echo'
        }
      ]
    });

    expect(result.guard.effect).toBe('allow');
    expect(result.guard.policyIds).toEqual(['policy.fake.allow']);
    expect(result.status).toBe('block');
    expect(result.verdict).toBe('block');
    expect(result.errors).toContain('Guard allow decision is not backed by the bootstrap policy artifact.');
    expect(result.steps.find((step) => step.id === 'guard-decision')?.status).toBe('block');
  });
});
