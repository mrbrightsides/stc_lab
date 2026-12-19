import type { ContractKey } from '../types/lab';

export interface DissertationScenarioBaseline {
  id: string;
  scenario: string;
  iotLayer: string;
  successRatePct: number;
  meanLatencyMs: number;
  weightedEventResponseMs: number;
  baselineGasDoc: number;
}

export const DISSERTATION_METADATA = {
  system: 'SmartTourismChain (STC Ultimate)',
  suite: 'EVM Benchmark & Trust Boundary Verification Workbench',
  sepoliaEscrowAddress: '0x39A88A344724A586459418cDdfB91CCefF53E9E8',
  sepoliaContractsV2: {
    SmartReservationV2: '0x940D3034f1d92cE014024Cc64bD30A3c526581d9',
    TourPackageEscrowV2: '0x9D99508aa36aB794E94131f61a97F85c16b56225',
    TourEscrowV2: '0x39A88A344724A586459418cDdfB91CCefF53E9E8',
    TraceabilityTransactionV2: '0x6b73c7B6Be21F993946C4f63aaAf4792CA5e9cEc',
  },
  networkName: 'Ethereum Sepolia Testnet',
  defaultGasPriceGwei: 18.798,
  defaultEthIdrRate: 73_546_019,
  docMeanSimulationGas: 58_146.49,
  docDirectTransferGas: 21_000,
  docEscrowGas: 68_450,
  docMeanLatencyMs: 3521.67,
  docWeightedEventResponseMs: 336.35,
  docSuccessRatePct: 97.3,
  docSimulationCount: 300,
  docEstimatedFeeIdr: 80_889,
};

export const DISSERTATION_SCENARIO_BASELINES: DissertationScenarioBaseline[] = [
  {
    id: 'hotel_qr',
    scenario: 'Check-in Hotel (QR)',
    iotLayer: 'QR Scanner + Signature',
    successRatePct: 98.0,
    meanLatencyMs: 3410.2,
    weightedEventResponseMs: 318.4,
    baselineGasDoc: 68_450,
  },
  {
    id: 'flight_boarding',
    scenario: 'Boarding Penerbangan (QR)',
    iotLayer: 'Gate QR Terminal',
    successRatePct: 98.0,
    meanLatencyMs: 3385.5,
    weightedEventResponseMs: 310.1,
    baselineGasDoc: 68_450,
  },
  {
    id: 'transport_gps',
    scenario: 'Layanan Transportasi (GPS)',
    iotLayer: 'GPS Telemetry Node',
    successRatePct: 96.0,
    meanLatencyMs: 3690.4,
    weightedEventResponseMs: 362.8,
    baselineGasDoc: 58_146,
  },
  {
    id: 'activity_rfid',
    scenario: 'Aktivitas Wisata (RFID)',
    iotLayer: 'RFID Turnstile Gate',
    successRatePct: 98.0,
    meanLatencyMs: 3495.8,
    weightedEventResponseMs: 329.5,
    baselineGasDoc: 68_450,
  },
  {
    id: 'culinary_biometric',
    scenario: 'Voucher Kuliner (Biometrik)',
    iotLayer: 'POS Terminal',
    successRatePct: 96.0,
    meanLatencyMs: 3625.0,
    weightedEventResponseMs: 351.2,
    baselineGasDoc: 51_200,
  },
  {
    id: 'package_escrow',
    scenario: 'Paket Wisata Multi-Milestone',
    iotLayer: 'Event Orchestrator',
    successRatePct: 98.0,
    meanLatencyMs: 3523.1,
    weightedEventResponseMs: 346.1,
    baselineGasDoc: 68_450,
  },
];

export const CONTRACT_GUIDE: Record<
  ContractKey,
  {
    title: string;
    role: string;
    subbab53Issue: string;
    v2Remediation: string;
  }
> = {
  SmartReservation: {
    title: 'SmartReservation.sol',
    role: 'Registrasi dan verifikasi pemesanan wisata pada arsitektur V1.',
    subbab53Issue:
      'Menyimpan string nama, tanggal, dan hotel penuh di storage on-chain sehingga memicu konsumsi gas tinggi.',
    v2Remediation:
      'Memindahkan atribut deskriptif ke off-chain dan menambatkan bytes32 hash pada struct terkemas (packed).',
  },
  TourEscrow: {
    title: 'TourEscrow.sol',
    role: 'Kontrak escrow per layanan pada arsitektur V1.',
    subbab53Issue:
      'Kontrak asli TourEscrow.sol tidak memiliki konstruktor inisialisasi maupun receive() payable; varian dasar juga belum menegakkan otorisasi pemanggil, idempotensi eventId, serta resolusi sengketa.',
    v2Remediation:
      'Menambahkan konstruktor eksplisit, onlyVerifier RBAC, mapping processedEvents[eventId], ReentrancyGuard, validasi deposit == alokasi, dan raiseDispute().',
  },
  TourPackageEscrow: {
    title: 'TourPackageEscrow.sol',
    role: 'Kontrak escrow paket multi-aktivitas / multi-milestone.',
    subbab53Issue:
      'setPackage() belum membatasi pemanggil dan belum memvalidasi sum(allocations) == msg.value; finalizeJourney() memungkinkan penarikan prematur sebelum layanan selesai.',
    v2Remediation:
      'Menerapkan guard onlyOwner + single-initialization, invarian alokasi, proteksi rug-pull sebelum tenggat, claimExpiredRefund() pasca-tenggat, ReentrancyGuard, serta completeActivitiesBatch().',
  },
  TraceabilityTransaction: {
    title: 'TraceabilityTransaction.sol',
    role: 'Pencatatan jejak audit transaksi lintas aktor pariwisata.',
    subbab53Issue:
      'Menyimpan string txType dan nodeRef di setiap record on-chain tanpa otorisasi penulis maupun batching.',
    v2Remediation:
      'Menggunakan kode tipe uint8, nodeRefHash bytes32, packed struct, guard penulis terotorisasi, dan recordTransactionsBatch().',
  },
};

