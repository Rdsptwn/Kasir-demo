# Rencana Demo Kasir (kafe, warung, dan sejenisnya)

Status: disetujui dan sudah dibuat (ditambah tema warna, foto produk, dan unggah QRIS). Semua gambar adalah mockup dengan data contoh.

## Referensi

| Proyek | Yang ditiru | Catatan |
|---|---|---|
| [pwa-pos-terminal](https://github.com/Asatelit/pwa-pos-terminal) ([demo](https://pos.asatelit.com)) | Tanpa server, data di browser, bisa dibuka offline, sasaran kedai kecil | Apache-2.0. Paling dekat dengan rencana ini |
| [Store-POS](https://github.com/quovai/Store-POS) | Cetak struk, open bill, akun kasir, filter riwayat | Aplikasi desktop. Lisensi tidak tertera di halamannya, jadi kodenya tidak disalin |
| [Open Source POS](https://github.com/opensourcepos/opensourcepos) | Susunan laporan, stok, meja | PHP + MySQL, tidak bisa jalan di GitHub Pages. MIT dengan syarat footer |

Ketiganya hanya contoh fitur dan alur. Kode demo ditulis sendiri.

## Bentuk teknis
- Satu aplikasi web statis (HTML, CSS, JavaScript), jalan di GitHub Pages, tanpa server dan tanpa biaya.
- Data tersimpan di browser perangkat (IndexedDB). Pindah perangkat lewat Cadangkan / Pulihkan.
- Excel memakai SheetJS, PDF memakai jsPDF. Struk dicetak lewat dialog cetak browser (58 mm / 80 mm).
- Bisa dipakai di HP, tablet, dan laptop.

## Bagian aplikasi

### 1. Masuk
PIN terpisah untuk Pemilik dan Kasir.
![Masuk](docs/mockup/01-login.png)

### 2. Kasir
Pilih menu per kategori, keranjang, nomor meja, catatan, diskon, open bill.
![Kasir](docs/mockup/02-kasir.png)

### 3. Pembayaran
Tunai dengan hitung kembalian, QRIS, transfer. QRIS hanya simulasi: tidak ada uang yang berpindah.
![Pembayaran](docs/mockup/03-bayar.png)

### 4. Struk
Cetak atau cetak ulang dari Riwayat.
![Struk](docs/mockup/04-struk.png)

### 5. Produk
Tambah, ubah, hapus menu, harga, modal, dan stok. Ada peringatan stok menipis.
![Produk](docs/mockup/05-produk.png)

### 6. Laporan
Rekap harian, mingguan, bulanan, tahunan, atau rentang tanggal dan jam tertentu. Unduh Excel atau PDF sesuai rentang yang dipilih.
![Laporan](docs/mockup/06-laporan.png)

### 7. Pengaturan (khusus pemilik)
Nama toko, jenis usaha, logo, alamat, catatan struk, pajak/service, PIN, cadangkan data.
![Pengaturan](docs/mockup/07-pengaturan.png)

## Tambahan kecil
- Pembatalan transaksi oleh pemilik, dengan alasan (tidak dihapus dari riwayat).
- Tutup kasir: cocokkan uang laci dengan penjualan tunai.
- Data contoh bisa dimuat dan direset, supaya pengunjung portofolio bisa langsung mencoba.

## Batas demo
- PIN hanya pemisah tampilan, bukan keamanan sungguhan.
- Data hilang kalau data browser dihapus.
- Belum ada sinkron antar perangkat atau multi-cabang.
- Printer thermal bergantung pada driver di perangkat; perlu dicoba di printer asli.

## Urutan kerja setelah disetujui
1. Kasir, bayar, struk.
2. Produk dan pengaturan toko.
3. Laporan, Excel, PDF.
4. Aktifkan GitHub Pages, lalu tambahkan ke porto_AIFesta_Digitalhub.

## Yang perlu kamu putuskan
1. Warna: cokelat kopi + hijau (seperti mockup), atau warna lain?
2. Tanpa server seperti di atas, atau mau database online?
3. Nama toko contoh "Kopi Senja" boleh dipakai?
