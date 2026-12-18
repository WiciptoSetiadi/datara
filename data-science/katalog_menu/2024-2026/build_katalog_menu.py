import re
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = Path(__file__).resolve().parent
ref = pd.read_csv(ROOT / "dataset_reza_catering/ref_menu_harga.csv")


def rp(x):
    return "Rp" + f"{x:,.0f}".replace(",", ".")


def sumber_pendek(s):
    return re.sub(r"\s*\(bertanda mahkota\)", "", s.split(" - ")[0])


def ref_row(nama):
    return ref[ref.nama_item == nama].iloc[0]


# PAKET UTAMA
DAFTAR_PAKET = [
    ("Paket Prasmanan", ["Paket Ekonomis 1", "Paket Ekonomis 2", "Paket Spesial 1", "Paket Spesial 2"],
     "Pilih 1 menu dari tiap kategori Aneka (lihat 2_isi_paket.csv dan 3_menu_pilihan.csv)", None),
    ("Paket Nasi Box", ["Nasi Box Paket Hemat", "Nasi Box Paket Sederhana", "Nasi Box Paket Spesial",
                        "Nasi Box Paket Istimewa"], "Isi paket tetap; hanya jenis nasi yang dipilih", None),
    ("Paket Menu Indonesia", ["Menu Indonesia Paket Ekonomi", "Menu Indonesia Paket Spesial"],
     "Isi paket tetap", None),
    ("Nasi Tumpeng", ["Nasi Tumpeng 10 Orang", "Nasi Tumpeng 20 Orang", "Nasi Tumpeng 40 Orang"],
     "Isi tumpeng tidak dirinci di brosur", "orang"),
    ("Paket Bundling", [f"Paket Bundling {h} Juta {v}" for h in (15, 20, 40) for v in "AB"],
     "Gabungan paket prasmanan + menu joglo pilihan + item tetap (lihat 2_isi_paket.csv)", "undangan"),
]
rows = []
for kel, namas, cara, kap_sat in DAFTAR_PAKET:
    for n in namas:
        r = ref_row(n)
        kap = None
        if kap_sat == "orang":
            kap = int(re.search(r"(\d+) Orang", n).group(1))
        elif kap_sat == "undangan":
            kap = int(re.search(r"\((\d+) undangan\)", r.satuan).group(1))
        rows.append(dict(
            kelompok=kel, nama_paket=n, harga_rp=int(r.harga_rp),
            satuan=re.sub(r"\s*\(.*\)", "", r.satuan), min_order=int(r.min_order),
            kapasitas=kap, kapasitas_satuan=kap_sat or "", cara_memilih_menu=cara,
            catatan=("Tidak berlaku kelipatan khusus paket bundling" if kel == "Paket Bundling" else ""),
            sumber=sumber_pendek(r.sumber)))
paket = pd.DataFrame(rows)
paket.insert(0, "paket_id", [f"P{i + 1:02d}" for i in range(len(paket))])
PID = dict(zip(paket.nama_paket, paket.paket_id))
paket["kapasitas"] = paket.kapasitas.astype("Int64")

# MENU PILIHAN (isi kategori Aneka)
URUT_ANEKA = ["Aneka Sup", "Aneka Cah", "Aneka Nasi", "Aneka Ayam", "Aneka Ikan", "Aneka Daging",
              "Aneka Dessert", "Aneka Salad", "Aneka Mie"]
mp = ref[ref.kategori.str.startswith("Menu Pilihan")].copy()
mp["kategori_aneka"] = mp.kategori.str.split(" - ").str[1]
mp["rekomendasi"] = mp.sumber.str.contains("mahkota").map({True: "Ya", False: "Tidak"})
mp["sumber"] = mp.sumber.map(sumber_pendek)
mp["catatan"] = ""
mie = ["Mie Goreng Special", "Mie Goreng Singapura", "Mie Goreng Jawa", "Bihun Goreng", "Bihun Singapura",
       "Soun Ayam Jamur", "Ifu Mie Tofu"]
mie_df = pd.DataFrame(dict(
    nama_item=mie, kategori_aneka="Aneka Mie",
    rekomendasi=["Ya" if n in ("Mie Goreng Special", "Bihun Singapura") else "Tidak" for n in mie],
    sumber="Brosur 2025 hal.2",
    catatan="Ada di brosur tetapi belum ada di dataset menu; tidak ada paket yang memiliki slot Aneka Mie"))
mp = pd.concat([mp[["kategori_aneka", "nama_item", "rekomendasi", "sumber", "catatan"]], mie_df], ignore_index=True)
mp["_u"] = mp.kategori_aneka.map(URUT_ANEKA.index)
mp = mp.sort_values("_u", kind="stable").drop(columns="_u").rename(columns={"nama_item": "nama_menu"})

