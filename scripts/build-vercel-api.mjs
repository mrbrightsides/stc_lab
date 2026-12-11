import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const apiDir = path.join(rootDir, 'api');
const solDir = path.join(rootDir, 'file sol');

const SOL_FILES = [
  'SmartReservation.sol',
  'TourEscrow.sol',
  'TourPackageEscrow.sol',
  'TraceabilityTransaction.sol',
];

const bundledSolMap = {};
for (const fileName of SOL_FILES) {
  const fullPath = path.join(solDir, fileName);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    if (content.trim().length > 0) {
      bundledSolMap[fileName] = content;
    }
  }
}

const bannerJs = `globalThis.__STC_BUNDLED_SOL__ = ${JSON.stringify(bundledSolMap)};`;

fs.mkdirSync(path.join(apiDir, 'contracts'), { recursive: true });

// Remove legacy unbundled .ts route files if present so Vercel never has duplicate or broken routes
for (const stale of [
  path.join(apiDir, '_utils.ts'),
  path.join(apiDir, 'compile.ts'),
  path.join(apiDir, 'benchmark.ts'),
  path.join(apiDir, 'attack.ts'),
  path.join(apiDir, 'block-packing.ts'),
  path.join(apiDir, 'contracts', 'defaults.ts'),
]) {
  if (fs.existsSync(stale)) {
    fs.unlinkSync(stale);
  }
}

await Promise.all([
  build({
    entryPoints: [path.join(rootDir, 'server', 'vercelDefaultsHandler.ts')],
    outfile: path.join(apiDir, 'contracts', '_defaults.mjs'),
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    banner: { js: bannerJs },
  }),
  build({
    entryPoints: [path.join(rootDir, 'server', 'vercelEvmHandlers.ts')],
    outfile: path.join(apiDir, '_evm.mjs'),
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    banner: { js: bannerJs },
  }),
]);

fs.writeFileSync(
  path.join(apiDir, 'contracts', 'defaults.mjs'),
  `import { handleDefaults } from './_defaults.mjs';\nexport default handleDefaults;\n`,
  'utf8',
);
fs.writeFileSync(
  path.join(apiDir, 'compile.mjs'),
  `import { handleCompile } from './_evm.mjs';\nexport default handleCompile;\n`,
  'utf8',
);
fs.writeFileSync(
  path.join(apiDir, 'benchmark.mjs'),
  `import { handleBenchmark } from './_evm.mjs';\nexport default handleBenchmark;\n`,
  'utf8',
);
fs.writeFileSync(
  path.join(apiDir, 'attack.mjs'),
  `import { handleAttack } from './_evm.mjs';\nexport default handleAttack;\n`,
  'utf8',
);
fs.writeFileSync(
  path.join(apiDir, 'block-packing.mjs'),
  `import { handleBlockPacking } from './_evm.mjs';\nexport default handleBlockPacking;\n`,
  'utf8',
);

console.log('Built Vercel ESM API bundles in api/');
