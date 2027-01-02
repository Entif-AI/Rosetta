import process from 'node:process';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
const sources = JSON.parse(
  readFileSync(
    new URL(
      '../../content/editorial/accelerating-the-dystopia/sources.json',
      import.meta.url
    ),
    'utf8'
  )
);

export const citationKeys = (value) => [
  ...new Set(value.match(/S\d{3}/g) ?? []),
];
export function resolveSources(keys, registry = sources) {
  return keys.map((key) => {
    const source = registry.find((row) => row.Source_ID === key);
    if (!source) throw new Error(`Unresolved editorial source: ${key}`);
    return source;
  });
}

const text = (value) => ({ type: 'text', value });
const element = (tagName, properties, children) => ({
  type: 'element',
  tagName,
  properties,
  children,
});
// Shared presentation contract for inline citations and their no-JS links.
export function citationPopover({ id, label, sources }) {
  return element(
    'span',
    {
      className: ['editorial-citation'],
      'data-citation-root': '',
      'data-test-id': id,
    },
    [
      ...sources.map((source, index) =>
        element(
          'a',
          {
            href: source.href,
            'data-citation-fallback': '',
            'data-test-id': `${id}-fallback-${source.key || index}`,
          },
          [text(sources.length === 1 ? label : `[${source.key}]`)]
        )
      ),
      element(
        'button',
        {
          type: 'button',
          hidden: true,
          'data-citation-trigger': '',
          'data-test-id': `${id}-trigger`,
          'aria-label': `Sources ${sources
            .map((s) => s.key || s.title)
            .join(', ')}`,
          'aria-expanded': 'false',
          'aria-controls': id,
        },
        [text(label)]
      ),
      element(
        'span',
        {
          id,
          popover: 'auto',
          className: ['editorial-citation-panel'],
          'data-citation-panel': '',
          'data-test-id': `${id}-panel`,
          role: 'group',
          'aria-label': 'Citation sources',
        },
        [
          ...sources.map((source, index) =>
            element(
              'span',
              {
                className: ['editorial-citation-source'],
              },
              [
                element(
                  'a',
                  {
                    href: source.href,
                    'data-test-id': `${id}-reference-${source.key || index}`,
                  },
                  [
                    text(
                      source.key
                        ? `${source.key} · ${source.title}`
                        : source.title
                    ),
                  ]
                ),
                ...source.details.map((detail) =>
                  element('span', {}, [text(detail)])
                ),
              ]
            )
          ),
          element(
            'button',
            {
              type: 'button',
              'data-citation-close': '',
              'data-test-id': `${id}-close`,
              'aria-label': 'Close citation',
            },
            [text('Close')]
          ),
        ]
      ),
    ]
  );
}

const marker =
  /\[S\d{3}(?:\s*[,;]\s*S\d{3})*\](?:\s*\[S\d{3}(?:\s*[,;]\s*S\d{3})*\])*/g;

export function rehypeEditorial() {
  return (tree, file) => {
    const series = file.data.astro?.frontmatter?.series;
    if (series?.id !== 'accelerating-the-dystopia') return;
    const base = (process.env.ENTIF_SITE_BASE ?? '').replace(/^\/+|\/+$/g, '');
    const reference = `${base ? '/' + base : ''}/articles/${
      series.id
    }/17-citations/`;
    let sequence = 0;
    const walk = (node) => {
      if (['a', 'code', 'pre'].includes(node.tagName) || !node.children) return;
      node.children = node.children.flatMap((child) => {
        if (child.type === 'raw') {
          child.value = child.value.replace(
            /href="etr-source:(S\d{3})"/g,
            (_, key) => {
              resolveSources([key]);
              return `href="${reference}#source-${key}"`;
            }
          );
          return [child];
        }
        if (child.type !== 'text') {
          walk(child);
          return [child];
        }
        const result = [];
        let end = 0;
        for (const match of child.value.matchAll(marker)) {
          if (match.index > end)
            result.push(text(child.value.slice(end, match.index)));
          const resolved = resolveSources(citationKeys(match[0]));
          const id = `editorial-citation-${series.order}-${++sequence}`;
          result.push(
            citationPopover({
              id,
              label: match[0],
              sources: resolved.map((source) => ({
                key: source.Source_ID,
                title: source.Title,
                href: reference + '#source-' + source.Source_ID,
                details: [
                  `${source.Author_or_Institution} · ${source.Year}`,
                  `${source.Source_Type} · ${source.Authority_Role}`,
                ],
              })),
            })
          );
          end = match.index + match[0].length;
        }
        if (end < child.value.length) result.push(text(child.value.slice(end)));
        return result;
      });
    };
    walk(tree);
    // Section boundaries and the opening remain authored content, not duplicated quotations.
    const beats = [];
    let current = [];
    for (const node of tree.children) {
      if (node.tagName === 'h2' && current.length) {
        beats.push(current);
        current = [];
      }
      current.push(node);
    }
    if (current.length) beats.push(current);
    tree.children = beats.map((children, index) =>
      element(
        'section',
        {
          className: ['editorial-beat'],
          'data-test-id': `editorial-beat-${series.order}-${index + 1}`,
          'data-beat': index + 1,
        },
        children
      )
    );
  };
}