export const SUBBAB_53_LIMITATIONS = [
  {
    id: 'lim-1',
    ref: 'Temuan V1 · 01',
    title: 'Inisialisasi & Otorisasi Pemanggil pada Escrow',
    detail:
      'TourEscrow.sol asli non-executable karena ketiadaan mekanisme inisialisasi, sementara TourPackageEscrow.setPackage() dan pencatatan jejak belum dibatasi peran pemanggil maupun idempotensi eventId.',
  },
  {
    id: 'lim-2',
    ref: 'Temuan V1 · 02',
    title: 'Invarian Alokasi & Keamanan Transisi Status',
    detail:
      'V1 belum memeriksa kesetaraan sum(allocations) == msg.value serta memperbolehkan finalizeJourney() menarik seluruh deposit sebelum milestone layanan selesai.',
  },
  {
    id: 'lim-3',
    ref: 'Temuan V1 · 03',
    title: 'Beban Penyimpanan String On-Chain',
    detail:
      'Penyimpanan string deskriptif pada SmartReservation dan TraceabilityTransaction meningkatkan gasUsed per transaksi dan membatasi kapasitas pengemasan blok.',
  },
  {
    id: 'lim-4',
    ref: 'Temuan V1 · 04',
    title: 'Mekanisme Sengketa, Timeout & Batas Kepercayaan Oracle',
    detail:
      'Diperlukan jendela sengketa dan refund pasca-tenggat untuk mencegah penguncian dana, sementara integritas fisik peristiwa IoT dengan kunci sah tetap berada di batas kepercayaan oracle.',
  },
];

export interface PlsSemConstructItem {
  code: string;
  construct: string;
  statement: string;
  mean: number;
  sd: number;
  outerLoading: number;
  status: string;
}

export interface PlsSemPathResult {
  path: string;
  label: string;
  coefficient: number;
  sampleMean: number;
  sd: number;
  tStat: number;
  pValueLabel: string;
  ci95: string;
  vif: number;
  fSquared: number;
  significant: boolean;
}

export interface DeveloperItemStat {
  code: string;
  construct: string;
  statement: string;
  mean: number;
  median: number;
  sd: number;
  meanInternal: number;
  meanExternal: number;
}

export interface OpenEndedTheme {
  theme: string;
  frequency: number;
  sampleSummary: string;
}

export const EMPIRICAL_INSTRUMENT_SUMMARY = {
  stakeholderSurvey: {
    title: 'Survei Persepsi Pelaku Wisata (Model Struktural PLS-SEM)',
    statusLabel: 'Data Empiris Terisi (n = 187)',
    sampleSize: 187,
    bootstrapSubsamples: 10_000,
    rSquaredNA: 0.447,
    rSquaredAdjustedNA: 0.432,
    maxHtmt: 0.645,
    note: 'Seluruh 18 butir valid (outer loading 0,780–0,891; CR 0,867–0,903; AVE 0,686–0,757), kriteria Fornell-Larcker & HTMT maksimum 0,580–0,645 (< 0,85) terpenuhi, dan VIF struktural 1,37–1,64 bebas kolinearitas.',
  },
  developerEvaluation: {
    title: 'Evaluasi Arsitektur Panel Pengembang Blockchain',
    statusLabel: 'Data Empiris Terisi (n = 22)',
    totalN: 22,
    internalN: 9,
    externalN: 13,
    minExperienceYears: 2,
    note: 'Mencakup 6 dimensi kualitas perangkat lunak & arsitektur (KF: 4,20; IO: 3,97; KK: 3,52; PM: 3,71; EK: 3,92; KI: 3,64). Dimensi Keamanan Kontrak & Batas Kepercayaan (KK: 3,52) menjadi skor terendah dan mendasari perbaikan V2.',
  },
};

export const PLS_SEM_CONSTRUCT_SUMMARY = [
  { code: 'KM', name: 'Keamanan', sqrtAve: 0.850, cronbachAlpha: 0.809, compositeReliability: 0.886, ave: 0.722, htmtMax: 0.645, meanRange: '4,03–4,10', loadingRange: '0,799–0,879' },
  { code: 'PR', name: 'Proses', sqrtAve: 0.852, cronbachAlpha: 0.812, compositeReliability: 0.888, ave: 0.726, htmtMax: 0.606, meanRange: '3,88–3,97', loadingRange: '0,835–0,870' },
  { code: 'KT', name: 'Ketersediaan', sqrtAve: 0.828, cronbachAlpha: 0.776, compositeReliability: 0.867, ave: 0.686, htmtMax: 0.606, meanRange: '3,66–3,70', loadingRange: '0,780–0,870' },
  { code: 'KP', name: 'Kepercayaan', sqrtAve: 0.851, cronbachAlpha: 0.810, compositeReliability: 0.888, ave: 0.725, htmtMax: 0.580, meanRange: '3,95–4,09', loadingRange: '0,816–0,889' },
  { code: 'KG', name: 'Kegunaan', sqrtAve: 0.870, cronbachAlpha: 0.839, compositeReliability: 0.903, ave: 0.757, htmtMax: 0.625, meanRange: '3,83–3,87', loadingRange: '0,842–0,891' },
  { code: 'NA', name: 'Niat Adopsi', sqrtAve: 0.860, cronbachAlpha: 0.823, compositeReliability: 0.894, ave: 0.739, htmtMax: 0.645, meanRange: '3,90–3,94', loadingRange: '0,823–0,886' },
];

