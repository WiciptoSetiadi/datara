from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = Path(__file__).resolve().parent


def rp(x):
    return "Rp" + f"{x:,.0f}".replace(",", ".")


# PAKET UTAMA
NASI = "Nasi Putih; Nasi Kebuli; Nasi Kuning; Nasi Uduk"
# (kelompok, nama, harga, satuan, min_order, kapasitas, kapasitas_satuan)
P = [
    ("Paket Prasmanan", "Paket Ekonomis 1", 31000, "per pax", 150, None, ""),
    ("Paket Prasmanan", "Paket Ekonomis 2", 34000, "per pax", 150, None, ""),
    ("Paket Prasmanan", "Paket Spesial 1", 37000, "per pax", 150, None, ""),
    ("Paket Prasmanan", "Paket Spesial 2", 43000, "per pax", 150, None, ""),
    ("Paket Nasi Box", "Nasi Box Paket Hemat", 27000, "per box", 100, None, ""),
    ("Paket Nasi Box", "Nasi Box Paket Sederhana", 28000, "per box", 100, None, ""),
    ("Paket Nasi Box", "Nasi Box Paket Spesial", 30000, "per box", 100, None, ""),
    ("Paket Nasi Box", "Nasi Box Paket Istimewa", 32000, "per box", 100, None, ""),
    ("Paket Menu Tradisional", "Menu Tradisional Paket Sederhana", 32000, "per box", 100, None, ""),
    ("Paket Menu Tradisional", "Menu Tradisional Paket Istimewa", 37000, "per box", 100, None, ""),
    ("Nasi Tumpeng", "Nasi Tumpeng 10 Orang", 400000, "per tumpeng", 1, 10, "orang"),
    ("Nasi Tumpeng", "Nasi Tumpeng 20 Orang", 800000, "per tumpeng", 1, 20, "orang"),
    ("Nasi Tumpeng", "Nasi Tumpeng 40 Orang", 1600000, "per tumpeng", 1, 40, "orang"),
    ("Paket Bundling", "Wedding Package Intimate A", 18000000, "per paket", 1, None, ""),
    ("Paket Bundling", "Wedding Package Intimate B", 18000000, "per paket", 1, None, ""),
    ("Paket Bundling", "Wedding Package Silver A", 25000000, "per paket", 1, None, ""),
    ("Paket Bundling", "Wedding Package Silver B", 25000000, "per paket", 1, None, ""),
    ("Paket Bundling", "Wedding Package Gold A", 42000000, "per paket", 1, None, ""),
    ("Paket Bundling", "Wedding Package Gold B", 42000000, "per paket", 1, None, ""),
]
paket = pd.DataFrame(P, columns=["kelompok", "nama_paket", "harga_rp", "satuan", "min_order", "kapasitas",
                                 "kapasitas_satuan"])
paket.insert(0, "paket_id", [f"P{i + 1:02d}" for i in range(len(paket))])
paket["kapasitas"] = paket.kapasitas.astype("Int64")
PID = dict(zip(paket.nama_paket, paket.paket_id))

# MENU JOGLO
JOGLO = {
    6000: ["Ice Cone/Es Puter"],
    9000: ["Martabak", "Bubur Madura", "Jajan Pasar", "Tabur Kelapa"],
    12000: ["Siomay", "Batagor", "Takoyaki", "Gado-Gado", "Semanggi", "Pempek Palembang", "Bakso", "Crepes",
            "Kebab", "Lontong Sate"],
    15000: ["Rawon", "Tekwan", "Soto Ayam", "Soto Daging", "Rujak Cingur", "Lontong Kupang", "Tahu Campur",
            "Lontong Kikil", "Lontong Cap Gomek", "Dimsum"],
    18000: ["Nasi Rames", "Beef Steak Lidah", "Nasi Gudeg", "Steak Ayam"],
    2500000: ["Kambing Guling 1 Ekor"],
}
rows = []
for h, namas in JOGLO.items():
    for n in namas:
        satuan = "per ekor" if "Kambing" in n else "per pax"
        mo = 300 if n.startswith("Ice Cone") else (1 if "Kambing" in n else 100)
        rows.append(dict(nama_menu=n, harga_rp=h, golongan_harga=rp(h), satuan=satuan, min_order=mo))