# MENU JOGLO
jg = ref[ref.kategori == "Menu Joglo"].copy().reset_index(drop=True)
jg.insert(0, "menu_id", [f"J{i + 1:02d}" for i in range(len(jg))])
JID = dict(zip(jg.nama_item, jg.menu_id))
jg["golongan_harga"] = jg.harga_rp.map(rp)
jg["catatan"] = ""
jg.loc[jg.nama_item == "Ice Cone", "catatan"] = "Minimal 300 pax. Di brosur bundling ditulis Es Cone"
jg.loc[jg.nama_item == "Kambing Guling 1 Ekor", "catatan"] = "Dijual per ekor"
jg.loc[jg.nama_item == "Gado-Gado Joglo", "catatan"] = "Di brosur tertulis Gado-Gado (menu joglo), berbeda dari Gado-Gado pada Aneka Salad"
jg["dipakai_di_bundling"] = jg.apply(lambda r: "Ya" if r.harga_rp in (10000, 15000) or r.nama_item == "Ice Cone"
                                     else "Tidak", axis=1)
jg["harga_rp"] = jg.harga_rp.astype(int)
jg["min_order"] = jg.min_order.astype(int)
jg["sumber"] = jg.sumber.map(sumber_pendek)
jg = jg.rename(columns={"nama_item": "nama_menu"})[
    ["menu_id", "nama_menu", "harga_rp", "golongan_harga", "satuan", "min_order", "dipakai_di_bundling",
     "catatan", "sumber"]]

# SNACK BOX
sb = ref[ref.kategori == "Kue / Snack Box"].copy().reset_index(drop=True)
sb.insert(0, "snack_id", [f"S{i + 1:02d}" for i in range(len(sb))])
sb["harga_rp"] = sb.harga_rp.astype(int)
sb["min_order"] = sb.min_order.astype(int)
sb["sumber"] = sb.sumber.map(sumber_pendek)
sb = sb.rename(columns={"nama_item": "nama_kue"})[
    ["snack_id", "nama_kue", "harga_rp", "satuan", "min_order", "sumber"]]

# ISI PAKET
isi = []
def tambah(paket_nama, jenis, komponen, **kw):
    isi.append(dict(nama_paket=paket_nama, jenis_komponen=jenis, nama_komponen=komponen,
                    kategori_aneka=kw.get("kategori_aneka", ""), jumlah_pilihan=kw.get("jumlah_pilihan"),
                    daftar_pilihan=kw.get("daftar_pilihan", ""), harga_joglo_rp=kw.get("harga_joglo_rp"),
                    qty_pax=kw.get("qty_pax"), ref_id=kw.get("ref_id", ""), keterangan=kw.get("keterangan", "")))

SLOT = {"Paket Ekonomis 1": ["Sup", "Cah", "Nasi", "Ayam", "Dessert"],
        "Paket Ekonomis 2": ["Sup", "Cah", "Nasi", "Ayam", "Ikan", "Dessert"],
        "Paket Spesial 1": ["Sup", "Cah", "Nasi", "Ayam", "Ikan", "Daging", "Dessert"],
        "Paket Spesial 2": ["Sup", "Cah", "Nasi", "Ayam", "Ikan", "Daging", "Dessert", "Salad"]}
for n, slots in SLOT.items():
    for s in slots:
        tambah(n, "PILIH_MENU", f"Aneka {s}", kategori_aneka=f"Aneka {s}", jumlah_pilihan=1)
    if n == "Paket Spesial 2":
        tambah(n, "TETAP", "Pudding Vla")
    for t in ["Nasi Putih", "Air Mineral", "Acar"]:
        tambah(n, "TETAP", t)

NASI = "Nasi Putih; Nasi Kebuli; Nasi Kuning; Nasi Uduk"
NASIBOX = {"Nasi Box Paket Hemat": ["Olahan Telur", "Olahan Ayam", "Olahan Sayur", "Sambel Goreng", "Kerupuk Udang"],
           "Nasi Box Paket Sederhana": ["Olahan Telur", "Bandeng Presto", "Sambel Terasi", "Lalapan", "Krupuk Udang"],
           "Nasi Box Paket Spesial": ["Olahan Ayam", "Olahan Daging", "Acar", "Olahan Telur", "Kerupuk Udang"],
           "Nasi Box Paket Istimewa": ["Olahan Ayam", "Olahan Daging", "Olahan Udang", "Olahan Telur", "Acar",
                                       "Kerupuk Udang"]}
