import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ANVIL_LOADTEST_SUMMARY,
  ANVIL_ORIGINAL_LOADTEST_BASELINE,
  type AnvilOriginalLoadEntry,
} from '../data/dissertationBaselines';
import { downloadAnvilLoadtestPng } from '../utils/exportGraphics';
import { formatDecimal, formatInt } from '../utils/formatters';

const RATES = [2, 5, 10, 20, 40] as const;

type WorkloadKey = AnvilOriginalLoadEntry['workload'];

const SERIES_META: Array<{
  workload: WorkloadKey;
  fnLabel: string;
  shortLabel: string;
  solidColor: string;
  p95Color: string;
  marker: 'circle' | 'square' | 'triangle';
}> = [
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnLabel: 'makeReservation()',
    shortLabel: 'Reservasi',
    solidColor: '#1d4ed8',
    p95Color: '#60a5fa',
    marker: 'circle',
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnLabel: 'recordTransaction()',
    shortLabel: 'Keterlacakan',
    solidColor: '#ea580c',
    p95Color: '#fdba74',
    marker: 'square',
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnLabel: 'completeActivity()',
    shortLabel: 'Escrow',
    solidColor: '#16a34a',
    p95Color: '#86efac',
    marker: 'triangle',
  },
];

function renderMarker(
  marker: 'circle' | 'square' | 'triangle',
  cx: number,
  cy: number,
  color: string,
  size = 4,
) {
  if (marker === 'circle') {
    return <circle cx={cx} cy={cy} r={size} fill={color} />;
  }
  if (marker === 'square') {
    return (
      <rect
        x={cx - size + 0.5}
        y={cy - size + 0.5}
        width={size * 2 - 1}
        height={size * 2 - 1}
        fill={color}
      />
    );
  }
  const h = size * 1.15;
  const pts = `${cx},${cy - h} ${cx - size},${cy + h * 0.85} ${cx + size},${cy + h * 0.85}`;
  return <polygon points={pts} fill={color} />;
}

