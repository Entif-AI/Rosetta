import type { SitemapItem } from '@astrojs/sitemap';

export const serializePublicationSitemapItem = (
  item: SitemapItem
): SitemapItem => {
  const date = new URL(item.url).pathname.match(
    /\/(\d{4})\/(\d{2})\/(\d{2})(?:\/|$)/
  );
  if (!date) return item;

  const day = date.slice(1).join('-');
  return { ...item, lastmod: `${day}T00:00:00.000Z` };
};
