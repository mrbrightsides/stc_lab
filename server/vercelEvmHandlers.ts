import type { IncomingMessage, ServerResponse } from 'http';
import {
  compileAllContracts,
  runBlockPackingSimulation,
  runCoreAttackSuite,
  runGasBenchmark,
} from './evmEngine.ts';
import type {
  CompilerSettings,
  ContractKey,
  ContractOrigin,
  CoreAttackId,
} from '../src/types/lab.ts';

export interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? (JSON.parse(req.body) as Record<string, unknown>) : {};
    }
    if (typeof req.body === 'object') {
      return req.body as Record<string, unknown>;
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function parseCompilerSettings(input: unknown): CompilerSettings {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    evmHardfork: obj.evmHardfork === 'paris' ? 'paris' : 'shanghai',
    optimizerEnabled: obj.optimizerEnabled !== false,
    optimizerRuns: Number(obj.optimizerRuns ?? 200) || 200,
  };
}

export async function handleCompile(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const settings = parseCompilerSettings(body.settings);
    const customV1 = body.customV1 as
      | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
      | undefined;
    const out = compileAllContracts(settings, customV1);
    sendJson(res, 200, out);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: (err as Error).message });
  }
}

export async function handleBenchmark(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const config = {
      replications: Math.max(30, Math.min(100, Number(body.replications ?? 30) || 30)),
      gasPriceGwei: Number(body.gasPriceGwei ?? 18.798) || 18.798,
      ethIdrRate: Number(body.ethIdrRate ?? 73_546_019) || 73_546_019,
      compiler: parseCompilerSettings(body.compiler),
    };
    const customV1 = body.customV1 as
      | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
      | undefined;

    const result = await runGasBenchmark(config, customV1);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: (err as Error).message });
  }
}

export async function handleAttack(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const settings = parseCompilerSettings(body.settings);
    const attackIds = Array.isArray(body.attackIds)
      ? (body.attackIds as CoreAttackId[])
      : undefined;
    const customV1 = body.customV1 as
      | Partial<Record<ContractKey, { source: string; fileName?: string; origin?: ContractOrigin }>>
      | undefined;

    const result = await runCoreAttackSuite(settings, attackIds, customV1);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: (err as Error).message });
  }
}

export async function handleBlockPacking(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const seriesInputs = Array.isArray(body.seriesInputs) ? body.seriesInputs : [];
    const settings = parseCompilerSettings(body.settings);
    const solcVersion = String(body.solcVersion ?? '0.8.24');
    const seed = Number(body.seed ?? 20261219) || 20261219;
    const slotSeconds = Number(body.slotSeconds ?? 12) || 12;
    const blockGasLimit = Number(body.blockGasLimit ?? 30_000_000) || 30_000_000;
    const durationSeconds = Number(body.durationSeconds ?? 48) || 48;

    if (seriesInputs.length === 0) {
      sendJson(res, 400, {
        ok: false,
        error:
          'Jalankan pengukuran Gas Lab minimal 30 ulangan terlebih dahulu untuk memperoleh gasUsed terukur.',
      });
      return;
    }

    const out = runBlockPackingSimulation(seriesInputs, solcVersion, settings, {
      slotSeconds,
      blockGasLimit,
      durationSeconds,
      seed,
    });
    sendJson(res, 200, out);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: (err as Error).message });
  }
}
