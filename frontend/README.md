# Frontend — Sistem Informasi & Pemesanan Reza Catering (Katalog 2027)

Aplikasi web pelanggan dan portal admin **Reza Catering Surabaya** berbasis **React + Vite + Tailwind CSS**, terhubung ke REST API Backend Express (`http://localhost:5001/api`) serta layanan AI Flask (`http://localhost:5000` melalui gateway backend).

---

## 1. Tech Stack Utama

- **Framework & Build:** React 19, Vite 8, React Router
- **Styling:** Tailwind CSS (tema warna Navy `#102a43` & Gold `#d4a234`)
- **HTTP Client:** Axios (`src/services/api.js` dengan JWT access/refresh token interceptor + API key header)
- **Icons:** Lucide React
- **Testing & Linting:** `node --test` (12 unit test aturan bisnis), `oxlint`

---

## 2. Arsitektur Port Lokal

| Layanan | Port Default | Keterangan |
|---|---|---|
| **Frontend (Vite)** | `5173` | `http://localhost:5173` |
| **Backend (Express + MySQL)** | `5001` | `http://localhost:5001/api` |
| **AI Service (Python Flask)** | `5000` | `http://localhost:5000` (dipanggil backend via `AI_SERVICE_URL`) |

---

## 3. Cara Menjalankan di Lokal

1. Pastikan berada di folder `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Buat file `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5001/api
   ```
3. Jalankan server development:
   ```bash
   npm run dev
   ```
4. Perintah pengujian & build:
   ```bash
   npm test       # Menjalankan unit test logika bisnis (12 kasus uji)
   npm run lint   # Memeriksa kode dengan oxlint
   npm run build  # Build produksi ke folder dist/
   ```

---

## 4. Fitur yang Telah Diimplementasikan

### A. Alur Pelanggan (Katalog Resmi 2027)
- **Beranda (`/`) & Menu Katalog (`/menu`)**
  - Tersinkron dengan `GET /api/catalog/packages` (19 paket `P01`–`P19`), `GET /api/catalog/menus` (`joglo` & `snack_box`), serta fallback lokal (`src/data/catalog2027Data.js`) bila backend offline.
  - **Paket Prasmanan (`P01`–`P04`)**, **Paket Nasi Box (`P05`–`P08`)**, **Menu Tradisional (`P09`–`P10`)**, dan **Tambahan Mandiri** (**Nasi Tumpeng `P11`–`P13`** & **Kue/Snack Box**).
  - **Bandingkan Paket (`/menu/bandingkan`)** dalam tabel terstruktur khusus untuk `Paket Prasmanan` dan `Wedding Package`.
- **Wedding Package All-In (`/wedding-package`)**
  - Kartu tier **Intimate (Rp18 Juta)**, **Silver (Rp25 Juta)**, dan **Gold (Rp42 Juta)** dengan toggle varian **Paket A / Paket B**.
  - Sesuai ketentuan brosur (*tidak berlaku kombinasi pada paket bundling*), memilih paket langsung mengunci alur ke **Pilih Tanggal** atau **Formulir DP** (stepper 3 langkah tanpa susun menu).
- **Susun Menu (`/menu/susun/:code`), Tambahan (`/menu/tambahan`), & Ringkasan (`/menu/ringkasan`)**
  - Pilihan menu per kategori, fitur *Isi Otomatis Rekomendasi Koki*, tambahan Joglo/Tumpeng/Snack Box, dan perhitungan bonus transaksi resmi (`Rp30 Juta` & `Rp50 Juta`, tidak berlaku untuk Wedding Package).
- **Simulasi Kebutuhan Acara & Budget (`/recommendation` & `/recommendation/results`)**
  - Estimasi porsi otomatis (`1.6x` undangan untuk pernikahan, `2.0x` untuk non-pernikahan, min. `100` undangan).
  - Hasil simulasi menggunakan paket resmi Katalog 2027 dan dikelompokkan menjadi **Sesuai Budget** vs **Di Atas Budget** dengan pagination 2x2.
- **Kalender Kuota (`/calendar`) & Checkout DP (`/booking`)**
  - Kuota maksimal **3 acara terkonfirmasi per tanggal** (`GET /api/bookings/availability`).
  - **Hybrid Auth:** daftar/masuk akun pelanggan pada Langkah 1 checkout atau di halaman `/my-bookings`.
  - **DP Dinamis:** minimal **Rp1.000.000** untuk total `>= Rp1.000.000`, dan minimal **50% atau bayar lunas** untuk pesanan mandiri `< Rp1.000.000` (seperti Nasi Tumpeng / Snack Box).
- **Pesanan Saya (`/my-bookings`) & Detail Reservasi (`/booking/:id`)**
  - Mendukung **Lacak Kode Booking tanpa login** (`GET /api/bookings/track` dengan kode + no. WhatsApp), tombol salin ID reservasi, serta indikator status login (pil hijau + nama) di Navbar.

### B. Integrasi Fitur AI
- **AI Rekomendasi 3 Rak (`src/components/common/AiRecommendationShelves.jsx`)**
  - Memanggil `POST /api/ai/recommendations` berdasarkan `clicked_items` sesi pengguna (`sessionStorage`), menampilkan 3 tab interaktif (**Untuk Anda / Pilihan Populer**, **Menu Serupa**, **Sering Dipesan Bersama**) di `/menu`, `/recommendation/results`, dan strip pelengkap di `/menu/tambahan`.
  - Otomatis fallback ke rekomendasi katalog lokal bila server Python AI (`localhost:5000`) belum aktif.
- **Chatbot Reza (`src/components/common/ChatbotWidget.jsx` & `src/services/chatbotApi.js`)**
  - Memanggil `POST /api/ai/chat` (RAG FAISS + Gemini) dengan konteks `history` dan `clicked_items`, serta fallback lokal berbasis katalog bila AI service tidak aktif.

### C. Portal Admin (`/admin/login` → `/admin`)
- Akses khusus melalui URL slug `/admin/login` (ikon admin di navbar telah dihapus).
- **Dashboard Ikhtisar (`/admin`)**, **Manajemen Booking & Verifikasi DP (`/admin/bookings`)**, dan **Kalender Operasional (`/admin/calendar`)**.
- **Paket Katalog 2027 (`/admin/services`)**: menampilkan paket resmi Katalog 2027 serta upload foto sampul kartu paket untuk halaman `/menu` pelanggan.
- **Menu Joglo & Snack Box (`/admin/menus`)** dan **Wedding Package 2027 (`/admin/bundles`)**.

---

## 5. Catatan Penting untuk Tim Lain

- **Untuk Tim Backend:** Checkout Katalog 2027 mengirim `package_code`, `package_quantity`, dan `addons` ke `POST /api/pricing/calculate` & `POST /api/bookings` (serta mendukung DP < Rp1jt untuk pesanan mandiri). Pastikan skema/endpoint tersebut tetap selaras di branch `backend`.
- **Untuk Tim AI & Data Science:** Pastikan server Flask (`ai/app.py`) berjalan di port `5000` agar tidak bentrok dengan Backend Express di port `5001`. Nama item katalog (`nama_item`) pada `recommender_click_item.joblib` dan tabel `packages`/`menus` harus konsisten agar pencocokan klik sesi tetap akurat.
