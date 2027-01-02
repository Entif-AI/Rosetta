import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const alias = Object.fromEntries(
  [
    'rosetta-canon',
    'rosetta-cid',
    'rosetta-core',
    'rosetta-tile',
    'source-substrate',
    'rosetta-schemas',
    'rosetta-pipeline',
  ].map((name) => [
    `@entif-ai/${name}`,
    fileURLToPath(
      new URL(`../../packages/${name}/src/index.ts`, import.meta.url)
    ),
  ])
);

export default {
  root,
  resolve: { alias },
  server: { host: '127.0.0.1', hmr: false },
  test: {
    environment: 'node',
    pool: 'threads',
    maxWorkers: 1,
    include: [
      'tools/lexical-interop/release-anchor-witness.spec.mjs',
      'tools/lexical-interop/source-reference-pack.spec.mjs',
    ],
    reporters: 'default',
    coverage: { enabled: false },
  },
};
