import { formatDecimal, formatIdr, formatInt, formatWeiToEth } from './formatters';
import type { AnvilOriginalLoadEntry } from '../data/dissertationBaselines';
import type { AttackSuiteResponse, BenchmarkResponse, TrustBoundaryVerdict } from '../types/lab';

function triggerCanvasPngDownload(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function downloadGasComparisonPng(benchmark: BenchmarkResponse): void {
  const width = 1400;
  const rowHeight = 56;
  const headerHeight = 148;
  const excludedCount = benchmark.excludedContracts?.length ?? 0;
  const footerHeight = excludedCount > 0 ? 78 + excludedCount * 24 : 58;
  const height = headerHeight + benchmark.rows.length * rowHeight + footerHeight + 24;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  // Clean white publication background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Outer frame
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  // Header band
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(1, 1, width - 2, 108);
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(0, 109);
  ctx.lineTo(width, 109);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('STC LAB · PENGUKURAN GAS EVM TERUKUR (V1 VS V2 HARDENED)', 32, 30);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    `Perbandingan Konsumsi gasUsed Receipt EVM (n = ${benchmark.replications} ulangan/fungsi)`,
    32,
    58,
  );

  ctx.fillStyle = '#475569';
  ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  const optLabel = benchmark.settings.optimizerEnabled
    ? `enabled (${benchmark.settings.optimizerRuns} runs)`
    : 'disabled';
  ctx.fillText(
    `solc v${benchmark.solcVersion}  |  Hardfork: ${benchmark.settings.evmHardfork}  |  Optimizer: ${optLabel}  |  Gas: ${benchmark.gasPriceGwei} Gwei  |  Kurs: ${formatIdr(benchmark.ethIdrRate)}/ETH`,
    32,
    86,
  );

  // Legend strip
  const legends: Array<{ label: string; color: string }> = [
    { label: 'V1 Baseline (Asli / REKONSTRUKSI)', color: '#d97706' },
    { label: 'V2 Hash Off-Chain', color: '#1d4ed8' },
    { label: 'V2 Batch Settlement', color: '#059669' },
    { label: 'Direct Transfer (21.000)', color: '#64748b' },
  ];
  let lx = 32;
  const ly = 128;
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  for (const item of legends) {
    ctx.fillStyle = item.color;
    ctx.fillRect(lx, ly - 9, 11, 11);
    ctx.fillStyle = '#334155';
    ctx.fillText(item.label, lx + 17, ly);
    lx += ctx.measureText(item.label).width + 44;
  }

  // Column bounds
  const labelX = 32;
  const barX = 430;
  const barW = 520;
  const statsX = 975;
  const costX = 1225;

  const maxMeanGas = Math.max(...benchmark.rows.map((r) => r.stats.max), 180_000);

  let y = headerHeight;
  for (let i = 0; i < benchmark.rows.length; i++) {
    const row = benchmark.rows[i];
    if (i % 2 === 1) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(20, y, width - 40, rowHeight);
    }

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(20, y + rowHeight);
    ctx.lineTo(width - 20, y + rowHeight);
    ctx.stroke();

    // Label + contract signature
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(row.label, labelX, y + 23);

    ctx.fillStyle = '#64748b';
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${row.contractName}.${row.functionSignature}`, labelX, y + 41);

    // Bar track
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(barX, y + 16, barW, 22);

    const barColor =
      row.variantGroup === 'V1 Baseline'
        ? '#d97706'
        : row.variantGroup === 'V2 Hash Off-Chain'
          ? '#1d4ed8'
          : row.variantGroup === 'V2 Batch Settlement'
            ? '#059669'
            : '#64748b';

    const meanW = Math.max(4, (row.stats.mean / maxMeanGas) * barW);
    ctx.fillStyle = barColor;
    ctx.fillRect(barX, y + 16, meanW, 22);

    // Min-Max Whisker
    if (row.stats.max > row.stats.min) {
      const minX = barX + (row.stats.min / maxMeanGas) * barW;
      const maxX = barX + (row.stats.max / maxMeanGas) * barW;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(minX, y + 27);
      ctx.lineTo(maxX, y + 27);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    // Gas mean & delta
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    const meanText = `${formatDecimal(row.stats.mean, 1)} gas`;
    ctx.fillText(meanText, statsX, y + 23);

    if (row.deltaVsV1Pct !== null) {
      ctx.fillStyle = row.deltaVsV1Pct <= 0 ? '#047857' : '#b45309';
      ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      const deltaStr = `${row.deltaVsV1Pct > 0 ? '+' : ''}${row.deltaVsV1Pct}% vs V1`;
      ctx.fillText(deltaStr, statsX + 132, y + 23);
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `Min ${formatInt(row.stats.min)} · P95 ${formatDecimal(row.stats.p95, 1)} · Maks ${formatInt(row.stats.max)}`,
      statsX,
      y + 41,
    );

    // L1 Cost
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(formatIdr(row.l1CostIdr), costX, y + 23);
    ctx.fillStyle = '#64748b';
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${row.l1CostEth.toFixed(6)} ETH`, costX, y + 41);

    y += rowHeight;
  }

  // Footer & excluded contract summary
  let fy = y + 28;
  if (benchmark.excludedContracts && benchmark.excludedContracts.length > 0) {
    ctx.fillStyle = '#92400e';
    ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('Catatan Eksklusi Kontrak Non-Fungsional V1:', 32, fy);
    fy += 20;
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    for (const ex of benchmark.excludedContracts) {
      ctx.fillText(
        `• ${ex.contractName}.${ex.functionSignature}: ${ex.revertedCount}/${ex.totalAttempts} revert ("${ex.revertReason}", rerata ${formatDecimal(ex.meanRevertGas, 1)} gasUsed)`,
        32,
        fy,
      );
      fy += 20;
    }
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '400 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    `Run ID: ${benchmark.runId} · Diekspor langsung dari transaction receipt EVM lokal STC Lab`,
    32,
    height - 18,
  );

  triggerCanvasPngDownload(canvas, `stc-gas-benchmark-v1-v2-n${benchmark.replications}.png`);
}

