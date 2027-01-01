import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { buildCanonicalJsonVector } from '@entif-ai/rosetta-canon';
import { verifyTileIntegrity } from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import {
  buildCompoundCacheKey,
  unavailableQueryResponse,
  type CompoundCacheKeyInput,
} from '@entif-ai/rosetta-schemas';
import type { InMemoryTileStore } from '@entif-ai/rosetta-store';
import {
  compileReceiptBundleTapestry,
  readOwnerScopedReceiptBundleTapestry,
  type ScopedTapestryCacheIdentity,
  type ScopedTapestryCacheLookup,
  type ScopedTapestryReadResult,
} from '@entif-ai/rosetta-tapestry';
import {
  allowedScope,
  deniedScope,
  sha256,
  composeFixture,
  fixtureStore,
  type Fixture,
} from './text-core-first-composed.fixture.js';

import {
  fixtureOwnerSnapshot,
  fixtureReadRequest,
} from './text-core-domain-inputs.fixture.js';
import {
  type FixtureMemberDecision,
  type FixtureOwnerSnapshot,
  type FixtureReadRequest,
} from './text-core-domain-admission.fixture.js';

type FixtureReadResult = ScopedTapestryReadResult;

function readFixtureManifest(
  fixture: Pick<Fixture, 'tapestry' | 'promotion'>,
  store: InMemoryTileStore,
  request: FixtureReadRequest,
  owner: FixtureOwnerSnapshot
): FixtureReadResult {
  return readOwnerScopedReceiptBundleTapestry(
    request,
    () => ({
      snapshot: owner,
      manifest: fixture.tapestry,
      receipt: fixture.promotion.receipt,
    }),
    store
  );
}

function assertUnavailable(result: FixtureReadResult): void {
  expect(result).toEqual(unavailableQueryResponse());
  expect(Object.keys(result)).toEqual(['status']);
  expect(JSON.stringify(result)).toBe('{"status":"unavailable"}');
}

function monitoredFixtureStore(
  fixture: Fixture,
  options: Parameters<typeof fixtureStore>[1] = {}
) {
  const store = fixtureStore(fixture, options);
  const retrieve = vi.spyOn(store, 'resolveMany');
  const get = vi.spyOn(store, 'get');
  return { store, retrieve, get };
}

const noConsumerReads = (
  monitored: ReturnType<typeof monitoredFixtureStore>
) => {
  expect(monitored.retrieve).not.toHaveBeenCalled();
  expect(monitored.get).not.toHaveBeenCalled();
};

