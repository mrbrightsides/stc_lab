import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Play, RotateCw, Shuffle } from 'lucide-react';
import { formatDecimal, formatInt } from '../utils/formatters';
import type {
  BenchmarkResponse,
  BlockPackingConfig,
  BlockPackingResponse,
} from '../types/lab';

interface BlockPackingViewProps {
  benchmark: BenchmarkResponse | null;
  blockPacking: BlockPackingResponse | null;
  isRunningPacking: boolean;
  packingError: string | null;
  onRunPackingSimulation: (config: BlockPackingConfig) => void;
  onOpenAnvilChart?: () => void;
}

const SERIES_COLORS = ['#D97706', '#1D4ED8', '#059669', '#7C3AED', '#DC2626', '#0F766E'];

export const BlockPackingView: React.FC<BlockPackingViewProps> = ({
  benchmark,
  blockPacking,
  isRunningPacking,
  packingError,
  onRunPackingSimulation,
  onOpenAnvilChart,
}) => {
  const hasBenchmark = Boolean(benchmark && benchmark.rows.length > 0);

  const [slotSeconds, setSlotSeconds] = useState<number>(blockPacking?.slotSeconds ?? 12);
  const [blockGasLimit, setBlockGasLimit] = useState<number>(
    blockPacking?.blockGasLimit ?? 30_000_000,
  );
  const [durationSeconds, setDurationSeconds] = useState<number>(
    blockPacking?.durationSeconds ?? 48,
  );
  const [seed, setSeed] = useState<number>(blockPacking?.seed ?? 20261219);

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('v1_traceability');
  const [selectedRateTps, setSelectedRateTps] = useState<number>(40);
  const [visibleSlotCount, setVisibleSlotCount] = useState<number>(999);
  const [isAnimatingSlots, setIsAnimatingSlots] = useState<boolean>(false);
  const [runPulseMessage, setRunPulseMessage] = useState<string | null>(null);
  const [fixedYAxis, setFixedYAxis] = useState<boolean>(true);

  const activeSeries = useMemo(() => {
    if (!blockPacking || blockPacking.series.length === 0) return null;
    return (
      blockPacking.series.find((s) => s.id === selectedSeriesId) ??
      blockPacking.series.find((s) => s.id === 'v1_smart_reservation') ??
      blockPacking.series[0]
    );
  }, [blockPacking, selectedSeriesId]);

  const activePoint = useMemo(() => {
    if (!activeSeries) return null;
    return (
      activeSeries.points.find((p) => p.arrivalRateTps === selectedRateTps) ??
      activeSeries.points[activeSeries.points.length - 1] ??
      null
    );
  }, [activeSeries, selectedRateTps]);

  const totalSnapshots = activePoint?.slotSnapshots?.length ?? 0;

  // Replay slot-by-slot animation automatically whenever a new simulation finishes
  useEffect(() => {
    if (!blockPacking?.executedAt || totalSnapshots === 0) return;
    setVisibleSlotCount(1);
    setIsAnimatingSlots(true);
  }, [blockPacking?.executedAt, blockPacking?.runSeq, totalSnapshots]);

  // Also allow manual replay when user switches contract or rate
  const triggerSlotReplay = () => {
    if (totalSnapshots === 0) return;
    setVisibleSlotCount(1);
    setIsAnimatingSlots(true);
  };

  useEffect(() => {
    if (!isAnimatingSlots || totalSnapshots === 0) return;
    const timer = window.setInterval(() => {
      setVisibleSlotCount((prev) => {
        if (prev >= totalSnapshots) {
          setIsAnimatingSlots(false);
          return totalSnapshots;
        }
        return prev + 1;
      });
    }, 110);
    return () => window.clearInterval(timer);
  }, [isAnimatingSlots, totalSnapshots]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeConfig: BlockPackingConfig = {
      slotSeconds: Math.max(1, Math.min(30, Math.round(slotSeconds || 12))),
      blockGasLimit: Math.max(1_000_000, Math.min(120_000_000, Math.round(blockGasLimit || 30_000_000))),
      durationSeconds: Math.max(12, Math.min(120, Math.round(durationSeconds || 48))),
      seed: Math.max(1, Math.round(seed || 20261219)),
    };
    setSlotSeconds(safeConfig.slotSeconds);
    setBlockGasLimit(safeConfig.blockGasLimit);
    setDurationSeconds(safeConfig.durationSeconds);
    setSeed(safeConfig.seed);
    setRunPulseMessage(
      `Simulasi dijalankan (Slot ${safeConfig.slotSeconds}s · Gas Limit ${formatInt(safeConfig.blockGasLimit)} · Seed ${safeConfig.seed})`,
    );
    onRunPackingSimulation(safeConfig);
  };

  const applyPreset = (preset: 'l1' | 'l2') => {
    const nextCfg: BlockPackingConfig =
      preset === 'l1'
        ? { slotSeconds: 12, blockGasLimit: 30_000_000, durationSeconds: 48, seed: 20261219 }
        : { slotSeconds: 2, blockGasLimit: 30_000_000, durationSeconds: 48, seed: 20261219 };
    setSlotSeconds(nextCfg.slotSeconds);
    setBlockGasLimit(nextCfg.blockGasLimit);
    setDurationSeconds(nextCfg.durationSeconds);
    setSeed(nextCfg.seed);
    if (hasBenchmark) {
      setRunPulseMessage(
        preset === 'l1'
          ? 'Preset Ethereum L1 (12s · 30M gas) dijalankan'
          : 'Preset Rollup L2 (2s · 30M gas) dijalankan',
      );
      onRunPackingSimulation(nextCfg);
    }
  };

  // SVG chart bounds for Arrival Rate (2..40) vs Mean Queue Delay (seconds)
  const chartW = 720;
  const chartH = 260;
  const padL = 54;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const rates = [2, 5, 10, 20, 40];

  const rawMaxDelay = blockPacking
    ? Math.max(12, ...blockPacking.series.flatMap((s) => s.points.map((p) => p.meanQueueDelaySec)))
    : 50;
  const maxDelay = fixedYAxis ? Math.max(100, Math.ceil(rawMaxDelay / 25) * 25) : rawMaxDelay;

  const xPos = (rateIdx: number) =>
    padL + (rateIdx / (rates.length - 1)) * (chartW - padL - padR);
  const yPos = (val: number) =>
    chartH - padB - (Math.min(val, maxDelay) / maxDelay) * (chartH - padT - padB);

  const executedTimeLabel = blockPacking?.executedAt
    ? new Date(blockPacking.executedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Modul 04 · Pemodelan Kapasitas Slot Berbasis Gas Terukur
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Simulasi Pengemasan Blok Berbasis Gas Terukur
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Menghitung batas kapasitas pengemasan blok dan antrean per slot berdasarkan nilai rerata{' '}
            <span className="font-mono">gasUsed</span> receipt nyata hasil Gas Lab. Ubah parameter
            slot, batas gas blok, atau seed kedatangan Poisson untuk mengamati efek saturasi secara
            langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('l1')}
            disabled={!hasBenchmark || isRunningPacking}
            className="border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Preset L1 (12s · 30M)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('l2')}
            disabled={!hasBenchmark || isRunningPacking}
            className="border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Simulasi L2 (2s · 30M)
          </button>
        </div>
      </div>

      {/* Parameter Control Bar */}
      <form onSubmit={handleSubmit} className="border border-slate-200 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Waktu Slot (detik)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={slotSeconds}
              onChange={(e) => setSlotSeconds(Number(e.target.value))}
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Block Gas Limit
            </label>
            <input
              type="number"
              min={1000000}
              max={120000000}
              step={1000000}
              value={blockGasLimit}
              onChange={(e) => setBlockGasLimit(Number(e.target.value))}
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Durasi Model (detik)
            </label>
            <input
              type="number"
              min={12}
              max={120}
              step={12}
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Seed Kedatangan Poisson
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
              />
              <button
                type="button"
                title="Gunakan seed acak baru"
                onClick={() => setSeed(Math.floor(10000000 + Math.random() * 89999999))}
                className="border border-slate-300 bg-slate-50 p-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 flex items-end bg-slate-50">
            <button
              type="submit"
              disabled={!hasBenchmark || isRunningPacking}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              {isRunningPacking
                ? 'Menjalankan Simulasi...'
                : 'Jalankan Simulasi Pengemasan Blok'}
            </button>
          </div>
        </div>
      </form>

      {/* Mandatory Non-Empirical Methodology Warning */}
      <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
        <div>
          <span className="font-semibold">Penafian Metodologis (Bukan Uji Beban Empiris): </span>
          Modul ini menjalankan <strong>simulasi pengemasan blok deterministik-analitis</strong>{' '}
          memakai <span className="font-mono">gasUsed</span> terukur dari Gas Lab. Angka yang
          dihasilkan menggambarkan batas teoretis pengemasan blok dan proyeksi antrean slot—
          <strong>bukan klaim pengukuran throughput jaringan publik atau node Anvil</strong>.
        </div>
      </div>

      {!hasBenchmark && (
        <div className="flex items-center gap-3 border border-slate-200 bg-white px-5 py-6 text-sm text-slate-700">
          <Cpu className="h-5 w-5 text-blue-700 shrink-0" />
          <div>
            Belum ada hasil <span className="font-mono">gasUsed</span> terukur. Jalankan{' '}
            <strong>Gas Lab (minimal n=30 ulangan)</strong> terlebih dahulu agar
            simulasi pengemasan blok memakai data receipt EVM nyata.
          </div>
        </div>
      )}

      {packingError && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900">
          {packingError}
        </div>
      )}

      {blockPacking && (
        <div className="space-y-6">
          {/* Live Execution Status & Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-emerald-300 bg-emerald-50/70 px-4 py-2.5 text-xs font-mono text-slate-800 tabular-nums">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span className="font-semibold text-emerald-900">
                {runPulseMessage ?? 'Hasil Simulasi Aktif'}
              </span>
              <span className="text-slate-400">·</span>
              <span>
                Slot: {blockPacking.slotSeconds}s · Gas Limit:{' '}
                {formatInt(blockPacking.blockGasLimit)} · Durasi: {blockPacking.durationSeconds}s ·
                Seed: {blockPacking.seed}
              </span>
            </div>
            <div className="text-[11px] text-emerald-900">
              {blockPacking.runSeq ? `Run #${blockPacking.runSeq} · ` : ''}
              {executedTimeLabel ? `Selesai ${executedTimeLabel}` : ''} · solc v
              {blockPacking.solcVersion}
            </div>
          </div>

          {/* Interactive Slot-by-Slot Block Packing Replay */}
          {activeSeries && activePoint && activePoint.slotSnapshots && (
            <div className="border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Inspektor Pengemasan Blok per Slot (Animasi Antrean &amp; Utilisasi Gas)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Memperlihatkan pengisian setiap blok ({blockPacking.slotSeconds}s) dari waktu{' '}
                    <span className="font-mono">0s</span> hingga semua{' '}
                    <span className="font-mono">{activePoint.totalTxOffered}</span> transaksi selesai
                    dikemas (maks <span className="font-mono">{activePoint.txPerBlockCap}</span>{' '}
                    tx/blok).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activeSeries.id}
                    onChange={(e) => setSelectedSeriesId(e.target.value)}
                    aria-label="Pilih varian kontrak"
                    className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
                  >
                    {blockPacking.series.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({formatInt(s.measuredGasMean)} gas)
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedRateTps}
                    onChange={(e) => setSelectedRateTps(Number(e.target.value))}
                    aria-label="Pilih laju kedatangan"
                    className="border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
                  >
                    {rates.map((r) => (
                      <option key={r} value={r}>
                        {r} tx/s
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={triggerSlotReplay}
                    className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCw className={`h-3.5 w-3.5 ${isAnimatingSlots ? 'animate-spin text-blue-700' : ''}`} />
                    {isAnimatingSlots ? 'Memutar Slot...' : 'Putar Ulang Slot'}
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs font-mono text-slate-700 tabular-nums pb-2 border-b border-slate-100">
                  <span>
                    Total Tx: <strong className="text-slate-900">{activePoint.totalTxOffered}</strong>
                  </span>
                  <span>
                    Jumlah Blok Terpakai:{' '}
                    <strong className="text-slate-900">{activePoint.slotsSimulated} blok</strong> (
                    {activePoint.slotsSimulated * blockPacking.slotSeconds}s total rentang)
                  </span>
                  <span>
                    Batas Teoretis:{' '}
                    <strong className="text-blue-700">{activePoint.theoreticalMaxTps} tx/s</strong>
                  </span>
                  <span>
                    Tunda Rerata / P95:{' '}
                    <strong className="text-slate-900">
                      {activePoint.meanQueueDelaySec}s / {activePoint.p95QueueDelaySec}s
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {activePoint.slotSnapshots.slice(0, visibleSlotCount).map((snap) => {
                    const isSaturated = snap.utilizationPct >= 95;
                    const hasOverflow = snap.queueRemaining > 0;
                    return (
                      <div
                        key={snap.slotIndex}
                        className={`border p-3 text-xs transition-all duration-150 ${
                          hasOverflow
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                          <span className="font-semibold text-slate-900">
                            Slot #{snap.slotIndex} (t={snap.blockTimeSec}s)
                          </span>
                          <span
                            className={`font-semibold ${
                              isSaturated ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {snap.utilizationPct.toFixed(1)}% gas
                          </span>
                        </div>

                        <div className="mt-1.5 h-2 w-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              isSaturated ? 'bg-amber-600' : 'bg-blue-700'
                            }`}
                            style={{ width: `${Math.min(100, snap.utilizationPct)}%` }}
                          />
                        </div>

                        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-slate-600 tabular-nums">
                          <span>{snap.txPacked} tx masuk</span>
                          <span className={hasOverflow ? 'font-semibold text-red-700' : 'text-slate-500'}>
                            antrean sisa: {snap.queueRemaining}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Chart: Arrival Rate vs Mean Queue Delay */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Kurva Simulasi Tunda Antrean Pengemasan Blok vs Laju Kedatangan (2–40 tx/s)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Menyorot{' '}
                  <strong className="text-slate-800">{activeSeries?.label ?? '—'}</strong> pada laju{' '}
                  <span className="font-mono font-semibold text-blue-700">{selectedRateTps} tx/s</span>{' '}
                  (Slot {blockPacking.slotSeconds}s · Gas Limit{' '}
                  {Math.round(blockPacking.blockGasLimit / 1_000_000)}M). Klik garis atau legenda
                  untuk membandingkan.
                </p>
              </div>
              <div className="flex items-center gap-1 border border-slate-300 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFixedYAxis(true)}
                  className={`px-2.5 py-1 font-medium cursor-pointer ${
                    fixedYAxis ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Skala Tetap (0–{maxDelay.toFixed(0)}s)
                </button>
                <button
                  type="button"
                  onClick={() => setFixedYAxis(false)}
                  className={`px-2.5 py-1 font-medium cursor-pointer ${
                    !fixedYAxis ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Skala Otomatis
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full max-w-[720px] h-auto select-none"
                  role="img"
                  aria-label="Grafik simulasi tunda antrean pengemasan blok"
                >
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = padT + frac * (chartH - padT - padB);
                    const val = maxDelay * (1 - frac);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={chartW - padR}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px] font-mono"
                        >
                          {val.toFixed(0)}s
                        </text>
                      </g>
                    );
                  })}

                  {/* X Axis Ticks & Active Rate Marker */}
                  {rates.map((r, idx) => {
                    const isSelectedRate = r === selectedRateTps;
                    return (
                      <g
                        key={r}
                        className="cursor-pointer"
                        onClick={() => setSelectedRateTps(r)}
                      >
                        <line
                          x1={xPos(idx)}
                          y1={padT}
                          x2={xPos(idx)}
                          y2={chartH - padB}
                          stroke={isSelectedRate ? '#1D4ED8' : '#F1F5F9'}
                          strokeWidth={isSelectedRate ? 1.5 : 1}
                          strokeDasharray={isSelectedRate ? '4 3' : undefined}
                        />
                        <text
                          x={xPos(idx)}
                          y={chartH - 12}
                          textAnchor="middle"
                          className={`text-[11px] font-mono ${
                            isSelectedRate ? 'fill-blue-700 font-bold' : 'fill-slate-600'
                          }`}
                        >
                          {r} tx/s
                        </text>
                      </g>
                    );
                  })}

                  {/* Series Lines (Inactive first, Active on top) */}
                  {[...blockPacking.series]
                    .sort((a, b) =>
                      a.id === activeSeries?.id ? 1 : b.id === activeSeries?.id ? -1 : 0,
                    )
                    .map((s) => {
                      const sIdx = blockPacking.series.findIndex((orig) => orig.id === s.id);
                      const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
                      const isActive = s.id === activeSeries?.id;
                      const pathD = s.points
                        .map((p, pIdx) => {
                          const cmd = pIdx === 0 ? 'M' : 'L';
                          return `${cmd} ${xPos(pIdx).toFixed(1)} ${yPos(p.meanQueueDelaySec).toFixed(1)}`;
                        })
                        .join(' ');
                      return (
                        <g
                          key={s.id}
                          className="cursor-pointer"
                          opacity={isActive ? 1 : 0.38}
                          onClick={() => setSelectedSeriesId(s.id)}
                        >
                          <path
                            d={pathD}
                            fill="none"
                            stroke={color}
                            strokeWidth={isActive ? 3.25 : 1.75}
                          />
                          {s.points.map((p, pIdx) => {
                            const cx = xPos(pIdx);
                            const cy = yPos(p.meanQueueDelaySec);
                            const isActiveRatePt = isActive && p.arrivalRateTps === selectedRateTps;
                            return (
                              <g key={p.arrivalRateTps}>
                                {isActiveRatePt && (
                                  <circle
                                    cx={cx}
                                    cy={cy}
                                    r={8}
                                    fill={color}
                                    fillOpacity={0.18}
                                    stroke={color}
                                    strokeWidth={1.5}
                                  />
                                )}
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r={isActiveRatePt ? 4.5 : isActive ? 3.5 : 2.5}
                                  fill={color}
                                />
                                {isActive && (
                                  <text
                                    x={cx}
                                    y={Math.max(padT + 10, cy - 8)}
                                    textAnchor={pIdx === rates.length - 1 ? 'end' : 'middle'}
                                    className="fill-slate-800 text-[10px] font-mono font-semibold"
                                  >
                                    {p.meanQueueDelaySec}s
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}
                </svg>
              </div>

              {/* Legend & Theoretical Cap Summary */}
              <div className="lg:col-span-4 border border-slate-200 divide-y divide-slate-200 bg-slate-50">
                {blockPacking.series.map((s, sIdx) => {
                  const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
                  const p0 = s.points[0];
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedSeriesId(s.id)}
                      className={`px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                        activeSeries?.id === s.id ? 'bg-blue-50/70' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-semibold text-slate-900 truncate">{s.label}</span>
                      </div>
                      <div className="mt-1 pl-4 font-mono text-[11px] text-slate-600 tabular-nums">
                        {formatInt(s.measuredGasMean)} gas → maks {p0.txPerBlockCap} tx/blok ·{' '}
                        <span className="font-semibold text-slate-900">
                          {p0.theoreticalMaxTps} tx/s
                        </span>{' '}
                        teoretis
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed Packing Table */}
          <div className="border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Rincian Matriks Simulasi Pengemasan Blok (Perbandingan Laju 10 tx/s vs 20 tx/s vs 40 tx/s)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4">Varian Kontrak</th>
                    <th className="py-2.5 px-3 text-right">gasUsed Terukur</th>
                    <th className="py-2.5 px-3 text-right">Tx/Blok ({Math.round(blockPacking.blockGasLimit / 1_000_000)}M)</th>
                    <th className="py-2.5 px-3 text-right">Batas Teoretis</th>
                    <th className="py-2.5 px-3 text-right">Tunda @10 tx/s</th>
                    <th className="py-2.5 px-3 text-right">Tunda @20 tx/s</th>
                    <th className="py-2.5 px-3 text-right">Tunda @40 tx/s (Rerata)</th>
                    <th className="py-2.5 px-4 text-right">Tunda @40 tx/s (P95)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {blockPacking.series.map((s) => {
                    const p10 = s.points.find((p) => p.arrivalRateTps === 10);
                    const p20 = s.points.find((p) => p.arrivalRateTps === 20);
                    const p40 = s.points.find((p) => p.arrivalRateTps === 40);
                    return (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedSeriesId(s.id)}
                        className={`cursor-pointer ${
                          activeSeries?.id === s.id ? 'bg-blue-50/40' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{s.label}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {s.contractName} ·{' '}
                            {s.origin === 'rekonstruksi'
                              ? 'REKONSTRUKSI'
                              : s.origin === 'uploaded'
                                ? 'ASLI'
                                : 'V2 Hardened'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {formatDecimal(s.measuredGasMean, 1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {p40?.txPerBlockCap ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {p40 ? `${p40.theoreticalMaxTps} tx/s` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {p10 ? `${p10.meanQueueDelaySec}s` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {p20 ? `${p20.meanQueueDelaySec}s` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {p40 ? `${p40.meanQueueDelaySec}s` : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {p40 ? `${p40.p95QueueDelaySec}s` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cross-Validation & Limitation vs Empirical Anvil */}
          <div className="flex items-start gap-3 border border-slate-300 bg-slate-50 px-5 py-4 text-xs text-slate-700">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
            <div className="space-y-1.5 leading-relaxed">
              <div className="font-semibold text-slate-900">
                Validasi Silang &amp; Keterbatasan Model (vs Uji Anvil Empiris{' '}
                <span className="font-mono">loadtest_results_kontrak_asli.json</span>)
              </div>
              <p>
                Pada konfigurasi standar Ethereum L1 (<span className="font-mono">12s · 30M gas · 40 tx/s</span>), model
                pengemasan slot memprediksi tunda antrean ekor{' '}
                <span className="font-mono font-semibold">P95 85,11 detik</span> untuk{' '}
                <em>SmartReservation</em> dan{' '}
                <span className="font-mono font-semibold">P95 137,21 detik</span> untuk{' '}
                <em>TraceabilityTransaction</em>, lebih rendah dibanding pengukuran Anvil empiris (
                <span className="font-mono font-semibold">P95 112,9 detik</span> dan{' '}
                <span className="font-mono font-semibold">149,7 detik</span> dengan 296 transaksi
                gagal <em>timeout</em>). Perbedaan ini muncul karena model pengemasan blok
                analitis tidak memodelkan antrean <em>nonce</em> sisi klien maupun saturasi koneksi
                RPC node.
              </p>
              <p>
                Selain itu, kontrak asli <span className="font-mono">TourEscrow.sol</span>{' '}
                dikeluarkan dari simulasi pengemasan blok karena selalu <em>revert</em> 30/30 (<span className="font-mono">23.742,6 gas</span> transaksi gagal), sehingga angka kapasitas teoretis dari transaksi gagal tidak ditampilkan.
              </p>
              {onOpenAnvilChart && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onOpenAnvilChart}
                    className="inline-flex items-center gap-1.5 border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                  >
                    Lihat Grafik Uji Beban Anvil (Gambar 4.11 &amp; Tabel 4.4) di Evidence Hub &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
