import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  BenchmarkConfig,
  CompilerSettings,
  ContractKey,
  ContractOrigin,
  CoreAttackId,
} from './src/types/lab.ts';
import {
  getDefaultV1Contracts,
  getV2SourceFiles,
  RECONSTRUCTED_V1_CONTRACTS,
} from './server/contracts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_COMPILER: CompilerSettings = {
  evmHardfork: 'shanghai',
  optimizerEnabled: true,
  optimizerRuns: 200,
};

let evmEnginePromise: Promise<typeof import('./server/evmEngine.ts')> | null = null;
function getEvmEngine() {
  evmEnginePromise ??= import('./server/evmEngine.ts');
  return evmEnginePromise;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });

  // Return default V1 sources (/file sol/ asli when present, else REKONSTRUKSI), REKONSTRUKSI backups, and hardened V2 .sol files
  app.get('/api/contracts/defaults', (_req, res) => {
    res.json({
      ok: true,
      contracts: Object.values(getDefaultV1Contracts()),
      reconstructed: Object.values(RECONSTRUCTED_V1_CONTRACTS),
      v2Sources: getV2SourceFiles(),
    });
  });

  // Compile V1 (uploaded or REKONSTRUKSI) + V2 contracts with solc
  app.post('/api/compile', async (req, res) => {
    try {
      const settings: CompilerSettings = {
        evmHardfork: req.body?.settings?.evmHardfork === 'paris' ? 'paris' : 'shanghai',
        optimizerEnabled: req.body?.settings?.optimizerEnabled !== false,
        optimizerRuns: Number(req.body?.settings?.optimizerRuns ?? 200) || 200,
      };
      const customV1 = req.body?.customV1 as
        | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
        | undefined;
      const { compileAllContracts } = await getEvmEngine();
      const out = compileAllContracts(settings, customV1);
      res.json(out);
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error).message });
    }
  });

  // Run Gas Lab benchmark with >= 30 replications per function on real EVM
  app.post('/api/benchmark', async (req, res) => {
    try {
      const body = req.body ?? {};
      const config: BenchmarkConfig = {
        replications: Math.max(30, Math.min(100, Number(body.replications ?? 30) || 30)),
        gasPriceGwei: Number(body.gasPriceGwei ?? 18.798) || 18.798,
        ethIdrRate: Number(body.ethIdrRate ?? 73_546_019) || 73_546_019,
        compiler: {
          evmHardfork: body.compiler?.evmHardfork === 'paris' ? 'paris' : 'shanghai',
          optimizerEnabled: body.compiler?.optimizerEnabled !== false,
          optimizerRuns: Number(body.compiler?.optimizerRuns ?? 200) || 200,
        },
      };
      const customV1 = body.customV1 as
        | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
        | undefined;

      const { runGasBenchmark } = await getEvmEngine();
      const result = await runGasBenchmark(config, customV1);
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error).message });
    }
  });

  // Run 8 Core Attacks in Trust Boundary Lab
  app.post('/api/attack', async (req, res) => {
    try {
      const body = req.body ?? {};
      const settings: CompilerSettings = {
        evmHardfork: body.settings?.evmHardfork === 'paris' ? 'paris' : 'shanghai',
        optimizerEnabled: body.settings?.optimizerEnabled !== false,
        optimizerRuns: Number(body.settings?.optimizerRuns ?? 200) || 200,
      };
      const attackIds = Array.isArray(body.attackIds)
        ? (body.attackIds as CoreAttackId[])
        : undefined;
      const customV1 = body.customV1 as
        | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
        | undefined;

      const { runCoreAttackSuite } = await getEvmEngine();
      const result = await runCoreAttackSuite(settings, attackIds, customV1);
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error).message });
    }
  });

  // Run Measured-Gas Block Packing Simulation (non-empirical)
  app.post('/api/block-packing', async (req, res) => {
    try {
      const body = req.body ?? {};
      const seriesInputs = Array.isArray(body.seriesInputs) ? body.seriesInputs : [];
      const settings: CompilerSettings = body.settings ?? DEFAULT_COMPILER;
      const solcVersion = String(body.solcVersion ?? '0.8.24');
      const seed = Number(body.seed ?? 20261219) || 20261219;
      const slotSeconds = Number(body.slotSeconds ?? 12) || 12;
      const blockGasLimit = Number(body.blockGasLimit ?? 30_000_000) || 30_000_000;
      const durationSeconds = Number(body.durationSeconds ?? 48) || 48;

      if (seriesInputs.length === 0) {
        return res.status(400).json({
          ok: false,
          error: 'Jalankan pengukuran Gas Lab minimal 30 ulangan terlebih dahulu untuk memperoleh gasUsed terukur.',
        });
      }

      const { runBlockPackingSimulation } = await getEvmEngine();
      const out = runBlockPackingSimulation(seriesInputs, solcVersion, settings, {
        slotSeconds,
        blockGasLimit,
        durationSeconds,
        seed,
      });
      res.json(out);
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error).message });
    }
  });

  const distDir = path.join(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevEnv =
    process.env.NODE_ENV === 'development' || process.env.npm_lifecycle_event === 'dev';
  const isProd = process.env.NODE_ENV === 'production' || (!isDevEnv && hasDist);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`STC Lab server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start STC Lab server:', err);
  process.exit(1);
});