export const PLS_SEM_ITEMS: PlsSemConstructItem[] = [
  { code: 'KM1', construct: 'Keamanan', statement: 'Data reservasi dan pembayaran terlindungi dari akses tidak berwenang.', mean: 4.10, sd: 0.70, outerLoading: 0.869, status: 'Valid' },
  { code: 'KM2', construct: 'Keamanan', statement: 'Catatan transaksi tidak dapat diubah secara sepihak.', mean: 4.03, sd: 0.74, outerLoading: 0.879, status: 'Valid' },
  { code: 'KM3', construct: 'Keamanan', statement: 'Dana escrow hanya dilepas setelah layanan terverifikasi selesai.', mean: 4.05, sd: 0.69, outerLoading: 0.799, status: 'Valid' },
  { code: 'PR1', construct: 'Proses', statement: 'Alur dari reservasi hingga penyelesaian pembayaran mudah diikuti.', mean: 3.88, sd: 0.73, outerLoading: 0.851, status: 'Valid' },
  { code: 'PR2', construct: 'Proses', statement: 'Mengurangi pekerjaan rekonsiliasi pembayaran manual antarmitra.', mean: 3.94, sd: 0.78, outerLoading: 0.835, status: 'Valid' },
  { code: 'PR3', construct: 'Proses', statement: 'Memberi kepastian status pembayaran setiap penyedia dalam satu paket.', mean: 3.97, sd: 0.81, outerLoading: 0.870, status: 'Valid' },
  { code: 'KT1', construct: 'Ketersediaan', statement: 'Sistem dapat diakses kapan pun dibutuhkan.', mean: 3.70, sd: 0.75, outerLoading: 0.870, status: 'Valid' },
  { code: 'KT2', construct: 'Ketersediaan', statement: 'Tetap andal saat volume transaksi tinggi (musim liburan/event).', mean: 3.66, sd: 0.77, outerLoading: 0.833, status: 'Valid' },
  { code: 'KT3', construct: 'Ketersediaan', statement: 'Waktu konfirmasi transaksi dapat diterima untuk operasional usaha.', mean: 3.67, sd: 0.78, outerLoading: 0.780, status: 'Valid' },
  { code: 'KP1', construct: 'Kepercayaan', statement: 'Catatan transaksi mencerminkan kejadian layanan sebenarnya.', mean: 4.05, sd: 0.75, outerLoading: 0.849, status: 'Valid' },
  { code: 'KP2', construct: 'Kepercayaan', statement: 'Membagi pembayaran kepada setiap penyedia secara adil sesuai kesepakatan.', mean: 3.95, sd: 0.70, outerLoading: 0.889, status: 'Valid' },
  { code: 'KP3', construct: 'Kepercayaan', statement: 'Lebih bersedia bermitra dengan penyedia lain yang belum dikenal.', mean: 4.09, sd: 0.69, outerLoading: 0.816, status: 'Valid' },
  { code: 'KG1', construct: 'Kegunaan', statement: 'Alur kerja sistem mudah dipahami.', mean: 3.86, sd: 0.69, outerLoading: 0.876, status: 'Valid' },
  { code: 'KG2', construct: 'Kegunaan', statement: 'Dapat digunakan tanpa harus memahami teknis blockchain.', mean: 3.83, sd: 0.80, outerLoading: 0.891, status: 'Valid' },
  { code: 'KG3', construct: 'Kegunaan', statement: 'Sesuai dengan cara kerja yang berlaku di usaha atau organisasi.', mean: 3.87, sd: 0.77, outerLoading: 0.842, status: 'Valid' },
  { code: 'NA1', construct: 'Niat Adopsi', statement: 'Berniat mencoba sistem apabila tersedia bagi usaha/organisasi.', mean: 3.94, sd: 0.79, outerLoading: 0.886, status: 'Valid' },
  { code: 'NA2', construct: 'Niat Adopsi', statement: 'Bersedia menggunakan sistem dalam uji coba bersama mitra.', mean: 3.92, sd: 0.78, outerLoading: 0.868, status: 'Valid' },
  { code: 'NA3', construct: 'Niat Adopsi', statement: 'Merekomendasikan sistem kepada mitra/rekan industri pariwisata.', mean: 3.90, sd: 0.74, outerLoading: 0.823, status: 'Valid' },
];

