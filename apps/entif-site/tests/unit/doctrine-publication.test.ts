import { readFileSync } from 'node:fs';
import {
  createMarkdownProcessor,
  parseFrontmatter,
} from '@astrojs/markdown-remark';
import { expect, it } from 'vitest';
import { doctrineSchema } from '../../src/lib/doctrine';

interface Snapshot {
  id: string;
  slug: string;
  sourceDigest: string;
}

const inventory = JSON.parse(
  readFileSync('evidence/about/content-sources.json', 'utf8')
) as { documents: Snapshot[] };

it('renders each public edition without disclosing protected source destinations', async () => {
  const processor = await createMarkdownProcessor();
  for (const snapshot of inventory.documents) {
    const { content, frontmatter } = parseFrontmatter(
      readFileSync(`content/doctrine/${snapshot.slug}.md`, 'utf8')
    );
    const edition = doctrineSchema.parse(frontmatter);
    expect(edition.id).toBe(snapshot.id);
    expect(edition.sourceDigest).toBe(snapshot.sourceDigest);
    expect(edition.publicationScope).toBe(
      snapshot.id === 'D05' ? 'public-overview' : 'full-text'
    );
    const article = document.createElement('article');
    article.innerHTML = (await processor.render(content)).code;
    expect(article.children.length).toBeGreaterThan(0);
    expect(article.innerHTML).not.toMatch(
      /https?:\/\/(?:docs|drive)\.google\.com|IPR-\d{4}|private-ip/i
    );
  }
});