jg = pd.DataFrame(rows)
jg.insert(0, "menu_id", [f"J{i + 1:02d}" for i in range(len(jg))])
JID = dict(zip(jg.nama_menu, jg.menu_id))

# MENU PILIHAN
M = {
    "Aneka Sup": (["Sup Juanlo", "Sup Kimlo", "Sup Asparagus", "Sup Jamur+Puyuh", "Sup Merah", "Sup Aneka Jamur",
                   "Sup Makaroni", "Sup Ayam"], ["Sup Kimlo", "Sup Aneka Jamur", "Sup Ayam"]),
    "Aneka Cah": (["Cah Sosis Jagung Muda", "Cap Cay Goreng", "Cah Jamur Brokoli", "Cah Kangkung Udang",
                   "Cah Tofu", "Cah Jamur Ayam", "Cah Jagung Muda Ayam"], ["Cah Sosis Jagung Muda", "Cap Cay Goreng"]),
    "Aneka Mie": (["Mie Goreng Special", "Mie Goreng Singapura", "Mie Goreng Jawa", "Bihun Goreng",
                   "Bihun Singapura", "Soun Ayam Jamur", "Ifu Mie Tofu"], ["Mie Goreng Special", "Bihun Singapura"]),
    "Aneka Nasi": (["Nasi Goreng Oriental", "Nasi Goreng Jawa", "Nasi Goreng Hongkong", "Nasi Goreng Ikan Asin",
                    "Nasi Biryani", "Nasi Kuning", "Nasi Goreng Seafood", "Nasi Kebuli"],
                   ["Nasi Goreng Oriental", "Nasi Goreng Hongkong"]),
    "Aneka Ayam": (["Ayam Goreng Laos", "Ayam Woku-woku", "Ayam Garang Asem", "Ayam Saus Teriyaki",
                    "Ayam Lada Hitam", "Ayam Goreng Saus Inggris", "Ayam Goreng Tepung", "Ayam Goreng Kalasan",
                    "Ayam Canton", "Ayam Kecap", "Ayam Bakar", "Ayam Katsu", "Ayam Goreng Kremes",
                    "Ayam Goreng Saus Thailand", "Ayam Rica-Rica", "Rolade Ayam", "Koloke"],
                   ["Ayam Goreng Saus Inggris", "Rolade Ayam", "Koloke"]),
    "Aneka Ikan": (["Ikan Asam Manis (Dori/Kakap)", "Ikan Rica-Rica (Dori/Kakap)", "Ikan Saus Bangkok (Dori/Kakap)",
                    "Ikan Acar Kuning (Dori/Kakap)", "Ikan Dabu-dabu (Dori/Kakap)",
                    "Ikan Sambal Matah (Dori/Kakap)", "Ikan Ala Meuniere (Dori/Kakap)",
                    "Asam Asam Ikan (Dori/Kakap)", "Pesmol", "Fu Yung Hai", "Bandeng Presto"],
                   ["Ikan Asam Manis (Dori/Kakap)"]),
    "Aneka Daging": (["Lapis Daging", "Rendang Daging", "Sate Daging", "Rolade Daging", "Krengsengan Daging",
                      "Rawon Daging", "Steak Lidah", "Semur Daging", "Daging Lada Hitam", "Daging Rica-Rica",
                      "Daging Sapi Teriyaki"], ["Rendang Daging", "Daging Lada Hitam", "Daging Sapi Teriyaki"]),
    "Aneka Dessert": (["Es Manado", "Es Teller", "Es Campur", "Es Oyen", "Es Dawet", "Es Cincau Susu", "Es Buah",
                       "Es Degan Leci", "Es Orange Nata De Coco", "Es Melon Kelapa Muda", "Macam-Macam Puding"],
                      ["Es Manado", "Es Teller", "Es Melon Kelapa Muda"]),
    "Aneka Salad": (["Fruit Salad", "Mixed Salad", "Russian Salad", "Rujak Manis", "Asinan Jakarta"],
                    ["Fruit Salad"]),
}
mp = pd.DataFrame([dict(kategori_aneka=k, nama_menu=n, rekomendasi="Ya" if n in rec else "Tidak")
                   for k, (ns, rec) in M.items() for n in ns])

