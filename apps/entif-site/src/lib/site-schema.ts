import { z } from 'astro/zod';
import { contentSections, type ContentSummary } from './content';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const identifierPattern = /^entif\.[a-z0-9.-]+$/;

export const siteSchema = z
  .object({
    id: z.string().regex(identifierPattern),
    slug: z.string().regex(slugPattern),
    title: z.string().min(3).max(100),
    description: z.string().min(20).max(220),
    kind: z.enum(['research', 'project', 'protocol', 'essay', 'update']),
    status: z.enum(['draft', 'published', 'deprecated']),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    authors: z.array(z.string().min(1)).min(1),
    tags: z.array(z.string().regex(slugPattern)).default([]),
    projects: z.array(z.string().regex(slugPattern)).default([]),
    routeTag: z.string().regex(slugPattern).optional(),
    related: z.array(z.string().regex(identifierPattern)).default([]),
    sourceRefs: z.array(z.string().min(1)).default([]),
    report: z.string().optional(),
    version: z.string().optional(),
    review: z.string().optional(),
    evidenceCutoff: z.string().optional(),
    manuscript: z.string().optional(),
    featured: z.boolean().default(false),
    noindex: z.boolean().default(false),
    hideFromArticlesIndex: z.boolean().default(false),
    series: z
      .object({
        id: z.string().regex(slugPattern),
        order: z.number().int().min(1),
      })
      .optional(),
  })
  .superRefine((data, context) => {
    if (
      data.status === 'published' &&
      data.kind !== 'project' &&
      data.routeTag === undefined
    ) {
      context.addIssue({
        code: 'custom',
        path: ['routeTag'],
        message: 'Published non-project content requires a stable routeTag.',
      });
    }

    if (
      data.routeTag !== undefined &&
      !data.tags.includes(data.routeTag) &&
      !data.projects.includes(data.routeTag)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['routeTag'],
        message: 'routeTag must also appear in tags or projects.',
      });
    }
  });

export type SiteData = z.infer<typeof siteSchema>;

export const toSummaryData = (data: SiteData): ContentSummary => ({
  id: data.id,
  slug: data.slug,
  title: data.title,
  description: data.description,
  kind: data.kind,
  status: data.status,
  published: data.published,
  ...(data.updated === undefined ? {} : { updated: data.updated }),
  routeTag:
    data.routeTag ??
    data.projects[0] ??
    data.tags[0] ??
    contentSections[data.kind],
  tags: data.tags,
  projects: data.projects,
  related: data.related,
  noindex: data.noindex,
  ...(data.series ? { series: data.series } : {}),
});
