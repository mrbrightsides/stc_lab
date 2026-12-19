import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Check, Download, FileSpreadsheet, FileJson, FileText } from 'lucide-react';
import {
  ANVIL_ORIGINAL_LOADTEST_BASELINE,
  DEVELOPER_EVALUATION_ITEMS,
  DEVELOPER_OPEN_THEMES,
  DISSERTATION_METADATA,
  DISSERTATION_SCENARIO_BASELINES,
  EMPIRICAL_INSTRUMENT_SUMMARY,
  LAMPIRAN_6_DETAIL_LOADTEST,
  MIXED_METHODS_JOINT_DISPLAY,
  PLS_SEM_CONSTRUCT_SUMMARY,
  PLS_SEM_ITEMS,
  PLS_SEM_PATH_RESULTS,
  STAKEHOLDER_OPEN_THEMES,
  SUBBAB_53_LIMITATIONS,
} from '../data/dissertationBaselines';
import { AnvilLoadtestChart } from './AnvilLoadtestChart';
import {
  buildBab4MarkdownReport,
  buildGasCsv,
  downloadTextFile,
  formatDecimal,
  formatIdr,
  formatInt,
} from '../utils/formatters';
import type {
  AttackSuiteResponse,
  BenchmarkResponse,
  BlockPackingResponse,
  ContractKey,
  ContractSourceFile,
} from '../types/lab';

interface EvidenceHubViewProps {
  v1Contracts: Record<ContractKey, ContractSourceFile>;
  v2Sources: Array<{ key: string; fileName: string; source: string }>;
  benchmark: BenchmarkResponse | null;
  attackSuite: AttackSuiteResponse | null;
  blockPacking: BlockPackingResponse | null;
}

