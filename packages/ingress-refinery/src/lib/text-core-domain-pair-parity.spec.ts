import { describe, expect, it, vi } from 'vitest';
import { readOwnerScopedReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  composeFixture,
  fixtureStore,
} from './text-core-first-composed.fixture.js';
import {
  fixtureOwnerSnapshot,
  fixtureReadRequest,
} from './text-core-domain-inputs.fixture.js';

describe('TC-006 exact current owner structured domain parity', () => {
  it('refuses a distinct delimiter-colliding pair before reading any member', () => {
    const fixture = composeFixture();
    const request = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const store = fixtureStore(fixture);
    const get = vi.spyOn(store, 'get');
    const resolve = vi.spyOn(store, 'resolveMany');
    const one = { ...request.domain, abacLabels: [{ key: 'a=b', value: 'c' }] };
    const other = {
      ...request.domain,
      abacLabels: [{ key: 'a', value: 'b=c' }],
    };
    const readOwner = () => ({
      snapshot: { ...owner, domain: one },
      manifest: fixture.tapestry,
      receipt: fixture.promotion.receipt,
    });
    expect(
      readOwnerScopedReceiptBundleTapestry(
        { ...request, domain: other },
        readOwner,
        store
      )
    ).toEqual({ status: 'unavailable' });
    expect(get).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
    const accepted = readOwnerScopedReceiptBundleTapestry(
      { ...request, domain: one },
      readOwner,
      store
    );
    expect(accepted.status).toBe('available');
    if (accepted.status === 'available')
      expect(accepted.tiles.map((tile) => tile.cid)).toEqual(fixture.requested);
  });
});
