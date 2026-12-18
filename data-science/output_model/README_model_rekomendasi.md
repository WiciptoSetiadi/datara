# Model Rekomendasi Paket - Reza Catering (Asah 2026, A26-CS278)
Data simulasi (bukan transaksi riil). Model: Random Forest, kelompok fitur A2, toleransi anggaran 1.25.
Masukan formulir: budget_customer, jumlah_undangan, jenis_acara, wilayah, bulan, wk, lead (bulan, wk = akhir pekan 0/1, dan lead boleh kosong).
Berkas: model_rekomendasi_paket.joblib (pipeline skema dan paket, katalog harga, aturan), katalog_paket.csv, evaluasi_*.csv, ablasi_fitur.csv, contoh_rekomendasi.csv.
Logika inferensi (fungsi bangun_fitur, kandidat, rekomendasi_paket) ada pada notebook bagian 6.2 dan 6.7; muat model dengan joblib.load.
Aturan bisnis menyaring paket (anggaran x toleransi, minimum order, ukuran paket bundling) sebelum skor model dipakai untuk mengurutkan.
Jika anggaran tidak diketahui, gunakan jalur cadangan rekomendasi_tanpa_anggaran (paket terpopuler per jenis acara).
