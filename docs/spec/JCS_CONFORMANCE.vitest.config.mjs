import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
const source = (name, file = name) => fileURLToPath(new URL('packages/' + name + '/src/lib/' + file + '.ts', root));

export default {
  root: fileURLToPath(root),
  server: { host: '127.0.0.1', hmr: false },
  resolve: { alias: {
    '@entif-ai/rosetta-canon': source('rosetta-canon'),
    '@entif-ai/rosetta-cid': source('rosetta-cid'),
    '@entif-ai/rosetta-schemas': source('rosetta-schemas', 'trace-normalization'),
  } },
  test: {
    include: [
      'packages/rosetta-canon/src/lib/*.spec.ts',
      'packages/rosetta-cid/src/lib/rosetta-cid.spec.ts',
      'packages/rosetta-core/src/lib/rosetta-core.spec.ts',
      'packages/ingress-refinery/src/lib/trace-normalizer.spec.ts',
    ],
    environment: 'node', pool: 'threads', maxWorkers: 1,
  },
};