function verdictPalette(verdict: TrustBoundaryVerdict): { text: string; bg: string } {
  switch (verdict) {
    case 'MITIGATED_ONCHAIN_EVM':
      return { text: '#047857', bg: '#ecfdf5' };
    case 'MITIGATED_OFFCHAIN_LAB':
      return { text: '#1d4ed8', bg: '#eff6ff' };
    case 'LIMITED_BOUNDARY_V1':
      return { text: '#b45309', bg: '#fffbeb' };
    case 'EXPLOIT_SUCCEEDED_V1':
      return { text: '#b91c1c', bg: '#fef2f2' };
    case 'PASSED_TRUST_BOUNDARY_ORACLE':
      return { text: '#92400e', bg: '#fef3c7' };
  }
}

export function downloadTrustBoundaryPng(attacks: AttackSuiteResponse): void {
  const width = 1440;
  const headerHeight = 136;

  // Measure row heights first with a scratch canvas
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) return;

  const colW = {
    vector: 300,
    target: 210,
    v1Status: 310,
    v1Gas: 110,
    v2Status: 320,
    v2Gas: 110,
  };

  interface MeasuredRow {
    titleLines: string[];
    targetLines: string[];
    v1Lines: string[];
    v2Lines: string[];
    height: number;
  }

  const measuredRows: MeasuredRow[] = attacks.results.map((res) => {
    scratch.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    const titleLines = wrapText(scratch, res.title, colW.vector - 20);
    scratch.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const targetLines = wrapText(scratch, res.targetContract, colW.target - 16);
    scratch.font = '600 12px ui-sans-serif, system-ui, sans-serif';
    const v1Lines = wrapText(scratch, res.v1.verdictLabel, colW.v1Status - 20);
    const v2Lines = wrapText(scratch, res.v2.verdictLabel, colW.v2Status - 20);

    const maxLines = Math.max(
      titleLines.length + 1,
      targetLines.length + 1,
      v1Lines.length + 1,
      v2Lines.length + 1,
    );
    return {
      titleLines,
      targetLines,
      v1Lines,
      v2Lines,
      height: Math.max(58, maxLines * 18 + 20),
    };
  });

  const tableHeaderH = 38;
  const totalRowsH = measuredRows.reduce((acc, r) => acc + r.height, 0);
  const footerH = 74;
  const height = headerHeight + tableHeaderH + totalRowsH + footerH;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  // Header
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(1, 1, width - 2, 110);
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(0, 111);
  ctx.lineTo(width, 111);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('STC LAB · MATRIKS PENGUJIAN TRUST BOUNDARY EVM (8 SKENARIO)', 32, 30);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    'Verifikasi Pertahanan Berlapis V1 Baseline vs V2 Hardened',
    32,
    58,
  );

  ctx.fillStyle = '#475569';
  ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  const optLabel = attacks.settings.optimizerEnabled
    ? `enabled (${attacks.settings.optimizerRuns} runs)`
    : 'disabled';
  ctx.fillText(
    `solc v${attacks.solcVersion}  |  Hardfork: ${attacks.settings.evmHardfork}  |  Optimizer: ${optLabel}  |  ${attacks.results.length} Vektor Ancaman Teruji`,
    32,
    86,
  );

  // Table header
  const tableX = 32;
  const tableW = width - 64;
  let y = headerHeight;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(tableX, y, tableW, tableHeaderH);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(tableX, y, tableW, tableHeaderH);

  const xVector = tableX;
  const xTarget = xVector + colW.vector;
  const xV1Status = xTarget + colW.target;
  const xV1Gas = xV1Status + colW.v1Status;
  const xV2Status = xV1Gas + colW.v1Gas;
  const xV2Gas = xV2Status + colW.v2Status;

  ctx.fillStyle = '#334155';
  ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('VEKTOR SERANGAN', xVector + 12, y + 23);
  ctx.fillText('KONTRAK TARGET', xTarget + 10, y + 23);
  ctx.fillText('HASIL MODE V1 BASELINE', xV1Status + 10, y + 23);
  ctx.fillText('GAS V1', xV1Gas + 12, y + 23);
  ctx.fillText('HASIL MODE V2 HARDENED', xV2Status + 10, y + 23);
  ctx.fillText('GAS V2', xV2Gas + 12, y + 23);

  y += tableHeaderH;

  for (let i = 0; i < attacks.results.length; i++) {
    const res = attacks.results[i];
    const m = measuredRows[i];

    ctx.fillStyle = i % 2 === 1 ? '#f8fafc' : '#ffffff';
    ctx.fillRect(tableX, y, tableW, m.height);

    // Highlight status cells subtly
    const v1Pal = verdictPalette(res.v1.verdict);
    const v2Pal = verdictPalette(res.v2.verdict);
    ctx.fillStyle = v1Pal.bg;
    ctx.fillRect(xV1Status + 1, y + 1, colW.v1Status - 2, m.height - 2);
    ctx.fillStyle = v2Pal.bg;
    ctx.fillRect(xV2Status + 1, y + 1, colW.v2Status - 2, m.height - 2);

    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(tableX, y, tableW, m.height);

    // Vector title + ref
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    m.titleLines.forEach((line, idx) => {
      ctx.fillText(line, xVector + 12, y + 21 + idx * 17);
    });
    ctx.fillStyle = '#64748b';
    ctx.font = '400 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(res.dissertationRef, xVector + 12, y + 21 + m.titleLines.length * 17);

    // Target contract
    ctx.fillStyle = '#1e293b';
    ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    m.targetLines.forEach((line, idx) => {
      ctx.fillText(line, xTarget + 10, y + 21 + idx * 16);
    });
    ctx.fillStyle = res.v1.contractOrigin === 'rekonstruksi' ? '#b45309' : '#047857';
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `V1: ${res.v1.contractOrigin === 'rekonstruksi' ? 'REKONSTRUKSI' : 'ASLI'}`,
      xTarget + 10,
      y + 21 + m.targetLines.length * 16,
    );

    // V1 Result
    ctx.fillStyle = v1Pal.text;
    ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
    m.v1Lines.forEach((line, idx) => {
      ctx.fillText(line, xV1Status + 10, y + 21 + idx * 17);
    });
    ctx.fillStyle = '#475569';
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `Dana keluar: ${formatWeiToEth(res.v1.fundsDrainedWei)}`,
      xV1Status + 10,
      y + 21 + m.v1Lines.length * 17,
    );

    // V1 Gas
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      res.v1.gasUsed !== null ? formatInt(res.v1.gasUsed) : '—',
      xV1Gas + 12,
      y + 24,
    );

    // V2 Result
    ctx.fillStyle = v2Pal.text;
    ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
    m.v2Lines.forEach((line, idx) => {
      ctx.fillText(line, xV2Status + 10, y + 21 + idx * 17);
    });
    ctx.fillStyle = '#475569';
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `Dana keluar: ${formatWeiToEth(res.v2.fundsDrainedWei)}`,
      xV2Status + 10,
      y + 21 + m.v2Lines.length * 17,
    );

    // V2 Gas
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      res.v2.gasUsed !== null ? formatInt(res.v2.gasUsed) : '—',
      xV2Gas + 12,
      y + 24,
    );

    y += m.height;
  }

  // Footer notice
  ctx.fillStyle = '#92400e';
  ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    'Catatan Batas Komponen: Verifier off-chain adalah implementasi lab eksperimental (bukan komponen kode sumber STC Ultimate).',
    32,
    y + 28,
  );
  ctx.fillStyle = '#64748b';
  ctx.font = '400 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    'Diekspor langsung dari hasil eksekusi EVM lokal STC Lab (@ethereumjs/vm + solc).',
    32,
    y + 48,
  );

  triggerCanvasPngDownload(canvas, 'stc-trust-boundary-v1-v2.png');
}

