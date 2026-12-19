import { getCollection, type CollectionEntry } from 'astro:content';
import type { ContentSummary } from './content';
import { toSummaryData } from './site-schema';

export type SiteEntry = CollectionEntry<'site'>;

export const toSummary = (entry: SiteEntry): ContentSummary =>
  toSummaryData(entry.data);

export const getPublishedEntries = async (): Promise<readonly SiteEntry[]> => {
  const entries = await getCollection(
    'site',
    ({ data }) => data.status === 'published'
  );

  return entries.sort(
    (left, right) =>
      (right.data.updated ?? right.data.published).getTime() -
      (left.data.updated ?? left.data.published).getTime()
  );
};
