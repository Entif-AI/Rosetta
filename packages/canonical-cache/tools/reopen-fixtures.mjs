import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const packages = ['canonical-cache','ingress-refinery','rosetta-canon','rosetta-cid','rosetta-core','rosetta-guard','rosetta-receipts','rosetta-schemas','rosetta-store','rosetta-tapestry','source-registry','source-substrate'];
const alias = Object.fromEntries(packages.map(name => [`@entif-ai/${name}`, path.join(root,'packages',name,'src/index.ts')]));
export const source = createJiti(import.meta.url,{alias,moduleCache:false});
export const loadCache = () => source.import(path.join(root,'packages/canonical-cache/src/index.ts'));
export const loadReadback = () => source.import(path.join(root,'packages/canonical-cache/src/lib/canonical-cache-readback.fixture.ts'));
// The consumer does not call this loader: it is used only by the producer.
export const loadProducerFixtures = () => source.import(path.join(root,'packages/canonical-cache/src/lib/canonical-cache-source.fixture.ts'));
export const loadTextCoreFixture = () => source.import(path.join(root,'packages/ingress-refinery/src/lib/text-core-first-composed.fixture.ts'));
