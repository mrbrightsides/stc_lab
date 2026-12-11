import type { ServerResponse } from 'http';
import { compileAllContracts } from '../server/evmEngine';
import type { ContractKey, ContractOrigin } from '../src/types/lab';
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
