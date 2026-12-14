import React, { useState } from 'react';
import {
  Play,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  Info,
  ImageDown,
  FileSpreadsheet,
  FileText,
  FileJson,
} from 'lucide-react';
import { ContractWorkbenchPanel } from './ContractWorkbenchPanel';
import {
  DISSERTATION_METADATA,
  FOUNDRY_ORIGINAL_GAS_BASELINE,
} from '../data/dissertationBaselines';
import { downloadGasComparisonPng } from '../utils/exportGraphics';
import {
  buildGasCsv,
  buildGasMarkdownReport,
  downloadTextFile,
  formatDecimal,
  formatEth,
  formatIdr,
  formatInt,
} from '../utils/formatters';
import type {
  BenchmarkConfig,
  BenchmarkResponse,
  CompileResponse,
  CompilerSettings,
  ContractKey,
  ContractSourceFile,
  EvmHardfork,
  GasBenchmarkRow,
} from '../types/lab';

interface GasLabViewProps {
  v1Contracts: Record<ContractKey, ContractSourceFile>;
  onUpdateV1Contract: (
    key: ContractKey,
    patch: { source: string; fileName?: string; origin: 'uploaded' | 'rekonstruksi' },
  ) => void;
  onResetV1Contract: (key: ContractKey) => void;
  compiler: CompilerSettings;
  onChangeCompiler: (next: CompilerSettings) => void;
  compileResult: CompileResponse | null;
  isCompiling: boolean;
  onCompileNow: () => void;
  benchmark: BenchmarkResponse | null;
  isRunningBenchmark: boolean;
  benchmarkError: string | null;
  onRunBenchmark: (config: BenchmarkConfig) => void;
}