export const PLS_SEM_PATH_RESULTS: PlsSemPathResult[] = [
  {
    path: 'KM → NA',
    label: 'Keamanan → Niat Adopsi',
    coefficient: 0.293,
    sampleMean: 0.293,
    sd: 0.067,
    tStat: 4.55,
    pValueLabel: '< 0,001',
    ci95: '[0,152; 0,413]',
    vif: 1.51,
    fSquared: 0.095,
    significant: true,
  },
  {
    path: 'KG → NA',
    label: 'Kegunaan → Niat Adopsi',
    coefficient: 0.258,
    sampleMean: 0.258,
    sd: 0.070,
    tStat: 3.77,
    pValueLabel: '< 0,001',
    ci95: '[0,118; 0,390]',
    vif: 1.48,
    fSquared: 0.079,
    significant: true,
  },
  {
    path: 'KP → NA',
    label: 'Kepercayaan → Niat Adopsi',
    coefficient: 0.212,
    sampleMean: 0.212,
    sd: 0.063,
    tStat: 3.49,
    pValueLabel: '< 0,001',
    ci95: '[0,095; 0,340]',
    vif: 1.37,
    fSquared: 0.063,
    significant: true,
  },
  {
    path: 'PR → NA',
    label: 'Proses → Niat Adopsi',
    coefficient: 0.074,
    sampleMean: 0.074,
    sd: 0.064,
    tStat: 1.19,
    pValueLabel: '0,235',
    ci95: '[-0,047; 0,209]',
    vif: 1.51,
    fSquared: 0.007,
    significant: false,
  },
  {
    path: 'KT → NA',
    label: 'Ketersediaan → Niat Adopsi',
    coefficient: 0.049,
    sampleMean: 0.049,
    sd: 0.066,
    tStat: 0.76,
    pValueLabel: '0,448',
    ci95: '[-0,091; 0,168]',
    vif: 1.64,
    fSquared: 0.002,
    significant: false,
  },
];

export const DEVELOPER_EVALUATION_ITEMS: DeveloperItemStat[] = [
  { code: 'KF1', construct: 'Kesesuaian fungsional', statement: 'Fungsi reservasi, escrow, dan keterlacakan mencakup kebutuhan transaksi multi-penyedia.', mean: 4.18, median: 4.00, sd: 0.66, meanInternal: 4.33, meanExternal: 4.08 },
  { code: 'KF2', construct: 'Kesesuaian fungsional', statement: 'Transisi status pada kontrak escrow sudah tepat.', mean: 4.27, median: 4.00, sd: 0.70, meanInternal: 4.44, meanExternal: 4.15 },
  { code: 'KF3', construct: 'Kesesuaian fungsional', statement: 'Mekanisme escrow berbasis milestone sesuai untuk multi-penyedia.', mean: 4.14, median: 4.00, sd: 0.64, meanInternal: 4.33, meanExternal: 4.00 },
  { code: 'IO1', construct: 'Interoperabilitas', statement: 'Mudah diintegrasikan dengan sistem reservasi/pembayaran yang ada.', mean: 4.00, median: 4.00, sd: 0.69, meanInternal: 4.44, meanExternal: 3.69 },
  { code: 'IO2', construct: 'Interoperabilitas', statement: 'Penggunaan REST, SSE, gRPC, dan MQTT sudah tepat dan jelas perannya.', mean: 4.00, median: 4.00, sd: 0.62, meanInternal: 4.33, meanExternal: 3.77 },
  { code: 'IO3', construct: 'Interoperabilitas', statement: 'Sumber peristiwa IoT (QR, RFID, GPS, biometrik) terintegrasi tanpa ubah kontrak.', mean: 3.91, median: 4.00, sd: 0.68, meanInternal: 4.00, meanExternal: 3.85 },
  { code: 'KK1', construct: 'Keamanan & batas kepercayaan', statement: 'Kontrol akses pada fungsi pemicu dan penyelesaian escrow memadai.', mean: 3.45, median: 4.00, sd: 0.74, meanInternal: 3.44, meanExternal: 3.46 },
  { code: 'KK2', construct: 'Keamanan & batas kepercayaan', statement: 'Lapisan verifikasi peristiwa memitigasi risiko oracle, peristiwa palsu, dan ganda.', mean: 3.50, median: 4.00, sd: 0.60, meanInternal: 3.44, meanExternal: 3.54 },
  { code: 'KK3', construct: 'Keamanan & batas kepercayaan', statement: 'Batas kepercayaan komponen on-chain dan off-chain dinyatakan jelas.', mean: 3.59, median: 4.00, sd: 0.59, meanInternal: 3.44, meanExternal: 3.69 },
  { code: 'PM1', construct: 'Kemudahan pemeliharaan', statement: 'Pemisahan kontrak reservasi, escrow, dan keterlacakan memudahkan pemeliharaan.', mean: 3.68, median: 4.00, sd: 0.72, meanInternal: 3.78, meanExternal: 3.62 },
  { code: 'PM2', construct: 'Kemudahan pemeliharaan', statement: 'Aturan penyelesaian dapat diperbarui tanpa mengganggu transaksi berjalan.', mean: 3.59, median: 4.00, sd: 0.59, meanInternal: 3.78, meanExternal: 3.46 },
  { code: 'PM3', construct: 'Kemudahan pemeliharaan', statement: 'Dokumentasi arsitektur dan kontrak memadai untuk tim lain.', mean: 3.86, median: 4.00, sd: 0.56, meanInternal: 4.00, meanExternal: 3.77 },
  { code: 'EK1', construct: 'Efisiensi kinerja & biaya', statement: 'Latensi penyelesaian prototipe wajar untuk layanan pariwisata.', mean: 3.86, median: 4.00, sd: 0.83, meanInternal: 3.89, meanExternal: 3.85 },
  { code: 'EK2', construct: 'Efisiensi kinerja & biaya', statement: 'Konsumsi gas fungsi escrow wajar dibanding manfaat koordinasi.', mean: 3.95, median: 4.00, sd: 0.84, meanInternal: 3.78, meanExternal: 4.08 },
  { code: 'EK3', construct: 'Efisiensi kinerja & biaya', statement: 'Pemisahan jalur transfer langsung dan jalur escrow merupakan rancangan tepat.', mean: 3.95, median: 4.00, sd: 0.58, meanInternal: 3.78, meanExternal: 4.08 },
  { code: 'KI1', construct: 'Kelayakan implementasi', statement: 'Arsitektur siap diuji coba terbatas bersama pelaku wisata.', mean: 3.64, median: 4.00, sd: 0.58, meanInternal: 3.56, meanExternal: 3.69 },
  { code: 'KI2', construct: 'Kelayakan implementasi', statement: 'Dapat dipindahkan ke Layer-2 atau blockchain lain tanpa perubahan besar.', mean: 3.64, median: 4.00, sd: 0.66, meanInternal: 3.44, meanExternal: 3.77 },
  { code: 'KI3', construct: 'Kelayakan implementasi', statement: 'Perbaikan yang dibutuhkan sebelum produksi masih dalam batas wajar.', mean: 3.64, median: 4.00, sd: 0.66, meanInternal: 3.56, meanExternal: 3.69 },
];

