import type { ServerResponse } from 'http';
import { runBlockPackingSimulation } from '../server/evmEngine';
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
