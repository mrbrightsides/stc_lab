export type ContractKey =
  | 'SmartReservation'
  | 'TourEscrow'
  | 'TourPackageEscrow'
  | 'TraceabilityTransaction';

export type ContractOrigin = 'rekonstruksi' | 'uploaded';

export type EvmHardfork = 'shanghai' | 'paris';

export interface CompilerSettings {
  evmHardfork: EvmHardfork;
  optimizerEnabled: boolean;
  optimizerRuns: number;
}

export interface ContractSourceFile {
  key: ContractKey;
  fileName: string;
  origin: ContractOrigin;
  source: string;
  uploadedAt?: string;
}

export interface CompiledContractSummary {
  key: string;
  contractName: string;
  origin: ContractOrigin | 'v2_hardened';
  bytecodeSizeBytes: number;
  functions: Array<{
    name: string;
    stateMutability: string;
    inputs: Array<{ name: string; type: string }>;
  }>;
  abi: unknown[];
}

export interface CompileResponse {
  ok: boolean;
  solcVersion: string;
  settings: CompilerSettings;
  compiledAt: string;
  contracts: CompiledContractSummary[];
  errors: Array<{
    fileKey: string;
    severity: 'error' | 'warning';
    formattedMessage: string;
    line?: number;
  }>;
}

export interface GasStatistics {
  n: number;
  mean: number;
  median: number;
  sd: number;
  min: number;
  max: number;
  p95: number;
  ci95Low: number;
  ci95High: number;
}

export interface GasBenchmarkRow {
  id: string;
  label: string;
  contractName: string;
  functionSignature: string;
  variantGroup: 'V1 Baseline' | 'V2 Hash Off-Chain' | 'V2 Batch Settlement' | 'Direct Transfer';
  origin: ContractOrigin | 'v2_hardened' | 'evm_intrinsic';
  stats: GasStatistics;
  receiptGasSamples: number[];
  l1CostEth: number;
  l1CostIdr: number;
  deltaVsV1Pct: number | null;
  executionNote?: string;
}

export interface ExcludedContractFinding {
  id: string;
  contractName: string;
  functionSignature: string;
  origin: ContractOrigin;
  revertedCount: number;
  totalAttempts: number;
  meanRevertGas: number;
  revertReason: string;
  explanation: string;
}

export interface BenchmarkConfig {
  replications: number;
  gasPriceGwei: number;
  ethIdrRate: number;
  compiler: CompilerSettings;
}

export interface BenchmarkResponse {
  ok: boolean;
  runId: string;
  executedAt: string;
  solcVersion: string;
  settings: CompilerSettings;
  replications: number;
  gasPriceGwei: number;
  ethIdrRate: number;
  rows: GasBenchmarkRow[];
  excludedContracts?: ExcludedContractFinding[];
  errors?: string[];
}

export type CoreAttackId =
  | 'qr_spoofing'
  | 'gps_spoofing'
  | 'rfid_replay'
  | 'unauthorized_caller'
  | 'unauthorized_init_frontrun'
  | 'premature_finalize_rugpull'
  | 'double_and_reentrancy'
  | 'compromised_iot_valid_key';

export type TrustBoundaryVerdict =
  | 'MITIGATED_OFFCHAIN_LAB'
  | 'MITIGATED_ONCHAIN_EVM'
  | 'LIMITED_BOUNDARY_V1'
  | 'EXPLOIT_SUCCEEDED_V1'
  | 'PASSED_TRUST_BOUNDARY_ORACLE';

export interface LayerTraceStep {
  layer: string;
  componentLabel: string;
  status: 'pass' | 'blocked' | 'compromised_pass' | 'skipped';
  detail: string;
  durationMs: number;
}

export interface AttackModeResult {
  mode: 'V1' | 'V2';
  contractOrigin: ContractOrigin | 'v2_hardened';
  verdict: TrustBoundaryVerdict;
  verdictLabel: string;
  evmStatus: 0 | 1 | null;
  gasUsed: number | null;
  revertReason: string | null;
  fundsDrainedWei: string;
  steps: LayerTraceStep[];
}

export interface CoreAttackResult {
  attackId: CoreAttackId;
  title: string;
  scenarioContext: string;
  dissertationRef: string;
  targetContract: string;
  threatSummary: string;
  v1: AttackModeResult;
  v2: AttackModeResult;
}

export interface OrigSecurityCheck {
  testId: string;
  title: string;
  targetContract: string;
  v1Outcome: 'VULNERABLE' | 'NON_EXECUTABLE' | 'BLOCKED_IN_V1' | 'LOCKUP_RISK_V2_NOTE';
  v1Detail: string;
  v1GasUsed: number | null;
  v2Outcome: 'MITIGATED_IN_V2';
  v2Detail: string;
  v2GasUsed: number | null;
}

export interface AttackSuiteResponse {
  ok: boolean;
  executedAt: string;
  solcVersion: string;
  settings: CompilerSettings;
  offChainVerifierNotice: string;
  results: CoreAttackResult[];
  origSecurityChecks?: OrigSecurityCheck[];
}

export interface SlotPackingSnapshot {
  slotIndex: number;
  blockTimeSec: number;
  txPacked: number;
  gasUsedInSlot: number;
  utilizationPct: number;
  queueRemaining: number;
}

export interface BlockPackingConfig {
  slotSeconds: number;
  blockGasLimit: number;
  durationSeconds: number;
  seed: number;
}

export interface BlockPackingPoint {
  arrivalRateTps: number;
  totalTxOffered: number;
  slotsSimulated: number;
  txPerBlockCap: number;
  theoreticalMaxTps: number;
  achievedPackingTps: number;
  maxBlockUtilizationPct: number;
  meanQueueDelaySec: number;
  p95QueueDelaySec: number;
  slotSnapshots?: SlotPackingSnapshot[];
}

export interface BlockPackingSeries {
  id: string;
  label: string;
  contractName: string;
  origin: ContractOrigin | 'v2_hardened';
  measuredGasMean: number;
  points: BlockPackingPoint[];
}

export interface BlockPackingResponse {
  ok: boolean;
  executedAt: string;
  runSeq?: number;
  nonEmpiricalNotice: string;
  slotSeconds: number;
  blockGasLimit: number;
  durationSeconds: number;
  seed: number;
  solcVersion: string;
  settings: CompilerSettings;
  series: BlockPackingSeries[];
}
