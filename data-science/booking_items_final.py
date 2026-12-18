from pathlib import Path
import pandas as pd

FOLDER = Path(__file__).resolve().parent / "output_clean"
INPUT_FILE = FOLDER / "booking_items_clean.csv"
BOOKING_FILE = FOLDER / "bookings_clean.csv"
OUTPUT_FILE = FOLDER / "booking_items_final.csv"

TIPE_PAKET = ["PAKET_PRASMANAN", "PAKET_NASI_BOX", "BUNDLING", "PAKET_TUMPENG"]
KOREKSI_MENU = {"Gad-Ogado": "Gado-Gado", "Zup Azupa": "Zupa Zupa"}

SKEMA = {
    "Buffet+Joglo Standar": "Prasmanan + Joglo",
    "Buffet+Joglo Hemat": "Prasmanan + Joglo",
    "Prasmanan Saja": "Prasmanan Saja",
    "Joglo Standar": "Joglo Standar",
    "Nasi Box": "Nasi Box",
    "Snack Box": "Snack Box",
    "Tumpeng": "Nasi Tumpeng",
    "Bundling": "Wedding Package",
}

df = pd.read_csv(INPUT_FILE)
skema_booking = pd.read_csv(BOOKING_FILE).set_index("booking_id")["skema_pesanan"].map(SKEMA)


def info_paket(tipe, nama):
    """Mengembalikan (skema_pembelian, nama_item) untuk sebuah paket."""
    if tipe == "PAKET_PRASMANAN":
        return "Prasmanan", nama
    if tipe == "BUNDLING":
        return "Wedding Package", nama.replace("Paket Bundling", "Paket")
    if tipe == "PAKET_TUMPENG":
        return "Nasi Tumpeng", nama
    if nama.startswith("Menu Indonesia"):
        baru = nama.replace("Menu Indonesia ", "").replace("Paket Spesial", "Paket Istimewa")
        return "Menu Tradisional", baru
    return "Nasi Box", nama.replace("Nasi Box ", "")


hasil = []
for booking_id, grup in df.groupby("booking_id", sort=False):
    paket = grup[grup["item_tipe"].isin(TIPE_PAKET)]

    skema = skema_booking[booking_id]
    utama, nama_paket = None, None
    if not paket.empty:
        utama = paket.iloc[0]
        skema_paket, nama_paket = info_paket(utama["item_tipe"], utama["nama_item"])
        if skema_paket == "Menu Tradisional":
            skema = skema_paket

    ada_menu_paket = grup["item_tipe"].isin(["MENU_PILIHAN", "KOMPONEN_BUNDLING"]).any()

    for r in grup.itertuples(index=False):
        menu = KOREKSI_MENU.get(r.nama_item, r.nama_item)
        harga, subtotal = r.harga_satuan, r.subtotal

        if r.item_tipe in TIPE_PAKET:
            if ada_menu_paket:
                continue  
            item, menu = nama_paket, "-"  
        elif r.item_tipe in ["MENU_PILIHAN", "KOMPONEN_BUNDLING"]:

            if menu.startswith("Paket "):
                continue
            item = nama_paket
            harga, subtotal = utama["harga_satuan"], utama["subtotal"]
        elif r.item_tipe == "MENU_JOGLO":
            item = "Menu Joglo"
        elif r.item_tipe == "KUE":
            item = "Snack Box"
        elif menu.startswith("Nasi Tumpeng"):  
            item, menu = menu, "-"
        else:
            item = "Tambahan"

        qty = utama["qty"] if r.item_tipe in ["MENU_PILIHAN", "KOMPONEN_BUNDLING"] else r.qty
        hasil.append([booking_id, skema, item, menu, qty, harga, subtotal, r.label_data])

detail = pd.DataFrame(hasil, columns=[
    "booking_id", "skema_pembelian", "nama_item", "nama_menu",
    "qty", "harga_satuan", "subtotal", "label_data"])


def gabung(g):
    paket = g.name[2].startswith("Paket ")
    if paket: 
        harga, subtotal = g["harga_satuan"].iloc[0], g["subtotal"].iloc[0]
    else:     
        harga = g["harga_satuan"].sum(min_count=1)
        subtotal = g["subtotal"].sum(min_count=1)
    return pd.Series({
        "nama_menu": ", ".join(g["nama_menu"]),
        "qty": g["qty"].iloc[0],
        "harga_satuan": harga,
        "subtotal": subtotal,
        "label_data": g["label_data"].iloc[0],
    })


kunci = ["booking_id", "skema_pembelian", "nama_item"]
final = detail.groupby(kunci, sort=False)[
    ["nama_menu", "qty", "harga_satuan", "subtotal", "label_data"]
].apply(gabung).reset_index()

angka = ["qty", "harga_satuan", "subtotal"]
final[angka] = final[angka].apply(pd.to_numeric).astype("Int64")
final.loc[final["skema_pembelian"].isin(["Nasi Box", "Menu Tradisional"]), "nama_menu"] = "-"
final.loc[final["nama_item"].str.startswith("Nasi Tumpeng"), "nama_menu"] = "Nasi Tumpeng"

final.to_csv(OUTPUT_FILE, index=False, encoding="utf-8-sig")


print(f"Tersimpan: {OUTPUT_FILE} ({len(final)} baris, {final['booking_id'].nunique()} booking)")
print("\nJumlah booking per skema:")
print(final.groupby("skema_pembelian")["booking_id"].nunique().to_string())
print(f"\nTotal subtotal data clean : {df['subtotal'].sum():,.0f}")
print(f"Total subtotal data final : {final['subtotal'].sum():,.0f}")