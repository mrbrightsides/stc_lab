import type { IncomingMessage, ServerResponse } from 'http';
import {
  getDefaultV1Contracts,
  getV2SourceFiles,
  RECONSTRUCTED_V1_CONTRACTS,
} from './contracts.ts';

export interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function handleDefaults(req: VercelRequest, res: ServerResponse): void {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    sendJson(res, 200, {
      ok: true,
      contracts: Object.values(getDefaultV1Contracts()),
      reconstructed: Object.values(RECONSTRUCTED_V1_CONTRACTS),
      v2Sources: getV2SourceFiles(),
    });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: (err as Error).message });
  }
}
