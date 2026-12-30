import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { pageSchema } from '../../src/lib/showcase';
import { doctrineSchema } from '../../src/lib/doctrine';
import process from 'node:process';
import { describe, expect, it } from 'vitest';
import {
  buildSitemapLastmodIndex,
  loadSitemapLastmodIndex,
  serializePublicationSitemapItem,
} from '../../src/lib/sitemap';
import { siteSchema, type SiteData } from '../../src/lib/site-schema';

const entry = (overrides: Partial<SiteData> = {}): SiteData =>
  siteSchema.parse({
    id: 'entif.research.alpha',
    slug: 'alpha',
    kind: 'research',
    title: 'Alpha',
    description: 'A published research paper with a precise date.',
    status: 'published',
    published: '2026-12-18',
    authors: ['Entif AI'],
    tags: ['research', 'memory'],
    routeTag: 'research',
    ...overrides,
  });

describe('publication sitemap dates', () => {
  const entries = [
    entry({ updated: new Date('2026-12-19') }),
    entry({
      id: 'entif.essay.beta',
      slug: 'beta',
      kind: 'essay',
      published: new Date('2026-09-18'),
      tags: ['memory'],
      routeTag: 'memory',
      series: { id: 'essays', order: 1 },
    }),
    entry({
      id: 'entif.project.akasha',
      slug: 'akasha',
      kind: 'project',
      tags: ['memory'],
      projects: ['akasha'],
      routeTag: 'memory',
      published: new Date('2026-12-10'),
    }),
    entry({
      id: 'entif.research.private',
      slug: 'private',
      status: 'draft',
      published: new Date('2027-01-01'),
    }),
  ];
  const pages = [
    {
      slug: 'contact',
      status: 'published',
      updated: new Date('2026-09-12'),
    },
    { slug: 'about', status: 'published' },
  ];
  const doctrine = [{ slug: 'example', editionDate: '2026-10-11' }];
  const dates = buildSitemapLastmodIndex(entries, pages, doctrine);

  it.each([
    ['/archive/2026/12/18/', '2026-12-19'],
    ['/archive/2026/12/', '2026-12-19'],
    ['/archive/2026/', '2026-12-19'],
    ['/archive/', '2026-12-19'],
    ['/research/', '2026-12-19'],
    ['/tags/', '2026-12-19'],
    ['/tags/research/', '2026-12-19'],
    ['/tags/research/2026/12/18/alpha/', '2026-12-19'],
    ['/tags/memory/2026/09/', '2026-09-18'],
    ['/articles/beta/', '2026-09-18'],
    ['/articles/essays/beta/', '2026-09-18'],
    ['/articles/', '2026-09-18'],
    ['/projects/akasha/', '2026-12-10'],
    ['/projects/', '2026-12-10'],
    ['/contact/', '2026-09-12'],
    ['/about/doctrine/example/', '2026-10-11'],
    ['/about/', '2026-10-11'],
    ['/team/', '2026-10-11'],
  ])('uses the known latest date of %s', (path, day) => {
    const url = 'https://entif.ai' + path;
    expect(serializePublicationSitemapItem({ url }, dates)).toEqual({
      url,
      lastmod: `${day}T00:00:00.000Z`,
    });
  });

  it.each([
    '/about/doctrine/unlisted/',
    '/archive/2027/',
    '/tags/memory/2026/12/10/',
    '/tags/research/2026/12/19/',
    '/articles/2026-12-18-a-date-in-the-slug/',
  ])('does not invent a date for %s', (path) => {
    const url = 'https://entif.ai' + path;
    expect(serializePublicationSitemapItem({ url }, dates)).toEqual({ url });
  });

  it('respects the configured preview base', () => {
    const url = 'https://entif.ai/preview/archive/2026/12/18/';
    const preview = buildSitemapLastmodIndex(
      entries,
      pages,
      doctrine,
      '/preview'
    );
    expect(serializePublicationSitemapItem({ url }, preview).lastmod).toBe(
      '2026-12-19T00:00:00.000Z'
    );
  });

  it('loads real site frontmatter for the date index', () => {
    const index = loadSitemapLastmodIndex(
      pathToFileURL(process.cwd() + '/content/')
    );
    expect(index.get('/projects/codito/')).toBe('2026-12-18T00:00:00.000Z');
    expect(index.get('/archive/2026/12/18/')).toBe('2026-12-18T00:00:00.000Z');
    const contact = pageSchema.parse(
      parseFrontmatter(readFileSync('content/pages/contact.md', 'utf8'))
        .frontmatter
    );
    expect(index.get('/contact/')).toBe(contact.updated?.toISOString());
    expect(index.has('/articles/i-paid-for-an-argument/')).toBe(true);
    const doctrine = doctrineSchema.parse(
      parseFrontmatter(
        readFileSync('content/doctrine/attention-sovereignty.md', 'utf8')
      ).frontmatter
    );
    expect(index.get(`/about/doctrine/${doctrine.slug}/`)).toBe(
      new Date(doctrine.editionDate).toISOString()
    );
  });
});
