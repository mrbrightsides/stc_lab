import React, { useRef, useState } from 'react';
import { FileCode2, RotateCcw, Upload, CheckCircle2, AlertTriangle, Code2 } from 'lucide-react';
import { CONTRACT_GUIDE } from '../data/dissertationBaselines';
import type {
  CompileResponse,
  ContractKey,
  ContractSourceFile,
} from '../types/lab';

interface ContractWorkbenchPanelProps {
  v1Contracts: Record<ContractKey, ContractSourceFile>;
  onUpdateV1Contract: (
    key: ContractKey,
    patch: { source: string; fileName?: string; origin: 'uploaded' | 'rekonstruksi' },
  ) => void;
  onResetV1Contract: (key: ContractKey) => void;
  compileResult: CompileResponse | null;
  isCompiling: boolean;
  onCompileNow: () => void;
}

const CONTRACT_KEYS: ContractKey[] = [
  'SmartReservation',
  'TourEscrow',
  'TourPackageEscrow',
  'TraceabilityTransaction',
];

export const ContractWorkbenchPanel: React.FC<ContractWorkbenchPanelProps> = ({
  v1Contracts,
  onUpdateV1Contract,
  onResetV1Contract,
  compileResult,
  isCompiling,
  onCompileNow,
}) => {
  const [activeKey, setActiveKey] = useState<ContractKey>('TourEscrow');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showCompilerDiagnostics, setShowCompilerDiagnostics] = useState(true);

  const current = v1Contracts[activeKey];
  const guide = CONTRACT_GUIDE[activeKey];
  const compiledEntry = compileResult?.contracts.find((c) => c.key === activeKey);
  const fileErrors = (compileResult?.errors ?? []).filter(
    (e) => e.fileKey.replace(/\.sol$/i, '') === activeKey || e.fileKey === 'compiler',
  );

  const reconstructedCount = CONTRACT_KEYS.filter(
    (k) => v1Contracts[k].origin === 'rekonstruksi',
  ).length;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onUpdateV1Contract(activeKey, {
      source: text,
      fileName: file.name,
      origin: 'uploaded',
    });
    e.target.value = '';
  };

  return (
    <div className="border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div>
          <div className="flex items-center gap-2.5">
            <FileCode2 className="h-4 w-4 text-blue-700" />
            <h3 className="text-sm font-semibold tracking-tight text-slate-900">
              Sumber Kontrak V1 (STC Ultimate Asli vs Cadangan REKONSTRUKSI)
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Unggah file <span className="font-mono">.sol</span> asli STC Ultimate per kontrak.{' '}
            {reconstructedCount > 0 ? (
              <span className="font-medium text-amber-700">
                {reconstructedCount} dari 4 kontrak masih memakai cadangan REKONSTRUKSI spesifikasi V1.
              </span>
            ) : (
              <span className="font-medium text-emerald-700">
                Seluruh 4 kontrak V1 menggunakan file .sol asli yang diunggah.
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".sol,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-blue-700" />
            Unggah {activeKey}.sol Asli
          </button>
          <button
            type="button"
            onClick={() => onResetV1Contract(activeKey)}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {current.origin === 'uploaded' ? 'Muat REKONSTRUKSI' : 'Muat Asli (/file sol/)'}
          </button>
          <button
            type="button"
            onClick={onCompileNow}
            disabled={isCompiling}
            className="inline-flex items-center gap-1.5 bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            {isCompiling ? 'Mengompilasi...' : 'Kompilasi solc'}
          </button>
        </div>
      </div>

      {/* Contract Selector Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {CONTRACT_KEYS.map((key) => {
          const item = v1Contracts[key];
          const isActive = key === activeKey;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveKey(key)}
              className={`px-4 py-2.5 text-left transition-colors cursor-pointer ${
                isActive ? 'bg-white border-b-2 border-b-blue-700' : 'hover:bg-slate-100/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                  {key}
                </span>
                <span
                  className={`font-mono text-[10px] font-semibold uppercase tracking-wide ${
                    item.origin === 'rekonstruksi' ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {item.origin === 'rekonstruksi' ? 'REKONSTRUKSI' : 'ASLI'}
                </span>
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                {item.fileName}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Contract Context + Origin Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="lg:col-span-5 p-4 bg-slate-50/50 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Identitas Kontrak
            </span>
            {current.origin === 'rekonstruksi' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                STATUS: REKONSTRUKSI V1
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                SUMBER: FILE .SOL ASLI
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-700">{guide.role}</p>

          <div className="border-t border-slate-200 pt-3 space-y-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Temuan Kelemahan pada V1
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-700">{guide.subbab53Issue}</p>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Mitigasi Arsitektur pada Varian V2
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-700">{guide.v2Remediation}</p>
            </div>
          </div>

          {compiledEntry && (
            <div className="border-t border-slate-200 pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Metadata Kompilasi Terakhir
              </div>
              <div className="mt-1 font-mono text-xs text-slate-700 tabular-nums space-y-0.5">
                <div>
                  solc v{compileResult?.solcVersion} · {compileResult?.settings.evmHardfork} ·{' '}
                  {compileResult?.settings.optimizerEnabled
                    ? `optimizer(${compileResult?.settings.optimizerRuns})`
                    : 'no-opt'}
                </div>
                <div>
                  Bytecode: {compiledEntry.bytecodeSizeBytes.toLocaleString('id-ID')} bytes ·{' '}
                  {compiledEntry.functions.length} fungsi
                </div>
              </div>
            </div>
          )}

          {fileErrors.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setShowCompilerDiagnostics((v) => !v)}
                className="text-xs font-semibold text-slate-700 underline cursor-pointer"
              >
                {showCompilerDiagnostics ? 'Sembunyikan' : 'Tampilkan'} Diagnostik solc ({fileErrors.length})
              </button>
              {showCompilerDiagnostics && (
                <div className="mt-2 max-h-40 overflow-y-auto bg-slate-900 p-2.5 font-mono text-[11px] text-slate-200 space-y-1.5">
                  {fileErrors.map((err, idx) => (
                    <div
                      key={idx}
                      className={err.severity === 'error' ? 'text-red-300' : 'text-amber-300'}
                    >
                      [{err.severity.toUpperCase()}
                      {err.line ? ` L${err.line}` : ''}] {err.formattedMessage}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Solidity Source Code Editor (Dark technical panel per palette spec) */}
        <div className="lg:col-span-7 bg-slate-900 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-[11px] font-mono text-slate-400">
            <span>
              {current.fileName} ·{' '}
              <span className={current.origin === 'rekonstruksi' ? 'text-amber-400' : 'text-emerald-400'}>
                {current.origin === 'rekonstruksi' ? 'REKONSTRUKSI' : 'UPLOADED ASLI'}
              </span>
            </span>
            <span className="tabular-nums">{current.source.split('\n').length} baris</span>
          </div>
          <textarea
            value={current.source}
            onChange={(e) =>
              onUpdateV1Contract(activeKey, {
                source: e.target.value,
                fileName: current.fileName,
                origin: 'uploaded',
              })
            }
            spellCheck={false}
            aria-label={`Kode Solidity ${current.fileName}`}
            className="h-80 w-full resize-y bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
