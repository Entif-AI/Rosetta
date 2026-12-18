import { describe, expect, it } from 'vitest';
import { serializePublicationSitemapItem } from '../../src/lib/sitemap';

describe('publication sitemap dates', () => {
  it.each([
    'https://entif.ai/archive/2026/12/18/',
    'https://entif.ai/tags/research/2026/12/18/',
    'https://entif.ai/tags/research/2026/12/18/only-a-straight-flush-beats-four-aces/',
    'https://entif.ai/preview/archive/2026/12/18/',
  ])('preserves the UTC calendar date in %s', (url) => {
    expect(serializePublicationSitemapItem({ url })).toEqual({
      url,
      lastmod: '2026-12-18T00:00:00.000Z',
    });
  });

  it.each([
    'https://entif.ai/archive/',
    'https://entif.ai/archive/2026/12/',
    'https://entif.ai/articles/2026-12-18-a-date-in-the-slug/',
  ])('does not assign an inferred date to %s', (url) => {
    expect(serializePublicationSitemapItem({ url })).toEqual({ url });
  });
});
