import type { IncomingMessage, ServerResponse } from 'http';
import type { CompilerSettings } from '../src/types/lab';

export interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

export function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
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

export function parseCompilerSettings(input: unknown): CompilerSettings {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    evmHardfork: obj.evmHardfork === 'paris' ? 'paris' : 'shanghai',
    optimizerEnabled: obj.optimizerEnabled !== false,
    optimizerRuns: Number(obj.optimizerRuns ?? 200) || 200,
  };
}