for n, it in NASIBOX.items():
    tambah(n, "PILIH_DARI_DAFTAR", "Nasi", jumlah_pilihan=1, daftar_pilihan=NASI)
    for x in it:
        tambah(n, "TETAP", x)

MI = {"Menu Indonesia Paket Ekonomi": ["Nasi Putih", "Sayur Asem Jakarta", "Ayam Bakar", "Pepes Tongkol",
                                       "Tempe Bacem", "Sambel Bajak", "Krupuk", "Es Manado"],
      "Menu Indonesia Paket Spesial": ["Nasi Putih", "Sayur Bayam Campur", "Ayam Bakar", "Pepes Udang Tahu",
                                       "Empal", "Sambel Bajak", "Krupuk", "Es Manado"]}
for n, it in MI.items():
    for x in it:
        tambah(n, "TETAP", x)

for _, r in ref[ref.kategori == "Paket Bundling"].iterrows():
    for bagian in r.sumber.split(" - ", 1)[1].split("; "):
        m = re.match(r"(.+?) (\d+) pax$", bagian)
        nama, qty = m.group(1), int(m.group(2))
        if nama.startswith("Paket "):
            tambah(r.nama_item, "PAKET", nama, qty_pax=qty, ref_id=PID[nama])
        elif nama.startswith("Joglo Rp"):
            h = int(nama.replace("Joglo Rp", "").replace(".", ""))
            tambah(r.nama_item, "PILIH_JOGLO", f"Menu Joglo {rp(h)}", jumlah_pilihan=1, harga_joglo_rp=h, qty_pax=qty)
        elif nama == "Ice Cone":
            tambah(r.nama_item, "TETAP", "Ice Cone", qty_pax=qty, ref_id=JID["Ice Cone"],
                   keterangan="Di brosur ditulis Es Cone")
        else:
            tambah(r.nama_item, "TETAP", nama, qty_pax=qty)

ip = pd.DataFrame(isi)
ip["paket_id"] = ip.nama_paket.map(PID)
ip["urutan"] = ip.groupby("paket_id").cumcount() + 1
ip["_o"] = ip.paket_id.str[1:].astype(int)
ip = ip.sort_values(["_o", "urutan"]).drop(columns="_o").reset_index(drop=True)
ip.insert(0, "isi_id", [f"I{i + 1:03d}" for i in range(len(ip))])
ip = ip[["isi_id", "paket_id", "nama_paket", "urutan", "jenis_komponen", "nama_komponen", "kategori_aneka",
         "jumlah_pilihan", "daftar_pilihan", "harga_joglo_rp", "qty_pax", "ref_id", "keterangan"]]
for c in ["jumlah_pilihan", "harga_joglo_rp", "qty_pax"]:
    ip[c] = ip[c].astype("Int64")

# kolom bantu di menu pilihan: paket mana yang memakai kategorinya
pakai = ip[ip.jenis_komponen == "PILIH_MENU"].groupby("kategori_aneka").nama_paket.apply(lambda s: "; ".join(s))
mp["dipakai_di_paket"] = mp.kategori_aneka.map(pakai).fillna("")
mp.insert(0, "menu_id", [f"MP{i + 1:03d}" for i in range(len(mp))])
mp = mp[["menu_id", "kategori_aneka", "nama_menu", "rekomendasi", "dipakai_di_paket", "sumber", "catatan"]]

# Validasi dan simpan
assert set(ip[ip.jenis_komponen == "PILIH_MENU"].kategori_aneka) <= set(mp.kategori_aneka)
assert ip.paket_id.notna().all() and set(ip.paket_id) <= set(paket.paket_id)
assert ip[ip.jenis_komponen == "PAKET"].ref_id.isin(paket.paket_id).all()
assert ip[(ip.jenis_komponen == "TETAP") & (ip.ref_id != "")].ref_id.isin(jg.menu_id).all()
assert mp.menu_id.is_unique and jg.menu_id.is_unique and sb.snack_id.is_unique

BUANG = {"1_paket_utama": ["cara_memilih_menu", "catatan", "sumber"], "2_isi_paket": ["keterangan"],
         "3_menu_pilihan": ["sumber", "catatan"], "4_menu_joglo": ["catatan", "sumber", "dipakai_di_bundling"],
         "5_snack_box": ["sumber"]}
for nama, df in [("1_paket_utama", paket), ("2_isi_paket", ip), ("3_menu_pilihan", mp),
                 ("4_menu_joglo", jg), ("5_snack_box", sb)]:
    df = df.drop(columns=BUANG[nama])
    df.to_csv(OUT / f"{nama}.csv", index=False, encoding="utf-8-sig")
    print(f"{nama}.csv: {len(df)} baris")
