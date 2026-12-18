import sys
from pathlib import Path

import numpy as np
import pandas as pd

BASE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
OUT_DIR = BASE / "output_clean"
RAW_DIR = BASE / "dataset_reza_catering"
KUOTA_MAKS = 3
STATUS_BAKU = {"Dikonfirmasi", "Menunggu Konfirmasi", "Ditolak/Dibatalkan"}
AKTIF = ["Dikonfirmasi", "Menunggu Konfirmasi"]

df_bk = pd.read_csv(OUT_DIR / "bookings_clean.csv", parse_dates=["tanggal_pengajuan", "tanggal_acara"])
df_it = pd.read_csv(OUT_DIR / "booking_items_clean.csv")
df_cal = pd.read_csv(OUT_DIR / "kalender_clean.csv", parse_dates=["tanggal"])

TGL_DATA = df_cal["tanggal"].max() - pd.Timedelta(days=365)
anom = df_bk[df_bk["tanggal_pengajuan"] > TGL_DATA]
hist = df_bk[df_bk["tanggal_acara"] <= TGL_DATA].copy()

HASIL = []
def cek(nama, lulus, rinci=""):
    HASIL.append({"pemeriksaan": nama, "status": "LULUS" if lulus else "PERIKSA", "rincian": rinci})
def info(nama, rinci):
    HASIL.append({"pemeriksaan": nama, "status": "INFO", "rincian": rinci})

# rekonsiliasi baris mentah -> bersih (informasi; cocokkan dengan laporan_cleaning.csv)
f_raw = RAW_DIR / "bookings_raw.csv"
if f_raw.exists():
    n_raw = len(pd.read_csv(f_raw, dtype=str, encoding="utf-8-sig"))
    info("Baris bookings mentah -> bersih",
         f"{n_raw} -> {len(df_bk)} (selisih {n_raw - len(df_bk)}; harus sama dengan jumlah duplikat di laporan_cleaning.csv)")

# integritas antar tabel
cek("booking_id unik", df_bk["booking_id"].is_unique)
cek("Tanggal kalender unik", df_cal["tanggal"].is_unique)
yatim = set(df_it["booking_id"]) - set(df_bk["booking_id"])
cek("Item tanpa booking induk = 0", len(yatim) == 0, f"{len(yatim)} item")
cek("status_booking hanya 3 kategori baku dan tidak kosong",
    df_bk["status_booking"].notna().all() and set(df_bk["status_booking"]) <= STATUS_BAKU)

# rekonsiliasi total_harga = sum(subtotal item) + biaya_transport (toleransi Rp1.000)
lengkap = ~df_it.groupby("booking_id")["flag_item_tidak_lengkap"].any()
tot_item = df_it.groupby("booking_id")["subtotal"].sum(min_count=1)
hit = df_bk["booking_id"].map(tot_item) + df_bk["biaya_transport"].fillna(0)
bisa = df_bk["booking_id"].map(lengkap).fillna(False).astype(bool) & hit.notna() & df_bk["total_harga"].notna()
beda = int((bisa & ((df_bk["total_harga"] - hit).abs() > 1000)).sum())
cek("total_harga cocok dengan rincian item + transport", beda == 0,
    f"{beda} selisih dari {int(bisa.sum())} booking yang bisa direkonsiliasi")
cek("total_harga tidak negatif atau nol", int((df_bk["total_harga"] <= 0).sum()) == 0)
und = df_bk["jumlah_undangan"].dropna()
cek("jumlah_undangan antara 1 dan 1.500", bool(und.between(1, 1500).all()))

# kalender vs booking
akt = df_bk[df_bk["status_booking"].isin(AKTIF)].groupby("tanggal_acara").size()
cal_s = df_cal.set_index("tanggal")["jumlah_booking_aktif"]
hit_cal = akt.reindex(cal_s.index, fill_value=0)
beda_cal = int((cal_s != hit_cal).sum())
cek("jumlah_booking_aktif kalender = hitung ulang dari bookings", beda_cal == 0, f"{beda_cal} tanggal berbeda")
luar = set(akt.index) - set(cal_s.index)
cek("Semua tanggal acara booking aktif ada di kalender", len(luar) == 0, f"{len(luar)} tanggal tidak ada")
lebih = int((cal_s > KUOTA_MAKS).sum())
cek(f"Tidak ada tanggal melebihi kuota {KUOTA_MAKS} booking aktif", lebih == 0,
    f"{lebih} tanggal melebihi kuota (pelanggaran aturan bisnis; di tahap cleaning hanya diberi flag)")