export const AnvilLoadtestChart: React.FC = () => {
  const [selectedRate, setSelectedRate] = useState<number>(40);
  const [showP95, setShowP95] = useState<boolean>(true);
  const [focusedWorkload, setFocusedWorkload] = useState<WorkloadKey | 'all'>('all');

  const groupedSeries = useMemo(() => {
    return SERIES_META.map((meta) => ({
      ...meta,
      points: RATES.map((rate) =>
        ANVIL_ORIGINAL_LOADTEST_BASELINE.find(
          (row) => row.workload === meta.workload && row.rateTps === rate,
        ),
      ).filter((row): row is AnvilOriginalLoadEntry => Boolean(row)),
    }));
  }, []);

  const selectedRows = useMemo(
    () => ANVIL_ORIGINAL_LOADTEST_BASELINE.filter((r) => r.rateTps === selectedRate),
    [selectedRate],
  );

  // SVG chart coordinate system matching Gambar 4.11 (linear X from 0..42, ticks at 2,5,10,20,40)
  const w = 520;
  const h = 320;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xScale = (rate: number) => padL + (rate / 42) * plotW;
  const yLatency = (sec: number) => padT + plotH - (sec / 160) * plotH;
  const yTps = (tps: number) => padT + plotH - (tps / 42) * plotH;

  const latTicks = [0, 20, 40, 60, 80, 100, 120, 140];
  const tpsTicks = [0, 5, 10, 15, 20, 25, 30, 35, 40];

  return (
    <div className="p-5 space-y-4 border-b border-slate-200 bg-white">
      {/* Top KPI + Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="border border-blue-200 bg-blue-50 px-3 py-1.5">
            <span className="font-mono text-xs font-bold text-blue-900 tabular-nums">
              {formatInt(ANVIL_LOADTEST_SUMMARY.totalConfirmed)} /{' '}
              {formatInt(ANVIL_LOADTEST_SUMMARY.totalSubmitted)}
            </span>{' '}
            <span className="text-xs text-blue-800">transaksi terkonfirmasi</span>
          </div>
          <div className="border border-teal-200 bg-teal-50 px-3 py-1.5">
            <span className="font-mono text-xs font-bold text-teal-900 tabular-nums">
              13,3 dan 9,7 tx/s
            </span>{' '}
            <span className="text-xs text-teal-800">batas TPS reservasi &amp; keterlacakan</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={focusedWorkload}
            onChange={(e) => setFocusedWorkload(e.target.value as WorkloadKey | 'all')}
            aria-label="Filter fungsi kontrak"
            className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="all">Semua Fungsi Kontrak (3)</option>
            {SERIES_META.map((m) => (
              <option key={m.workload} value={m.workload}>
                Fokus: {m.fnLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowP95((v) => !v)}
            className={`border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
              showP95
                ? 'border-blue-300 bg-blue-50 text-blue-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showP95 ? 'P95: Ditampilkan' : 'P95: Disembunyikan'}
          </button>

          <button
            type="button"
            onClick={() =>
              downloadAnvilLoadtestPng(ANVIL_ORIGINAL_LOADTEST_BASELINE, ANVIL_LOADTEST_SUMMARY)
            }
            className="inline-flex items-center gap-1.5 bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh PNG (Gambar 4.11)
          </button>
        </div>
      </div>

      {/* Dual-Panel Chart matching Gambar 4.11 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Panel (a): Latensi Konfirmasi */}
        <div className="border border-slate-200 bg-white p-3">
          <div className="text-center text-xs font-semibold text-slate-900 mb-1">
            (a) Latensi konfirmasi
          </div>
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Grafik latensi konfirmasi uji beban kode kontrak asli"
          >
            {/* Horizontal grid & Y labels */}
            {latTicks.map((tick) => {
              const y = yLatency(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                  <text
                    x={padL - 7}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-600 text-[10px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical grid & clickable rate markers */}
            {RATES.map((rate) => {
              const x = xScale(rate);
              const isSelected = rate === selectedRate;
              return (
                <g key={rate} className="cursor-pointer" onClick={() => setSelectedRate(rate)}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={h - padB}
                    stroke={isSelected ? '#1d4ed8' : '#e2e8f0'}
                    strokeWidth={isSelected ? 1.5 : 1}
                    strokeDasharray={isSelected ? '3 3' : undefined}
                  />
                  <line x1={x} y1={h - padB} x2={x} y2={h - padB + 4} stroke="#334155" strokeWidth={1} />
                  <text
                    x={x}
                    y={h - padB + 16}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      isSelected ? 'fill-blue-700 font-bold' : 'fill-slate-700'
                    }`}
                  >
                    {rate}
                  </text>
                </g>
              );
            })}

            {/* Frame */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              fill="none"
              stroke="#334155"
              strokeWidth={1}
            />

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-medium"
            >
              Laju beban (transaksi/detik)
            </text>
            <text
              x={14}
              y={padT + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${padT + plotH / 2})`}
              className="fill-slate-800 text-[11px] font-medium"
            >
              Latensi konfirmasi (detik)
            </text>

            {/* Series Curves */}
            {groupedSeries.map((s) => {
              const dimmed = focusedWorkload !== 'all' && focusedWorkload !== s.workload;
              const meanPath = s.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.rateTps).toFixed(1)} ${yLatency(p.meanLatencySec).toFixed(1)}`)
                .join(' ');
              const p95Path = s.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.rateTps).toFixed(1)} ${yLatency(p.p95LatencySec).toFixed(1)}`)
                .join(' ');
              return (
                <g key={s.workload} opacity={dimmed ? 0.2 : 1}>
                  {showP95 && (
                    <path
                      d={p95Path}
                      fill="none"
                      stroke={s.p95Color}
                      strokeWidth={1.75}
                      strokeDasharray="5 3"
                    />
                  )}
                  <path d={meanPath} fill="none" stroke={s.solidColor} strokeWidth={2.25} />
                  {s.points.map((p) => {
                    const cx = xScale(p.rateTps);
                    const cyMean = yLatency(p.meanLatencySec);
                    const cyP95 = yLatency(p.p95LatencySec);
                    const activePt = p.rateTps === selectedRate;
                    return (
                      <g
                        key={p.rateTps}
                        className="cursor-pointer"
                        onClick={() => setSelectedRate(p.rateTps)}
                      >
                        {showP95 && renderMarker(s.marker, cx, cyP95, s.p95Color, activePt ? 4.5 : 3.2)}
                        {renderMarker(s.marker, cx, cyMean, s.solidColor, activePt ? 5 : 3.8)}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* In-chart Legend (top-left, matching Gambar 4.11) */}
            <g transform={`translate(${padL + 8}, ${padT + 8})`}>
              <rect
                x={0}
                y={0}
                width={158}
                height={showP95 ? 92 : 50}
                fill="#ffffff"
                fillOpacity={0.93}
                stroke="#cbd5e1"
                strokeWidth={0.8}
              />
              {SERIES_META.map((s, idx) => {
                const yRow = showP95 ? 12 + idx * 28 : 13 + idx * 14;
                return (
                  <g key={s.workload}>
                    <line x1={8} y1={yRow} x2={26} y2={yRow} stroke={s.solidColor} strokeWidth={2} />
                    {renderMarker(s.marker, 17, yRow, s.solidColor, 3)}
                    <text x={32} y={yRow + 3} className="fill-slate-800 text-[9px] font-mono">
                      {s.fnLabel} rerata
                    </text>
                    {showP95 && (
                      <>
                        <line
                          x1={8}
                          y1={yRow + 13}
                          x2={26}
                          y2={yRow + 13}
                          stroke={s.p95Color}
                          strokeWidth={1.6}
                          strokeDasharray="4 2"
                        />
                        {renderMarker(s.marker, 17, yRow + 13, s.p95Color, 2.8)}
                        <text x={32} y={yRow + 16} className="fill-slate-600 text-[9px] font-mono">
                          {s.fnLabel} p95
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Panel (b): Throughput */}
        <div className="border border-slate-200 bg-white p-3">
          <div className="text-center text-xs font-semibold text-slate-900 mb-1">
            (b) Throughput
          </div>
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Grafik throughput tercapai uji beban kode kontrak asli"
          >
            {/* Horizontal grid & Y labels */}
            {tpsTicks.map((tick) => {
              const y = yTps(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                  <text
                    x={padL - 7}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-600 text-[10px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical grid & clickable rate markers */}
            {RATES.map((rate) => {
              const x = xScale(rate);
              const isSelected = rate === selectedRate;
              return (
                <g key={rate} className="cursor-pointer" onClick={() => setSelectedRate(rate)}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={h - padB}
                    stroke={isSelected ? '#1d4ed8' : '#e2e8f0'}
                    strokeWidth={isSelected ? 1.5 : 1}
                    strokeDasharray={isSelected ? '3 3' : undefined}
                  />
                  <line x1={x} y1={h - padB} x2={x} y2={h - padB + 4} stroke="#334155" strokeWidth={1} />
                  <text
                    x={x}
                    y={h - padB + 16}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      isSelected ? 'fill-blue-700 font-bold' : 'fill-slate-700'
                    }`}
                  >
                    {rate}
                  </text>
                </g>
              );
            })}

            {/* Frame */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              fill="none"
              stroke="#334155"
              strokeWidth={1}
            />

            {/* Ideal throughput = beban diagonal line */}
            <line
              x1={xScale(0.5)}
              y1={yTps(0.5)}
              x2={xScale(40)}
              y2={yTps(40)}
              stroke="#64748b"
              strokeWidth={1.3}
              strokeDasharray="2 3"
            />

            {/* Saturation Threshold Lines */}
            <line
              x1={padL}
              y1={yTps(13.33)}
              x2={w - padR}
              y2={yTps(13.33)}
              stroke="#1d4ed8"
              strokeWidth={1.25}
              strokeDasharray="4 3"
            />
            <text
              x={w - padR - 6}
              y={yTps(13.33) - 5}
              textAnchor="end"
              className="fill-blue-700 text-[9px] font-sans font-semibold"
            >
              batas ±13,3 tx/s (±180 rb gas/tx)
            </text>

            <line
              x1={padL}
              y1={yTps(9.7)}
              x2={w - padR}
              y2={yTps(9.7)}
              stroke="#ea580c"
              strokeWidth={1.25}
              strokeDasharray="4 3"
            />
            <text
              x={w - padR - 6}
              y={yTps(9.7) + 12}
              textAnchor="end"
              className="fill-orange-600 text-[9px] font-sans font-semibold"
            >
              batas ±9,7 tx/s (±257 rb gas/tx)
            </text>

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-medium"
            >
              Laju beban (transaksi/detik)
            </text>
            <text
              x={14}
              y={padT + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${padT + plotH / 2})`}
              className="fill-slate-800 text-[11px] font-medium"
            >
              Throughput tercapai (transaksi/detik)
            </text>

            {/* Throughput Curves */}
            {groupedSeries.map((s) => {
              const dimmed = focusedWorkload !== 'all' && focusedWorkload !== s.workload;
              const tpsPath = s.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.rateTps).toFixed(1)} ${yTps(p.achievedTps).toFixed(1)}`)
                .join(' ');
              return (
                <g key={s.workload} opacity={dimmed ? 0.2 : 1}>
                  <path d={tpsPath} fill="none" stroke={s.solidColor} strokeWidth={2.25} />
                  {s.points.map((p) => {
                    const cx = xScale(p.rateTps);
                    const cy = yTps(p.achievedTps);
                    const activePt = p.rateTps === selectedRate;
                    return (
                      <g
                        key={p.rateTps}
                        className="cursor-pointer"
                        onClick={() => setSelectedRate(p.rateTps)}
                      >
                        {renderMarker(s.marker, cx, cy, s.solidColor, activePt ? 5 : 3.8)}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* In-chart Legend (top-left, matching Gambar 4.11) */}
            <g transform={`translate(${padL + 8}, ${padT + 8})`}>
              <rect
                x={0}
                y={0}
                width={154}
                height={66}
                fill="#ffffff"
                fillOpacity={0.93}
                stroke="#cbd5e1"
                strokeWidth={0.8}
              />
              {SERIES_META.map((s, idx) => {
                const yRow = 13 + idx * 14;
                return (
                  <g key={s.workload}>
                    <line x1={8} y1={yRow} x2={26} y2={yRow} stroke={s.solidColor} strokeWidth={2} />
                    {renderMarker(s.marker, 17, yRow, s.solidColor, 3)}
                    <text x={32} y={yRow + 3} className="fill-slate-800 text-[9px] font-mono">
                      {s.fnLabel}
                    </text>
                  </g>
                );
              })}
              <line
                x1={8}
                y1={55}
                x2={26}
                y2={55}
                stroke="#64748b"
                strokeWidth={1.4}
                strokeDasharray="2 2.5"
              />
              <text x={32} y={58} className="fill-slate-600 text-[9px] font-mono">
                throughput = beban
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Interactive Rate Inspector + Formula Provenance Box (For Defense Q&A) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 border border-slate-200 bg-slate-50 p-3.5 text-xs">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">
              Inspeksi Titik Uji pada Laju{' '}
              <span className="font-mono text-blue-700">{selectedRate} tx/s</span> (Klik titik atau
              garis pada grafik):
            </span>
            <div className="flex items-center gap-1">
              {RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSelectedRate(rate)}
                  className={`px-2 py-0.5 font-mono text-[11px] border cursor-pointer ${
                    rate === selectedRate
                      ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {rate}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {selectedRows.map((r) => (
              <div key={r.workload} className="border border-slate-200 bg-white p-2.5">
                <div className="font-mono text-[11px] font-semibold text-slate-900">
                  {r.fnSignature}
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-700 tabular-nums space-y-0.5">
                  <div>
                    TPS: <strong className="text-slate-900">{formatDecimal(r.achievedTps, 2)}</strong>{' '}
                    ({r.successPct.toFixed(1)}%)
                  </div>
                  <div>
                    Latensi: <strong>{formatDecimal(r.meanLatencySec, 1)}s</strong> · p95{' '}
                    <strong>{formatDecimal(r.p95LatencySec, 1)}s</strong>
                  </div>
                  <div>
                    Gas: {formatInt(r.meanGas)} · Blok {r.maxBlockUtilPct.toFixed(1)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 border border-slate-200 bg-white p-3 space-y-1.5 text-slate-700 leading-relaxed">
          <div className="font-semibold text-slate-900">
            Asal Data &amp; Rumus Batas Kapasitas (Jawaban Sidang)
          </div>
          <p className="text-[11px]">
            Seluruh titik berasal dari <strong>15 kombinasi uji beban node Anvil lokal</strong> (slot{' '}
            <span className="font-mono">12s</span>, batas gas blok{' '}
            <span className="font-mono">30.000.000</span>, total{' '}
            <span className="font-mono">11.088</span> tx, <span className="font-mono">10.792</span>{' '}
            sukses, <span className="font-mono">296</span> <em>timeout</em> pada{' '}
            <span className="font-mono">recordTransaction()</span> 40 tx/s).
          </p>
          <p className="text-[11px] font-mono bg-slate-50 border border-slate-200 px-2 py-1 text-slate-800">
            Kapasitas = 30.000.000 / (gasUsed × 12s):
            <br />• makeReservation (~180 rb): ≈ 13,3–13,9 tx/s
            <br />• recordTransaction (~257 rb): ≈ 9,7 tx/s
            <br />• completeActivity (~61,9 rb): ≈ 40,4 tx/s
          </p>
        </div>
      </div>
    </div>
  );
};
