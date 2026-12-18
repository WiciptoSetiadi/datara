# Data Dictionary: Reza Catering

Kamus data seluruh tabel yang dipakai dalam Data Science (data bersih, referensi menu, dan keluaran model). Seluruh data adalah **data simulasi**, bukan transaksi riil.

**Keterangan kolom Jenis:** `asli` = berasal dari data mentah (sudah dibersihkan), `turunan` = dihitung dalam proses cleaning atau feature engineering, `model` = keluaran pemodelan.
**Kolom Kosong** adalah persentase nilai kosong (NaN) pada file saat ini. Kolom diawali `flag_` bernilai True/False sebagai penanda kualitas data atau aturan bisnis.

## Relasi antartabel

- `booking_items_clean.booking_id` merujuk ke `bookings_clean.booking_id` (banyak item per booking).
- `bookings_clean.tanggal_acara` berelasi dengan `kalender_clean.tanggal`.
- `booking_items_clean.nama_item` mengacu ke `ref_menu_harga.nama_item`.
- Katalog menu tersedia dalam dua versi harga (`katalog_menu/2025-2026` dan `katalog_menu/2027`) dengan kolom identik; kamus ini memakai versi 2027. `2_isi_paket.paket_id` merujuk ke `1_paket_utama.paket_id`; `2_isi_paket.kategori_aneka` dicocokkan ke `3_menu_pilihan.kategori_aneka`; `2_isi_paket.ref_id` merujuk ke `paket_id` (komponen paket) atau `4_menu_joglo.menu_id` (Ice Cone).
- `katalog_paket` dan `contoh_rekomendasi` merujuk ke `skema` dan `paket` pada `bookings_clean`.

## Daftar tabel

