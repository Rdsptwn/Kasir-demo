# Demo Kasir

Kasir untuk kafe, warung, dan usaha sejenis. Web statis, tanpa server; data tersimpan di browser perangkat.

PIN awal: Pemilik `1234`, Kasir `0000`. Ganti di Pengaturan.

## Fitur
Kasir dengan open bill, diskon, service, pajak; tunai, QRIS, transfer; struk 58/80 mm; produk dengan foto dan stok;
tutup kasir; menu Tampilan (template warna, warna sendiri, susunan menu, template usaha Kafe/Warung/Toko); laporan harian sampai tahunan atau rentang waktu, unduh Excel/PDF; tema warna; cadangkan/pulihkan.

## Mode pelanggan
Tekan "Mode pelanggan" di menu samping, lalu hadapkan tablet ke pelanggan. Pesanan masuk ke Open bill dengan nomor antrean; kasir yang menerima pembayaran.
Kembali ke layar kasir lewat "Khusus kasir" + PIN. Ganti PIN bawaan sebelum dipakai.

## QRIS
Pemilik mengunggah gambar QRIS statis miliknya. Kasir mencocokkan dana masuk di aplikasi merchant, lalu mencentang konfirmasi.
Konfirmasi otomatis (QRIS dinamis) butuh server dan akun payment gateway. Jangan taruh server key di kode web ini.

## Batas
- PIN hanya pemisah tampilan, bukan keamanan sungguhan.
- Data hilang kalau data browser dihapus. Cadangkan berkala.
- Tidak sinkron antar perangkat. Jangan buka di dua tab sekaligus.

## Menjalankan
GitHub: Settings → Pages → Deploy from a branch → `main` / root.
Lokal: `python3 -m http.server`, lalu buka http://localhost:8000
