import { URL } from 'node:url';
import { readdirSync, readFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import type { SitemapItem } from '@astrojs/sitemap';
import {
  getContentPath,
  getPublicationDateParts,
  getTaxonomyTerms,
  joinBasePath,
} from './content';
import { siteSchema, toSummaryData, type SiteData } from './site-schema';
import { pageSchema } from './showcase';
import { doctrineSchema, type Doctrine } from './doctrine';

const pagePaths = new Map([
  ['home', ''],
  ['about', 'about/'],
  ['archive', 'archive/'],
  ['articles', 'articles/'],
  ['contact', 'contact/'],
  ['projects', 'projects/'],
  ['research', 'research/'],
  ['tags', 'tags/'],
]);

type PageDate = {
  readonly slug: string;
  readonly updated?: Date | undefined;
  readonly status: string;
};

// These dates describe known content changes, not the time of the build.
export const buildSitemapLastmodIndex = (
  entries: readonly SiteData[],
  pages: readonly PageDate[],
  doctrine: readonly Pick<Doctrine, 'slug' | 'snapshotDate'>[],
  base = '/'
): ReadonlyMap<string, string> => {
  const dates = new Map<string, string>();
  const record = (path: string, date: Date) => {
    const key = joinBasePath(base, path);
    const iso = date.toISOString();
    if (iso > (dates.get(key) ?? '')) dates.set(key, iso);
  };

  for (const page of pages) {
    const path = pagePaths.get(page.slug);
    if (page.status !== 'published' || path === undefined || !page.updated)
      continue;
    record(path, page.updated);
    if (page.slug === 'about') record('team/', page.updated);
  }

  for (const document of doctrine) {
    const snapshot = new Date(document.snapshotDate);
    record(`about/doctrine/${document.slug}/`, snapshot);
    record('about/', snapshot);
    record('team/', snapshot);
  }

  for (const entry of entries) {
    if (entry.status !== 'published') continue;
    const summary = toSummaryData(entry);
    const modified =
      entry.updated && entry.updated > entry.published
        ? entry.updated
        : entry.published;
    record(getContentPath(summary), modified);

    if (entry.kind === 'essay') record(`articles/${entry.slug}/`, modified);
    if (
      (entry.kind === 'essay' || entry.kind === 'update') &&
      !entry.hideFromArticlesIndex
    )
      record('articles/', modified);
    if (entry.kind === 'research') {
      record('research/', modified);
      record('', modified);
    }
    if (entry.kind === 'project') {
      record('projects/', modified);
      if (['rosetta', 'indranet', 'bilqis'].includes(entry.slug))
        record('', modified);
    }

    record('tags/', modified);
    const terms = getTaxonomyTerms(summary);
    for (const term of terms) record(`tags/${term}/`, modified);
    if (entry.kind === 'project') continue;

    record('archive/', modified);
    const { year, month, day } = getPublicationDateParts(entry.published);
    for (const date of [year, `${year}/${month}`, `${year}/${month}/${day}`]) {
      record(`archive/${date}/`, modified);
      for (const term of terms) record(`tags/${term}/${date}/`, modified);
    }
  }

  return dates;
};

function readFrontmatter(directory: URL): unknown[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map(
      (entry) =>
        parseFrontmatter(
          readFileSync(`${entry.parentPath}/${entry.name}`, 'utf8')
        ).frontmatter
    );
}

export const loadSitemapLastmodIndex = (
  content: URL,
  base = '/'
): ReadonlyMap<string, string> => {
  const entries = ['projects/', 'research/', 'articles/'].flatMap((path) =>
    readFrontmatter(new URL(path, content)).map((data) =>
      siteSchema.parse(data)
    )
  );
  const pages = readFrontmatter(new URL('pages/', content)).map((data) =>
    pageSchema.parse(data)
  );
  const doctrine = readFrontmatter(new URL('doctrine/', content)).map((data) =>
    doctrineSchema.parse(data)
  );
  return buildSitemapLastmodIndex(entries, pages, doctrine, base);
};

export const serializePublicationSitemapItem = (
  item: SitemapItem,
  dates: ReadonlyMap<string, string>
): SitemapItem => {
  const path = new URL(item.url).pathname.replace(/\/?$/, '/');
  const lastmod = dates.get(path);
  return lastmod ? { ...item, lastmod } : item;
};