describe('TC-006B complete immutable Tapestry preflight', () => {
  it('returns every original receipt-bound member only after separate explicit fixture-owner admission', () => {
    const fixture = composeFixture();
    const consumer = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const monitored = monitoredFixtureStore(fixture);
    const result = readFixtureManifest(
      fixture,
      monitored.store,
      consumer,
      owner
    );
    if (result.status !== 'available')
      throw new Error('Expected the complete admitted fixture.');
    expect(result.tiles.map((tile) => tile.cid)).toEqual(fixture.requested);
    expect(result.tiles).toEqual(
      fixture.requested.map((cid) =>
        fixture.tiles.find((tile) => tile.cid === cid)
      )
    );
    expect(result.tiles).toHaveLength(19);
    expect(sha256(JSON.stringify(fixture.tiles))).toBe(
      'a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e'
    );
    expect(monitored.retrieve).toHaveBeenCalledExactlyOnceWith(
      fixture.requested,
      [allowedScope]
    );
    expect(monitored.get).toHaveBeenCalledTimes(19);
    const expectedKey = buildCompoundCacheKey({
      dataClassification: 'internal',
      rightsDomain: owner.rightsDomainRef,
      semanticIntent: owner.semanticIntent,
      policyVersion: owner.policyVersion,
      sourceBundleHash: owner.sourceBundleHash,
    });
    expectTypeOf(result.cacheLookup).toEqualTypeOf<ScopedTapestryCacheLookup>();
    expectTypeOf(
      result.cacheLookup.identity
    ).toEqualTypeOf<ScopedTapestryCacheIdentity>();
    const expectedIdentity = {
      domain: {
        tenantId: 'fixture-alpha',
        classification: 'internal' as const,
        abacLabels: [
          { key: 'dataset', value: 'synthetic' },
          { key: 'project', value: 'text-core' },
        ],
        vendorRoute: 'fixture-offline',
      },
      consumerRef: owner.consumerRef,
      taskRef: owner.taskRef,
      purposeRef: owner.purposeRef,
      scope: owner.scope,
      manifestCid: fixture.tapestry.cid,
      policyRef: fixture.policy.cid,
      compoundCacheKey: { ...expectedKey },
    };
    expect(result.cacheLookup.identity).toEqual(expectedIdentity);
    expect(result.cacheLookup.canonicalization).toBe('RFC8785_JCS');
    expect(result.cacheLookup.lookupFingerprint).toBe(
      buildCanonicalJsonVector(expectedIdentity).sha256
    );
    // Independent exact canonical fixture: ASCII JCS ordering + SHA-256,
    // including the actual manifest/policy Tile CIDs and #449 compound key.
    expect(result.cacheLookup.lookupFingerprint).toBe(
      '3deb5fd4b702cbfbee7fa99d563aea7a009f979ea020ded06946e3302c5a4db6'
    );
    expect(result.cacheLookup.lookupFingerprint).toMatch(/^[0-9a-f]{64}$/u);
    expect(result.cacheLookup.identity.compoundCacheKey.lookupKey).toBe(
      expectedKey.lookupKey
    );
    const same = readFixtureManifest(fixture, monitored.store, consumer, owner);
    expect(same).toEqual(result);
    console.log(
      'TEXT_CORE_DOMAIN_ALLOWED ' +
        JSON.stringify({
          closureMembers: 18,
          returnedCount: result.tiles.length,
          sameExactReplay: true,
          fixtureSha256: sha256(JSON.stringify(fixture.tiles)),
          sourceBundleHash: owner.sourceBundleHash,
        })
    );
  });

  it('accepts the same canonical #711 resource domain with reordered ABAC labels', () => {
    const fixture = composeFixture();
    const request = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const reordered = {
      ...request,
      domain: {
        ...request.domain,
        abacLabels: [
          { key: 'dataset', value: 'synthetic' },
          { key: 'project', value: 'text-core' },
        ],
      },
    };
    const monitored = monitoredFixtureStore(fixture);
    const first = readFixtureManifest(fixture, monitored.store, request, owner);
    const second = readFixtureManifest(
      fixture,
      monitored.store,
      reordered,
      owner
    );
    expect(first.status).toBe('available');
    expect(second).toEqual(first);
    expect(monitored.retrieve).toHaveBeenCalledTimes(2);
  });

  const requestChanges: [
    string,
    (request: FixtureReadRequest) => FixtureReadRequest
  ][] = [
    [
      'tenant',
      (r) => ({ ...r, domain: { ...r.domain, tenantId: 'fixture-beta' } }),
    ],
    [
      'classification',
      (r) => ({ ...r, domain: { ...r.domain, classification: 'restricted' } }),
    ],
    [
      'lowered required classification',
      (r) => ({ ...r, domain: { ...r.domain, classification: 'public' } }),
    ],
    [
      'missing required ABAC label',
      (r) => ({
        ...r,
        domain: {
          ...r.domain,
          abacLabels: [{ key: 'project', value: 'text-core' }],
        },
      }),
    ],
    [
      'ABAC',
      (r) => ({
        ...r,
        domain: {
          ...r.domain,
          abacLabels: [{ key: 'project', value: 'other' }],
        },
      }),
    ],
    [
      'vendor route',
      (r) => ({ ...r, domain: { ...r.domain, vendorRoute: 'fixture-other' } }),
    ],
    [
      'omitted required vendor route',
      (r) => {
        const domain = { ...r.domain };
        delete domain.vendorRoute;
        return { ...r, domain };
      },
    ],
    ['consumer', (r) => ({ ...r, consumerRef: 'urn:fixture:consumer:beta' })],
    ['task', (r) => ({ ...r, taskRef: 'urn:fixture:task:other' })],
    ['purpose', (r) => ({ ...r, purposeRef: 'urn:fixture:purpose:other' })],
    ['scope', (r) => ({ ...r, scope: deniedScope })],
    [
      'rights domain',
      (r) => ({ ...r, rightsDomainRef: 'urn:fixture:domain:other' }),
    ],
    ['policy version', (r) => ({ ...r, policyVersion: 'fixture-policy-v2' })],
    [
      'source bundle',
      (r) => ({ ...r, sourceBundleHash: sha256('different source bundle') }),
    ],
    ['semantic intent', (r) => ({ ...r, semanticIntent: 'different-intent' })],
    [
      'manifest identity',
      (r) => ({ ...r, manifestCid: 'urn:fixture:not-the-manifest' }),
    ],
  ];
  it.each(requestChanges)(
    'refuses independently changed %s before any consumer retrieval',
    (_name, change) => {
      const fixture = composeFixture();
      const monitored = monitoredFixtureStore(fixture);
      assertUnavailable(
        readFixtureManifest(
          fixture,
          monitored.store,
          change(fixtureReadRequest(fixture)),
          fixtureOwnerSnapshot(fixture)
        )
      );
      noConsumerReads(monitored);
    }
  );

  const decisionChanges: [
    string,
    (decisions: FixtureMemberDecision[], cid: string) => FixtureMemberDecision[]
  ][] = [
    ['missing', (ds, cid) => ds.filter((d) => d.memberCid !== cid)],
    [
      'denied',
      (ds, cid) =>
        ds.map((d) => (d.memberCid === cid ? { ...d, allowed: false } : d)),
    ],
    [
      'ambiguous',
      (ds, cid) => [...ds, ...ds.filter((d) => d.memberCid === cid)],
    ],
    [
      'missing attribution',
      (ds, cid) =>
        ds.map((d) => (d.memberCid === cid ? { ...d, decisionRef: '' } : d)),
    ],
    [
      'wrong consumer',
      (ds, cid) =>
        ds.map((d) =>
          d.memberCid === cid
            ? { ...d, consumerRef: 'urn:fixture:consumer:other' }
            : d
        ),
    ],
    [
      'wrong task',
      (ds, cid) =>
        ds.map((d) =>
          d.memberCid === cid ? { ...d, taskRef: 'urn:fixture:task:other' } : d
        ),
    ],
    [
      'wrong purpose',
      (ds, cid) =>
        ds.map((d) =>
          d.memberCid === cid
            ? { ...d, purposeRef: 'urn:fixture:purpose:other' }
            : d
        ),
    ],
    [
      'wrong scope',
      (ds, cid) =>
        ds.map((d) => (d.memberCid === cid ? { ...d, scope: deniedScope } : d)),
    ],
    [
      'wrong right domain',
      (ds, cid) =>
        ds.map((d) =>
          d.memberCid === cid
            ? { ...d, rightsDomainRef: 'urn:fixture:domain:other' }
            : d
        ),
    ],
    [
      'wrong policy binding',
      (ds, cid) =>
        ds.map((d) =>
          d.memberCid === cid
            ? { ...d, policyRef: 'urn:fixture:policy:wrong' }
            : d
        ),
    ],
  ];
  it.each(decisionChanges)(
    'refuses %s member decision even when the root and receipt membership exist',
    (_name, change) => {
      const fixture = composeFixture();
      const owner = fixtureOwnerSnapshot(fixture);
      const monitored = monitoredFixtureStore(fixture);
      expect(monitored.store.has(fixture.tapestry.cid)).toBe(true);
      expect(verifyReceiptBundle(fixture.bundle, monitored.store).ok).toBe(
        true
      );
      assertUnavailable(
        readFixtureManifest(
          fixture,
          monitored.store,
          fixtureReadRequest(fixture),
          {
            ...owner,
            memberDecisions: change(
              owner.memberDecisions,
              fixture.manifestation.cid
            ),
          }
        )
      );
      noConsumerReads(monitored);
    }
  );

  it('withholds the readable root and all members when the fixture owner reports an inaccessible member', () => {
    const fixture = composeFixture();
    const owner = fixtureOwnerSnapshot(fixture);
    const store = fixtureStore(fixture, {
      deniedCid: fixture.manifestation.cid,
    });
    // Authorized fixture-side observation: the root itself is readable and
    // direct member presence succeeds, independently of composed permission.
    expect(store.get(fixture.tapestry.cid, [allowedScope])).toEqual(
      fixture.tapestry
    );
    expect(verifyReceiptBundle(fixture.bundle, store).ok).toBe(true);
    const retrieve = vi.spyOn(store, 'resolveMany');
    const get = vi.spyOn(store, 'get');
    const result = readFixtureManifest(
      fixture,
      store,
      fixtureReadRequest(fixture),
      {
        ...owner,
        memberDecisions: owner.memberDecisions.map((decision) =>
          decision.memberCid === fixture.manifestation.cid
            ? { ...decision, allowed: false }
            : decision
        ),
      }
    );
    assertUnavailable(result);
    noConsumerReads({ store, retrieve, get });
    console.log(
      'TEXT_CORE_DOMAIN_KNOWN_DENIAL ' +
        JSON.stringify({
          rootReadable: true,
          membership: true,
          outward: result,
          actualStoreAttempt: false,
        })
    );
  });

  it('refuses a present root and inaccessible member under the actual per-Tile store even after a stale supplied decision', () => {
    const fixture = composeFixture();
    const monitored = monitoredFixtureStore(fixture, {
      deniedCid: fixture.manifestation.cid,
    });
    expect(monitored.store.has(fixture.tapestry.cid)).toBe(true);
    expect(verifyReceiptBundle(fixture.bundle, monitored.store).ok).toBe(true);
    const result = readFixtureManifest(
      fixture,
      monitored.store,
      fixtureReadRequest(fixture),
      fixtureOwnerSnapshot(fixture)
    );
    assertUnavailable(result);
    expect(monitored.retrieve).toHaveBeenCalledExactlyOnceWith(
      fixture.requested,
      [allowedScope]
    );
    expect(monitored.get).toHaveBeenCalledWith(fixture.manifestation.cid, [
      allowedScope,
    ]);
    console.log(
      'TEXT_CORE_DOMAIN_STORE_REFUSAL ' +
        JSON.stringify({
          rootPresent: true,
          membership: true,
          outward: result,
          actualStoreAttempt: true,
        })
    );
  });

  it.each(['root', 'canonical member'] as const)(
    'refuses missing %s before consumer retrieval with the identical outward disposition',
    (missing) => {
      const fixture = composeFixture();
      const monitored = monitoredFixtureStore(fixture, {
        missingCid:
          missing === 'root'
            ? fixture.tapestry.cid
            : fixture.refined.canonicalArtifact.cid,
      });
      const result = readFixtureManifest(
        fixture,
        monitored.store,
        fixtureReadRequest(fixture),
        fixtureOwnerSnapshot(fixture)
      );
      assertUnavailable(result);
      noConsumerReads(monitored);
      console.log(
        'TEXT_CORE_DOMAIN_MISSING ' +
          JSON.stringify({
            case: missing,
            outward: result,
            actualStoreAttempt: false,
          })
      );
    }
  );

  it('rejects integrity-altered and separately hashed incomplete manifests without reinterpreting their existing receipt', () => {
    const fixture = composeFixture();
    const altered = structuredClone(fixture.tapestry);
    altered.payload.dynamicTail.pop();
    const monitored = monitoredFixtureStore(fixture);
    assertUnavailable(
      readFixtureManifest(
        { ...fixture, tapestry: altered },
        monitored.store,
        fixtureReadRequest(fixture),
        fixtureOwnerSnapshot(fixture)
      )
    );
    const incomplete = compileReceiptBundleTapestry(
      fixture.bundle.receiptCid,
      fixture.bundle.subjectCids,
      fixture.bundle.evidenceCids.slice(1),
      fixture.bundle.policyCids,
      allowedScope
    );
    expect(verifyTileIntegrity(incomplete).ok).toBe(true);
    expect(incomplete.cid).not.toBe(fixture.tapestry.cid);
    monitored.store.put(incomplete, [allowedScope]);
    const owner = fixtureOwnerSnapshot(fixture);
    const request = {
      ...fixtureReadRequest(fixture),
      manifestCid: incomplete.cid,
    };
    assertUnavailable(
      readFixtureManifest(
        { ...fixture, tapestry: incomplete },
        monitored.store,
        request,
        {
          ...owner,
          manifestCid: incomplete.cid,
          memberDecisions: owner.memberDecisions.map((d) =>
            d.memberCid === fixture.tapestry.cid
              ? { ...d, memberCid: incomplete.cid }
              : d
          ),
        }
      )
    );
    noConsumerReads(monitored);
  });

  it('partitions independently admitted exact reads even when the five-dimensional cache component is identical', () => {
    const fixture = composeFixture();
    const baseline = fixtureReadRequest(fixture);
    const originalOwner = fixtureOwnerSnapshot(fixture);
    const store = fixtureStore(fixture);
    const read = (request: FixtureReadRequest) => {
      // A distinct, independently admitted synthetic current-owner snapshot
      // for each request, not a mismatched consumer using the old decision.
      const owner: FixtureOwnerSnapshot = {
        ...originalOwner,
        ...request,
        memberDecisions: originalOwner.memberDecisions.map((decision) => ({
          ...decision,
          consumerRef: request.consumerRef,
          taskRef: request.taskRef,
          purposeRef: request.purposeRef,
          scope: request.scope,
          rightsDomainRef: request.rightsDomainRef,
        })),
      };
      const result = readFixtureManifest(fixture, store, request, owner);
      if (result.status !== 'available')
        throw new Error('Expected independently owner-admitted exact read.');
      expect(result.tiles.map((tile) => tile.cid)).toEqual(fixture.requested);
      return result;
    };
    const first = read(baseline);
    const contrasting = [
      { ...baseline, domain: { ...baseline.domain, tenantId: 'fixture-beta' } },
      { ...baseline, purposeRef: 'urn:fixture:purpose:other-admitted' },
      {
        ...baseline,
        domain: {
          ...baseline.domain,
          abacLabels: [{ key: 'dataset', value: 'other-fixture' }],
        },
      },
      {
        ...baseline,
        domain: { ...baseline.domain, vendorRoute: 'fixture-other-route' },
      },
      {
        ...baseline,
        domain: { ...baseline.domain, classification: 'restricted' },
      },
      { ...baseline, consumerRef: 'urn:fixture:consumer:beta' },
      { ...baseline, taskRef: 'urn:fixture:task:other-admitted' },
    ].map(read);
    expect(
      new Set(
        [first, ...contrasting].map((r) => r.cacheLookup.lookupFingerprint)
      ).size
    ).toBe(8);
    // Only the changed classification perturbs the existing #449 component;
    // all six other admitted changes formerly collided with the baseline.
    expect(
      contrasting.filter(
        (r) =>
          r.cacheLookup.identity.compoundCacheKey.lookupKey ===
          first.cacheLookup.identity.compoundCacheKey.lookupKey
      )
    ).toHaveLength(6);
    expect(
      contrasting[4].cacheLookup.identity.compoundCacheKey.lookupKey
    ).not.toBe(first.cacheLookup.identity.compoundCacheKey.lookupKey);
    const cache = new Map([[first.cacheLookup.lookupFingerprint, first.tiles]]);
    for (const variant of contrasting)
      expect(cache.has(variant.cacheLookup.lookupFingerprint)).toBe(false);
    const reordered = read({
      ...baseline,
      domain: {
        ...baseline.domain,
        abacLabels: [
          { key: 'dataset', value: 'synthetic' },
          { key: 'project', value: 'text-core' },
        ],
      },
    });
    expect(reordered.cacheLookup.lookupFingerprint).toBe(
      first.cacheLookup.lookupFingerprint
    );
    expect(cache.get(reordered.cacheLookup.lookupFingerprint)).toEqual(
      first.tiles
    );
    expect(read(baseline)).toEqual(first);
  });

  it('separates the same receipt under an independently admitted distinct scope and immutable manifest', () => {
    const fixture = composeFixture();
    const request = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const store = fixtureStore(fixture);
    const original = readFixtureManifest(fixture, store, request, owner);
    const scope = 'urn:fixture:scope:independently-admitted';
    const bundle = buildReceiptBundle(fixture.promotion.receipt);
    const tapestry = compileReceiptBundleTapestry(
      bundle.receiptCid,
      bundle.subjectCids,
      bundle.evidenceCids,
      bundle.policyCids,
      scope
    );
    // The trusted synthetic fixture explicitly admits that second scope and
    // stores each exact member under both scopes. No implicit bridge.
    for (const tile of fixture.tiles) store.put(tile, [allowedScope, scope]);
    store.put(tapestry, [scope]);
    const alternate = { ...request, manifestCid: tapestry.cid, scope };
    const second = readFixtureManifest(
      { tapestry, promotion: fixture.promotion },
      store,
      alternate,
      {
        ...owner,
        ...alternate,
        memberDecisions: owner.memberDecisions.map((decision) => ({
          ...decision,
          memberCid:
            decision.memberCid === fixture.tapestry.cid
              ? tapestry.cid
              : decision.memberCid,
          scope,
        })),
      }
    );
    if (original.status !== 'available' || second.status !== 'available')
      throw new Error(
        'Expected both independently admitted exact scope reads.'
      );
    expect(second.tiles.map((tile) => tile.cid)).toEqual([
      tapestry.cid,
      ...bundle.closureCids,
    ]);
    expect(second.cacheLookup.identity.compoundCacheKey.lookupKey).toBe(
      original.cacheLookup.identity.compoundCacheKey.lookupKey
    );
    expect(second.cacheLookup.lookupFingerprint).not.toBe(
      original.cacheLookup.lookupFingerprint
    );
  });

  it('refuses structurally different or normalization-ambiguous label pairs at the exact scoped boundary', () => {
    const fixture = composeFixture();
    const request = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const monitored = monitoredFixtureStore(fixture);
    const one = { ...request.domain, abacLabels: [{ key: 'a=b', value: 'c' }] };
    const other = {
      ...request.domain,
      abacLabels: [{ key: 'a', value: 'b=c' }],
    };
    const ambiguous = {
      ...request.domain,
      abacLabels: [
        { key: 'a=b', value: 'c' },
        { key: 'a', value: 'b=c' },
      ],
    };
    assertUnavailable(
      readFixtureManifest(
        fixture,
        monitored.store,
        { ...request, domain: one },
        { ...owner, domain: other }
      )
    );
    assertUnavailable(
      readFixtureManifest(
        fixture,
        monitored.store,
        { ...request, domain: ambiguous },
        { ...owner, domain: ambiguous }
      )
    );
    noConsumerReads(monitored);
  });

  it('refuses malformed Unicode in independently matched lookup coordinates before store reads', () => {
    const fixture = composeFixture();
    const request = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const monitored = monitoredFixtureStore(fixture);
    const consumerRef = '\ud800';
    const malformed = { ...request, consumerRef };
    assertUnavailable(
      readFixtureManifest(fixture, monitored.store, malformed, {
        ...owner,
        ...malformed,
        memberDecisions: owner.memberDecisions.map((d) => ({
          ...d,
          consumerRef,
        })),
      })
    );
    noConsumerReads(monitored);
  });

  it('reuses the existing compound lookup identity, with each changed dimension distinct; scope/purpose are admitted separately', () => {
    const fixture = composeFixture();
    const owner = fixtureOwnerSnapshot(fixture);
    const input: CompoundCacheKeyInput = {
      dataClassification: 'internal',
      rightsDomain: owner.rightsDomainRef,
      semanticIntent: owner.semanticIntent,
      policyVersion: owner.policyVersion,
      sourceBundleHash: owner.sourceBundleHash,
    };
    const base = buildCompoundCacheKey(input).lookupKey;
    const variants = [
      { ...input, dataClassification: 'restricted' },
      { ...input, rightsDomain: 'urn:fixture:domain:beta' },
      { ...input, semanticIntent: 'other-intent' },
      { ...input, policyVersion: 'fixture-policy-v2' },
      { ...input, sourceBundleHash: sha256('different source bundle') },
    ];
    expect(
      new Set([
        base,
        ...variants.map((variant) => buildCompoundCacheKey(variant).lookupKey),
      ]).size
    ).toBe(6);
    expect(buildCompoundCacheKey(input).lookupKey).toBe(base);
    const monitored = monitoredFixtureStore(fixture);
    assertUnavailable(
      readFixtureManifest(
        fixture,
        monitored.store,
        {
          ...fixtureReadRequest(fixture),
          purposeRef: 'urn:fixture:purpose:another',
        },
        owner
      )
    );
    noConsumerReads(monitored);
    console.log(
      'TEXT_CORE_DOMAIN_CACHE_KEYS ' +
        JSON.stringify({
          distinctLookupKeys: 6,
          replayExact: true,
          changedPurposeDeniedBeforeRead: true,
          cacheOperated: false,
        })
    );
  });
});