- [bookings_clean](#bookings_clean)
- [booking_items_clean](#booking_items_clean)
- [kalender_clean](#kalender_clean)
- [ref_menu_harga](#ref_menu_harga)
- [1_paket_utama](#1_paket_utama)
- [2_isi_paket](#2_isi_paket)
- [3_menu_pilihan](#3_menu_pilihan)
- [4_menu_joglo](#4_menu_joglo)
- [5_snack_box](#5_snack_box)
- [katalog_paket](#katalog_paket)
- [contoh_rekomendasi](#contoh_rekomendasi)
- [evaluasi_perbandingan_model](#evaluasi_perbandingan_model)
- [ablasi_fitur](#ablasi_fitur)
- [evaluasi_toleransi_anggaran](#evaluasi_toleransi_anggaran)

## bookings_clean

`output_clean/bookings_clean.csv` | 917 baris, 54 kolom

Satu baris = satu pengajuan pemesanan (917 baris). Tabel utama untuk analisis, dashboard, dan model.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `booking_id` | teks | asli | 0.0% | ID unik pengajuan pemesanan, format BK-tahun-nomor. 5 ID yang kosong pada data mentah direkonstruksi dari celah nomor urut. |
| `tanggal_pengajuan` | tanggal | asli | 1.1% | Tanggal customer mengajukan pesanan (YYYY-MM-DD). |
| `tanggal_acara` | tanggal | asli | 0.8% | Tanggal acara berlangsung (YYYY-MM-DD). |
| `nama_customer` | teks | asli | 0.5% | Nama customer (data simulasi). |
| `no_hp` | teks | asli | 5.2% | Nomor HP customer (simulasi), diawali 08. Nomor dengan jumlah digit tidak valid diubah menjadi kosong. Baca sebagai teks (dtype=str) agar angka 0 di depan tidak hilang. |
| `jenis_acara` | teks | asli | 0.0% | Jenis acara: Pernikahan, Khitanan, Syukuran/Selamatan, Aqiqah, Reuni/Arisan, Seminar/Wisuda, Acara Kantor, Ulang Tahun, Buka Bersama, Tidak Diketahui. |
| `lokasi_kota` | teks | asli | 0.0% | Kota lokasi acara (9 kota: Surabaya, Gresik, Sidoarjo, Mojokerto, Pasuruan, Malang, Jombang, Lamongan, Tidak Diketahui). |
| `jumlah_undangan` | numerik | asli | 0.0% | Jumlah undangan yang disebutkan customer (orang). Nilai salah ketik (>1500), kosong, atau tidak sesuai item diganti estimasi dari jumlah tamu (lihat flag_undangan_diperbaiki). |
| `skema_pesanan` | teks | asli | 0.0% | Skema layanan: Buffet+Joglo Standar, Buffet+Joglo Hemat, Prasmanan Saja, Joglo Standar, Nasi Box, Snack Box, Bundling, Tumpeng. |
| `paket_utama` | teks | asli | 0.0% | Paket utama yang dipilih (21 paket, mis. Paket Ekonomis 1, Paket Spesial 2, Paket Bundling 40 Juta A, Nasi Tumpeng 20 Orang). |
| `jumlah_tamu_hadir` | numerik | asli | 0.0% | Perkiraan tamu yang hadir; dasar penghitungan porsi dan harga. Nilai tidak valid diganti estimasi (lihat flag_tamu_diperbaiki). |
| `total_pax_menu` | numerik | asli | 0.0% | Total porsi menu yang disiapkan, dijumlahkan dari item menu; bisa lebih besar dari jumlah tamu bila ada beberapa menu. |
| `budget_customer` | numerik | asli | 23.4% | Anggaran maksimal customer (Rp). Kosong bila customer belum tahu atau tidak menyebutkan; lihat budget_status. |
| `biaya_transport` | numerik | asli | 0.0% | Biaya transport (Rp). Bernilai 0 bila tidak ada biaya transport. |
| `total_harga` | numerik | asli | 0.0% | Total tagihan (Rp) termasuk transport. Nilai negatif dijadikan positif; nilai kosong atau tidak cocok dihitung ulang dari booking_items (lihat flag_total_negatif dan flag_total_diperbaiki). |
| `dp_nominal` | numerik | asli | 33.9% | Nominal uang muka / DP (Rp). Kosong bila belum ada DP atau DP tidak wajar (DP lebih besar dari total). |
| `status_booking` | teks | asli | 0.0% | Status pemesanan: Dikonfirmasi, Ditolak/Dibatalkan, Menunggu Konfirmasi. |
| `status_pembayaran` | teks | asli | 0.0% | Status pembayaran: Lunas, DP, Belum DP, Tidak Berlaku (untuk pesanan ditolak), Tidak Diketahui. |
| `channel` | teks | asli | 0.0% | Sumber pengajuan: WhatsApp, Instagram, Google Maps/Review, Referral (teman/keluarga), Linktree, Walk-in kantor, Tidak Diketahui. |
| `waktu_respon_jam` | numerik | asli | 0.7% | Lama admin merespons pengajuan, dalam jam. |
| `alasan_penolakan` | teks | asli | 71.1% | Alasan penolakan/pembatalan. Hanya terisi untuk status Ditolak/Dibatalkan (8 alasan, mis. Kuota harian penuh (3/3), Budget tidak sesuai, Pengajuan kurang dari H-7). |
| `bonus_promo` | teks | asli | 98.7% | Bonus promo yang diberikan (jarang terisi). |
| `catatan` | teks | asli | 63.6% | Catatan bebas dari customer atau admin (13 variasi, mis. Request menu tanpa pedas). |
| `label_data` | teks | asli | 0.0% | Penanda sumber data; selalu bernilai SIMULASI. |
| `jam_mulai` | numerik | turunan | 11.8% | Jam mulai acara (0-23, desimal), hasil pemecahan kolom jam_acara data mentah. |
| `jam_selesai` | numerik | turunan | 48.9% | Jam selesai acara (0-23), hasil pemecahan jam_acara. Kosong bila jam selesai tidak dicatat. |
| `durasi_jam` | numerik | turunan | 48.9% | Durasi layanan dalam jam = jam_selesai - jam_mulai. |
| `periode_acara` | teks | turunan | 5.0% | Periode hari berdasarkan jam_mulai: Pagi (<11), Siang (11 sampai <15), Sore (15 sampai <18), Malam (>=18). |
| `budget_status` | teks | turunan | 0.0% | Disebutkan bila customer menyebut anggaran; Belum Tahu/Fleksibel bila tidak. |
| `wilayah` | teks | turunan | 0.0% | Pengelompokan lokasi_kota: Surabaya, Sidoarjo, Gresik, Tidak Diketahui, dan Luar Kota (kota lain). |
| `flag_tanggal_tertukar` | boolean | turunan | 0.0% | True bila tanggal pengajuan lebih besar dari tanggal acara pada data mentah dan sudah ditukar kembali. |
| `flag_total_negatif` | boolean | turunan | 0.0% | True bila total_harga mentah bernilai negatif (sudah dijadikan positif). |
| `no_hp_valid` | boolean | turunan | 0.0% | True bila format nomor HP valid (08 diikuti 8-11 digit). |
| `flag_total_diperbaiki` | boolean | turunan | 0.0% | True bila total_harga diganti hasil hitung ulang dari rincian item + transport. |
| `flag_tamu_diperbaiki` | boolean | turunan | 0.0% | True bila jumlah_tamu_hadir diganti estimasi dari item pesanan atau jumlah undangan. |
| `flag_dp_melebihi_total` | boolean | turunan | 0.0% | True bila DP mentah lebih besar dari total harga (dp_nominal dikosongkan). |
| `flag_dp_di_bawah_1jt` | boolean | turunan | 0.0% | True bila DP di bawah Rp1 juta padahal total harga minimal Rp1 juta. |
| `lead_time_hari` | numerik | turunan | 1.9% | Selisih hari antara tanggal_acara dan tanggal_pengajuan. |
| `flag_kurang_h7` | boolean | turunan | 0.0% | True bila lead_time_hari < 7 (pengajuan kurang dari H-7). |
| `flag_durasi_gt4jam` | boolean | turunan | 0.0% | True bila durasi_jam lebih dari 4 jam. |
| `flag_di_bawah_min_order` | boolean | turunan | 0.0% | True bila jumlah_tamu_hadir di bawah minimum order skema pesanan (mis. 150 untuk skema Buffet/Prasmanan). |
| `booking_aktif_pada_tanggal` | integer | turunan | 0.0% | Jumlah booking aktif (tidak ditolak/dibatalkan) pada tanggal_acara yang sama. |
| `flag_kuota_melebihi` | boolean | turunan | 0.0% | True bila booking_aktif_pada_tanggal melebihi kuota harian (3). |
| `flag_undangan_diperbaiki` | boolean | turunan | 0.0% | True bila jumlah_undangan diganti estimasi (salah ketik, kosong, atau tidak sesuai item). |
| `harga_per_tamu` | numerik | turunan | 0.0% | total_harga dibagi jumlah_tamu_hadir (Rp per tamu). |
| `flag_outlier_jumlah_undangan` | boolean | turunan | 0.0% | True bila jumlah_undangan outlier menurut IQR (dipertahankan karena transaksi wajar). |
| `flag_outlier_total_harga` | boolean | turunan | 0.0% | True bila total_harga outlier menurut IQR (dipertahankan). |
| `flag_outlier_harga_per_tamu` | boolean | turunan | 0.0% | True bila harga_per_tamu outlier menurut IQR (dipertahankan). |
| `flag_outlier_waktu_respon_jam` | boolean | turunan | 0.0% | True bila waktu_respon_jam outlier menurut IQR (dipertahankan). |
| `tahun_acara` | numerik | turunan | 0.8% | Tahun dari tanggal_acara. |
| `bulan_acara` | numerik | turunan | 0.8% | Bulan (1-12) dari tanggal_acara. |
| `hari_acara` | teks | turunan | 0.8% | Nama hari dari tanggal_acara (bahasa Inggris, mis. Saturday). |
| `is_weekend` | boolean | turunan | 0.0% | True bila tanggal_acara jatuh pada Sabtu atau Minggu. |
| `kelompok_total` | teks | turunan | 0.0% | Kelompok nilai total_harga: <=5jt, 5-10jt, 10-20jt, >20jt. |

## booking_items_clean

`output_clean/booking_items_clean.csv` | 5,567 baris, 10 kolom

Satu baris = satu item (paket/menu) dalam sebuah pemesanan (5.567 baris). Berelasi ke bookings_clean lewat booking_id.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `booking_id` | teks | asli | 0.0% | ID pemesanan; kunci penghubung ke bookings_clean (relasi banyak item ke satu booking). |
| `item_tipe` | teks | asli | 0.0% | Jenis item: PAKET_PRASMANAN, PAKET_NASI_BOX, PAKET_TUMPENG, MENU_JOGLO, MENU_PILIHAN, KUE, TAMBAHAN, BUNDLING, KOMPONEN_BUNDLING. |
| `nama_item` | teks | asli | 0.0% | Nama paket atau menu (167 nilai unik), distandarkan terhadap ref_menu_harga. |
| `qty` | numerik | asli | 0.4% | Jumlah porsi/unit. Nilai kosong diisi median qty item lain pada booking yang sama; BUNDLING bernilai 1. |
| `harga_satuan` | numerik | asli | 69.2% | Harga per unit (Rp). Hanya terisi untuk item berharga (paket, joglo, kue, tambahan, bundling, tumpeng); item menu pilihan dan komponen bundling kosong karena sudah termasuk harga paket. |
| `subtotal` | numerik | turunan | 69.3% | qty x harga_satuan (Rp). Kosong untuk item tanpa harga_satuan. |
| `label_data` | teks | asli | 0.0% | Penanda sumber data; selalu SIMULASI. |
| `nama_tak_dikenali` | boolean | turunan | 0.0% | True bila nama_item tidak ada di daftar menu referensi. |
| `flag_harga_beda_ref` | boolean | turunan | 0.0% | True bila harga_satuan berbeda dari harga di ref_menu_harga. |
| `flag_item_tidak_lengkap` | boolean | turunan | 0.0% | True bila item berharga tidak dapat dihitung subtotalnya (qty atau harga_satuan kosong). |

## kalender_clean

`output_clean/kalender_clean.csv` | 1,063 baris, 13 kolom

Satu baris = satu tanggal pada kalender ketersediaan harian (1.063 baris).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `tanggal` | tanggal | asli | 0.0% | Tanggal kalender harian (YYYY-MM-DD). |
| `status_tanggal` | teks | asli | 0.0% | Ketersediaan tanggal: Tersedia, Penuh, Ditutup. |
| `jumlah_booking_aktif` | integer | asli | 0.0% | Jumlah booking aktif pada tanggal tersebut (sudah dikoreksi dari data mentah). |
| `kuota_maks` | integer | asli | 0.0% | Kuota maksimal booking per hari; selalu 3. |
| `catatan_admin` | teks | asli | 89.6% | Alasan penutupan tanggal (mis. Libur Idul Fitri, Bulan Suro, Perawatan dapur produksi). Terisi hanya pada sebagian kecil tanggal. |
| `diperbarui_oleh` | teks | asli | 0.0% | Pihak yang memperbarui kalender: Admin Reza, Admin 2, Sistem, Tidak Diketahui. |
| `label_data` | teks | asli | 1.0% | Penanda sumber data; SIMULASI. |
| `jumlah_booking_aktif_raw` | numerik | asli | 3.2% | Nilai jumlah_booking_aktif asli sebelum dikoreksi. |
| `kuota_maks_raw` | numerik | asli | 1.0% | Nilai kuota_maks asli sebelum dikoreksi. |
| `baris_direkonstruksi` | boolean | turunan | 0.0% | True bila baris tanggal dibuat ulang karena hilang dari kalender mentah. |
| `flag_kuota_tidak_standar` | boolean | turunan | 0.0% | True bila kuota_maks_raw bukan 3. |
| `flag_jumlah_tidak_cocok` | boolean | turunan | 0.0% | True bila jumlah_booking_aktif_raw berbeda dari jumlah_booking_aktif hasil koreksi. |
| `flag_status_tidak_sinkron` | boolean | turunan | 0.0% | True bila status mentah tidak sesuai status_tanggal hasil koreksi. |

## ref_menu_harga

`dataset_reza_catering/ref_menu_harga.csv` | 164 baris, 6 kolom

Daftar menu, harga, dan minimum order dari brosur dan price list (164 baris). Referensi katalog menu.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `kategori` | teks | asli | 0.0% | Kategori produk (mis. Prasmanan, Menu Joglo, Nasi Tumpeng, Kue / Snack Box, Paket Bundling, Menu Pilihan Prasmanan per jenis). |
| `nama_item` | teks | asli | 0.0% | Nama paket atau menu. |
| `harga_rp` | numerik | asli | 47.6% | Harga dalam Rupiah menurut satuan. Kosong untuk menu yang sudah termasuk harga paket. |
| `satuan` | teks | asli | 0.0% | Satuan harga: per pax, per box, per ekor, per tumpeng, per pcs, per paket (200/300/600 undangan), termasuk harga paket. |
| `min_order` | numerik | asli | 47.6% | Minimum pemesanan (pax/unit) untuk item tersebut; kosong bila tidak ada. |
| `sumber` | teks | asli | 0.0% | Sumber harga (brosur 2025 atau price list kue 2026). |

## 1_paket_utama

`katalog_menu/2027/1_paket_utama.csv` | 19 baris, 8 kolom

Paket besar Reza Catering (19 paket, harga brosur 2027): prasmanan, nasi box, menu tradisional, tumpeng, wedding package (bundling).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `paket_id` | teks | turunan | 0.0% | ID unik paket (P01 dst); kunci utama, dirujuk oleh 2_isi_paket. |
| `kelompok` | teks | turunan | 0.0% | Kelompok paket: Paket Prasmanan, Paket Nasi Box, Paket Menu Tradisional (2027; bernama Paket Menu Indonesia pada 2025-2026), Nasi Tumpeng, Paket Bundling (Wedding Package pada 2027). |
| `nama_paket` | teks | asli | 0.0% | Nama paket sesuai brosur. |
| `harga_rp` | integer | asli | 0.0% | Harga (Rp) menurut satuan. |
| `satuan` | teks | asli | 0.0% | Satuan harga: per pax, per box, per tumpeng, per paket. |
| `min_order` | integer | asli | 0.0% | Minimum pemesanan dalam satuan paket (dari dataset menu, bukan brosur). |
| `kapasitas` | numerik | asli | 84.2% | Kapasitas paket: jumlah orang (tumpeng) atau undangan (bundling 2025-2026). Kosong untuk paket lain dan untuk Wedding Package 2027. |
| `kapasitas_satuan` | teks | turunan | 84.2% | Satuan kapasitas: orang atau undangan. |

## 2_isi_paket

`katalog_menu/2027/2_isi_paket.csv` | 112 baris, 12 kolom

Isi tiap paket: slot pilihan, item tetap, dan komponen bundling (112 baris).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `isi_id` | teks | turunan | 0.0% | ID unik baris isi paket. |
| `paket_id` | teks | turunan | 0.0% | Merujuk ke 1_paket_utama.paket_id. |
| `nama_paket` | teks | asli | 0.0% | Nama paket (disalin agar mudah dibaca). |
| `urutan` | integer | turunan | 0.0% | Urutan komponen dalam paket. |
| `jenis_komponen` | teks | turunan | 0.0% | PILIH_MENU, PILIH_DARI_DAFTAR, PILIH_JOGLO, PAKET, atau TETAP. |
| `nama_komponen` | teks | asli | 0.0% | Nama komponen atau slot (mis. Aneka Sup, Nasi Putih, Salad Buah). |
| `kategori_aneka` | teks | turunan | 76.8% | Untuk PILIH_MENU: kategori yang dicocokkan ke 3_menu_pilihan.kategori_aneka. Bila slot dapat diisi dua kategori, dipisah titik koma (mis. Aneka Cah; Aneka Mie pada 2027). |
| `jumlah_pilihan` | numerik | turunan | 55.4% | Jumlah menu yang dipilih pada komponen pilihan (1). Dari data booking, tidak disebut di brosur. |
| `daftar_pilihan` | teks | asli | 96.4% | Untuk PILIH_DARI_DAFTAR: daftar opsi dipisah titik koma (jenis nasi). |
| `harga_joglo_rp` | numerik | asli | 82.1% | Untuk PILIH_JOGLO: golongan harga menu joglo yang boleh dipilih. |
| `qty_pax` | numerik | asli | 71.4% | Jumlah pax komponen pada paket bundling. |
| `ref_id` | teks | turunan | 92.9% | Untuk PAKET: paket_id paket yang dirujuk; untuk Ice Cone: menu_id di 4_menu_joglo. |

## 3_menu_pilihan

`katalog_menu/2027/3_menu_pilihan.csv` | 85 baris, 5 kolom

Menu yang dipilih untuk slot Aneka pada paket prasmanan (85 menu).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `menu_id` | teks | turunan | 0.0% | ID unik menu pilihan (MP001 dst). |
| `kategori_aneka` | teks | asli | 0.0% | Kategori slot: Aneka Sup, Cah, Mie, Nasi, Ayam, Ikan, Daging, Dessert, Salad. |
| `nama_menu` | teks | asli | 0.0% | Nama menu yang dapat dipilih. |
| `rekomendasi` | teks | asli | 0.0% | Ya bila bertanda mahkota di brosur (menu rekomendasi). |
| `dipakai_di_paket` | teks | turunan | 0.0% | Paket yang memiliki slot kategori ini, dipisah titik koma. Kosong bila tidak ada paket (terjadi pada Aneka Mie di versi 2025-2026). |

## 4_menu_joglo

`katalog_menu/2027/4_menu_joglo.csv` | 30 baris, 6 kolom

Menu joglo yang dapat dipesan sendiri dan dipakai di bundling (30 menu).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `menu_id` | teks | turunan | 0.0% | ID unik menu joglo (J01 dst). |
| `nama_menu` | teks | asli | 0.0% | Nama menu joglo. |
| `harga_rp` | integer | asli | 0.0% | Harga (Rp) per satuan. |
| `golongan_harga` | teks | turunan | 0.0% | Harga dalam teks (mis. Rp10.000); sesuai pengelompokan di brosur. |
| `satuan` | teks | asli | 0.0% | Satuan harga: per pax atau per ekor. |
| `min_order` | integer | asli | 0.0% | Minimum pemesanan. |

## 5_snack_box

`katalog_menu/2027/5_snack_box.csv` | 45 baris, 5 kolom

Kue/snack box yang dapat dipesan sendiri (45 item).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `snack_id` | teks | turunan | 0.0% | ID unik snack box/kue (S01 dst). |
| `nama_kue` | teks | asli | 0.0% | Nama kue atau snack. |
| `harga_rp` | integer | asli | 0.0% | Harga (Rp) per pcs. |
| `satuan` | teks | asli | 0.0% | Satuan harga (per pcs). |
| `min_order` | integer | asli | 0.0% | Minimum pemesanan (pcs). |

## katalog_paket

`output_model/katalog_paket.csv` | 29 baris, 6 kolom

Katalog kelas paket yang menjadi target model rekomendasi (29 baris).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `kelas_paket` | teks | model | 0.0% | Gabungan skema dan paket, format 'skema | paket'. Dasar kelas yang diprediksi model. |
| `skema` | teks | model | 0.0% | Skema pesanan kelas tersebut. |
| `paket` | teks | model | 0.0% | Nama paket kelas tersebut. |
| `hpt` | numerik | model | 0.0% | Harga per tamu (Rp) referensi untuk kelas paket. |
| `total_med` | numerik | model | 0.0% | Median total harga (Rp) pada data historis kelas paket. |
| `n` | integer | model | 0.0% | Jumlah booking historis pada kelas paket. |

## contoh_rekomendasi

`output_model/contoh_rekomendasi.csv` | 13 baris, 10 kolom

Contoh keluaran rekomendasi paket untuk beberapa skenario masukan.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `peringkat` | integer | model | 0.0% | Peringkat rekomendasi (1 = teratas). |
| `skema` | teks | model | 0.0% | Skema yang direkomendasikan. |
| `paket` | teks | model | 0.0% | Paket yang direkomendasikan. |
| `skor_relatif_%` | numerik | model | 0.0% | Skor relatif rekomendasi terhadap seluruh kandidat (persen). |
| `estimasi_total` | numerik | model | 0.0% | Perkiraan total harga paket (Rp) untuk jumlah undangan tersebut. |
| `status_anggaran` | teks | model | 0.0% | Posisi estimasi terhadap anggaran: dalam anggaran, atau di atas anggaran (+x%). |
| `jenis_acara` | teks | model | 0.0% | Masukan contoh: jenis acara. |
| `jumlah_undangan` | integer | model | 0.0% | Masukan contoh: jumlah undangan. |
| `anggaran` | integer | model | 0.0% | Masukan contoh: anggaran total (Rp). |
| `wilayah` | teks | model | 0.0% | Masukan contoh: wilayah acara. |

## evaluasi_perbandingan_model

`output_model/evaluasi_perbandingan_model.csv` | 14 baris, 12 kolom

Perbandingan model dan baseline pada level skema dan level paket (14 baris).

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `level` | teks | model | 0.0% | Level prediksi: Level skema atau Level paket. |
| `model` | teks | model | 0.0% | Nama model atau baseline yang dievaluasi. |
| `top1_uji` | numerik | model | 0.0% | Top-1 pada data uji: proporsi rekomendasi peringkat 1 sama dengan pilihan customer. |
| `hit3_uji` | numerik | model | 0.0% | Hit@3 pada data uji: pilihan customer ada di 3 rekomendasi teratas. |
| `hit5_uji` | numerik | model | 0.0% | Hit@5 pada data uji: pilihan customer ada di 5 rekomendasi teratas. |
| `mrr_uji` | numerik | model | 0.0% | Mean Reciprocal Rank pada data uji; mendekati 1 berarti jawaban benar berada di posisi atas. |
| `F1_uji` | numerik | model | 0.0% | F1 (makro) pada data uji. |
| `top1_cv` | numerik | model | 0.0% | Top-1 rata-rata validasi silang. |
| `hit3_cv` | numerik | model | 0.0% | Hit@3 rata-rata validasi silang. |
| `hit3_cv_sd` | numerik | model | 0.0% | Simpangan baku Hit@3 antar fold validasi silang. |
| `hit5_cv` | numerik | model | 0.0% | Hit@5 rata-rata validasi silang. |
| `mrr_cv` | numerik | model | 0.0% | MRR rata-rata validasi silang. |

## ablasi_fitur

`output_model/ablasi_fitur.csv` | 30 baris, 14 kolom

Hasil uji ablasi: pengaruh penambahan kelompok fitur terhadap kinerja model.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `level` | teks | model | 0.0% | Level prediksi: Level skema atau Level paket. |
| `model` | teks | model | 0.0% | Nama model. |
| `set_fitur` | teks | model | 0.0% | Kelompok fitur kumulatif: A0 dasar, A1 + tamu & anggaran per tamu, A2 + transformasi log & skala, A3 + perbandingan harga brosur, A4 + konteks waktu. |
| `n_fitur` | integer | model | 0.0% | Jumlah fitur pada set tersebut. |
| `top1_uji` | numerik | model | 0.0% | Top-1 pada data uji: proporsi rekomendasi peringkat 1 sama dengan pilihan customer. |
| `hit3_uji` | numerik | model | 0.0% | Hit@3 pada data uji: pilihan customer ada di 3 rekomendasi teratas. |
| `hit5_uji` | numerik | model | 0.0% | Hit@5 pada data uji: pilihan customer ada di 5 rekomendasi teratas. |
| `mrr_uji` | numerik | model | 0.0% | Mean Reciprocal Rank pada data uji; mendekati 1 berarti jawaban benar berada di posisi atas. |
| `F1_uji` | numerik | model | 0.0% | F1 (makro) pada data uji. |
| `top1_cv` | numerik | model | 0.0% | Top-1 rata-rata validasi silang. |
| `hit3_cv` | numerik | model | 0.0% | Hit@3 rata-rata validasi silang. |
| `hit3_cv_sd` | numerik | model | 0.0% | Simpangan baku Hit@3 antar fold validasi silang. |
| `hit5_cv` | numerik | model | 0.0% | Hit@5 rata-rata validasi silang. |
| `mrr_cv` | numerik | model | 0.0% | MRR rata-rata validasi silang. |

## evaluasi_toleransi_anggaran

`output_model/evaluasi_toleransi_anggaran.csv` | 6 baris, 7 kolom

Pengaruh toleransi anggaran terhadap kinerja rekomendasi.

| Kolom | Tipe | Jenis | Kosong | Deskripsi |
|---|---|---|---|---|
| `toleransi_anggaran` | numerik | model | 16.7% | Batas toleransi anggaran (kelipatan anggaran) saat menyaring kandidat; kosong = tanpa batas. |
| `top1` | numerik | model | 0.0% | Top-1 pada toleransi tersebut. |
| `hit3` | numerik | model | 0.0% | Hit@3 pada toleransi tersebut. |
| `mrr` | numerik | model | 0.0% | MRR pada toleransi tersebut. |
| `kandidat_rata2` | numerik | model | 0.0% | Rata-rata jumlah paket kandidat yang lolos penyaringan. |
| `persen_tanpa_kandidat` | numerik | model | 0.0% | Persen kasus tanpa kandidat yang lolos. |
| `persen_top3_ML_melampaui_anggaran` | numerik | model | 0.0% | Persen kasus top-3 yang estimasinya melebihi anggaran. |
