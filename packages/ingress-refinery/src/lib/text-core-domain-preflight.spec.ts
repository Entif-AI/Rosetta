import { describe, expect, it, vi } from 'vitest';
import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import {
  buildCompoundCacheKey,
  compareDomainRefs,
  normalizeDomainRef,
  unavailableQueryResponse,
  validateDomainRef,
  type CompoundCacheKeyInput,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';
import type { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  allowedScope,
  deniedScope,
  sha256,
  composeFixture,
  fixtureStore,
  type Fixture,
} from './text-core-first-composed.fixture.js';

// The trusted side of this synthetic fixture receives its decisions independently
// from its owner. These structures are local test inputs, not a public Profile,
// a decision producer, credential, or operational authority resolver.
interface FixtureReadRequest {
  manifestCid: string;
  consumerRef: string;
  taskRef: string;
  purposeRef: string;
  scope: string;
  rightsDomainRef: string;
  domain: DomainRefInput;
  policyVersion: string;
  sourceBundleHash: string;
  semanticIntent: string;
}

interface FixtureMemberDecision {
  memberCid: string;
  decisionRef: string;
  allowed: boolean;
  consumerRef: string;
  taskRef: string;
  purposeRef: string;
  scope: string;
  rightsDomainRef: string;
  policyRef: string;
}

interface FixtureOwnerSnapshot extends FixtureReadRequest {
  receiptCid: string;
  policyRef: string;
  memberDecisions: FixtureMemberDecision[];
}

function fixtureReadRequest(fixture: Fixture): FixtureReadRequest {
  return {
    manifestCid: fixture.tapestry.cid,
    consumerRef: 'urn:fixture:consumer:alpha',
    taskRef: 'urn:fixture:task:text-core',
    purposeRef: 'urn:fixture:purpose:inspect-source',
    scope: allowedScope,
    rightsDomainRef: 'urn:fixture:domain:alpha-inspect-source',
    domain: {
      tenantId: 'fixture-alpha',
      classification: 'internal',
      abacLabels: [
        { key: 'project', value: 'text-core' },
        { key: 'dataset', value: 'synthetic' },
      ],
      vendorRoute: 'fixture-offline',
    },
    policyVersion: 'fixture-policy-v1',
    // A fixture oracle over the exact source member references only; this
    // is not a new source-bundle canonicalization or a rights grant.
    sourceBundleHash: sha256(
      JSON.stringify(fixture.sourceTiles.map((tile) => tile.cid))
    ),
    semanticIntent: 'inspect-source',
  };
}

function fixtureOwnerSnapshot(fixture: Fixture): FixtureOwnerSnapshot {
  const owner = fixtureReadRequest(fixture);
  return {
    ...owner,
    receiptCid: fixture.promotion.receipt.cid,
    policyRef: fixture.policy.cid,
    memberDecisions: fixture.requested.map((memberCid, index) => ({
      memberCid,
      decisionRef: 'urn:fixture:owner-decision:' + index,
      allowed: true,
      consumerRef: owner.consumerRef,
      taskRef: owner.taskRef,
      purposeRef: owner.purposeRef,
      scope: owner.scope,
      rightsDomainRef: owner.rightsDomainRef,
      policyRef: fixture.policy.cid,
    })),
  };
}

type FixtureReadResult =
  | { status: 'available'; tiles: TileEnvelope[]; cacheLookupKey: string }
  | ReturnType<typeof unavailableQueryResponse>;

/** Synthetic trusted-side composition of existing owner inputs and public
 *  primitives. The consumer sees only the returned fixture result, not the
 *  owner-side manifest, receipt, store, decisions, or internal errors.
 */
function readFixtureManifest(
  fixture: Pick<Fixture, 'tapestry' | 'promotion'>,
  store: InMemoryTileStore,
  request: FixtureReadRequest,
  owner: FixtureOwnerSnapshot
): FixtureReadResult {
  try {
    const manifest = fixture.tapestry;
    const receipt = fixture.promotion.receipt;
    if (
      request.manifestCid !== owner.manifestCid ||
      manifest.cid !== owner.manifestCid ||
      receipt.cid !== owner.receiptCid ||
      request.consumerRef !== owner.consumerRef ||
      request.taskRef !== owner.taskRef ||
      request.purposeRef !== owner.purposeRef ||
      request.scope !== owner.scope ||
      request.rightsDomainRef !== owner.rightsDomainRef ||
      request.policyVersion !== owner.policyVersion ||
      request.sourceBundleHash !== owner.sourceBundleHash ||
      request.semanticIntent !== owner.semanticIntent ||
      !validateDomainRef(request.domain).ok ||
      !validateDomainRef(owner.domain).ok ||
      !compareDomainRefs(owner.domain, request.domain).ok ||
      // This one immutable fixture has an exact owner-declared resource
      // domain, not an arbitrary authorization ceiling. Reuse requires the
      // matching classification, required labels, tenant and route; reverse
      // comparison prevents dropping a restriction. #711 itself is unchanged.
      !compareDomainRefs(request.domain, owner.domain).ok
    ) {
      return unavailableQueryResponse();
    }
    if (
      manifest.kind !== 'rosetta.tapestry' ||
      receipt.kind !== 'rosetta.receipt' ||
      !verifyTileIntegrity(manifest).ok ||
      !verifyTileIntegrity(receipt).ok ||
      receipt.payload.policyRefs.length !== 1 ||
      receipt.payload.policyRefs[0] !== owner.policyRef ||
      manifest.payload.requiredScope !== request.scope
    ) {
      return unavailableQueryResponse();
    }
    const bundle = buildReceiptBundle(receipt);
    // Check each existing manifest role against the receipt, not merely a
    // self-consistent subset. A different CID never repairs the old manifest.
    const payload = manifest.payload;
    const same = (a: string[], b: string[]) =>
      a.length === b.length && a.every((cid, index) => cid === b[index]);
    if (
      payload.receiptCid !== bundle.receiptCid ||
      !same(payload.tapestries, [bundle.receiptCid]) ||
      !same(payload.subjectCids, bundle.subjectCids) ||
      !same(payload.stablePrefix, bundle.subjectCids) ||
      !same(payload.dynamicTail, [...bundle.evidenceCids, ...bundle.policyCids])
    ) {
      return unavailableQueryResponse();
    }
    const required = [manifest.cid, ...bundle.closureCids];
    const decisions = new Map(
      owner.memberDecisions.map((decision) => [decision.memberCid, decision])
    );
    if (
      decisions.size !== owner.memberDecisions.length ||
      decisions.size !== required.length ||
      !required.every((cid) => {
        const decision = decisions.get(cid);
        return (
          decision?.allowed === true &&
          decision.decisionRef.trim().length > 0 &&
          decision.consumerRef === request.consumerRef &&
          decision.taskRef === request.taskRef &&
          decision.purposeRef === request.purposeRef &&
          decision.scope === request.scope &&
          decision.rightsDomainRef === owner.rightsDomainRef &&
          decision.policyRef === owner.policyRef
        );
      }) ||
      !store.has(manifest.cid) ||
      !verifyReceiptBundle(bundle, store).ok
    ) {
      return unavailableQueryResponse();
    }
    // Authorization input and membership are distinct. The existing store
    // still enforces its own rights at the actual retrieval boundary.
    const tiles = store.resolveMany(required, [request.scope]);
    if (
      tiles.length !== required.length ||
      !tiles.every(
        (tile, index) =>
          tile.cid === required[index] && verifyTileIntegrity(tile).ok
      )
    ) {
      return unavailableQueryResponse();
    }
    const cacheLookupKey = buildCompoundCacheKey({
      dataClassification: normalizeDomainRef(request.domain).classification,
      rightsDomain: request.rightsDomainRef,
      semanticIntent: request.semanticIntent,
      policyVersion: request.policyVersion,
      sourceBundleHash: request.sourceBundleHash,
    }).lookupKey;
    return { status: 'available', tiles, cacheLookupKey };
  } catch {
    // Existing internal store errors can contain a protected CID. No error,
    // count, partial result or metadata is included in the outward response.
    return unavailableQueryResponse();
  }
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
    expect(result.cacheLookupKey).toBe(expectedKey.lookupKey);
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
