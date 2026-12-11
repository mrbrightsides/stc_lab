import type { ServerResponse } from 'http';
import { runGasBenchmark } from '../server/evmEngine';
import type { BenchmarkConfig, ContractKey, ContractOrigin } from '../src/types/lab';
import { parseCompilerSettings, readJsonBody, sendJson, type VercelRequest } from './_utils';

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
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
    const config: BenchmarkConfig = {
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
