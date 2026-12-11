# STC Lab — SmartTourismChain EVM & Trust Boundary Workbench

Laboratorium pengujian eksperimental untuk kompilasi Solidity, pengukuran `gasUsed` *transaction receipt* EVM lokal, verifikasi batas kepercayaan (*trust boundary*) multi-lapisan, agregasi bukti empiris, dan pemodelan pengemasan blok berbasis gas pada arsitektur **SmartTourismChain (STC Ultimate)**.

---

## Kontrak yang Diuji (V1 vs V2 Hardened)

Workbench memuat file `.sol` asli dari direktori `file sol/` (dengan cadangan `REKONSTRUKSI` apabila file asli belum tersedia) dan membandingkannya terhadap varian **V2 Hardened**:

| Kontrak | Varian V1 (`file sol/`) | Varian V2 Hardened | Fokus Evaluasi |
| :--- | :--- | :--- | :--- |
| **SmartReservation** | `SmartReservation.sol` | `SmartReservationV2` | Penyimpanan *string on-chain* vs *hash* `bytes32` + *packed struct* |
| **TourEscrow** | `TourEscrow.sol` | `TourEscrowV2` | Inisialisasi konstruktor, *Role Guard* (`onlyVerifier`), idempotensi `eventId`, *ReentrancyGuard*, dan resolusi/tenggat sengketa |
| **TourPackageEscrow** | `TourPackageEscrow.sol` | `TourPackageEscrowV2` | Pembatasan `setPackage()`, invarian deposit = total alokasi, pencegahan *rug-pull*, `claimExpiredRefund()`, sengketa terisolasi per *milestone*, serta `completeActivitiesBatch()` |
| **TraceabilityTransaction** | `TraceabilityTransaction.sol` | `TraceabilityTransactionV2` | Penyimpanan *hash* terkompresi, otorisasi penulis, dan `recordTransactionsBatch()` |

---

## Modul Utama Aplikasi

1. **Gas Lab**
   - Mengompilasi sumber Solidity V1 (dapat diunggah atau disunting langsung) dan V2 menggunakan `solc 0.8.24` (konfigurasi *hardfork* `shanghai`/`paris` dan *optimizer runs*).
   - Menjalankan benchmark transaksi berulang pada EVM lokal (`n >= 30` ulangan per fungsi) untuk memperoleh statistik `mean`, `median`, `SD`, `min`, `max`, `P95`, dan interval kepercayaan 95%.
   - Menghitung proyeksi biaya eksekusi di Ethereum L1 dan jaringan Layer-2 (Arbitrum, Optimism, Base, Polygon zkEVM).

2. **Trust Boundary**
   - Menjalankan 8 skenario pengujian keamanan & batas kepercayaan lintas lapisan (IoT/aktor eksternal → *Verifier Off-Chain* → *Smart Contract EVM*) untuk membandingkan perilaku V1 terhadap V2:
     1. *QR Payload & Signature Spoofing*
     2. *GPS Velocity & Geofence Spoofing*
     3. *RFID Replay & Keterikatan `eventId` Milestone*
     4. *Unauthorized Caller*
     5. *Double Execution & Reentrancy Attack* (`MaliciousVendorReentrancy`)
     6. *Compromised IoT with Valid Key* (*Oracle Trust Boundary*)
     7. *Unauthorized Initialization Front-Run* (`setPackage`)
     8. *Premature Finalization Rug-Pull & Deadlock Guard*
   - Menyertakan matriks verifikasi fungsional keamanan V1 vs V2 yang terikat ke skenario `Orig.t.sol`.

3. **Evidence Hub**
   - Menyandingkan baseline simulasi historis Sepolia, uji keamanan Foundry, dan uji beban Anvil dengan hasil eksperimen EVM terkini di lab.
   - Menyajikan rekap instrumen evaluasi empiris eksternal (analisis PLS-SEM pelaku wisata `n = 187`, panel pengembang *blockchain* `n = 22`, dan pengkodean tematik jawaban terbuka).
   - Menyediakan ekspor laporan reproduksibilitas dalam format **Markdown (`.md`)**, **CSV (`n >= 30`)**, dan **JSON**.