export const GasLabView: React.FC<GasLabViewProps> = ({
  v1Contracts,
  onUpdateV1Contract,
  onResetV1Contract,
  compiler,
  onChangeCompiler,
  compileResult,
  isCompiling,
  onCompileNow,
  benchmark,
  isRunningBenchmark,
  benchmarkError,
  onRunBenchmark,
}) => {
  const [replications, setReplications] = useState<number>(30);
  const [gasPriceGwei, setGasPriceGwei] = useState<number>(
    DISSERTATION_METADATA.defaultGasPriceGwei,
  );
  const [ethIdrRate, setEthIdrRate] = useState<number>(DISSERTATION_METADATA.defaultEthIdrRate);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [showContractWorkbench, setShowContractWorkbench] = useState<boolean>(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeReps = Math.max(30, Math.min(100, Math.round(replications || 30)));
    setReplications(safeReps);
    onRunBenchmark({
      replications: safeReps,
      gasPriceGwei: gasPriceGwei > 0 ? gasPriceGwei : DISSERTATION_METADATA.defaultGasPriceGwei,
      ethIdrRate: ethIdrRate > 0 ? ethIdrRate : DISSERTATION_METADATA.defaultEthIdrRate,
      compiler,
    });
  };

  const getRow = (id: string): GasBenchmarkRow | undefined =>
    benchmark?.rows.find((r) => r.id === id);

  const v1Res = getRow('v1_smart_reservation');
  const v2Res = getRow('v2_smart_reservation_hash');
  const v1Trace = getRow('v1_traceability');
  const v2TraceBatch = getRow('v2_traceability_batch');
  const v1TourEscrow = getRow('v1_tour_escrow');
  const v2TourEscrow = getRow('v2_tour_escrow');
  const v2PkgBatch = getRow('v2_tour_package_batch');

  const maxMeanGas = benchmark
    ? Math.max(...benchmark.rows.map((r) => r.stats.max), 180_000)
    : 180_000;

  return (
    <div className="space-y-6">
      {/* Header & Methodology Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Modul 01 · Pengukuran Gas EVM &amp; Perbandingan Varian Arsitektur
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Gas Lab: SmartReservation, TourEscrow, TourPackageEscrow &amp; Traceability
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Mengukur <span className="font-mono text-slate-800">gasUsed</span> dari{' '}
            <em>transaction receipt</em> EVM lokal nyata dengan minimal{' '}
            <span className="font-semibold text-slate-800">30 ulangan per fungsi</span> untuk
            mengevaluasi efisiensi penyimpanan on-chain vs off-chain <em>hash</em>, <em>batching</em>,
            serta biaya marjinal pengamanan kontrak.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowContractWorkbench((v) => !v)}
          className="border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {showContractWorkbench ? 'Tutup Editor .sol V1' : 'Buka / Unggah .sol V1'}
        </button>
      </div>

      {/* Collapsible V1 Source Workbench */}
      {showContractWorkbench && (
        <ContractWorkbenchPanel
          v1Contracts={v1Contracts}
          onUpdateV1Contract={onUpdateV1Contract}
          onResetV1Contract={onResetV1Contract}
          compileResult={compileResult}
          isCompiling={isCompiling}
          onCompileNow={onCompileNow}
        />
      )}

      {/* Experiment Configuration Bar */}
      <form onSubmit={handleSubmit} className="border border-slate-200 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              EVM Hardfork
            </label>
            <select
              value={compiler.evmHardfork}
              onChange={(e) =>
                onChangeCompiler({ ...compiler, evmHardfork: e.target.value as EvmHardfork })
              }
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              <option value="shanghai">shanghai (Default 0.8.24)</option>
              <option value="paris">paris</option>
            </select>
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Solidity Optimizer
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <select
                value={compiler.optimizerEnabled ? 'on' : 'off'}
                onChange={(e) =>
                  onChangeCompiler({ ...compiler, optimizerEnabled: e.target.value === 'on' })
                }
                className="w-full border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="on">enabled</option>
                <option value="off">disabled</option>
              </select>
              <input
                type="number"
                min={1}
                max={10000}
                disabled={!compiler.optimizerEnabled}
                value={compiler.optimizerRuns}
                onChange={(e) =>
                  onChangeCompiler({
                    ...compiler,
                    optimizerRuns: Math.max(1, Number(e.target.value) || 200),
                  })
                }
                aria-label="Optimizer runs"
                className="w-20 border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Ulangan / Fungsi (Min 30)
            </label>
            <input
              type="number"
              min={30}
              max={100}
              value={replications}
              onChange={(e) => setReplications(Number(e.target.value))}
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Gas Price (Gwei)
            </label>
            <input
              type="number"
              step="any"
              min={0.0001}
              value={gasPriceGwei}
              onChange={(e) => setGasPriceGwei(Number(e.target.value))}
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Kurs ETH/IDR (L1 Referensi)
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={ethIdrRate}
              onChange={(e) => setEthIdrRate(Number(e.target.value))}
              aria-label="Kurs ETH ke IDR"
              className="mt-1.5 w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="p-3.5 flex items-end bg-slate-50">
            <button
              type="submit"
              disabled={isRunningBenchmark}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              {isRunningBenchmark
                ? `Mengeksekusi n=${Math.max(30, replications)}...`
                : `Jalankan Uji EVM (n=${Math.max(30, replications)})`}
            </button>
          </div>
        </div>
      </form>

      {benchmarkError && (
        <div className="flex items-start gap-2.5 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
          <span>{benchmarkError}</span>
        </div>
      )}

      {/* Results Section */}
      {benchmark && benchmark.rows.length > 0 && (
        <div className="space-y-6">
          {/* Mandatory Compiler & Replication Metadata Ribbon + Direct Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
              <span className="font-semibold text-slate-900">Metadata Eksekusi:</span>
              <span>solc v{benchmark.solcVersion}</span>
              <span className="text-slate-400">·</span>
              <span>Hardfork: {benchmark.settings.evmHardfork}</span>
              <span className="text-slate-400">·</span>
              <span>
                Optimizer:{' '}
                {benchmark.settings.optimizerEnabled
                  ? `enabled (${benchmark.settings.optimizerRuns} runs)`
                  : 'disabled'}
              </span>
              <span className="text-slate-400">·</span>
              <span>n = {benchmark.replications} ulangan/fungsi</span>
              <span className="text-slate-400">·</span>
              <span className="text-[11px] text-slate-500">ID: {benchmark.runId}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => downloadGasComparisonPng(benchmark)}
                className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <ImageDown className="h-3.5 w-3.5 text-blue-700" />
                Unduh Grafik PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `stc-gas-benchmark-v1-v2-n${benchmark.replications}.csv`,
                    buildGasCsv(benchmark),
                    'text/csv;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `stc-gas-benchmark-v1-v2-n${benchmark.replications}.md`,
                    buildGasMarkdownReport(benchmark),
                    'text/markdown;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-slate-700" />
                .md
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `stc-gas-benchmark-v1-v2-n${benchmark.replications}.json`,
                    JSON.stringify(benchmark, null, 2),
                    'application/json;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5 text-amber-700" />
                JSON
              </button>
            </div>
          </div>

          {/* 4-Column Architectural Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                SmartReservation (String vs Hash)
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {v2Res?.deltaVsV1Pct !== null && v2Res?.deltaVsV1Pct !== undefined
                  ? `${v2Res.deltaVsV1Pct}%`
                  : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                {v1Res ? formatInt(v1Res.stats.mean) : '—'} →{' '}
                {v2Res ? formatInt(v2Res.stats.mean) : '—'} gasUsed
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Traceability (V1 vs V2 Batch/Item)
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {v2TraceBatch?.deltaVsV1Pct !== null && v2TraceBatch?.deltaVsV1Pct !== undefined
                  ? `${v2TraceBatch.deltaVsV1Pct}%`
                  : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                {v1Trace ? formatInt(v1Trace.stats.mean) : '—'} →{' '}
                {v2TraceBatch ? formatInt(v2TraceBatch.stats.mean) : '—'} gas/rekaman
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Biaya Keamanan TourEscrow V2
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {v2TourEscrow?.deltaVsV1Pct !== null && v2TourEscrow?.deltaVsV1Pct !== undefined
                  ? `${v2TourEscrow.deltaVsV1Pct > 0 ? '+' : ''}${v2TourEscrow.deltaVsV1Pct}%`
                  : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                {v1TourEscrow ? formatInt(v1TourEscrow.stats.mean) : '—'} →{' '}
                {v2TourEscrow ? formatInt(v2TourEscrow.stats.mean) : '—'} (RBAC+Guard)
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                TourPackageEscrow V2 Batch (3x)
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-blue-700 tabular-nums">
                {v2PkgBatch ? formatIdr(v2PkgBatch.l1CostIdr) : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                {v2PkgBatch
                  ? `${formatDecimal(v2PkgBatch.stats.mean, 1)} gas/milestone (L1)`
                  : 'Biaya L1 per milestone batch'}
              </div>
            </div>
          </div>

          {/* Crisp SVG Chart: Gas Mean + Min..P95..Max Distribution */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Perbandingan Konsumsi <span className="font-mono">gasUsed</span> Terukur (Rerata &amp; Rentang Min–Maks, n={benchmark.replications})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Setiap batang merepresentasikan nilai rerata receipt EVM; garis horizontal menandai rentang min–maks seluruh ulangan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 bg-amber-600" />
                  V1 Baseline (REKONSTRUKSI / Asli)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 bg-blue-700" />
                  V2 Hash Off-Chain
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 bg-emerald-600" />
                  V2 Batch Settlement
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 bg-slate-500" />
                  Direct Transfer (21.000)
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {benchmark.rows.map((row) => {
                const meanPct = Math.max(2, (row.stats.mean / maxMeanGas) * 100);
                const minPct = (row.stats.min / maxMeanGas) * 100;
                const maxPct = (row.stats.max / maxMeanGas) * 100;
                const barColor =
                  row.variantGroup === 'V1 Baseline'
                    ? 'bg-amber-600'
                    : row.variantGroup === 'V2 Hash Off-Chain'
                      ? 'bg-blue-700'
                      : row.variantGroup === 'V2 Batch Settlement'
                        ? 'bg-emerald-600'
                        : 'bg-slate-500';

                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 lg:grid-cols-12 items-center gap-2 py-1"
                  >
                    <div className="lg:col-span-4 pr-2">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
                        <span className="truncate">{row.label}</span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 truncate">
                        {row.contractName}.{row.functionSignature}
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <div className="relative h-6 w-full bg-slate-100">
                        <div
                          className={`h-full ${barColor} transition-all duration-200`}
                          style={{ width: `${meanPct}%` }}
                        />
                        {/* Min-Max Whisker */}
                        {row.stats.max > row.stats.min && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 h-0.5 bg-slate-900/70"
                            style={{
                              left: `${minPct}%`,
                              width: `${Math.max(0.5, maxPct - minPct)}%`,
                            }}
                            title={`Min ${formatInt(row.stats.min)} – Max ${formatInt(row.stats.max)}`}
                          />
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-2 text-right font-mono text-xs tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatDecimal(row.stats.mean, 1)}
                      </span>
                      {row.deltaVsV1Pct !== null && (
                        <span
                          className={`ml-1.5 text-[11px] font-semibold ${
                            row.deltaVsV1Pct <= 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          ({row.deltaVsV1Pct > 0 ? '+' : ''}
                          {row.deltaVsV1Pct}%)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete Statistical Table */}
          <div className="border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Tabel Statistik Receipt EVM (<span className="font-mono">gasUsed</span> &amp; Biaya L1)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Klik baris mana saja untuk memeriksa seluruh {benchmark.replications} sampel mentah{' '}
                  <span className="font-mono">gasUsed</span>.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                <Info className="h-3.5 w-3.5 text-blue-700" />
                Seluruh angka berasal langsung dari receipt eksekusi EVM (tanpa pengali L2).
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4">Fungsi &amp; Varian</th>
                    <th className="py-2.5 px-3">Sumber</th>
                    <th className="py-2.5 px-3 text-right">n</th>
                    <th className="py-2.5 px-3 text-right">Rerata gasUsed</th>
                    <th className="py-2.5 px-3 text-right">Median</th>
                    <th className="py-2.5 px-3 text-right">SD</th>
                    <th className="py-2.5 px-3 text-right">Min–Maks</th>
                    <th className="py-2.5 px-3 text-right">P95</th>
                    <th className="py-2.5 px-4 text-right">Biaya L1 (IDR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {benchmark.rows.map((row) => {
                    const isExpanded = expandedRowId === row.id;
                    const originText =
                      row.origin === 'rekonstruksi'
                        ? 'REKONSTRUKSI'
                        : row.origin === 'uploaded'
                          ? 'ASLI (.sol)'
                          : row.origin === 'v2_hardened'
                            ? 'V2 Hardened'
                            : 'EVM Native';
                    const originClass =
                      row.origin === 'rekonstruksi'
                        ? 'text-amber-700 font-semibold'
                        : row.origin === 'uploaded'
                          ? 'text-emerald-700 font-semibold'
                          : row.origin === 'v2_hardened'
                            ? 'text-blue-700 font-semibold'
                            : 'text-slate-600';

                    return (
                      <React.Fragment key={row.id}>
                        <tr
                          onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                          className="hover:bg-slate-50 cursor-pointer"
                        >
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-1.5 font-medium text-slate-900">
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              )}
                              <span>{row.label}</span>
                            </div>
                            <div className="pl-5 font-mono text-[11px] text-slate-500">
                              {row.contractName}.{row.functionSignature}
                            </div>
                            {row.executionNote && (
                              <div className="mt-1 pl-5 text-[11px] font-medium text-amber-800">
                                {row.executionNote}
                              </div>
                            )}
                          </td>
                          <td className={`py-2.5 px-3 font-mono text-[11px] ${originClass}`}>
                            {originText}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {row.stats.n}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatDecimal(row.stats.mean, 1)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatDecimal(row.stats.median, 1)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatDecimal(row.stats.sd, 1)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatInt(row.stats.min)}–{formatInt(row.stats.max)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatDecimal(row.stats.p95, 1)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            <div>{formatIdr(row.l1CostIdr)}</div>
                            <div className="text-[10px] text-slate-500">
                              {formatEth(row.l1CostEth, 6)}
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-900 text-slate-200">
                            <td colSpan={9} className="px-5 py-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-1.5">
                                <span>
                                  Sampel Receipt EVM Mentah (n={row.receiptGasSamples.length}) · CI
                                  95%: [{formatDecimal(row.stats.ci95Low, 1)} –{' '}
                                  {formatDecimal(row.stats.ci95High, 1)}]
                                </span>
                                <span>
                                  {row.executionNote ?? 'Receipt EVM langsung (tanpa pengali L2)'}
                                </span>
                              </div>
                              <div className="font-mono text-[11px] text-slate-200 leading-relaxed tabular-nums break-words">
                                [{row.receiptGasSamples.join(', ')}]
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {benchmark.excludedContracts && benchmark.excludedContracts.length > 0 && (
              <div className="border-t border-amber-200 bg-amber-50 px-5 py-3.5 space-y-2">
                <div className="text-xs font-semibold text-amber-950">
                  Catatan Eksklusi Kontrak Non-Fungsional (Tidak Masuk Tabel Gas &amp; Block Packing)
                </div>
                {benchmark.excludedContracts.map((ex) => (
                  <div key={ex.id} className="text-xs text-amber-900 leading-relaxed">
                    <span className="font-mono font-semibold">
                      {ex.contractName}.{ex.functionSignature}
                    </span>{' '}
                    ({ex.origin === 'uploaded' ? 'ASLI' : 'REKONSTRUKSI'}):{' '}
                    <span className="font-mono font-semibold">
                      {ex.revertedCount}/{ex.totalAttempts}
                    </span>{' '}
                    transaksi <em>revert</em> (<span className="font-mono">"{ex.revertReason}"</span>,
                    rerata biaya transaksi gagal{' '}
                    <span className="font-mono">{formatDecimal(ex.meanRevertGas, 1)} gasUsed</span>).{' '}
                    {ex.explanation}
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Referensi Silang Pengukuran Foundry Kontrak Asli (gas_kontrak_asli.json · solc 0.8.24, shanghai, opt=200, n=30)
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-slate-700 tabular-nums">
                {FOUNDRY_ORIGINAL_GAS_BASELINE.map((f) => (
                  <span key={f.fn}>
                    <span className="font-semibold text-slate-900">{f.fn}</span>:{' '}
                    {f.mean !== null
                      ? `${formatDecimal(f.mean, 1)} (${formatInt(f.min ?? 0)}–${formatInt(f.max ?? 0)})`
                      : f.note}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
