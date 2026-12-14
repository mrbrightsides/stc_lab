import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Play,
  AlertTriangle,
  Layers,
  Terminal,
  ImageDown,
  FileSpreadsheet,
  FileText,
  FileJson,
} from 'lucide-react';
import { downloadTrustBoundaryPng } from '../utils/exportGraphics';
import {
  buildTrustBoundaryCsv,
  buildTrustBoundaryMarkdownReport,
  downloadTextFile,
  formatInt,
  formatWeiToEth,
} from '../utils/formatters';
import type {
  AttackModeResult,
  AttackSuiteResponse,
  CoreAttackId,
  CoreAttackResult,
  TrustBoundaryVerdict,
} from '../types/lab';

interface TrustBoundaryViewProps {
  attackSuite: AttackSuiteResponse | null;
  isRunningAttacks: boolean;
  attackError: string | null;
  onRunAllAttacks: () => void;
  onRunSingleAttack: (attackId: CoreAttackId) => void;
}

const ATTACK_LABELS: Array<{ id: CoreAttackId; shortTitle: string }> = [
  { id: 'qr_spoofing', shortTitle: '1. QR Palsu' },
  { id: 'gps_spoofing', shortTitle: '2. Pemalsuan GPS' },
  { id: 'rfid_replay', shortTitle: '3. Replay RFID' },
  { id: 'unauthorized_caller', shortTitle: '4. Pemanggil Ilegal' },
  { id: 'double_and_reentrancy', shortTitle: '5. Reentrancy' },
  { id: 'compromised_iot_valid_key', shortTitle: '6. Oracle Boundary' },
  { id: 'unauthorized_init_frontrun', shortTitle: '7. Front-Run Init' },
  { id: 'premature_finalize_rugpull', shortTitle: '8. Rug-Pull / Liveness' },
];

function verdictColorClass(verdict: TrustBoundaryVerdict): string {
  switch (verdict) {
    case 'MITIGATED_ONCHAIN_EVM':
      return 'text-emerald-700 font-semibold';
    case 'MITIGATED_OFFCHAIN_LAB':
      return 'text-blue-700 font-semibold';
    case 'LIMITED_BOUNDARY_V1':
      return 'text-amber-700 font-semibold';
    case 'EXPLOIT_SUCCEEDED_V1':
      return 'text-red-700 font-semibold';
    case 'PASSED_TRUST_BOUNDARY_ORACLE':
      return 'text-amber-800 font-semibold';
  }
}

function stepStatusClass(status: string): string {
  if (status === 'blocked') return 'text-emerald-400';
  if (status === 'compromised_pass') return 'text-red-400';
  if (status === 'skipped') return 'text-slate-400';
  return 'text-amber-300';
}