# kewajaran tanggal
lt = (df_bk["tanggal_acara"] - df_bk["tanggal_pengajuan"]).dt.days
ada = df_bk["lead_time_hari"].notna()
cek("lead_time_hari = tanggal_acara - tanggal_pengajuan", int((lt[ada] != df_bk.loc[ada, "lead_time_hari"]).sum()) == 0)
cek("tanggal_pengajuan <= tanggal_acara", int((lt < 0).sum()) == 0, f"{int((lt < 0).sum())} baris")
cek("Tanggal pengajuan tidak melewati tanggal data", len(anom) == 0, f"{len(anom)} baris (sisa anomali data mentah)")

# CSV = XLSX
f_x = OUT_DIR / "dataset_clean.xlsx"
if f_x.exists():
    x = pd.read_excel(f_x, sheet_name="bookings_clean")
    cek("bookings_clean: CSV = XLSX (jumlah baris dan total nilai)",
        len(x) == len(df_bk) and np.isclose(x["total_harga"].sum(), df_bk["total_harga"].sum()))

# hitung ulang angka laporan 
rsl = df_bk[df_bk["status_booking"] == "Ditolak/Dibatalkan"]
sis = rsl[rsl["alasan_penolakan"].isin(["Kuota harian penuh (3/3)", "Tanggal ditutup admin"])]
pr = df_bk[df_bk["status_booking"] != "Menunggu Konfirmasi"].dropna(subset=["lead_time_hari"])
rs = df_bk.dropna(subset=["waktu_respon_jam"])
cal_h = df_cal[df_cal["tanggal"] <= TGL_DATA]
buka = cal_h[cal_h["status_tanggal"] != "Ditutup"]
tol = lambda m: (pr.loc[m, "status_booking"] == "Ditolak/Dibatalkan").mean() * 100
LAPORAN = {
    "Porsi pengajuan Sabtu-Minggu (%)":        (59.5,  hist["tanggal_acara"].dt.dayofweek.ge(5).mean() * 100),
    "Tanggal Sabtu berstatus Penuh (%)":        (48.8,  (buka.loc[buka["tanggal"].dt.dayofweek == 5, "status_tanggal"] == "Penuh").mean() * 100),
    "Jumlah penolakan karena kuota/tutup":      (127,   len(sis)),
    "Porsi dari seluruh penolakan (%)":         (47.9,  len(sis) / len(rsl) * 100),
    "Nilai pesanan hilang (juta Rp)":           (957.5, sis["total_harga"].sum() / 1e6),
    "Ditolak/dibatalkan, pengajuan < H-7 (%)":  (70.2,  tol(pr["lead_time_hari"] < 7)),
    "Ditolak/dibatalkan, pengajuan >= H-7 (%)": (26.8,  tol(pr["lead_time_hari"] >= 7)),
    "Median waktu respon (jam)":                (3.8,   rs["waktu_respon_jam"].median()),
    "Direspons dalam 24 jam (%)":               (97.8,  (rs["waktu_respon_jam"] <= 24).mean() * 100),
}
for k, (lap, h) in LAPORAN.items():
    cek(f"Angka laporan: {k}", round(float(h), 1) == lap, f"laporan {lap} vs hitung ulang {h:.2f}")

# simpan dan tampilkan hasil
df_val = pd.DataFrame(HASIL)
pd.set_option("display.width", 220, "display.max_colwidth", 90)
print(df_val.to_string(index=False))
df_val.to_csv(OUT_DIR / "hasil_validasi.csv", index=False, encoding="utf-8-sig")
print(f"\nLULUS {int((df_val.status == 'LULUS').sum())} | PERIKSA {int((df_val.status == 'PERIKSA').sum())} "
      f"| INFO {int((df_val.status == 'INFO').sum())}  -> tersimpan di {OUT_DIR / 'hasil_validasi.csv'}")

# nilai acuan KPI untuk dicocokkan dengan dasbor (semua filter dikosongkan)
dk, tl = (df_bk["status_booking"] == "Dikonfirmasi").sum(), (df_bk["status_booking"] == "Ditolak/Dibatalkan").sum()
print("\nKPI acuan untuk dasbor:")
print(pd.Series({"Total pemesanan": len(df_bk), "Dikonfirmasi": dk, "Ditolak/Dibatalkan": tl,
                 "Menunggu": (df_bk["status_booking"] == "Menunggu Konfirmasi").sum(),
                 "Tingkat konfirmasi (%)": round(dk / (dk + tl) * 100, 1),
                 "Omzet terkonfirmasi (Rp)": df_bk.loc[df_bk["status_booking"] == "Dikonfirmasi", "total_harga"].sum()}).to_string())
