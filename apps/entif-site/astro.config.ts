import { mkdir, copyFile } from 'node:fs/promises';
import { unified } from '@astrojs/markdown-remark';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import {
  remarkSiteAssets,
  rehypeSiteTables,
  rehypeSiteFigures,
} from './src/lib/remark-site-assets.mjs';
import react from '@astrojs/react';
import { rehypeEditorial } from './src/lib/editorial-citations.mjs';
import { rehypeResearchCitations } from './src/lib/research-citations.mjs';
import sitemap from '@astrojs/sitemap';
import {
  loadSitemapLastmodIndex,
  serializePublicationSitemapItem,
} from './src/lib/sitemap';
import { defineConfig } from 'astro/config';

const configuredSite = process.env.ENTIF_SITE_URL ?? 'https://entif.ai';
const configuredBase = process.env.ENTIF_SITE_BASE ?? '/';
const base =
  configuredBase === '/' ? '/' : `/${configuredBase.replace(/^\/+|\/+$/g, '')}`;

const sitemapDates = loadSitemapLastmodIndex(
  new URL('./content/', import.meta.url),
  base
);

export default defineConfig({
  site: configuredSite,
  base,
  output: 'static',
  markdown: {
    processor: unified({
      remarkPlugins: [
        [remarkMath, { singleDollarTextMath: false }],
        remarkSiteAssets,
      ],
      rehypePlugins: [
        rehypeKatex,
        rehypeSiteTables,
        rehypeSiteFigures,
        rehypeEditorial,
        rehypeResearchCitations,
      ],
    }),
  },
  integrations: [
    react(),
    sitemap({
      serialize: (item) => serializePublicationSitemapItem(item, sitemapDates),
    }),
    {
      name: 'not-found-direct-route',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          await mkdir(new URL('404/', dir), { recursive: true });
          await copyFile(
            new URL('404.html', dir),
            new URL('404/index.html', dir)
          );
        },
      },
    },
  ],
  build: {
    assets: '_assets',
  },
});