# ISI PAKET
isi = []
def tambah(paket_nama, jenis, komponen, **kw):
    isi.append(dict(nama_paket=paket_nama, jenis_komponen=jenis, nama_komponen=komponen,
                    kategori_aneka=kw.get("kategori_aneka", ""), jumlah_pilihan=kw.get("jumlah_pilihan"),
                    daftar_pilihan=kw.get("daftar_pilihan", ""), harga_joglo_rp=kw.get("harga_joglo_rp"),
                    qty_pax=kw.get("qty_pax"), ref_id=kw.get("ref_id", "")))


SLOT = {"Paket Ekonomis 1": ["Sup", "CahMie", "Nasi", "Ayam", "Dessert"],
        "Paket Ekonomis 2": ["Sup", "CahMie", "Nasi", "Ayam", "Ikan", "Dessert"],
        "Paket Spesial 1": ["Sup", "CahMie", "Nasi", "Ayam", "Ikan", "Daging", "Dessert"],
        "Paket Spesial 2": ["Sup", "CahMie", "Nasi", "Ayam", "Ikan", "Daging", "Dessert", "Salad"]}
for n, slots in SLOT.items():
    for s in slots:
        if s == "CahMie":
            tambah(n, "PILIH_MENU", "Aneka Cah / Aneka Mie", kategori_aneka="Aneka Cah; Aneka Mie", jumlah_pilihan=1)
        else:
            tambah(n, "PILIH_MENU", f"Aneka {s}", kategori_aneka=f"Aneka {s}", jumlah_pilihan=1)
    if n == "Paket Spesial 2":
        tambah(n, "TETAP", "Pudding Vla")
    for t in ["Nasi Putih", "Air Mineral", "Acar"]:
        tambah(n, "TETAP", t)

NASIBOX = {
    "Nasi Box Paket Hemat": ["Olahan Telur", "Olahan Ayam", "Olahan Sayur/Mie", "Olahan Kering", "Kerupuk Udang"],
    "Nasi Box Paket Sederhana": ["Olahan Telur", "Bandeng Presto", "Sambel Terasi", "Lalapan", "Krupuk Udang"],
    "Nasi Box Paket Spesial": ["Olahan Ayam", "Olahan Daging", "Olahan Telur", "Sambel", "Kerupuk Udang"],
    "Nasi Box Paket Istimewa": ["Olahan Ayam", "Olahan Daging", "Olahan Udang", "Olahan Sayur/Mie", "Sambel",
                                "Kerupuk Udang"]}
for n, it in NASIBOX.items():
    tambah(n, "PILIH_DARI_DAFTAR", "Nasi", jumlah_pilihan=1, daftar_pilihan=NASI)
    for x in it:
        tambah(n, "TETAP", x)

TRAD = {"Menu Tradisional Paket Sederhana": ["Nasi Putih", "Sayur Asem Jakarta", "Ayam Bakar", "Pepes Tongkol",
                                             "Tempe Bacem", "Sambel Bajak", "Krupuk", "Es Manado"],
        "Menu Tradisional Paket Istimewa": ["Nasi Putih", "Sayur Bayam Campur", "Ayam Bakar", "Pepes Udang Tahu",
                                            "Empal", "Sambel Bajak", "Krupuk", "Es Manado"]}
for n, it in TRAD.items():
    for x in it:
        tambah(n, "TETAP", x)

