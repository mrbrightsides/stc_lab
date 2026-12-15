import {
  DEVELOPER_EVALUATION_ITEMS,
  DEVELOPER_OPEN_THEMES,
  EMPIRICAL_INSTRUMENT_SUMMARY,
  MIXED_METHODS_JOINT_DISPLAY,
  PLS_SEM_PATH_RESULTS,
  STAKEHOLDER_OPEN_THEMES,
} from '../data/dissertationBaselines';
import type {
  AttackSuiteResponse,
  BenchmarkResponse,
  BlockPackingResponse,
  ContractKey,
  ContractSourceFile,
} from '../types/lab';

export function formatInt(val: number): string {
  return Math.round(val).toLocaleString('id-ID');
}

export function formatDecimal(val: number, digits = 2): string {
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatIdr(val: number): string {
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

export function formatEth(val: number, digits = 6): string {
  return `${val.toFixed(digits)} ETH`;
}

export function formatWeiToEth(weiStr: string): string {
  const num = Number(weiStr) / 1e18;
  if (!Number.isFinite(num) || num === 0) return '0 ETH';
  return `${num.toFixed(4)} ETH`;
}

export function buildBab4MarkdownReport(params: {
  benchmark: BenchmarkResponse | null;
  attacks: AttackSuiteResponse | null;
  blockPacking: BlockPackingResponse | null;
  v1Contracts: Record<ContractKey, ContractSourceFile>;
}): string {
  const { benchmark, attacks, blockPacking, v1Contracts } = params;
  const lines: string[] = [];

  lines.push('# Laporan Verifikasi Teknis & Empiris STC Lab');
  lines.push('');
  lines.push(
    'Dokumen ini diekspor otomatis dari **STC Lab** menggunakan eksekusi EVM lokal terukur (`@ethereumjs/vm` + `solc`).',
  );
  lines.push('');

  lines.push('## 1. Status Sumber Kontrak V1');
  lines.push('');
  lines.push('| Kontrak | File | Status Sumber |');
  lines.push('| --- | --- | --- |');
  (Object.keys(v1Contracts) as ContractKey[]).forEach((k) => {
    const c = v1Contracts[k];
    const label = c.origin === 'rekonstruksi' ? 'REKONSTRUKSI (Cadangan Spesifikasi V1)' : 'ASLI (.sol Diunggah)';
    lines.push(`| ${k} | \`${c.fileName}\` | ${label} |`);
  });
  lines.push('');

  if (benchmark) {
    lines.push('## 2. Tabel Pengukuran Gas (`gasUsed` Receipt EVM, n >= 30 Ulangan per Fungsi)');
    lines.push('');
    lines.push(
      `- **Compiler**: \`solc v${benchmark.solcVersion}\` · **EVM Hardfork**: \`${benchmark.settings.evmHardfork}\` · **Optimizer**: \`${benchmark.settings.optimizerEnabled ? `enabled (runs=${benchmark.settings.optimizerRuns})` : 'disabled'}\` · **Replikasi**: \`n = ${benchmark.replications}\` per fungsi`,
    );
    lines.push(
      `- **Parameter Biaya Simulasi L1**: \`${benchmark.gasPriceGwei} Gwei\` · Kurs \`${formatIdr(benchmark.ethIdrRate)}/ETH\``,
    );
    lines.push('');
    lines.push(
      '| Varian / Fungsi | Asal | n | Rerata `gasUsed` | Median | SD | Min–Maks | P95 | Biaya L1 (IDR) | Delta vs V1 |',
    );
    lines.push('| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |');
    for (const r of benchmark.rows) {
      const orig =
        r.origin === 'rekonstruksi'
          ? 'REKONSTRUKSI'
          : r.origin === 'uploaded'
            ? 'ASLI'
            : r.origin === 'v2_hardened'
              ? 'V2 Hardened'
              : 'EVM Intrinsik';
      const delta = r.deltaVsV1Pct === null ? '—' : `${r.deltaVsV1Pct > 0 ? '+' : ''}${r.deltaVsV1Pct}%`;
      lines.push(
        `| ${r.label} (\`${r.functionSignature}\`) | ${orig} | ${r.stats.n} | ${formatDecimal(r.stats.mean, 1)} | ${formatDecimal(r.stats.median, 1)} | ${formatDecimal(r.stats.sd, 1)} | ${formatInt(r.stats.min)}–${formatInt(r.stats.max)} | ${formatDecimal(r.stats.p95, 1)} | ${formatIdr(r.l1CostIdr)} | ${delta} |`,
      );
    }
    lines.push('');

    if (benchmark.excludedContracts && benchmark.excludedContracts.length > 0) {
      lines.push('### 2.1 Kontrak V1 Non-Executable (Dikecualikan dari Tabel Gas Fungsi & Block Packing)');
      lines.push('');
      for (const ex of benchmark.excludedContracts) {
        lines.push(
          `- **${ex.contractName}.${ex.functionSignature}** (\`${ex.revertedCount}/${ex.totalAttempts}\` revert \`"${ex.revertReason}"\`, rerata gas transaksi gagal \`${formatDecimal(ex.meanRevertGas, 1)}\`): ${ex.explanation}`,
        );
      }
      lines.push('');
    }
  }

  if (attacks) {
    lines.push('## 3. Matriks Pengujian Batas Kepercayaan (8 Skenario Trust Boundary)');
    lines.push('');
    lines.push(`> ${attacks.offChainVerifierNotice}`);
    lines.push('');
    lines.push(
      `- **Compiler**: \`solc v${attacks.solcVersion}\` · **EVM Hardfork**: \`${attacks.settings.evmHardfork}\` · **Optimizer**: \`${attacks.settings.optimizerEnabled ? `enabled (runs=${attacks.settings.optimizerRuns})` : 'disabled'}\``,
    );
    lines.push('');
    lines.push('| Skenario Ancaman | Target Kontrak | Hasil V1 | gasUsed V1 | Hasil V2 | gasUsed V2 |');
    lines.push('| --- | --- | --- | ---: | --- | ---: |');
    for (const a of attacks.results) {
      lines.push(
        `| ${a.title} | ${a.targetContract} | ${a.v1.verdictLabel} (${formatWeiToEth(a.v1.fundsDrainedWei)}) | ${a.v1.gasUsed ?? '—'} | ${a.v2.verdictLabel} (${formatWeiToEth(a.v2.fundsDrainedWei)}) | ${a.v2.gasUsed ?? '—'} |`,
      );
    }
    lines.push('');

    if (attacks.origSecurityChecks && attacks.origSecurityChecks.length > 0) {
      lines.push('### 3.1 Verifikasi Uji Keamanan Kontrak Asli (`Orig.t.sol` test_A – test_H + Liveness Refund V2)');
      lines.push('');
      lines.push('| Uji | Fokus Keamanan | Kontrak | Hasil V1 | Hasil V2 Hardened |');
      lines.push('| --- | --- | --- | --- | --- |');
      for (const c of attacks.origSecurityChecks) {
        lines.push(`| \`${c.testId}\` | ${c.title} | ${c.targetContract} | **${c.v1Outcome}**: ${c.v1Detail} | **${c.v2Outcome}**: ${c.v2Detail} |`);
      }
      lines.push('');
    }
  }

  if (blockPacking) {
    lines.push('## 4. Simulasi Pengemasan Blok Berbasis Gas Terukur (Non-Empiris)');
    lines.push('');
    lines.push(`> ${blockPacking.nonEmpiricalNotice}`);
    lines.push('');
    lines.push(
      `- **Parameter Slot**: \`${blockPacking.slotSeconds}s\` · **Block Gas Limit**: \`${formatInt(blockPacking.blockGasLimit)}\` · **Compiler**: \`solc v${blockPacking.solcVersion}\` (${blockPacking.settings.evmHardfork})`,
    );
    lines.push('');
    lines.push('| Varian | Rerata `gasUsed` Terukur | Kapasitas Tx/Blok | Batas Teoretis (tx/s) | Tunda Antrean pada 40 tx/s (Rerata / P95) |');
    lines.push('| --- | ---: | ---: | ---: | --- |');
    for (const s of blockPacking.series) {
      const p40 = s.points[s.points.length - 1];
      lines.push(
        `| ${s.label} | ${formatDecimal(s.measuredGasMean, 1)} | ${p40.txPerBlockCap} | ${p40.theoreticalMaxTps} | ${p40.meanQueueDelaySec}s / ${p40.p95QueueDelaySec}s |`,
      );
    }
    lines.push('');
    lines.push(
      '> **Keterbatasan Model Block Packing**: Simulator memprediksi batas kapasitas saturasi secara konsisten dengan uji Anvil empiris (`max ~14,4 tx/s` dan `~9,7 tx/s`), namun cenderung **meremehkan ekor latensi P95 pada beban jenuh 40 tx/s** (reservasi model `85,11s` vs Anvil empiris `112,9s`; traceability model `137,21s` vs Anvil empiris `149,7s`) karena hanya memodelkan antrean slot blok dan belum memodelkan antrean *nonce*/penandatanganan serta batas konkurensi RPC di sisi klien.',
    );
    lines.push('');
  }

  lines.push('## 5. Evaluasi Empiris Eksternal (Survei & Panel Pengembang)');
  lines.push('');
  lines.push(
    `### 5.1 Survei Persepsi Pelaku Wisata — PLS-SEM (\`n = ${EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.sampleSize}\`, ${EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.bootstrapSubsamples.toLocaleString('id-ID')} Subsampel Bootstrapping)`,
  );
  lines.push('');
  lines.push(
    `- **Determinasi Model**: \`R² NA = ${formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredNA, 3)}\` · \`R² adjusted = ${formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.rSquaredAdjustedNA, 3)}\` · **HTMT Maks**: \`${formatDecimal(EMPIRICAL_INSTRUMENT_SUMMARY.stakeholderSurvey.maxHtmt, 3)}\` (< 0,85)`,
  );
  lines.push('');
  lines.push('| Jalur Struktural | Koefisien | SD | t-statistik | p-value | IK 95% | VIF | f² | Status |');
  lines.push('| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |');
  for (const p of PLS_SEM_PATH_RESULTS) {
    lines.push(
      `| ${p.path} (${p.label.split(' → ')[0]}) | ${formatDecimal(p.coefficient, 3)} | ${formatDecimal(p.sd, 3)} | ${formatDecimal(p.tStat, 2)} | ${p.pValueLabel} | ${p.ci95} | ${formatDecimal(p.vif, 2)} | ${formatDecimal(p.fSquared, 3)} | ${p.significant ? 'Signifikan' : 'Tidak signifikan'} |`,
    );
  }
  lines.push('');
  lines.push(
    `### 5.2 Evaluasi Kelompok Pengembang Blockchain (\`n = ${EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.totalN}\`: Internal \`n = ${EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.internalN}\`, Eksternal \`n = ${EMPIRICAL_INSTRUMENT_SUMMARY.developerEvaluation.externalN}\`)`,
  );
  lines.push('');
  lines.push('| Kode | Dimensi | Rerata (n=22) | Median | SD | Internal (n=9) | Eksternal (n=13) |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: |');
  for (const d of DEVELOPER_EVALUATION_ITEMS) {
    lines.push(
      `| ${d.code} | ${d.construct} | ${formatDecimal(d.mean, 2)} | ${formatDecimal(d.median, 2)} | ${formatDecimal(d.sd, 2)} | ${formatDecimal(d.meanInternal, 2)} | ${formatDecimal(d.meanExternal, 2)} |`,
    );
  }
  lines.push('');
  lines.push('### 5.3 Tema Jawaban Terbuka');
  lines.push('');
  lines.push(
    `- **Pelaku Wisata (n = 187)**: ${STAKEHOLDER_OPEN_THEMES.map((t) => `${t.theme} (${t.frequency})`).join('; ')}.`,
  );
  lines.push(
    `- **Pengembang Blockchain (n = 22)**: ${DEVELOPER_OPEN_THEMES.map((t) => `${t.theme} (${t.frequency})`).join('; ')}.`,
  );
  lines.push('');
  lines.push('### 5.4 Sintesis Joint Display Mixed Methods (n = 187 × n = 22)');
  lines.push('');
  lines.push('| Dimensi Sintesis | Pelaku Wisata (n = 187) | Pengembang (n = 22) | Status & Meta-Inferensi | Tautan V2 & P1–P7 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const jd of MIXED_METHODS_JOINT_DISPLAY) {
    lines.push(
      `| ${jd.dimension} | ${jd.stakeholderEvidence} | ${jd.developerEvidence} | **${jd.integrationStatus} — ${jd.metaInferenceTitle}**: ${jd.metaInferenceDetail} | ${jd.designLink} |`,
    );
  }
  lines.push('');

  if (benchmark && attacks) {
    const v1Res = benchmark.rows.find((r) => r.id === 'v1_smart_reservation');
    const v2Res = benchmark.rows.find((r) => r.id === 'v2_smart_reservation_hash');
    const v1Trace = benchmark.rows.find((r) => r.id === 'v1_traceability');
    const v2TraceHash = benchmark.rows.find((r) => r.id === 'v2_traceability_hash');
    const v2TraceBatch = benchmark.rows.find((r) => r.id === 'v2_traceability_batch');
    const v1Pkg = benchmark.rows.find((r) => r.id === 'v1_tour_package_escrow');
    const v2PkgSingle = benchmark.rows.find((r) => r.id === 'v2_tour_package_single');
    const v2PkgBatch = benchmark.rows.find((r) => r.id === 'v2_tour_package_batch');

    lines.push('## 6. Ringkasan Teknis Perbandingan V1 vs V2 Hardened');
    lines.push('');
    lines.push(
      'Pengujian komparatif antara kontrak **V1** (`SmartReservation`, `TourEscrow`, `TourPackageEscrow`, `TraceabilityTransaction`) dan **V2 Hardened** (`SmartReservationV2`, `TourEscrowV2`, `TourPackageEscrowV2`, `TraceabilityTransactionV2`) dikompilasi dengan `solc v' +
        benchmark.solcVersion +
        '` (`' +
        benchmark.settings.evmHardfork +
        '`, optimizer `' +
        (benchmark.settings.optimizerEnabled ? `runs=${benchmark.settings.optimizerRuns}` : 'disabled') +
        '`).',
    );
    lines.push('');
    if (v1Res && v2Res && v1Trace && v2TraceHash && v2TraceBatch) {
      lines.push(
        `Dari sisi efisiensi eksekusi (${benchmark.replications} ulangan receipt EVM), pemindahan atribut string deskriptif ke penyimpanan off-chain dengan penambatan ringkasan \`bytes32\` dan *packed struct* menurunkan rerata konsumsi \`gasUsed\` fungsi \`makeReservation\` dari **${formatDecimal(v1Res.stats.mean, 1)}** menjadi **${formatDecimal(v2Res.stats.mean, 1)} gas** (${v2Res.deltaVsV1Pct}%). Pada kontrak keterlacakan, perubahan serupa menurunkan konsumsi \`recordTransaction\` dari **${formatDecimal(v1Trace.stats.mean, 1)}** menjadi **${formatDecimal(v2TraceHash.stats.mean, 1)} gas** (${v2TraceHash.deltaVsV1Pct}%), dan dengan mekanisme *batching* 3 rekaman per transaksi biaya teramortisasi turun menjadi **${formatDecimal(v2TraceBatch.stats.mean, 1)} gas/rekaman** (${v2TraceBatch.deltaVsV1Pct}%).`,
      );
      lines.push('');
    }
    if (v1Pkg && v2PkgSingle && v2PkgBatch) {
      lines.push(
        `Sebaliknya, penambahan lapisan pengaman pada kontrak escrow paket (\`nonReentrant\`, validasi \`processedEvents[eventId]\`, pemeriksaan tenggat, serta pembatasan pemanggil) menghasilkan kenaikan biaya marginal dari **${formatDecimal(v1Pkg.stats.mean, 1)} gas** pada \`TourPackageEscrow.completeActivity()\` menjadi **${formatDecimal(v2PkgSingle.stats.mean, 1)} gas** (${v2PkgSingle.deltaVsV1Pct && v2PkgSingle.deltaVsV1Pct > 0 ? '+' : ''}${v2PkgSingle.deltaVsV1Pct}%), yang diredam melalui \`completeActivitiesBatch()\` menjadi **${formatDecimal(v2PkgBatch.stats.mean, 1)} gas/milestone** (${v2PkgBatch.deltaVsV1Pct && v2PkgBatch.deltaVsV1Pct > 0 ? '+' : ''}${v2PkgBatch.deltaVsV1Pct}%). Adapun \`TourEscrow.sol\` asli terbukti *non-executable* karena tidak memiliki konstruktor inisialisasi maupun \`receive() payable\` (\`REVERT: Invalid service index\`), sehingga dikecualikan dari statistik fungsi V1 dan diperbaiki pada \`TourEscrowV2\`.`,
      );
      lines.push('');
    }
    lines.push(
      'Dari sisi keamanan dan batas kepercayaan, V2 menutup empat kelemahan utama kontrak V1: (1) menghentikan pembajakan inisialisasi `setPackage()` dengan guard `onlyOwner` dan *single-initialization*; (2) memblokir *rug-pull* `finalizeJourney()` sebelum seluruh layanan selesai sekaligus menyediakan `claimExpiredRefund()` pasca-`journeyDeadline`, resolusi sengketa eksplisit (`TourEscrowV2.resolveDispute` dengan batas waktu 14 hari `disputeDeadline`), serta sengketa terisolasi per *milestone* (`TourPackageEscrowV2.raiseDispute(index, reasonHash)` maksimal 1 kali per *milestone* bagi wisatawan agar tidak membekukan *milestone* lain ataupun *refund* pasca-tenggat); (3) menegakkan invarian total alokasi dana sama dengan `msg.value` saat inisialisasi serta pencatatan otoritas penulis pada `TraceabilityTransactionV2`; dan (4) mengikat setiap eksekusi milestone ke `processedEvents[eventId]` untuk menjamin idempotensi peristiwa IoT. Pengujian perangkat terkompromi dengan kunci sah menegaskan bahwa seluruh perbaikan V2 tetap tunduk pada batas kepercayaan *oracle*, di mana kebenaran fisik peristiwa sebelum transaksi bergantung pada verifikasi off-chain dan tata kelola perangkat.',
    );
    lines.push('');
  }

  return lines.join('\n');
}

export function buildGasCsv(benchmark: BenchmarkResponse): string {
  const header = [
    'run_id',
    'executed_at',
    'solc_version',
    'evm_hardfork',
    'optimizer_enabled',
    'optimizer_runs',
    'row_id',
    'label',
    'contract_name',
    'function_signature',
    'variant_group',
    'origin',
    'n_replications',
    'gas_mean',
    'gas_median',
    'gas_sd',
    'gas_min',
    'gas_max',
    'gas_p95',
    'ci95_low',
    'ci95_high',
    'l1_cost_eth',
    'l1_cost_idr',
    'delta_vs_v1_pct',
    'receipt_gas_samples',
  ].join(',');

  const rows = benchmark.rows.map((r) =>
    [
      benchmark.runId,
      benchmark.executedAt,
      benchmark.solcVersion,
      benchmark.settings.evmHardfork,
      benchmark.settings.optimizerEnabled,
      benchmark.settings.optimizerRuns,
      r.id,
      `"${r.label.replace(/"/g, '""')}"`,
      r.contractName,
      `"${r.functionSignature}"`,
      `"${r.variantGroup}"`,
      r.origin,
      r.stats.n,
      r.stats.mean,
      r.stats.median,
      r.stats.sd,
      r.stats.min,
      r.stats.max,
      r.stats.p95,
      r.stats.ci95Low,
      r.stats.ci95High,
      r.l1CostEth.toFixed(8),
      Math.round(r.l1CostIdr),
      r.deltaVsV1Pct ?? '',
      `"${r.receiptGasSamples.join(';')}"`,
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function buildGasMarkdownReport(benchmark: BenchmarkResponse): string {
  const lines: string[] = [];
  lines.push('# Laporan Pengukuran Gas EVM (V1 vs V2 Hardened)');
  lines.push('');
  lines.push(`- **Run ID**: \`${benchmark.runId}\``);
  lines.push(`- **Waktu Eksekusi**: \`${benchmark.executedAt}\``);
  lines.push(
    `- **Compiler**: \`solc v${benchmark.solcVersion}\` · **EVM Hardfork**: \`${benchmark.settings.evmHardfork}\` · **Optimizer**: \`${benchmark.settings.optimizerEnabled ? `enabled (runs=${benchmark.settings.optimizerRuns})` : 'disabled'}\``,
  );
  lines.push(
    `- **Replikasi**: \`n = ${benchmark.replications}\` ulangan/fungsi · **Gas Price**: \`${benchmark.gasPriceGwei} Gwei\` · **Kurs ETH/IDR**: \`${formatIdr(benchmark.ethIdrRate)}\``,
  );
  lines.push('');
  lines.push(
    '| Varian & Fungsi | Kontrak | Sumber | n | Rerata `gasUsed` | Median | SD | Min–Maks | P95 | Biaya L1 (IDR) | Biaya L1 (ETH) | Delta vs V1 |',
  );
  lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |');

  for (const r of benchmark.rows) {
    const origin =
      r.origin === 'rekonstruksi'
        ? 'REKONSTRUKSI'
        : r.origin === 'uploaded'
          ? 'ASLI'
          : r.origin === 'v2_hardened'
            ? 'V2 Hardened'
            : 'EVM Native';
    const delta =
      r.deltaVsV1Pct === null ? '—' : `${r.deltaVsV1Pct > 0 ? '+' : ''}${r.deltaVsV1Pct}%`;
    lines.push(
      `| ${r.label} (\`${r.functionSignature}\`) | \`${r.contractName}\` | ${origin} | ${r.stats.n} | ${formatDecimal(r.stats.mean, 1)} | ${formatDecimal(r.stats.median, 1)} | ${formatDecimal(r.stats.sd, 1)} | ${formatInt(r.stats.min)}–${formatInt(r.stats.max)} | ${formatDecimal(r.stats.p95, 1)} | ${formatIdr(r.l1CostIdr)} | ${formatEth(r.l1CostEth, 6)} | ${delta} |`,
    );
  }

  if (benchmark.excludedContracts && benchmark.excludedContracts.length > 0) {
    lines.push('');
    lines.push('## Catatan Kontrak Non-Fungsional (Dieksklusi)');
    lines.push('');
    for (const ex of benchmark.excludedContracts) {
      lines.push(
        `- **${ex.contractName}.${ex.functionSignature}**: ${ex.revertedCount}/${ex.totalAttempts} revert (\`"${ex.revertReason}"\`, rerata ${formatDecimal(ex.meanRevertGas, 1)} gasUsed) — ${ex.explanation}`,
      );
    }
  }

  return lines.join('\n');
}

export function buildTrustBoundaryCsv(attacks: AttackSuiteResponse): string {
  const esc = (val: string | number | null | undefined) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;

  const lines: string[] = [];
  lines.push(
    [
      'section',
      'id',
      'title',
      'target_contract',
      'v1_origin',
      'v1_outcome_or_verdict',
      'v1_label_or_detail',
      'v1_gas_used',
      'v1_funds_drained_eth',
      'v1_revert_reason',
      'v2_outcome_or_verdict',
      'v2_label_or_detail',
      'v2_gas_used',
      'v2_funds_drained_eth',
      'v2_revert_reason',
    ].join(','),
  );

  for (const a of attacks.results) {
    lines.push(
      [
        'attack_scenario',
        esc(a.attackId),
        esc(a.title),
        esc(a.targetContract),
        esc(a.v1.contractOrigin),
        esc(a.v1.verdict),
        esc(a.v1.verdictLabel),
        a.v1.gasUsed ?? '',
        esc(formatWeiToEth(a.v1.fundsDrainedWei)),
        esc(a.v1.revertReason ?? ''),
        esc(a.v2.verdict),
        esc(a.v2.verdictLabel),
        a.v2.gasUsed ?? '',
        esc(formatWeiToEth(a.v2.fundsDrainedWei)),
        esc(a.v2.revertReason ?? ''),
      ].join(','),
    );
  }

  if (attacks.origSecurityChecks) {
    for (const c of attacks.origSecurityChecks) {
      lines.push(
        [
          'orig_t_sol_check',
          esc(c.testId),
          esc(c.title),
          esc(c.targetContract),
          esc('orig_vs_v2'),
          esc(c.v1Outcome),
          esc(c.v1Detail),
          '',
          '',
          '',
          esc(c.v2Outcome),
          esc(c.v2Detail),
          '',
          '',
          '',
        ].join(','),
      );
    }
  }

  return lines.join('\n');
}

export function buildTrustBoundaryMarkdownReport(attacks: AttackSuiteResponse): string {
  const lines: string[] = [];
  lines.push('# Laporan Pengujian Trust Boundary EVM (V1 vs V2 Hardened)');
  lines.push('');
  lines.push(
    `- **Compiler**: \`solc v${attacks.solcVersion}\` · **EVM Hardfork**: \`${attacks.settings.evmHardfork}\` · **Optimizer**: \`${attacks.settings.optimizerEnabled ? `enabled (runs=${attacks.settings.optimizerRuns})` : 'disabled'}\``,
  );
  lines.push(`- **Total Skenario**: ${attacks.results.length} vektor ancaman berlapis`);
  lines.push(`- **Catatan Batas Komponen**: ${attacks.offChainVerifierNotice}`);
  lines.push('');
  lines.push('## 1. Matriks Hasil 8 Skenario Trust Boundary');
  lines.push('');
  lines.push('| Vektor Serangan | Kontrak Target | Hasil V1 | gasUsed V1 | Dana Keluar V1 | Hasil V2 Hardened | gasUsed V2 | Dana Keluar V2 |');
  lines.push('| --- | --- | --- | ---: | ---: | --- | ---: | ---: |');

  for (const a of attacks.results) {
    lines.push(
      `| ${a.title} | ${a.targetContract} | ${a.v1.verdictLabel} | ${a.v1.gasUsed !== null ? formatInt(a.v1.gasUsed) : '—'} | ${formatWeiToEth(a.v1.fundsDrainedWei)} | ${a.v2.verdictLabel} | ${a.v2.gasUsed !== null ? formatInt(a.v2.gasUsed) : '—'} | ${formatWeiToEth(a.v2.fundsDrainedWei)} |`,
    );
  }

  if (attacks.origSecurityChecks && attacks.origSecurityChecks.length > 0) {
    lines.push('');
    lines.push('## 2. Verifikasi Uji Keamanan Kontrak Asli (`Orig.t.sol` · test_A – test_H & test_E2)');
    lines.push('');
    lines.push('| Uji | Fokus Keamanan | Kontrak | Hasil V1 | Hasil V2 Hardened |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const c of attacks.origSecurityChecks) {
      lines.push(
        `| \`${c.testId}\` | ${c.title} | ${c.targetContract} | **${c.v1Outcome}**: ${c.v1Detail} | **${c.v2Outcome}**: ${c.v2Detail} |`,
      );
    }
  }

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
