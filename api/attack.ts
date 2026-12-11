import type { ServerResponse } from 'http';
import { runCoreAttackSuite } from '../server/evmEngine';
import type { ContractKey, ContractOrigin, CoreAttackId } from '../src/types/lab';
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