export const TrustBoundaryView: React.FC<TrustBoundaryViewProps> = ({
  attackSuite,
  isRunningAttacks,
  attackError,
  onRunAllAttacks,
  onRunSingleAttack,
}) => {
  const [selectedAttackId, setSelectedAttackId] = useState<CoreAttackId>('double_and_reentrancy');

  const activeResult: CoreAttackResult | undefined =
    attackSuite?.results.find((r) => r.attackId === selectedAttackId) ?? attackSuite?.results[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Modul 02 · Pengujian Batas Kepercayaan (8 Skenario Trust Boundary)
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Trust Boundary Lab: Verifikasi Pertahanan Berlapis V1 vs V2
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Menyuntikkan 8 skenario ancaman ke arsitektur berlapis (termasuk pemisahan{' '}
            <em>front-run</em> <span className="font-mono">setPackage</span> dan{' '}
            <em>rug-pull</em> <span className="font-mono">finalizeJourney</span>) untuk memetakan
            batas verifier off-chain, <span className="font-mono">revert</span> on-chain V2, dan
            batas kepercayaan <em>oracle</em>.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAllAttacks}
          disabled={isRunningAttacks}
          className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          {isRunningAttacks ? 'Menjalankan 8 Skenario di EVM...' : 'Jalankan 8 Skenario (V1 vs V2)'}
        </button>
      </div>

      {/* Mandatory Boundary Attribution Notice */}
      <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
        <div>
          <span className="font-semibold">Keterangan Batas Komponen: </span>
          Komponen <strong>Verifier Off-Chain</strong> pada alur pengujian ini adalah{' '}
          <strong>implementasi lab eksperimental</strong> yang dibangun khusus untuk menguji model
          pertahanan berlapis, <strong>bukan komponen asli di dalam kode sumber STC Ultimate</strong>.
        </div>
      </div>

      {attackError && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900">
          {attackError}
        </div>
      )}

      {/* Quick Vector Trigger Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 bg-white border-b-0">
        {ATTACK_LABELS.map((item) => {
          const matched = attackSuite?.results.find((r) => r.attackId === item.id);
          const isSelected = activeResult?.attackId === item.id;
          return (
            <div
              key={item.id}
              onClick={() => setSelectedAttackId(item.id)}
              className={`p-3 border-b border-r border-slate-200 cursor-pointer transition-colors ${
                isSelected ? 'bg-slate-50 border-b-2 border-b-blue-700' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="text-xs font-semibold text-slate-900">{item.shortTitle}</div>
              <div className="mt-1 text-[11px] font-mono text-slate-600 truncate">
                {matched ? (
                  <span className={verdictColorClass(matched.v2.verdict)}>
                    V2: {matched.v2.verdict === 'PASSED_TRUST_BOUNDARY_ORACLE' ? 'Oracle Pass' : 'Tertahan'}
                  </span>
                ) : (
                  'Belum dijalankan'
                )}
              </div>
              <button
                type="button"
                disabled={isRunningAttacks}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedAttackId(item.id);
                  onRunSingleAttack(item.id);
                }}
                className="mt-2 text-[11px] font-medium text-blue-700 hover:underline disabled:opacity-50 cursor-pointer"
              >
                Uji Vektor Ini →
              </button>
            </div>
          );
        })}
      </div>

      {/* Results Matrix & Forensic Trace */}
      {attackSuite && (
        <div className="space-y-6">
          {/* Metadata Strip + Direct Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
            <div className="font-mono tabular-nums">
              Metadata Kompilasi: solc v{attackSuite.solcVersion} · Hardfork:{' '}
              {attackSuite.settings.evmHardfork} · Optimizer:{' '}
              {attackSuite.settings.optimizerEnabled
                ? `enabled (${attackSuite.settings.optimizerRuns})`
                : 'disabled'}{' '}
              · <span className="text-slate-500">{attackSuite.results.length} vektor teruji</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => downloadTrustBoundaryPng(attackSuite)}
                className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <ImageDown className="h-3.5 w-3.5 text-blue-700" />
                Unduh Matriks PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'stc-trust-boundary-v1-v2.csv',
                    buildTrustBoundaryCsv(attackSuite),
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
                    'stc-trust-boundary-v1-v2.md',
                    buildTrustBoundaryMarkdownReport(attackSuite),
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
                    'stc-trust-boundary-v1-v2.json',
                    JSON.stringify(attackSuite, null, 2),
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

          {/* 6x2 Matrix Table */}
          <div className="border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Matriks Perbandingan Trust Boundary (V1 Baseline vs V2 Hardened)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-4">Vektor Serangan</th>
                    <th className="py-2.5 px-3">Kontrak Target</th>
                    <th className="py-2.5 px-3">Hasil Mode V1</th>
                    <th className="py-2.5 px-3 text-right">gasUsed V1</th>
                    <th className="py-2.5 px-3">Hasil Mode V2 Hardened</th>
                    <th className="py-2.5 px-4 text-right">gasUsed V2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {attackSuite.results.map((res) => {
                    const isActive = activeResult?.attackId === res.attackId;
                    return (
                      <tr
                        key={res.attackId}
                        onClick={() => setSelectedAttackId(res.attackId)}
                        className={`cursor-pointer transition-colors ${
                          isActive ? 'bg-blue-50/40' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{res.title}</div>
                          <div className="text-[11px] text-slate-500">{res.dissertationRef}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">
                          <div>{res.targetContract}</div>
                          <div
                            className={
                              res.v1.contractOrigin === 'rekonstruksi'
                                ? 'text-amber-700 font-semibold'
                                : 'text-emerald-700 font-semibold'
                            }
                          >
                            V1: {res.v1.contractOrigin === 'rekonstruksi' ? 'REKONSTRUKSI' : 'ASLI'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className={verdictColorClass(res.v1.verdict)}>
                            {res.v1.verdictLabel}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            Dana keluar: {formatWeiToEth(res.v1.fundsDrainedWei)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {res.v1.gasUsed !== null ? formatInt(res.v1.gasUsed) : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className={verdictColorClass(res.v2.verdict)}>
                            {res.v2.verdictLabel}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            Dana keluar: {formatWeiToEth(res.v2.fundsDrainedWei)}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {res.v2.gasUsed !== null ? formatInt(res.v2.gasUsed) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Forensic Side-by-Side Trace for Selected Attack */}
          {activeResult && (
            <div className="border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-700" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Jejak Eksekusi Berlapis: {activeResult.title}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{activeResult.threatSummary}</p>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {activeResult.scenarioContext}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {[activeResult.v1, activeResult.v2].map((modeRes: AttackModeResult) => (
                  <div key={modeRes.mode} className="p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <div className="flex items-center gap-2">
                        {modeRes.verdict === 'EXPLOIT_SUCCEEDED_V1' ||
                        modeRes.verdict === 'PASSED_TRUST_BOUNDARY_ORACLE' ? (
                          <ShieldAlert className="h-4 w-4 text-red-600" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        )}
                        <span className="font-mono text-xs font-bold text-slate-900">
                          MODE {modeRes.mode} ·{' '}
                          {modeRes.contractOrigin === 'rekonstruksi'
                            ? 'REKONSTRUKSI'
                            : modeRes.contractOrigin === 'uploaded'
                              ? 'ASLI (.sol)'
                              : 'V2 HARDENED'}
                        </span>
                      </div>
                      <span className={`text-xs ${verdictColorClass(modeRes.verdict)}`}>
                        {modeRes.verdict === 'MITIGATED_ONCHAIN_EVM'
                          ? 'TERTAHAN ON-CHAIN'
                          : modeRes.verdict === 'MITIGATED_OFFCHAIN_LAB'
                            ? 'TERTAHAN OFF-CHAIN LAB'
                            : modeRes.verdict === 'LIMITED_BOUNDARY_V1'
                              ? 'BATAS DESAIN V1 (TANPA eventId)'
                              : modeRes.verdict === 'EXPLOIT_SUCCEEDED_V1'
                                ? 'EKSPLOIT BERHASIL'
                                : 'LOLOS ORACLE BOUNDARY'}
                      </span>
                    </div>

                    {/* Dark Technical Trace Panel */}
                    <div className="bg-slate-900 p-3.5 font-mono text-xs text-slate-200 space-y-3">
                      {modeRes.steps.map((step, sIdx) => (
                        <div key={sIdx} className="border-b border-slate-800 pb-2.5 last:border-b-0 last:pb-0">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-slate-300">{step.layer}</span>
                            <span className={`uppercase font-semibold ${stepStatusClass(step.status)}`}>
                              [{step.status}]
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {step.componentLabel}
                          </div>
                          <div className="mt-1 text-xs leading-relaxed text-slate-100">
                            {step.detail}
                          </div>
                        </div>
                      ))}
                      <div className="border-t border-slate-800 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Terminal className="h-3 w-3" />
                          EVM status: {modeRes.evmStatus === null ? 'tidak dipanggil' : modeRes.evmStatus}
                        </span>
                        <span>
                          gasUsed: {modeRes.gasUsed !== null ? formatInt(modeRes.gasUsed) : '0'}
                        </span>
                        <span>Dana keluar: {formatWeiToEth(modeRes.fundsDrainedWei)}</span>
                      </div>
                      {modeRes.revertReason && (
                        <div className="text-[11px] text-amber-300">
                          Revert / Penolakan: {modeRes.revertReason}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8 Uji Keamanan Fungsional Orig.t.sol (test_A - test_H) */}
          {attackSuite.origSecurityChecks && attackSuite.origSecurityChecks.length > 0 && (
            <div className="border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Verifikasi Uji Keamanan Kontrak Asli (<span className="font-mono">Orig.t.sol</span> · test_A – test_H &amp; test_E2 Liveness V2)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Menunjukkan temuan nyata pada kontrak STC Ultimate asli (<span className="font-mono">test_A</span> non-executable serta <span className="font-mono">test_E/F/G/H</span>) sekaligus verifikasi mekanisme pasca-tenggat <span className="font-mono">claimExpiredRefund()</span> pada V2 agar dana wisatawan tidak terkunci permanen (<span className="font-mono">test_E2</span>).
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      <th className="py-2.5 px-4">Uji</th>
                      <th className="py-2.5 px-3">Fokus Keamanan &amp; Kontrak</th>
                      <th className="py-2.5 px-3">Hasil Kontrak V1</th>
                      <th className="py-2.5 px-4">Hasil Kontrak V2 Hardened</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {attackSuite.origSecurityChecks.map((chk) => {
                      const v1Color =
                        chk.v1Outcome === 'VULNERABLE'
                          ? 'text-red-700 font-semibold'
                          : chk.v1Outcome === 'NON_EXECUTABLE'
                            ? 'text-amber-800 font-semibold'
                            : chk.v1Outcome === 'LOCKUP_RISK_V2_NOTE'
                              ? 'text-blue-700 font-semibold'
                              : 'text-slate-700 font-semibold';
                      return (
                        <tr key={chk.testId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {chk.testId}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900">{chk.title}</div>
                            <div className="font-mono text-[11px] text-slate-500">{chk.targetContract}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className={`font-mono text-[11px] ${v1Color}`}>{chk.v1Outcome}</div>
                            <div className="text-slate-700">{chk.v1Detail}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-mono text-[11px] font-semibold text-emerald-700">
                              {chk.v2Outcome}
                            </div>
                            <div className="text-slate-700">{chk.v2Detail}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