export const STAKEHOLDER_OPEN_THEMES: OpenEndedTheme[] = [
  { theme: 'Kebutuhan pelatihan dan pendampingan awal', frequency: 74, sampleSummary: 'Staf perlu dilatih sebelum sistem dipakai saat musim ramai' },
  { theme: 'Kekhawatiran biaya transaksi dan nilai tukar kripto', frequency: 58, sampleSummary: 'Biaya per transaksi perlu pasti dan dalam rupiah' },
  { theme: 'Kebutuhan integrasi dengan sistem yang ada (PMS, OTA, QRIS)', frequency: 51, sampleSummary: 'Sistem harus tersambung ke PMS hotel dan pembayaran QRIS' },
  { theme: 'Kejelasan regulasi dan legalitas', frequency: 43, sampleSummary: 'Perlu kepastian dari regulator terkait aset kripto' },
  { theme: 'Kepercayaan antarmitra meningkat', frequency: 39, sampleSummary: 'Pembayaran ke mitra lebih transparan' },
];

export const DEVELOPER_OPEN_THEMES: OpenEndedTheme[] = [
  { theme: 'Otorisasi pemanggil dan idempotensi peristiwa', frequency: 15, sampleSummary: 'Fungsi pemicu escrow perlu dibatasi peran dan dicegah dipanggil ganda' },
  { theme: 'Audit keamanan sebelum produksi', frequency: 12, sampleSummary: 'Perlu audit eksternal dan uji fuzzing' },
  { theme: 'Pola upgrade kontrak', frequency: 9, sampleSummary: 'Belum ada mekanisme proxy atau versioning' },
  { theme: 'Penyimpanan data string on-chain diganti hash', frequency: 8, sampleSummary: 'Data deskriptif sebaiknya disimpan off-chain' },
  { theme: 'Migrasi ke Layer-2', frequency: 8, sampleSummary: 'Biaya dan kapasitas lebih sesuai di rollup' },
];

export interface JointDisplayRow {
  id: string;
  dimension: string;
  stakeholderEvidence: string;
  developerEvidence: string;
  integrationStatus: 'Divergen' | 'Komplementer' | 'Divergen Sebagian' | 'Konvergen Bersyarat';
  metaInferenceTitle: string;
  metaInferenceDetail: string;
  designLink: string;
}

