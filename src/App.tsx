import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockPackingView } from './components/BlockPackingView';
import { EvidenceHubView } from './components/EvidenceHubView';
import { GasLabView } from './components/GasLabView';
import { TopBar, type ActiveTab } from './components/TopBar';
import { TrustBoundaryView } from './components/TrustBoundaryView';
import { DISSERTATION_METADATA } from './data/dissertationBaselines';
import type {
  AttackSuiteResponse,
  BenchmarkConfig,
  BenchmarkResponse,
  BlockPackingConfig,
  BlockPackingResponse,
  CompileResponse,
  CompilerSettings,
  ContractKey,
  ContractSourceFile,
  CoreAttackId,
} from './types/lab';

const STORAGE_V1_KEY = 'stc_lab_v1_sources_orig_v5';
const STORAGE_BENCH_KEY = 'stc_lab_last_benchmark_0824_orig_v5';
const STORAGE_ATTACK_KEY = 'stc_lab_last_attacks_0824_orig_v5';
const STORAGE_PACKING_KEY = 'stc_lab_last_packing_0824_orig_v5';

const FALLBACK_EMPTY_SOURCE = (key: ContractKey): ContractSourceFile => ({
  key,
  fileName: `${key}.sol`,
  origin: 'rekonstruksi',
  source: '',
});

const INITIAL_V1_MAP: Record<ContractKey, ContractSourceFile> = {
  SmartReservation: FALLBACK_EMPTY_SOURCE('SmartReservation'),
  TourEscrow: FALLBACK_EMPTY_SOURCE('TourEscrow'),
  TourPackageEscrow: FALLBACK_EMPTY_SOURCE('TourPackageEscrow'),
  TraceabilityTransaction: FALLBACK_EMPTY_SOURCE('TraceabilityTransaction'),
};

function safeLoadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const raw = await res.text();
  try {
    return JSON.parse(raw) as T;
  } catch {
    const snippet = raw.replace(/\s+/g, ' ').trim().slice(0, 140);
    throw new Error(`HTTP ${res.status}: ${snippet || res.statusText || 'Respons server bukan JSON'}`);
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('gas');
  const [v1Contracts, setV1Contracts] = useState<Record<ContractKey, ContractSourceFile>>(
    () => safeLoadJson<Record<ContractKey, ContractSourceFile>>(STORAGE_V1_KEY) ?? INITIAL_V1_MAP,
  );
  const [defaultOriginals, setDefaultOriginals] = useState<
    Record<ContractKey, ContractSourceFile> | null
  >(null);
  const [defaultReconstructed, setDefaultReconstructed] = useState<
    Record<ContractKey, ContractSourceFile> | null
  >(null);
  const [v2Sources, setV2Sources] = useState<
    Array<{ key: string; fileName: string; source: string }>
  >([]);

  const [compiler, setCompiler] = useState<CompilerSettings>({
    evmHardfork: 'shanghai',
    optimizerEnabled: true,
    optimizerRuns: 200,
  });

  const [compileResult, setCompileResult] = useState<CompileResponse | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);

  const [benchmark, setBenchmark] = useState<BenchmarkResponse | null>(() =>
    safeLoadJson<BenchmarkResponse>(STORAGE_BENCH_KEY),
  );
  const [isRunningBenchmark, setIsRunningBenchmark] = useState(false);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);

  const [attackSuite, setAttackSuite] = useState<AttackSuiteResponse | null>(() =>
    safeLoadJson<AttackSuiteResponse>(STORAGE_ATTACK_KEY),
  );
  const [isRunningAttacks, setIsRunningAttacks] = useState(false);
  const [attackError, setAttackError] = useState<string | null>(null);

  const [blockPacking, setBlockPacking] = useState<BlockPackingResponse | null>(() =>
    safeLoadJson<BlockPackingResponse>(STORAGE_PACKING_KEY),
  );
  const [isRunningPacking, setIsRunningPacking] = useState(false);
  const [packingError, setPackingError] = useState<string | null>(null);

  const buildCustomV1Payload = useCallback(
    (sources: Record<ContractKey, ContractSourceFile>) => {
      const payload: Partial<
        Record<ContractKey, { source: string; fileName: string; origin: 'uploaded' | 'rekonstruksi' }>
      > = {};
      (Object.keys(sources) as ContractKey[]).forEach((k) => {
        if (sources[k].source.trim().length > 0) {
          payload[k] = {
            source: sources[k].source,
            fileName: sources[k].fileName,
            origin: sources[k].origin,
          };
        }
      });
      return payload;
    },
    [],
  );

  const compileContracts = useCallback(
    async (
      settingsOverride?: CompilerSettings,
      sourcesOverride?: Record<ContractKey, ContractSourceFile>,
    ) => {
      setIsCompiling(true);
      try {
        const res = await fetch('/api/compile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            settings: settingsOverride ?? compiler,
            customV1: buildCustomV1Payload(sourcesOverride ?? v1Contracts),
          }),
        });
        const data = await parseApiJson<CompileResponse>(res);
        setCompileResult(data);
      } catch {
        // Ignore transient compile error in background init
      } finally {
        setIsCompiling(false);
      }
    },
    [buildCustomV1Payload, compiler, v1Contracts],
  );

  const defaultsLoadedRef = useRef(false);

  // Load default V1 contracts (/file sol/ asli + REKONSTRUKSI backups) on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/contracts/defaults');
        const data = await parseApiJson<{
          ok: boolean;
          contracts: ContractSourceFile[];
          reconstructed?: ContractSourceFile[];
          v2Sources?: Array<{ key: string; fileName: string; source: string }>;
        }>(res);
        if (!data.ok || cancelled) return;

        if (data.v2Sources) {
          setV2Sources(data.v2Sources);
        }

        const originalsMap = { ...INITIAL_V1_MAP };
        for (const c of data.contracts) {
          originalsMap[c.key] = c;
        }
        setDefaultOriginals(originalsMap);

        if (data.reconstructed) {
          const recMap = { ...INITIAL_V1_MAP };
          for (const c of data.reconstructed) {
            recMap[c.key] = c;
          }
          setDefaultReconstructed(recMap);
        } else {
          setDefaultReconstructed(originalsMap);
        }

        const stored = safeLoadJson<Record<ContractKey, ContractSourceFile>>(STORAGE_V1_KEY);
        const merged = { ...originalsMap };
        (Object.keys(originalsMap) as ContractKey[]).forEach((k) => {
          if (stored?.[k]?.source.trim().length) {
            merged[k] = stored[k];
          }
        });
        localStorage.setItem(STORAGE_V1_KEY, JSON.stringify(merged));
        setV1Contracts(merged);
        if (!defaultsLoadedRef.current) {
          defaultsLoadedRef.current = true;
          void compileContracts(compiler, merged);
        }
      } catch {
        // Server unavailable transiently
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateV1Contract = (
    key: ContractKey,
    patch: { source: string; fileName?: string; origin: 'uploaded' | 'rekonstruksi' },
  ) => {
    setV1Contracts((prev) => {
      const next: Record<ContractKey, ContractSourceFile> = {
        ...prev,
        [key]: {
          key,
          fileName: patch.fileName ?? prev[key].fileName,
          origin: patch.origin,
          source: patch.source,
          uploadedAt: new Date().toISOString(),
        },
      };
      localStorage.setItem(STORAGE_V1_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleResetV1Contract = (key: ContractKey) => {
    const currentlyUploaded = v1Contracts[key].origin === 'uploaded';
    const targetSource = currentlyUploaded
      ? defaultReconstructed?.[key]
      : defaultOriginals?.[key];
    if (!targetSource) return;
    setV1Contracts((prev) => {
      const next: Record<ContractKey, ContractSourceFile> = {
        ...prev,
        [key]: { ...targetSource },
      };
      localStorage.setItem(STORAGE_V1_KEY, JSON.stringify(next));
      return next;
    });
  };

  const runPackingWithBenchmark = useCallback(
    async (bench: BenchmarkResponse, config?: BlockPackingConfig) => {
      setIsRunningPacking(true);
      setPackingError(null);
      try {
        const seriesInputs = bench.rows
          .filter((r) => r.id !== 'direct_transfer')
          .map((r) => ({
            id: r.id,
            label: r.label,
            contractName: r.contractName,
            origin: r.origin === 'v2_hardened' ? 'v2_hardened' : r.origin === 'uploaded' ? 'uploaded' : 'rekonstruksi',
            measuredGasMean: r.stats.mean,
          }));

        const res = await fetch('/api/block-packing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            seriesInputs,
            solcVersion: bench.solcVersion,
            settings: bench.settings,
            slotSeconds: config?.slotSeconds ?? 12,
            blockGasLimit: config?.blockGasLimit ?? 30_000_000,
            durationSeconds: config?.durationSeconds ?? 48,
            seed: config?.seed ?? 20261219,
          }),
        });
        const data = await parseApiJson<BlockPackingResponse & { error?: string }>(res);
        if (!data.ok) {
          setPackingError(data.error ?? 'Gagal menjalankan simulasi pengemasan blok.');
          return;
        }
        setBlockPacking((prev) => {
          const next: BlockPackingResponse = {
            ...data,
            runSeq: (prev?.runSeq ?? 0) + 1,
          };
          localStorage.setItem(STORAGE_PACKING_KEY, JSON.stringify(next));
          return next;
        });
      } catch (err) {
        setPackingError((err as Error).message);
      } finally {
        setIsRunningPacking(false);
      }
    },
    [],
  );

  const handleRunBenchmark = useCallback(
    async (config: BenchmarkConfig) => {
      setIsRunningBenchmark(true);
      setBenchmarkError(null);
      try {
        const res = await fetch('/api/benchmark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...config,
            customV1: buildCustomV1Payload(v1Contracts),
          }),
        });
        const data = await parseApiJson<BenchmarkResponse & { error?: string }>(res);
        if (!data.ok && data.rows.length === 0) {
          setBenchmarkError(data.errors?.join(' | ') ?? data.error ?? 'Kompilasi/eksekusi gagal.');
          return;
        }
        setBenchmark(data);
        localStorage.setItem(STORAGE_BENCH_KEY, JSON.stringify(data));
        // Also refresh measured-gas block packing model automatically from latest real gasUsed
        void runPackingWithBenchmark(data);
      } catch (err) {
        setBenchmarkError((err as Error).message);
      } finally {
        setIsRunningBenchmark(false);
      }
    },
    [buildCustomV1Payload, runPackingWithBenchmark, v1Contracts],
  );

  const handleRunAttacks = useCallback(
    async (attackIds?: CoreAttackId[]) => {
      setIsRunningAttacks(true);
      setAttackError(null);
      try {
        const res = await fetch('/api/attack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            settings: compiler,
            attackIds,
            customV1: buildCustomV1Payload(v1Contracts),
          }),
        });
        const data = await parseApiJson<AttackSuiteResponse & { error?: string }>(res);
        if (!data.ok) {
          setAttackError(data.error ?? 'Gagal menjalankan simulasi serangan.');
          return;
        }

        if (attackIds && attackIds.length === 1 && attackSuite) {
          const updatedMap = new Map(attackSuite.results.map((r) => [r.attackId, r]));
          for (const item of data.results) {
            updatedMap.set(item.attackId, item);
          }
          const ordered: CoreAttackId[] = [
            'qr_spoofing',
            'gps_spoofing',
            'rfid_replay',
            'unauthorized_caller',
            'unauthorized_init_frontrun',
            'premature_finalize_rugpull',
            'double_and_reentrancy',
            'compromised_iot_valid_key',
          ];
          const merged: AttackSuiteResponse = {
            ...data,
            results: ordered
              .map((id) => updatedMap.get(id))
              .filter((x): x is NonNullable<typeof x> => Boolean(x)),
          };
          setAttackSuite(merged);
          localStorage.setItem(STORAGE_ATTACK_KEY, JSON.stringify(merged));
        } else {
          setAttackSuite(data);
          localStorage.setItem(STORAGE_ATTACK_KEY, JSON.stringify(data));
        }
      } catch (err) {
        setAttackError((err as Error).message);
      } finally {
        setIsRunningAttacks(false);
      }
    },
    [attackSuite, buildCustomV1Payload, compiler, v1Contracts],
  );

  // Auto-run initial real EVM benchmark + 8 trust boundary attacks once when default contracts are ready
  useEffect(() => {
    const hasSources = v1Contracts.TourEscrow.source.trim().length > 0;
    if (!hasSources) return;
    if (!benchmark && !isRunningBenchmark) {
      void handleRunBenchmark({
        replications: 30,
        gasPriceGwei: DISSERTATION_METADATA.defaultGasPriceGwei,
        ethIdrRate: DISSERTATION_METADATA.defaultEthIdrRate,
        compiler,
      });
    }
    if (!attackSuite && !isRunningAttacks) {
      void handleRunAttacks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v1Contracts.TourEscrow.source]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 py-6">
        {activeTab === 'gas' && (
          <GasLabView
            v1Contracts={v1Contracts}
            onUpdateV1Contract={handleUpdateV1Contract}
            onResetV1Contract={handleResetV1Contract}
            compiler={compiler}
            onChangeCompiler={setCompiler}
            compileResult={compileResult}
            isCompiling={isCompiling}
            onCompileNow={() => void compileContracts()}
            benchmark={benchmark}
            isRunningBenchmark={isRunningBenchmark}
            benchmarkError={benchmarkError}
            onRunBenchmark={(cfg) => void handleRunBenchmark(cfg)}
          />
        )}

        {activeTab === 'trust' && (
          <TrustBoundaryView
            attackSuite={attackSuite}
            isRunningAttacks={isRunningAttacks}
            attackError={attackError}
            onRunAllAttacks={() => void handleRunAttacks()}
            onRunSingleAttack={(id) => void handleRunAttacks([id])}
          />
        )}

        {activeTab === 'evidence' && (
          <EvidenceHubView
            v1Contracts={v1Contracts}
            v2Sources={v2Sources}
            benchmark={benchmark}
            attackSuite={attackSuite}
            blockPacking={blockPacking}
          />
        )}

        {activeTab === 'packing' && (
          <BlockPackingView
            benchmark={benchmark}
            blockPacking={blockPacking}
            isRunningPacking={isRunningPacking}
            packingError={packingError}
            onRunPackingSimulation={(cfg) => {
              if (benchmark) void runPackingWithBenchmark(benchmark, cfg);
            }}
            onOpenAnvilChart={() => {
              setActiveTab('evidence');
              window.setTimeout(() => {
                document.getElementById('anvil-loadtest-panel')?.scrollIntoView({ behavior: 'smooth' });
              }, 80);
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-3 text-xs text-slate-500">
          <div>
            STC Lab · SmartTourismChain (STC Ultimate) EVM &amp; Trust Boundary Workbench
          </div>
          <div className="font-mono text-[11px] tabular-nums">
            Sepolia TourEscrowV2: {DISSERTATION_METADATA.sepoliaEscrowAddress}
          </div>
        </div>
      </footer>
    </div>
  );
}
