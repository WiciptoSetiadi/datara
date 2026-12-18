# Data Science: Reza Catering

Hasil kerja learning path **Data Science** untuk Capstone Project (Asah 2026, A26-CS278), dengan mitra UMKM **Rumah Usaha Reza Catering** (Surabaya).

Tim: Elvira Tiara dan Rizqi Aqilah.

> ⚠️ Seluruh data dalam folder ini adalah **data simulasi**, bukan transaksi riil. Kinerja model belum terbukti pada customer sungguhan.

## Latar belakang

Reza Catering menerima pemesanan (pernikahan, khitanan, aqiqah, dan acara lain) terutama lewat WhatsApp. Dari data pemesanan, kami menjawab pertanyaan bisnis berikut:

- Kapan permintaan memuncak dan seberapa besar kapasitas harian terpakai?
- Mengapa pengajuan ditolak atau dibatalkan, dan berapa nilai peluang yang hilang?
- Paket dan skema apa yang paling diminati, dan bagaimana kaitannya dengan anggaran customer?
- Bagaimana merekomendasikan paket yang sesuai anggaran dan kebutuhan customer?

## Isi folder

```
data-science/
├── dataset_reza_catering/             # data mentah (bookings, booking_items, kalender, ref_menu_harga)
├── output_clean/                      # data bersih, laporan cleaning, ringkasan EDA, rekomendasi bisnis
├── output_model/                      # model rekomendasi paket dan hasil evaluasi
├── dashboard/                         # dashboard interaktif Streamlit
├── data_dictionary/                   # kamus data seluruh tabel (CSV dan Markdown)
├── katalog_menu/                      # katalog menu terstruktur (paket, isi paket, menu pilihan, joglo, snack box)
├── Data Science_Reza Catering.ipynb   # notebook utama (analisis dan modeling)
└── README.md
```

## Alur pekerjaan

1. **Identifikasi masalah UMKM** dan perumusan pertanyaan bisnis.
2. **Data wrangling:** gathering, assessing (missing value, duplikat, nilai tidak valid, outlier), dan cleaning (perbaikan tipe data, standarisasi kategori, fitur turunan). Data pemesanan mentah 940 baris menjadi 917 baris bersih (54 kolom).
3. **Exploratory Data Analysis:** permintaan dan kapasitas, perilaku pemesanan, produk dan anggaran, kualitas keputusan konfirmasi, dan perencanaan kapasitas.
4. **Pemodelan machine learning:** rekomendasi paket (klasifikasi multikelas top-k) dengan feature engineering, perbandingan dengan baseline, uji ablasi fitur, dan sistem hibrida (aturan bisnis + model).
5. **Dashboard interaktif** untuk memantau indikator bisnis dan hasil analisis.
6. **Insight dan rekomendasi bisnis.**

## Temuan utama

- Sabtu dan Minggu menyerap **59,5%** pengajuan; tanggal berstatus Penuh paling sering jatuh pada hari Sabtu (48,8%).
- **127 pengajuan** (47,9% dari seluruh penolakan) ditolak karena kuota penuh atau tanggal ditutup, senilai sekitar **Rp957,5 juta** (simulasi).
- Pengajuan kurang dari H-7 ditolak/dibatalkan **70,2%**, dibanding 26,8% pada pengajuan yang lebih awal.
- Median waktu respon admin **3,8 jam**; 97,8% booking direspons dalam 24 jam.

## Model rekomendasi paket

Model terpilih adalah **Random Forest** (set fitur A2, toleransi anggaran 1,25), dibandingkan dengan baseline, Regresi Logistik, dan Gradient Boosting. Hasil pada data uji:

| Level | Top-1 | Hit@3 | Hit@5 | MRR |
|---|---|---|---|---|
| Skema | 74,7% | 98,2% | 100% | 0,86 |
| Paket | 34,1% | 66,5% | 82,9% | 0,54 |