export const EvidenceHubView: React.FC<EvidenceHubViewProps> = ({
  v1Contracts,
  v2Sources,
  benchmark,
  attackSuite,
  blockPacking,
}) => {
  const [copiedMd, setCopiedMd] = useState(false);
  const [selectedV2File, setSelectedV2File] = useState<string>('TourPackageEscrowV2.sol');
  const [copiedV2, setCopiedV2] = useState(false);
  const [empiricalTab, setEmpiricalTab] = useState<'pls_paths' | 'dev_items' | 'open_themes' | 'pls_items' | 'joint_display'>('pls_paths');

  const markdownReport = useMemo(
    () =>
      buildBab4MarkdownReport({
        benchmark,
        attacks: attackSuite,
        blockPacking,
        v1Contracts,
      }),
    [benchmark, attackSuite, blockPacking, v1Contracts],
  );

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Fallback via textarea selection avoided; ignore silently if clipboard blocked
    }
  };

  const handleDownloadMarkdown = () => {
    downloadTextFile(
      `STC_Lab_VerificationReport_${new Date().toISOString().slice(0, 10)}.md`,
      markdownReport,
      'text/markdown;charset=utf-8',
    );
  };

  const handleDownloadCsv = () => {
    if (!benchmark) return;
    const csv = buildGasCsv(benchmark);
    downloadTextFile(
      `STC_Lab_GasReceipts_n${benchmark.replications}_${benchmark.settings.evmHardfork}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
  };

  const handleDownloadJsonPackage = () => {
    const pkg = {
      exportedAt: new Date().toISOString(),
      systemContext: DISSERTATION_METADATA,
      v1SourcesOrigin: Object.fromEntries(
        (Object.keys(v1Contracts) as ContractKey[]).map((k) => [
          k,
          { fileName: v1Contracts[k].fileName, origin: v1Contracts[k].origin },
        ]),
      ),
      gasBenchmark: benchmark,
      trustBoundaryAttacks: attackSuite,
      blockPackingSimulation: blockPacking,
      v2HardenedContracts: v2Sources,
      externalFieldInstruments: {
        summary: EMPIRICAL_INSTRUMENT_SUMMARY,
        plsSemConstructSummary: PLS_SEM_CONSTRUCT_SUMMARY,
        plsSemPathResults: PLS_SEM_PATH_RESULTS,
        plsSemItems: PLS_SEM_ITEMS,
        developerEvaluationItems: DEVELOPER_EVALUATION_ITEMS,
        stakeholderOpenThemes: STAKEHOLDER_OPEN_THEMES,
        developerOpenThemes: DEVELOPER_OPEN_THEMES,
        mixedMethodsJointDisplay: MIXED_METHODS_JOINT_DISPLAY,
        anvilLoadtestBaseline: ANVIL_ORIGINAL_LOADTEST_BASELINE,
        anvilDetailLoadtest: LAMPIRAN_6_DETAIL_LOADTEST,
      },
    };
    downloadTextFile(
      `STC_Lab_Reproducibility_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(pkg, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const activeV2Doc =
    v2Sources.find((v) => v.fileName === selectedV2File) ?? v2Sources[0] ?? null;

  const handleCopyV2 = async () => {
    if (!activeV2Doc) return;
    try {
      await navigator.clipboard.writeText(activeV2Doc.source);
      setCopiedV2(true);
      setTimeout(() => setCopiedV2(false), 2000);
    } catch {
      // Ignore clipboard permissions block
    }
  };

  const v1Keys = Object.keys(v1Contracts) as ContractKey[];
  const reconstructedCount = v1Keys.filter((k) => v1Contracts[k].origin === 'rekonstruksi').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Modul 03 · Pusat Bukti Terukur &amp; Paket Reproduksibilitas
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Evidence Hub &amp; Paket Reproduksibilitas
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Menyandingkan metrik baseline jaringan uji STC Ultimate dengan hasil pengukuran EVM
            lokal terukur serta evaluasi empiris pemangku kepentingan dan pengembang, lengkap dengan
            ekspor laporan teknis Markdown, data mentah CSV, dan paket reproduksibilitas JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedMd ? 'Tersalin' : 'Salin Markdown'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-blue-700" />
            Unduh .md
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!benchmark}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            Unduh CSV (n≥30)
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonPackage}
            className="inline-flex items-center gap-1.5 bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <FileJson className="h-3.5 w-3.5" />
            Paket JSON
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Kontrak TourEscrowV2 Sepolia (Testnet)
          </div>
          <div className="mt-1.5 font-mono text-xs font-semibold text-slate-900 break-all">
            {DISSERTATION_METADATA.sepoliaEscrowAddress}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {DISSERTATION_METADATA.docSimulationCount} simulasi ·{' '}
            {DISSERTATION_METADATA.docSuccessRatePct}% sukses ·{' '}
            {formatDecimal(DISSERTATION_METADATA.docMeanSimulationGas, 2)} gas rerata
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Status Sumber V1 di Lab
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {4 - reconstructedCount}/4 Asli · {reconstructedCount}/4 REKONSTRUKSI
          </div>
          <div className="mt-1 text-xs text-slate-500">
            SmartReservation, TourEscrow, TourPackageEscrow, TraceabilityTransaction
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pengukuran Gas Lab Terkini
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {benchmark ? `${benchmark.rows.length} Varian · n=${benchmark.replications}` : 'Belum dijalankan'}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            {benchmark
              ? `solc v${benchmark.solcVersion} · ${benchmark.settings.evmHardfork}`
              : 'Jalankan Gas Lab terlebih dahulu'}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Trust Boundary (8 Skenario)
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {attackSuite ? `${attackSuite.results.length}/8 Skenario Teruji` : 'Belum dijalankan'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Verifier off-chain: implementasi lab (bukan STC Ultimate)
          </div>
        </div>
      </div>

      {/* Empirical Field Instruments (PLS-SEM n=187 & Blockchain Developers n=22) */}
      <div className="border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Instrumen Empiris Eksternal (PLS-SEM &amp; Panel Pengembang Blockchain)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Data lapangan aktual hasil survei pelaku wisata (<span className="font-mono">n = 187</span>, bootstrapping{' '}
                <span className="font-mono">10.000</span> subsampel) dan evaluasi pengembang blockchain pengalaman &ge; 2 tahun (<span className="font-mono">n = 22</span>).
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Data Empiris Tervalidasi (n=187 &amp; n=22)
            </span>
          </div>
        </div>

        {/* Two Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 border-b border-slate-200">
          <div className="p-5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm font-semibold text-slate-900">
                {EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.title}
              </div>
              <span className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5">
                {EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.statusLabel}
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-700 tabular-nums">
              R² NA = {formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredNA, 3)} · R² adj ={' '}
              {formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredAdjustedNA, 3)} · HTMT maks ={' '}
              {formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.maxHtmt, 3)}
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.note}
            </p>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm font-semibold text-slate-900">
                {EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.title}
              </div>
              <span className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5">
                {EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.statusLabel}
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-700 tabular-nums">
              Internal n = {EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.internalN} · Eksternal n ={' '}
              {EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.externalN} · 18 Butir (6 Dimensi)
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.note}
            </p>
          </div>
        </div>

        {/* Sub-tabs for Detailed Empirical Tables */}
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-50">
          {[
            { id: 'pls_paths' as const, label: 'PLS-SEM Koefisien Jalur (n = 187)' },
            { id: 'dev_items' as const, label: 'Panel Pengembang (n = 22)' },
            { id: 'open_themes' as const, label: 'Tema Jawaban Terbuka' },
            { id: 'pls_items' as const, label: 'Tabel 4.9 & 18 Butir Pelaku Wisata' },
            { id: 'joint_display' as const, label: 'Joint Display (Mixed Methods)' },
          ].map((tab) => {
            const active = empiricalTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEmpiricalTab(tab.id)}
                className={`px-4 py-2.5 text-xs border-r border-slate-200 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white font-semibold text-blue-700 border-b-2 border-b-blue-700'
                    : 'text-slate-600 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: PLS-SEM Path Coefficients & Construct Validity */}
        {empiricalTab === 'pls_paths' && (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4">Jalur Struktural</th>
                    <th className="py-2.5 px-3 text-right">Koefisien</th>
                    <th className="py-2.5 px-3 text-right">Rerata Sampel</th>
                    <th className="py-2.5 px-3 text-right">SD</th>
                    <th className="py-2.5 px-3 text-right">t-statistik</th>
                    <th className="py-2.5 px-3 text-right">p-value</th>
                    <th className="py-2.5 px-3">IK 95%</th>
                    <th className="py-2.5 px-3 text-right">VIF</th>
                    <th className="py-2.5 px-3 text-right">f²</th>
                    <th className="py-2.5 px-4">Kesimpulan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {PLS_SEM_PATH_RESULTS.map((row) => (
                    <tr key={row.path} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        <span className="font-mono font-semibold">{row.path}</span>{' '}
                        <span className="text-slate-500">({row.label.split(' → ')[0]})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatDecimal(row.coefficient, 3)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(row.sampleMean, 3)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(row.sd, 3)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(row.tStat, 2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {row.pValueLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">{row.ci95}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(row.vif, 2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(row.fSquared, 3)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            row.significant ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {row.significant ? 'Signifikan' : 'Tidak signifikan'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex flex-wrap gap-x-6 gap-y-1 text-[11px] font-mono text-slate-700 tabular-nums">
              <span className="font-semibold text-slate-900">√AVE Fornell-Larcker:</span>
              {PLS_SEM_CONSTRUCT_SUMMARY.map((c) => (
                <span key={c.code}>
                  {c.code}={formatDecimal(c.sqrtAve, 3)}
                </span>
              ))}
              <span className="text-slate-500">
                · R² NA = {formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredNA, 3)} (adj.{' '}
                {formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredAdjustedNA, 3)}) · n ={' '}
                {EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.sampleSize}
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Developer Panel n=22 (Tabel L3.2) */}
        {empiricalTab === 'dev_items' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-4">Kode &amp; Dimensi</th>
                  <th className="py-2.5 px-3">Butir Penilaian Arsitektur</th>
                  <th className="py-2.5 px-3 text-right">Rerata (n=22)</th>
                  <th className="py-2.5 px-3 text-right">Median</th>
                  <th className="py-2.5 px-3 text-right">SD</th>
                  <th className="py-2.5 px-3 text-right">Internal (n=9)</th>
                  <th className="py-2.5 px-4 text-right">Eksternal (n=13)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {DEVELOPER_EVALUATION_ITEMS.map((item) => {
                  const isLowSecurity = item.code.startsWith('KK');
                  return (
                    <tr
                      key={item.code}
                      className={isLowSecurity ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-slate-50'}
                    >
                      <td className="py-2 px-4 whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-900">{item.code}</span>{' '}
                        <span className="text-slate-500">· {item.construct}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-700">{item.statement}</td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${
                          isLowSecurity ? 'text-amber-800' : 'text-slate-900'
                        }`}
                      >
                        {formatDecimal(item.mean, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(item.median, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(item.sd, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(item.meanInternal, 2)}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(item.meanExternal, 2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Open-Ended Thematic Synthesis (Lampiran 5) */}
        {empiricalTab === 'open_themes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div>
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900">
                Tema Jawaban Terbuka Pelaku Wisata (n = 187)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-4">Tema</th>
                    <th className="py-2 px-3 text-right">Frek.</th>
                    <th className="py-2 px-4">Ringkasan Jawaban</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {STAKEHOLDER_OPEN_THEMES.map((t) => (
                    <tr key={t.theme} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900">{t.theme}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-blue-700 tabular-nums">
                        {t.frequency}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{t.sampleSummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900">
                Tema Jawaban Terbuka Pengembang Blockchain (n = 22)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-4">Tema</th>
                    <th className="py-2 px-3 text-right">Frek.</th>
                    <th className="py-2 px-4">Tindak Lanjut di V2 / L2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {DEVELOPER_OPEN_THEMES.map((t) => (
                    <tr key={t.theme} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900">{t.theme}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-blue-700 tabular-nums">
                        {t.frequency}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{t.sampleSummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Tabel 4.9 Construct Evaluation & All 18 Stakeholder Items */}
        {empiricalTab === 'pls_items' && (
          <div className="divide-y divide-slate-200">
            <div className="overflow-x-auto">
              <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 border-b border-slate-200">
                Evaluasi Model Pengukuran per Konstruk (Tabel 4.9 · SmartPLS 4)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2 px-4">Konstruk</th>
                    <th className="py-2 px-3 text-right">Rentang Loading</th>
                    <th className="py-2 px-3 text-right">Cronbach&apos;s Alpha</th>
                    <th className="py-2 px-3 text-right">Reliabilitas Komposit</th>
                    <th className="py-2 px-3 text-right">AVE</th>
                    <th className="py-2 px-4 text-right">HTMT Maks.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {PLS_SEM_CONSTRUCT_SUMMARY.map((c) => (
                    <tr key={c.code} className="hover:bg-slate-50">
                      <td className="py-2 px-4 font-medium text-slate-900">
                        <span className="font-mono font-semibold">{c.code}</span> · {c.name}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {c.loadingRange}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(c.cronbachAlpha, 3)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatDecimal(c.compositeReliability, 3)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {formatDecimal(c.ave, 3)}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(c.htmtMax, 3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto">
              <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 border-b border-slate-200">
                Rincian 18 Butir Indikator Pelaku Wisata (n = 187)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4">Kode &amp; Konstruk</th>
                    <th className="py-2.5 px-3">Pernyataan Kuesioner</th>
                    <th className="py-2.5 px-3 text-right">Rerata</th>
                    <th className="py-2.5 px-3 text-right">SD</th>
                    <th className="py-2.5 px-3 text-right">Outer Loading</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {PLS_SEM_ITEMS.map((item) => (
                    <tr key={item.code} className="hover:bg-slate-50">
                      <td className="py-2 px-4 whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-900">{item.code}</span>{' '}
                        <span className="text-slate-500">· {item.construct}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-700">{item.statement}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatDecimal(item.mean, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimal(item.sd, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatDecimal(item.outerLoading, 3)}
                      </td>
                      <td className="py-2 px-4 font-mono text-[11px] font-semibold text-emerald-700">
                        {item.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Joint Display Mixed Methods (Subbab 4.10.4) */}
        {empiricalTab === 'joint_display' && (
          <div className="divide-y divide-slate-200">
            <div className="bg-slate-50 px-5 py-3 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">
                Integrasi Lintas Pemangku Kepentingan (Subbab 4.10.4):
              </span>{' '}
              Menyandingkan hasil PLS-SEM pelaku wisata (<span className="font-mono">n = 187</span>),
              evaluasi teknis panel pengembang (<span className="font-mono">n = 22</span>), dan tema
              jawaban terbuka dalam matriks <span className="italic">joint display</span> untuk
              menghasilkan <span className="italic">meta-inference</span> tanpa meleburkan kedua
              sampel ke dalam satu model statistik.
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4 w-44">Dimensi Sintesis</th>
                    <th className="py-2.5 px-3">Pelaku Wisata (n = 187)</th>
                    <th className="py-2.5 px-3">Pengembang (n = 22)</th>
                    <th className="py-2.5 px-3">Status &amp; Meta-Inferensi</th>
                    <th className="py-2.5 px-4">Tautan V2 &amp; P1–P7</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs align-top">
                  {MIXED_METHODS_JOINT_DISPLAY.map((row) => {
                    const statusClass =
                      row.integrationStatus === 'Divergen'
                        ? 'bg-rose-50 text-rose-800 border-rose-300'
                        : row.integrationStatus === 'Divergen Sebagian'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : row.integrationStatus === 'Komplementer'
                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300';
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">{row.dimension}</td>
                        <td className="py-3 px-3 text-slate-700 leading-relaxed">
                          {row.stakeholderEvidence}
                        </td>
                        <td className="py-3 px-3 text-slate-700 leading-relaxed">
                          {row.developerEvidence}
                        </td>
                        <td className="py-3 px-3 leading-relaxed">
                          <span
                            className={`inline-block font-mono text-[10px] font-semibold border px-2 py-0.5 mb-1.5 ${statusClass}`}
                          >
                            {row.integrationStatus}
                          </span>
                          <div className="font-semibold text-slate-900">
                            {row.metaInferenceTitle}
                          </div>
                          <p className="mt-0.5 text-slate-600">{row.metaInferenceDetail}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-700 leading-relaxed">{row.designLink}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-slate-50/60">
              <div className="p-4">
                <div className="font-mono text-[11px] font-semibold text-rose-800">
                  Meta-Inferensi 01 · Divergensi Keamanan
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Pelaku wisata memercayai keamanan konseptual (4,06; β = 0,293), sementara
                  pengembang memberi skor terendah pada KK (3,52). Kesenjangan kalibrasi kepercayaan
                  ini menegaskan keharusan mitigasi V2 sebelum adopsi nyata.
                </p>
              </div>
              <div className="p-4">
                <div className="font-mono text-[11px] font-semibold text-blue-800">
                  Meta-Inferensi 02 · Penolakan H2 &amp; H3
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Penolakan Proses (p = 0,235) dan Ketersediaan (p = 0,448) dipicu oleh kebutuhan
                  pelatihan (74), integrasi PMS/OTA/QRIS (51), serta selisih skor integrasi
                  internal (4,44) vs eksternal (3,69)—bukan penolakan terhadap alur escrow.
                </p>
              </div>
              <div className="p-4">
                <div className="font-mono text-[11px] font-semibold text-emerald-800">
                  Meta-Inferensi 03 · Adopsi Bersyarat
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Pemangkasan gas V2 (60,1% &amp; 53,2%) perlu dilengkapi migrasi Layer-2, kepastian
                  biaya berbasis Rupiah (58 responden), audit keamanan, serta kejelasan regulasi
                  (43 responden) agar siap dari uji coba terbatas menuju produksi.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Two-Column: Controlled Baselines vs V1-to-V2 Engineering Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Baseline Simulasi Terkendali STC Ultimate (6 Skenario, 300 Run)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-4">Skenario Pengujian</th>
                  <th className="py-2.5 px-3">Lapisan IoT</th>
                  <th className="py-2.5 px-3 text-right">Sukses</th>
                  <th className="py-2.5 px-3 text-right">Latensi (ms)</th>
                  <th className="py-2.5 px-4 text-right">Gas Baseline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {DISSERTATION_SCENARIO_BASELINES.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.scenario}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.iotLayer}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.successRatePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatDecimal(row.meanLatencyMs, 1)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatInt(row.baselineGasDoc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] font-mono text-slate-600 tabular-nums">
            Acuan Parameter: 18,798 Gwei · Kurs {formatIdr(DISSERTATION_METADATA.defaultEthIdrRate)}
            /ETH · Transfer Langsung {formatInt(DISSERTATION_METADATA.docDirectTransferGas)} gas vs
            Escrow {formatInt(DISSERTATION_METADATA.docEscrowGas)} gas
          </div>
        </div>

        <div className="lg:col-span-5 border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Matriks Temuan Kelemahan V1 &amp; Mitigasi Arsitektur V2
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {SUBBAB_53_LIMITATIONS.map((lim) => (
              <div key={lim.id} className="px-5 py-3">
                <div className="font-mono text-[11px] font-semibold text-blue-700">{lim.ref}</div>
                <div className="mt-0.5 text-xs font-semibold text-slate-900">{lim.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{lim.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Empirical Anvil Baseline on Original Contracts (loadtest_results_kontrak_asli.json · Tabel 4.4 & Gambar 4.11) */}
      <div id="anvil-loadtest-panel" className="border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Uji Beban Kode Kontrak Asli Anvil (Tabel 4.4 &amp; Gambar 4.11 ·{' '}
            <span className="font-mono">loadtest_results_kontrak_asli.json</span>)
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Data empiris node Anvil lokal (15 kombinasi, slot <span className="font-mono">12s</span>, batas gas{' '}
            <span className="font-mono">30M</span>, <span className="font-mono">10.792 / 11.088</span> transaksi
            terkonfirmasi): membuktikan saturasi{' '}
            <span className="font-mono">makeReservation()</span> pada ~13,3 tx/s dan{' '}
            <span className="font-mono">recordTransaction()</span> pada ~9,7 tx/s (296 gagal <em>timeout</em> pada
            40 tx/s) akibat penyimpanan <em>string on-chain</em>, sementara{' '}
            <span className="font-mono">completeActivity()</span> tetap terkonfirmasi dalam satu slot hingga 40 tx/s.
          </p>
        </div>

        <AnvilLoadtestChart />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                <th className="py-2.5 px-4">Workload Kontrak Asli</th>
                <th className="py-2.5 px-3 text-right">Laju (tx/s)</th>
                <th className="py-2.5 px-3 text-right">Sukses / Gagal</th>
                <th className="py-2.5 px-3 text-right">Throughput (tx/s)</th>
                <th className="py-2.5 px-3 text-right">Rerata Latensi (s)</th>
                <th className="py-2.5 px-3 text-right">P95 (s)</th>
                <th className="py-2.5 px-3 text-right">Rerata gasUsed</th>
                <th className="py-2.5 px-4 text-right">Blok Maks.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {ANVIL_ORIGINAL_LOADTEST_BASELINE.map((r, idx) => (
                <tr key={`${r.workload}-${r.rateTps}-${idx}`} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-medium text-slate-900">
                    {r.workload}{' '}
                    <span className="font-mono text-[11px] text-slate-500">· {r.fnSignature}</span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {r.rateTps}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                    <span className="text-emerald-700">{r.success}</span>
                    {' / '}
                    <span className={r.failed > 0 ? 'font-semibold text-red-700' : 'text-slate-500'}>
                      {r.failed}
                    </span>{' '}
                    <span className="text-[11px] text-slate-500">({r.successPct.toFixed(1)}%)</span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {r.achievedTps.toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatDecimal(r.meanLatencySec, 1)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatDecimal(r.p95LatencySec, 1)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatInt(r.meanGas)}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">
                    {r.maxBlockUtilPct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hardened V2 Solidity Source Files (Ready for Foundry V2.t.sol) */}
      {v2Sources.length > 0 && (
        <div className="border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Kode Sumber Kontrak V2 Hardened (<span className="font-mono">.sol</span> Siap Uji Foundry{' '}
                <span className="font-mono">V2.t.sol</span>)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Seluruh varian V2 Hardened—termasuk mekanisme anti-lockup{' '}
                <span className="font-mono">journeyDeadline</span> &amp;{' '}
                <span className="font-mono">claimExpiredRefund()</span> pada{' '}
                <span className="font-mono">TourPackageEscrowV2</span>.
              </p>
            </div>
            {activeV2Doc && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyV2}
                  className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedV2 ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedV2 ? 'Tersalin' : `Salin ${activeV2Doc.fileName}`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      activeV2Doc.fileName,
                      activeV2Doc.source,
                      'text/plain;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh {activeV2Doc.fileName}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap border-b border-slate-200 bg-slate-50">
            {v2Sources.map((doc) => {
              const isSelected = activeV2Doc?.fileName === doc.fileName;
              return (
                <button
                  key={doc.key}
                  type="button"
                  onClick={() => setSelectedV2File(doc.fileName)}
                  className={`px-4 py-2.5 font-mono text-xs border-r border-slate-200 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-white font-semibold text-blue-700 border-b-2 border-b-blue-700'
                      : 'text-slate-600 hover:bg-white/70'
                  }`}
                >
                  {doc.fileName}
                </button>
              );
            })}
          </div>

          {activeV2Doc && (
            <pre className="max-h-80 overflow-auto bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-200">
              {activeV2Doc.source}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