4. **Block Packing**
   - Model antrean slot deterministik-analitis berbasis `gasUsed` nyata dari Gas Lab untuk melihat batas kapasitas `tx/blok`, batas teoretis `tx/s`, pemanfaatan gas per slot, serta kurva tunda antrean (`2–40 tx/s`, rerata dan `P95`).
   - Mendukung kustomisasi *slot time*, *block gas limit*, durasi pemodelan, dan *seed* kedatangan Poisson, serta preset perbandingan Ethereum **L1 (12s · 30M gas)** dan **Rollup L2 (2s · 30M gas)**.

---

## Tumpukan Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend & EVM Engine:** Express, `tsx`, `solc` (`0.8.24`), `@ethereumjs/vm`, `@ethereumjs/tx`, `@ethereumjs/common`, `@ethereumjs/blockchain`, `@ethereumjs/statemanager`, `ethers` v6

---

## Endpoint API Backend

Server Express menyajikan antarmuka Vite sekaligus endpoint pengujian EVM berikut:

- `GET /api/contracts/defaults` — Mengambil sumber V1 default (asli dari `file sol/` atau cadangan `REKONSTRUKSI`) serta kontrak V2 Hardened.
- `POST /api/compile` — Mengompilasi seluruh kontrak V1 dan V2 beserta diagnostik `solc` dan ukuran *bytecode*.
- `POST /api/benchmark` — Menjalankan eksekusi transaksi EVM berulang (`>= 30` ulangan) dan mengembalikan statistik `gasUsed` serta proyeksi biaya.
- `POST /api/attack` — Menjalankan 8 skenario *Trust Boundary* dan rangkaian verifikasi keamanan V1 vs V2.
- `POST /api/block-packing` — Menjalankan simulasi pengemasan blok berbasis `gasUsed` terukur.

---

## Struktur Direktori Utama

```text
├── api/                       # Vercel Serverless Functions (/api/contracts/defaults, compile, benchmark, attack, block-packing)
├── file sol/                  # Berkas Solidity asli & skrip referensi pengujian (Orig.t.sol)
├── public/assets/aistudio/    # Artefak rujukan historis (hasil Foundry/Anvil, lampiran)
├── server/
│   ├── contracts.ts           # Pemuatan V1 (asli/REKONSTRUKSI) & sumber kontrak V2 Hardened
│   └── evmEngine.ts           # Kompilasi solc, sandbox EthereumJS VM, attack suite, block packing
├── server.ts                  # Entry point server Express + middleware Vite (lokal / container)
├── vercel.json                # Konfigurasi timeout serverless & penyertaan direktori file sol/ di Vercel
├── src/
│   ├── components/            # GasLabView, TrustBoundaryView, EvidenceHubView, BlockPackingView
│   ├── data/                  # Data acuan baseline dan hasil instrumen empiris
│   ├── types/                 # Definisi tipe TypeScript bersama
│   ├── utils/                 # Pemformatan angka, CSV, dan generator laporan Markdown
│   └── App.tsx                # State utama dan persistensi sesi browser
└── package.json
```

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan mode pengembangan (frontend + backend EVM pada port 3000)
npm run dev

# 3. Pemeriksaan tipe TypeScript & build produksi
npm run lint
npm run build

# 4. Jalankan server produksi
npm start
```

---

## Deploy ke Vercel

Proyek ini mendukung deployment langsung ke Vercel menggunakan *Framework Preset* **Vite** (`npm run build` → `dist/`) dan *Vercel Serverless Functions* di direktori `api/`:

- Pastikan **Framework Preset** di Vercel diset ke `Vite` (atau **Output Directory** = `dist` dan **Build Command** = `npm run build`).
- Seluruh endpoint `/api/*` otomatis dilayani oleh fungsi di folder `api/` dengan `maxDuration: 60` dan `includeFiles: "file sol/**"` pada `vercel.json` agar kompilasi `solc` dan eksekusi EVM (`@ethereumjs/vm`) berjalan penuh di *cloud*.

---

## Catatan Metodologis

- **Verifier Off-Chain:** Komponen *verifier off-chain* pada modul *Trust Boundary* merupakan implementasi lab eksperimental untuk memetakan batas kepercayaan antar-lapisan, bukan komponen terpisah dari kode *on-chain* STC Ultimate.
- **Sifat Pemodelan Block Packing:** Modul *Block Packing* menghitung proyeksi antrean slot secara analitis menggunakan `gasUsed` terukur dari EVM lokal dan tidak mengklaim sebagai pengukuran *throughput* langsung pada jaringan publik maupun *node* Anvil.