Rincian ada di `output_model/` (`evaluasi_perbandingan_model.csv`, `ablasi_fitur.csv`, `evaluasi_toleransi_anggaran.csv`, `contoh_rekomendasi.csv`, `katalog_paket.csv`). Cara memakai model dijelaskan di `output_model/README_model_rekomendasi.md`.

```python
import joblib
model = joblib.load("output_model/model_rekomendasi_paket.joblib")  # dict: pipa_skema, pipa_paket, katalog, dst.
```

## Dashboard

Dashboard Streamlit untuk memantau pemesanan Reza Catering.

| Tab | Isi |
|---|---|
| 📈 Tren penjualan | Pemesanan dan omzet terkonfirmasi per bulan, status pemesanan, status pembayaran |
| 📦 Paket & acara | 10 paket terlaris, skema pesanan, jenis acara, wilayah, channel |
| ❌ Penolakan | Alasan penolakan/pembatalan dan nilai pesanan yang hilang karena kuota |
| 📅 Kalender | Status tanggal per bulan dan okupansi kuota harian |
| 💡 Rekomendasi & data | Kartu rekomendasi bisnis per prioritas dan data pemesanan yang bisa diunduh |
| 🤖 Model rekomendasi | Evaluasi model, pengaruh toleransi anggaran, contoh rekomendasi, katalog paket |

Indikator utama: total pemesanan, dikonfirmasi, ditolak/dibatalkan, menunggu, tingkat konfirmasi, dan omzet terkonfirmasi.
Filter: dasar tanggal (acara atau pengajuan), rentang tanggal, status, jenis acara, wilayah, dan skema pesanan.
Pembaruan data: tombol muat ulang, atau unggah `bookings_clean.csv` / `kalender_clean.csv` pengganti dari sidebar.

### Menjalankan dashboard

Prasyarat: Python 3.10+.

```bash
cd data-science/dashboard
pip install -r requirements.txt
streamlit run app.py
```

Dashboard terbuka di `http://localhost:8501`. Jika perintah `streamlit` tidak dikenali, gunakan `python -m streamlit run app.py`.

Folder `.streamlit` (berisi `config.toml` untuk tema) harus berada di dalam `dashboard/`, sejajar dengan `app.py`.

Dashboard membaca data dari `output_clean/` (`bookings_clean.csv`, `kalender_clean.csv`, `rekomendasi_bisnis.csv`) dan `output_model/` (file evaluasi dan katalog). Jika `output_model/` tidak ada, tab model dilewati.

## Menjalankan notebook

Buka `Data Science_Reza Catering.ipynb` dengan Jupyter, VS Code, atau Google Colab. Data dibaca dari `dataset_reza_catering/`, hasilnya disimpan ke `output_clean/` dan `output_model/`.

## Data

| Folder | File | Isi |
|---|---|---|
| `dataset_reza_catering/` | `bookings_raw.csv` | Pengajuan pemesanan (940 baris) |
| | `booking_items_raw.csv` | Item menu per pemesanan (5.567 baris) |
| | `kalender_raw.csv` | Ketersediaan kalender harian |
| | `ref_menu_harga.csv` | Referensi menu dan harga |
| `output_clean/` | `bookings_clean.csv`, `booking_items_clean.csv`, `kalender_clean.csv` | Data bersih |
| | `dataset_clean.xlsx` | Versi Excel data bersih |
| | `laporan_cleaning.csv`, `hasil_assessing.csv` | Dokumentasi proses cleaning |
| | `ringkasan_temuan_eda.csv`, `rekomendasi_bisnis.csv` | Temuan EDA dan rekomendasi |
| `katalog_menu/` | `2027/` dan `2024-2026/` (masing-masing 5 CSV) | Katalog menu terstruktur (versi harga 2024-2026 dan 2027): paket besar, isi paket, menu pilihan, menu joglo, dan snack box|
| `data_dictionary/` | `DATA_DICTIONARY.md`, `data_dictionary.csv` | Penjelasan setiap kolom pada seluruh tabel |