export const MIXED_METHODS_JOINT_DISPLAY: JointDisplayRow[] = [
  {
    id: 'jd-security',
    dimension: 'Keamanan dan batas kepercayaan',
    stakeholderEvidence:
      'Rerata tertinggi (4,06; SD = 0,60) dan prediktor terkuat niat adopsi (H1 diterima: β = 0,293; t = 4,55; p < 0,001; f² = 0,095).',
    developerEvidence:
      'Dimensi KK skor terendah (3,52; median = 3,83; IQR = 0,92); tema terbuka menuntut otorisasi pemanggil & idempotensi (15) serta audit sebelum produksi (12).',
    integrationStatus: 'Divergen',
    metaInferenceTitle: 'Paradoks Kalibrasi Kepercayaan',
    metaInferenceDetail:
      'Pelaku wisata memercayai jaminan konseptual escrow dan pencatatan on-chain, sementara pengembang melihat celah eksekusi dan risiko oracle pada tingkat kode.',
    designLink: 'Dasar empiris V2 menutup 4 celah V1 dan merumuskan P1 (batas kepercayaan eksplisit), P2 (idempotensi), serta P3–P5.',
  },
  {
    id: 'jd-process',
    dimension: 'Alur proses dan kegunaan operasional',
    stakeholderEvidence:
      'Kegunaan signifikan (H5 diterima: rerata 3,85; β = 0,258; t = 3,77; p < 0,001), sedangkan Proses tinggi (3,93) namun tidak signifikan (H2 ditolak: β = 0,074; p = 0,235). Kebutuhan pelatihan & pendampingan muncul paling sering (74).',
    developerEvidence:
      'Kesesuaian fungsional (KF) tertinggi (4,20; median = 4,33; IQR = 0,67); kemudahan pemeliharaan (PM) moderat (3,71; IQR = 0,33) dengan catatan belum adanya pola upgrade kontrak (9).',
    integrationStatus: 'Komplementer',
    metaInferenceTitle: 'Menjelaskan Penolakan H2 (Proses → Niat Adopsi)',
    metaInferenceDetail:
      'Alur logika escrow dinilai lengkap oleh pengembang dan berguna secara konseptual, namun tidak otomatis mendorong adopsi sebelum pelatihan staf dan prosedur operasional harian siap.',
    designLink: 'Mendasari pemisahan antarmuka aplikasi dari logika kontrak serta prasyarat tata kelola perubahan aturan penyelesaian (P5).',
  },
  {
    id: 'jd-availability',
    dimension: 'Ketersediaan dan interoperabilitas sistem',
    stakeholderEvidence:
      'Ketersediaan rerata terendah (3,68) dan tidak signifikan (H3 ditolak: β = 0,049; p = 0,448); tema terbuka menuntut integrasi langsung ke PMS hotel, OTA, dan QRIS (51).',
    developerEvidence:
      'Interoperabilitas (IO) tinggi (3,97; IQR = 0,58), namun pada butir kemudahan integrasi (IO1) skor internal (4,44) jauh di atas eksternal (3,69); REST/SSE mudah, gRPC/MQTT butuh dokumentasi.',
    integrationStatus: 'Komplementer',
    metaInferenceTitle: 'Menjelaskan Penolakan H3 (Ketersediaan → Niat Adopsi)',
    metaInferenceDetail:
      'Keberhasilan teknis API prototipe belum cukup bagi pelaku usaha selama konektor ke sistem eksisting (PMS/QRIS) dan dokumentasi eksternal belum siap pakai.',
    designLink: 'Mengonfirmasi perlunya lapisan middleware standar dan integrasi bertahap tanpa mengubah kontrak inti (P1).',
  },
  {
    id: 'jd-cost',
    dimension: 'Efisiensi kinerja dan biaya transaksi',
    stakeholderEvidence:
      'Kekhawatiran biaya transaksi dan fluktuasi nilai tukar kripto dalam Rupiah muncul pada 58 responden (ilustrasi biaya simulasi Rp80.889 pada L1).',
    developerEvidence:
      'Efisiensi kinerja & biaya (EK) dinilai baik (3,92; IQR = 0,67), disertai rekomendasi penggantian string on-chain ke hash (8) dan migrasi ke Layer-2 (8).',
    integrationStatus: 'Divergen Sebagian',
    metaInferenceTitle: 'Kesenjangan Efisiensi Teknis vs. Kelayakan Ekonomi',
    metaInferenceDetail:
      'Optimasi V2 memangkas gas reservasi 60,1% dan keterlacakan 53,2%, tetapi penghematan gas di L1 belum menjamin kepastian biaya dalam Rupiah di sisi pelaku usaha.',
    designLink: 'Melandasi P6 (minimisasi data on-chain), P7 (escrow selektif), serta rekomendasi migrasi Layer-2 dan kajian stablecoin.',
  },
  {
    id: 'jd-adoption',
    dimension: 'Kepercayaan antarmitra dan kelayakan adopsi',
    stakeholderEvidence:
      'Kepercayaan signifikan (H4 diterima: rerata 4,03; β = 0,212; t = 3,49; p < 0,001); Niat adopsi tinggi (3,92; R² = 0,447). Transparansi mitra meningkat (39), tetapi 43 responden menuntut kejelasan regulasi.',
    developerEvidence:
      'Kelayakan implementasi (KI) moderat (3,64; median = 3,67; IQR = 0,67): dinilai layak untuk uji coba terbatas dengan syarat penguatan keamanan pra-produksi dan migrasi Layer-2.',
    integrationStatus: 'Konvergen Bersyarat',
    metaInferenceTitle: 'Kelayakan Teknis dengan Adopsi Bersyarat',
    metaInferenceDetail:
      'Kedua kelompok menyepakati nilai koordinasi sistem bagi kepercayaan antarmitra, sekaligus sepakat penerapan produksi penuh bergantung pada prasyarat teknis dan regulasi.',
    designLink: 'Mengukuhkan posisi akhir penelitian: layak secara teknis dengan adopsi bersyarat dan uji coba lapangan bertahap.',
  },
];

export interface FoundryOriginalGasEntry {
  fn: string;
  n: number;
  mean: number | null;
  min: number | null;
  max: number | null;
  note?: string;
}

export const FOUNDRY_ORIGINAL_GAS_BASELINE: FoundryOriginalGasEntry[] = [
  { fn: 'SmartReservation.makeReservation()', n: 30, mean: 173_409, min: 172_823, max: 189_923 },
  { fn: 'TraceabilityTransaction.recordTransaction()', n: 30, mean: 257_776.6, min: 257_195, max: 274_307 },
  { fn: 'TourPackageEscrow.completeActivity()', n: 30, mean: 80_245.1, min: 61_903, max: 86_915 },
  { fn: 'TourPackageEscrow.setPackage() (4 vendor)', n: 30, mean: 303_538.4, min: 303_530, max: 303_542 },
  {
    fn: 'TourEscrow.triggerEvent()',
    n: 30,
    mean: null,
    min: null,
    max: null,
    note: 'REVERT: Invalid service index (tidak ada konstruktor/setter pada TourEscrow.sol asli)',
  },
];