export function downloadAnvilLoadtestPng(
  rows: AnvilOriginalLoadEntry[],
  summary: {
    totalSubmitted: number;
    totalConfirmed: number;
    reservationMaxTps: number;
    traceabilityMaxTps: number;
    slotSeconds: number;
    blockGasLimit: number;
  },
): void {
  const width = 1360;
  const height = 650;
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  // White publication background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  // Header band
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(1, 1, width - 2, 92);
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(0, 93);
  ctx.lineTo(width, 93);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('STC LAB · UJI BEBAN KODE KONTRAK ASLI ANVIL (TABEL 4.4 / GAMBAR 4.11)', 32, 28);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 21px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Latensi Konfirmasi dan Throughput pada Uji Beban Kode Kontrak Asli', 32, 56);

  ctx.fillStyle = '#475569';
  ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `Node Anvil Lokal (Slot ${summary.slotSeconds}s · Block Gas Limit ${formatInt(summary.blockGasLimit)})  |  ${formatInt(summary.totalConfirmed)} / ${formatInt(summary.totalSubmitted)} tx terkonfirmasi  |  Batas ±${formatDecimal(summary.reservationMaxTps, 1)} & ±${formatDecimal(summary.traceabilityMaxTps, 1)} tx/s`,
    32,
    78,
  );

  const rates = [2, 5, 10, 20, 40];
  const seriesMeta: Array<{
    workload: AnvilOriginalLoadEntry['workload'];
    label: string;
    solid: string;
    p95: string;
    marker: 'circle' | 'square' | 'triangle';
  }> = [
    {
      workload: 'Reservation (SmartReservation.sol)',
      label: 'makeReservation()',
      solid: '#1d4ed8',
      p95: '#60a5fa',
      marker: 'circle',
    },
    {
      workload: 'Traceability (TraceabilityTransaction.sol)',
      label: 'recordTransaction()',
      solid: '#ea580c',
      p95: '#fdba74',
      marker: 'square',
    },
    {
      workload: 'Escrow (TourPackageEscrow.sol)',
      label: 'completeActivity()',
      solid: '#16a34a',
      p95: '#86efac',
      marker: 'triangle',
    },
  ];

  const drawMarker = (
    marker: 'circle' | 'square' | 'triangle',
    cx: number,
    cy: number,
    color: string,
    size = 4.5,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (marker === 'circle') {
      ctx.arc(cx, cy, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (marker === 'square') {
      ctx.fillRect(cx - size + 0.5, cy - size + 0.5, size * 2 - 1, size * 2 - 1);
    } else {
      const h = size * 1.15;
      ctx.moveTo(cx, cy - h);
      ctx.lineTo(cx - size, cy + h * 0.85);
      ctx.lineTo(cx + size, cy + h * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Two panel areas
  const panelW = 580;
  const panelH = 420;
  const topY = 140;
  const leftX = 76;
  const rightX = 735;

  const drawPlotFrame = (ox: number, oy: number, pw: number, ph: number, title: string) => {
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 15px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, ox + pw / 2, oy - 14);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(ox, oy, pw, ph);
  };

  // --- Panel (a): Latensi konfirmasi ---
  drawPlotFrame(leftX, topY, panelW, panelH, '(a) Latensi konfirmasi');
  const xPosA = (r: number) => leftX + (r / 42) * panelW;
  const yPosA = (sec: number) => topY + panelH - (sec / 160) * panelH;

  for (const t of [0, 20, 40, 60, 80, 100, 120, 140]) {
    const yy = yPosA(t);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX, yy);
    ctx.lineTo(leftX + panelW, yy);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(t), leftX - 8, yy + 4);
  }
  for (const r of rates) {
    const xx = xPosA(r);
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(xx, topY);
    ctx.lineTo(xx, topY + panelH);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(r), xx, topY + panelH + 18);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Laju beban (transaksi/detik)', leftX + panelW / 2, topY + panelH + 40);

  ctx.save();
  ctx.translate(24, topY + panelH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Latensi konfirmasi (detik)', 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';

  for (const s of seriesMeta) {
    const pts = rates
      .map((r) => rows.find((item) => item.workload === s.workload && item.rateTps === r))
      .filter((item): item is AnvilOriginalLoadEntry => Boolean(item));

    // p95 dashed
    ctx.save();
    ctx.strokeStyle = s.p95;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const xx = xPosA(p.rateTps);
      const yy = yPosA(p.p95LatencySec);
      if (idx === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
    ctx.restore();
    pts.forEach((p) => drawMarker(s.marker, xPosA(p.rateTps), yPosA(p.p95LatencySec), s.p95, 3.8));

    // mean solid
    ctx.strokeStyle = s.solid;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const xx = xPosA(p.rateTps);
      const yy = yPosA(p.meanLatencySec);
      if (idx === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
    pts.forEach((p) => drawMarker(s.marker, xPosA(p.rateTps), yPosA(p.meanLatencySec), s.solid, 4.5));
  }

  // Legend Panel (a)
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(leftX + 12, topY + 12, 198, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX + 12, topY + 12, 198, 128);
  seriesMeta.forEach((s, idx) => {
    const ry = topY + 28 + idx * 38;
    ctx.strokeStyle = s.solid;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(leftX + 20, ry);
    ctx.lineTo(leftX + 42, ry);
    ctx.stroke();
    drawMarker(s.marker, leftX + 31, ry, s.solid, 3.6);
    ctx.fillStyle = '#0f172a';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${s.label} rerata`, leftX + 48, ry + 4);

    ctx.save();
    ctx.strokeStyle = s.p95;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(leftX + 20, ry + 17);
    ctx.lineTo(leftX + 42, ry + 17);
    ctx.stroke();
    ctx.restore();
    drawMarker(s.marker, leftX + 31, ry + 17, s.p95, 3.3);
    ctx.fillStyle = '#475569';
    ctx.fillText(`${s.label} p95`, leftX + 48, ry + 21);
  });

  // --- Panel (b): Throughput ---
  drawPlotFrame(rightX, topY, panelW, panelH, '(b) Throughput');
  const xPosB = (r: number) => rightX + (r / 42) * panelW;
  const yPosB = (tps: number) => topY + panelH - (tps / 42) * panelH;

  for (const t of [0, 5, 10, 15, 20, 25, 30, 35, 40]) {
    const yy = yPosB(t);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rightX, yy);
    ctx.lineTo(rightX + panelW, yy);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(t), rightX - 8, yy + 4);
  }
  for (const r of rates) {
    const xx = xPosB(r);
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(xx, topY);
    ctx.lineTo(xx, topY + panelH);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(r), xx, topY + panelH + 18);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Laju beban (transaksi/detik)', rightX + panelW / 2, topY + panelH + 40);

  ctx.save();
  ctx.translate(rightX - 44, topY + panelH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Throughput tercapai (transaksi/detik)', 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';

  // Diagonal y = x
  ctx.save();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(xPosB(0.5), yPosB(0.5));
  ctx.lineTo(xPosB(40), yPosB(40));
  ctx.stroke();
  ctx.restore();

  // Horizontal saturation limits
  ctx.save();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(rightX, yPosB(13.33));
  ctx.lineTo(rightX + panelW, yPosB(13.33));
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('batas ±13,3 tx/s (±180 rb gas/tx)', rightX + panelW - 10, yPosB(13.33) - 6);

  ctx.save();
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(rightX, yPosB(9.7));
  ctx.lineTo(rightX + panelW, yPosB(9.7));
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ea580c';
  ctx.fillText('batas ±9,7 tx/s (±257 rb gas/tx)', rightX + panelW - 10, yPosB(9.7) + 14);
  ctx.textAlign = 'left';

  for (const s of seriesMeta) {
    const pts = rates
      .map((r) => rows.find((item) => item.workload === s.workload && item.rateTps === r))
      .filter((item): item is AnvilOriginalLoadEntry => Boolean(item));

    ctx.strokeStyle = s.solid;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const xx = xPosB(p.rateTps);
      const yy = yPosB(p.achievedTps);
      if (idx === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
    pts.forEach((p) => drawMarker(s.marker, xPosB(p.rateTps), yPosB(p.achievedTps), s.solid, 4.5));
  }

  // Legend Panel (b)
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(rightX + 12, topY + 12, 186, 86);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX + 12, topY + 12, 186, 86);
  seriesMeta.forEach((s, idx) => {
    const ry = topY + 28 + idx * 18;
    ctx.strokeStyle = s.solid;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rightX + 20, ry);
    ctx.lineTo(rightX + 42, ry);
    ctx.stroke();
    drawMarker(s.marker, rightX + 31, ry, s.solid, 3.6);
    ctx.fillStyle = '#0f172a';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(s.label, rightX + 48, ry + 4);
  });
  ctx.save();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2.5, 3]);
  ctx.beginPath();
  ctx.moveTo(rightX + 20, topY + 82);
  ctx.lineTo(rightX + 42, topY + 82);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#475569';
  ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('throughput = beban', rightX + 48, topY + 86);

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '400 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    'Sumber: Hasil uji beban kode kontrak asli (loadtest_results_kontrak_asli.json) pada node Ethereum lokal Anvil · STC Lab',
    32,
    height - 20,
  );

  triggerCanvasPngDownload(canvas, 'stc-anvil-uji-beban-gambar-4-11.png');
}
