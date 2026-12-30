import { URL } from 'node:url';
import process from 'node:process';
import { readFileSync } from 'node:fs';
export function remarkSiteAssets() {
  return (tree) => {
    const walk = (node) => {
      if (node.type === 'image' && node.url.startsWith('/research-assets/')) {
        const figureTestId = `published-entry-figure-${node.url
          .slice('/research-assets/'.length)
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .toLowerCase()}`;
        const source = readFileSync(
          new URL('../../public' + node.url, import.meta.url),
          'utf8'
        );
        const box = source
          .match(/viewBox=["']([\d. -]+)["']/)?.[1]
          .split(/\s+/)
          .map(Number);
        const width =
          box?.[2] ?? Number(source.match(/width=["']([\d.]+)/)?.[1]);
        const height =
          box?.[3] ?? Number(source.match(/height=["']([\d.]+)/)?.[1]);
        node.data ??= {};
        node.data.hProperties = {
          loading: 'lazy',
          decoding: 'async',
          width: Math.round(width),
          height: Math.round(height),
          'data-test-id': figureTestId,
        };
        const base = (process.env.ENTIF_SITE_BASE ?? '').replace(
          /^\/+|\/+$/g,
          ''
        );
        if (base) node.url = '/' + base + node.url;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

export function rehypeSiteTables() {
  return (tree) => {
    const text = (node) =>
      node.value ?? node.children?.map(text).join(' ') ?? '';
    const walk = (node) => {
      const classes = node.properties?.className;
      if (
        node.tagName === 'span' &&
        (classes === 'katex-display' ||
          (Array.isArray(classes) && classes.includes('katex-display')))
      ) {
        node.properties ??= {};
        node.properties.tabIndex = 0;
      }
      if (node.tagName === 'table') {
        node.properties ??= {};
        node.properties.tabIndex = 0;
        node.properties.ariaLabel = text(
          node.children?.find((n) => n.tagName === 'thead') ?? node
        )
          .trim()
          .slice(0, 160);
      }
      if (node.properties?.align) {
        node.properties.className = ['align-' + node.properties.align];
        delete node.properties.align;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

// Markdown manuscripts represent their captions as paragraphs following
// standalone image paragraphs. Associate these explicitly for layout and AT.
export function rehypeSiteFigures() {
  const text = (node) => node.value ?? (node.children ?? []).map(text).join('');
  const imageOnly = (node) => {
    if (node.type === 'text') return node.value.trim() === '';
    if (node.tagName === 'img') return true;
    return (
      ['p', 'em', 'strong', 'a'].includes(node.tagName) &&
      node.children?.length > 0 &&
      node.children.every(imageOnly)
    );
  };
  const hasImage = (node) =>
    node.tagName === 'img' || (node.children ?? []).some(hasImage);
  const startsCaption = (value) => /^\s*\**\s*Figure\s+\w+/i.test(value);
  const isCaption = (node) =>
    node?.tagName === 'p' && startsCaption(text(node));
  const figure = (...children) => ({
    type: 'element',
    tagName: 'figure',
    properties: { className: ['publication-figure'] },
    children,
  });
  return (tree, file) => {
    if (file.data.astro?.frontmatter?.kind !== 'research') return;
    const walk = (node) => {
      if (!node.children) return;
      // Side-by-side figures sometimes use Markdown table cells, which
      // contain both the image and its caption in one inline sequence.
      if (['td', 'th'].includes(node.tagName)) {
        const captionIndex = node.children.findIndex(
          (child) => !imageOnly(child)
        );
        if (captionIndex > 0) {
          const images = node.children.slice(0, captionIndex);
          const caption = node.children.slice(captionIndex);
          if (
            images.some(hasImage) &&
            startsCaption(caption.map(text).join(''))
          ) {
            node.children = [
              figure(...images, {
                type: 'element',
                tagName: 'figcaption',
                properties: {},
                children: caption,
              }),
            ];
            return;
          }
        }
      }
      const children = [];
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        let nextIndex = i + 1;
        while (
          node.children[nextIndex]?.type === 'text' &&
          !node.children[nextIndex].value.trim()
        )
          nextIndex++;
        const next = node.children[nextIndex];
        if (
          child.tagName === 'p' &&
          hasImage(child) &&
          imageOnly(child) &&
          isCaption(next)
        ) {
          children.push(figure(child, { ...next, tagName: 'figcaption' }));
          i = nextIndex;
        } else {
          walk(child);
          children.push(child);
        }
      }
      node.children = children;
    };
    walk(tree);
  };
}