export interface AnvilOriginalLoadEntry {
  workload: 'Reservation (SmartReservation.sol)' | 'Traceability (TraceabilityTransaction.sol)' | 'Escrow (TourPackageEscrow.sol)';
  fnSignature: 'makeReservation()' | 'recordTransaction()' | 'completeActivity()';
  rateTps: number;
  n: number;
  success: number;
  failed: number;
  successPct: number;
  achievedTps: number;
  meanLatencySec: number;
  p95LatencySec: number;
  meanLatencyMs: number;
  meanGas: number;
  maxBlockUtilPct: number;
  meanBlockUtilPct: number;
}

export const ANVIL_LOADTEST_SUMMARY = {
  totalSubmitted: 11_088,
  totalConfirmed: 10_792,
  totalTimedOut: 296,
  reservationMaxTps: 13.3,
  traceabilityMaxTps: 9.7,
  escrowMaxRateTps: 40,
  slotSeconds: 12,
  blockGasLimit: 30_000_000,
};

export const ANVIL_ORIGINAL_LOADTEST_BASELINE: AnvilOriginalLoadEntry[] = [
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnSignature: 'makeReservation()',
    rateTps: 2,
    n: 96,
    success: 96,
    failed: 0,
    successPct: 100.0,
    achievedTps: 2.0,
    meanLatencySec: 6.6,
    p95LatencySec: 11.6,
    meanLatencyMs: 6644.1,
    meanGas: 189_945,
    maxBlockUtilPct: 17.1,
    meanBlockUtilPct: 15.2,
  },
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnSignature: 'makeReservation()',
    rateTps: 5,
    n: 240,
    success: 240,
    failed: 0,
    successPct: 100.0,
    achievedTps: 4.99,
    meanLatencySec: 6.8,
    p95LatencySec: 11.7,
    meanLatencyMs: 6800.0,
    meanGas: 183_125,
    maxBlockUtilPct: 45.5,
    meanBlockUtilPct: 45.5,
  },
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnSignature: 'makeReservation()',
    rateTps: 10,
    n: 480,
    success: 480,
    failed: 0,
    successPct: 100.0,
    achievedTps: 7.98,
    meanLatencySec: 6.2,
    p95LatencySec: 11.6,
    meanLatencyMs: 6155.8,
    meanGas: 181_418,
    maxBlockUtilPct: 76.0,
    meanBlockUtilPct: 58.1,
  },
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnSignature: 'makeReservation()',
    rateTps: 20,
    n: 960,
    success: 960,
    failed: 0,
    successPct: 100.0,
    achievedTps: 13.29,
    meanLatencySec: 16.8,
    p95LatencySec: 61.3,
    meanLatencyMs: 16827.7,
    meanGas: 181_429,
    maxBlockUtilPct: 99.7,
    meanBlockUtilPct: 96.8,
  },
  {
    workload: 'Reservation (SmartReservation.sol)',
    fnSignature: 'makeReservation()',
    rateTps: 40,
    n: 1920,
    success: 1920,
    failed: 0,
    successPct: 100.0,
    achievedTps: 13.32,
    meanLatencySec: 48.5,
    p95LatencySec: 112.9,
    meanLatencyMs: 48450.0,
    meanGas: 173_155,
    maxBlockUtilPct: 99.7,
    meanBlockUtilPct: 92.3,
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnSignature: 'recordTransaction()',
    rateTps: 2,
    n: 96,
    success: 96,
    failed: 0,
    successPct: 100.0,
    achievedTps: 1.6,
    meanLatencySec: 6.0,
    p95LatencySec: 11.7,
    meanLatencyMs: 6000.0,
    meanGas: 257_385,
    maxBlockUtilPct: 26.6,
    meanBlockUtilPct: 26.6,
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnSignature: 'recordTransaction()',
    rateTps: 5,
    n: 240,
    success: 240,
    failed: 0,
    successPct: 100.0,
    achievedTps: 4.99,
    meanLatencySec: 6.4,
    p95LatencySec: 11.5,
    meanLatencyMs: 6400.0,
    meanGas: 257_207,
    maxBlockUtilPct: 58.3,
    meanBlockUtilPct: 58.3,
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnSignature: 'recordTransaction()',
    rateTps: 10,
    n: 480,
    success: 480,
    failed: 0,
    successPct: 100.0,
    achievedTps: 8.0,
    meanLatencySec: 7.3,
    p95LatencySec: 12.1,
    meanLatencyMs: 7253.2,
    meanGas: 257_207,
    maxBlockUtilPct: 99.5,
    meanBlockUtilPct: 82.3,
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnSignature: 'recordTransaction()',
    rateTps: 20,
    n: 960,
    success: 960,
    failed: 0,
    successPct: 100.0,
    achievedTps: 8.88,
    meanLatencySec: 32.7,
    p95LatencySec: 89.3,
    meanLatencyMs: 32671.5,
    meanGas: 257_207,
    maxBlockUtilPct: 99.5,
    meanBlockUtilPct: 91.5,
  },
  {
    workload: 'Traceability (TraceabilityTransaction.sol)',
    fnSignature: 'recordTransaction()',
    rateTps: 40,
    n: 1920,
    success: 1624,
    failed: 296,
    successPct: 84.6,
    achievedTps: 9.74,
    meanLatencySec: 64.9,
    p95LatencySec: 149.7,
    meanLatencyMs: 64947.9,
    meanGas: 257_217,
    maxBlockUtilPct: 99.5,
    meanBlockUtilPct: 99.5,
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnSignature: 'completeActivity()',
    rateTps: 2,
    n: 96,
    success: 96,
    failed: 0,
    successPct: 100.0,
    achievedTps: 2.0,
    meanLatencySec: 6.7,
    p95LatencySec: 11.6,
    meanLatencyMs: 6700.0,
    meanGas: 61_912,
    maxBlockUtilPct: 5.6,
    meanBlockUtilPct: 5.6,
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnSignature: 'completeActivity()',
    rateTps: 5,
    n: 240,
    success: 240,
    failed: 0,
    successPct: 100.0,
    achievedTps: 4.99,
    meanLatencySec: 6.8,
    p95LatencySec: 11.7,
    meanLatencyMs: 6800.0,
    meanGas: 61_912,
    maxBlockUtilPct: 15.3,
    meanBlockUtilPct: 15.3,
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnSignature: 'completeActivity()',
    rateTps: 10,
    n: 480,
    success: 480,
    failed: 0,
    successPct: 100.0,
    achievedTps: 7.99,
    meanLatencySec: 6.1,
    p95LatencySec: 11.6,
    meanLatencyMs: 6100.0,
    meanGas: 61_912,
    maxBlockUtilPct: 24.6,
    meanBlockUtilPct: 24.6,
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnSignature: 'completeActivity()',
    rateTps: 20,
    n: 960,
    success: 960,
    failed: 0,
    successPct: 100.0,
    achievedTps: 19.94,
    meanLatencySec: 6.1,
    p95LatencySec: 11.6,
    meanLatencyMs: 6115.0,
    meanGas: 61_912,
    maxBlockUtilPct: 51.8,
    meanBlockUtilPct: 49.5,
  },
  {
    workload: 'Escrow (TourPackageEscrow.sol)',
    fnSignature: 'completeActivity()',
    rateTps: 40,
    n: 1920,
    success: 1920,
    failed: 0,
    successPct: 100.0,
    achievedTps: 31.89,
    meanLatencySec: 6.5,
    p95LatencySec: 11.8,
    meanLatencyMs: 6476.1,
    meanGas: 61_912,
    maxBlockUtilPct: 97.4,
    meanBlockUtilPct: 79.2,
  },
];