W = {
    "Wedding Package Intimate A": (("Paket Ekonomis 1", 350), [(12000, 200), (12000, 200), (15000, 150)], ("Fruit Platter", 100)),
    "Wedding Package Intimate B": (("Paket Ekonomis 2", 350), [(12000, 200), (12000, 200), (12000, 100)], ("Fruit Platter", 100)),
    "Wedding Package Silver A": (("Paket Ekonomis 1", 500), [(12000, 200), (12000, 200), (12000, 100), (15000, 200)], ("Fruit Platter", 150)),
    "Wedding Package Silver B": (("Paket Ekonomis 2", 500), [(12000, 200), (12000, 200), (15000, 200)], ("Fruit Platter", 100)),
    "Wedding Package Gold A": (("Paket Ekonomis 1", 1000), [(12000, 200), (12000, 200), (12000, 200), (15000, 150)], ("Ice Cone", 300)),
    "Wedding Package Gold B": (("Paket Ekonomis 2", 1000), [(12000, 150), (12000, 150), (15000, 200)], ("Ice Cone", 300)),
}
for n, ((pk, q), jgs, (akhir, qa)) in W.items():
    tambah(n, "PAKET", pk, qty_pax=q, ref_id=PID[pk])
    for h, qj in jgs:
        tambah(n, "PILIH_JOGLO", f"Menu Joglo {rp(h)}", jumlah_pilihan=1, harga_joglo_rp=h, qty_pax=qj)
    if akhir == "Ice Cone":
        tambah(n, "TETAP", "Ice Cone", qty_pax=qa, ref_id=JID["Ice Cone/Es Puter"])
    else:
        tambah(n, "TETAP", akhir, qty_pax=qa)

ip = pd.DataFrame(isi)
ip["paket_id"] = ip.nama_paket.map(PID)
ip["urutan"] = ip.groupby("paket_id").cumcount() + 1
ip["_o"] = ip.paket_id.str[1:].astype(int)
ip = ip.sort_values(["_o", "urutan"]).drop(columns="_o").reset_index(drop=True)
ip.insert(0, "isi_id", [f"I{i + 1:03d}" for i in range(len(ip))])
ip = ip[["isi_id", "paket_id", "nama_paket", "urutan", "jenis_komponen", "nama_komponen", "kategori_aneka",
         "jumlah_pilihan", "daftar_pilihan", "harga_joglo_rp", "qty_pax", "ref_id"]]
for c in ["jumlah_pilihan", "harga_joglo_rp", "qty_pax"]:
    ip[c] = ip[c].astype("Int64")

# paket mana yang memakai tiap kategori (slot bisa berisi dua kategori, dipisah titik koma)
pm = ip[ip.jenis_komponen == "PILIH_MENU"].copy()
pm["kategori_aneka"] = pm.kategori_aneka.str.split("; ")
pm = pm.explode("kategori_aneka")
pakai = pm.groupby("kategori_aneka").nama_paket.apply(lambda s: "; ".join(s))
mp["dipakai_di_paket"] = mp.kategori_aneka.map(pakai).fillna("")
mp.insert(0, "menu_id", [f"MP{i + 1:03d}" for i in range(len(mp))])
mp = mp[["menu_id", "kategori_aneka", "nama_menu", "rekomendasi", "dipakai_di_paket"]]

# SNACK BOX
sb = pd.read_csv(ROOT / "katalog_menu/2025-2026/5_snack_box.csv", encoding="utf-8-sig")

# Validasi dan simpan
semua_kat = set(pm.kategori_aneka)
assert semua_kat <= set(mp.kategori_aneka) and set(mp.kategori_aneka) <= semua_kat, "kategori tidak cocok"
assert ip.paket_id.notna().all() and set(ip.paket_id) <= set(paket.paket_id)
assert ip[ip.jenis_komponen == "PAKET"].ref_id.isin(paket.paket_id).all()
assert ip[(ip.jenis_komponen == "TETAP") & (ip.ref_id != "")].ref_id.isin(jg.menu_id).all()
assert mp.nama_menu.is_unique and jg.nama_menu.is_unique

for nama, df in [("1_paket_utama", paket), ("2_isi_paket", ip), ("3_menu_pilihan", mp),
                 ("4_menu_joglo", jg), ("5_snack_box", sb)]:
    df.to_csv(OUT / f"{nama}.csv", index=False, encoding="utf-8-sig")
    print(f"{nama}.csv: {len(df)} baris")
