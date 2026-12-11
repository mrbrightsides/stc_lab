# Paket Uji Kontrak Asli STC Ultimate

Isi folder ini:

- Kode kontrak asli (.sol).
- `foundry.toml`: Solidity 0.8.24, EVM shanghai, optimizer 200.
- `Orig.t.sol`: 8 uji fungsional keamanan. Jalankan dengan `forge test -vv` setelah menaruh `.sol` di `src/` dan file uji di `test/`.
- `gasorig.mjs`: gas receipt n=30.
- `load3.mjs` / `load4.mjs` + `run3.sh` / `run4.sh`: uji beban Anvil dengan waktu blok 12 detik dan batas gas 30 juta.
- Hasil: `gas_kontrak_asli.json` dan `loadtest_results_kontrak_asli.json`.