export interface Lampiran6LoadRow {
  fungsi: 'Reservasi' | 'Keterlacakan' | 'Escrow';
  rateTps: number;
  blocks: number;
  durationSec: number;
  medianSec: number;
  minSec: number;
  maxSec: number;
  sdSec: number;
}

export const LAMPIRAN_6_DETAIL_LOADTEST: Lampiran6LoadRow[] = [
  { fungsi: 'Reservasi', rateTps: 2, blocks: 4, durationSec: 48.1, medianSec: 6.7, minSec: 0.5, maxSec: 12.1, sdSec: 3.3 },
  { fungsi: 'Reservasi', rateTps: 5, blocks: 4, durationSec: 48.1, medianSec: 7.2, minSec: 0.1, maxSec: 12.1, sdSec: 3.4 },
  { fungsi: 'Reservasi', rateTps: 10, blocks: 5, durationSec: 60.2, medianSec: 5.7, minSec: 0.2, maxSec: 12.3, sdSec: 3.5 },
  { fungsi: 'Reservasi', rateTps: 20, blocks: 6, durationSec: 72.2, medianSec: 9.8, minSec: 3.5, maxSec: 63.6, sdSec: 16.9 },
  { fungsi: 'Reservasi', rateTps: 40, blocks: 12, durationSec: 144.1, medianSec: 38.3, minSec: 6.5, maxSec: 132.5, sdSec: 38.3 },
  { fungsi: 'Keterlacakan', rateTps: 2, blocks: 5, durationSec: 60.0, medianSec: 5.7, minSec: 0.4, maxSec: 11.8, sdSec: 3.6 },
  { fungsi: 'Keterlacakan', rateTps: 5, blocks: 4, durationSec: 48.1, medianSec: 6.6, minSec: 0.3, maxSec: 12.1, sdSec: 3.5 },
  { fungsi: 'Keterlacakan', rateTps: 10, blocks: 5, durationSec: 60.0, medianSec: 7.0, minSec: 0.2, maxSec: 24.8, sdSec: 4.2 },
  { fungsi: 'Keterlacakan', rateTps: 20, blocks: 9, durationSec: 108.1, medianSec: 14.4, minSec: 6.1, maxSec: 97.4, sdSec: 30.0 },
  { fungsi: 'Keterlacakan', rateTps: 40, blocks: 14, durationSec: 166.7, medianSec: 59.1, minSec: 8.0, maxSec: 161.0, sdSec: 48.7 },
  { fungsi: 'Escrow', rateTps: 2, blocks: 4, durationSec: 48.1, medianSec: 6.7, minSec: 0.5, maxSec: 12.1, sdSec: 3.3 },
  { fungsi: 'Escrow', rateTps: 5, blocks: 4, durationSec: 48.1, medianSec: 7.2, minSec: 0.2, maxSec: 12.1, sdSec: 3.4 },
  { fungsi: 'Escrow', rateTps: 10, blocks: 5, durationSec: 60.0, medianSec: 5.6, minSec: 0.2, maxSec: 12.1, sdSec: 3.5 },
  { fungsi: 'Escrow', rateTps: 20, blocks: 4, durationSec: 48.1, medianSec: 6.1, minSec: 0.3, maxSec: 12.2, sdSec: 3.4 },
  { fungsi: 'Escrow', rateTps: 40, blocks: 5, durationSec: 60.2, medianSec: 6.4, minSec: 0.4, maxSec: 12.4, sdSec: 3.5 },
];


