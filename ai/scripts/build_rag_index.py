"""Bangun indeks FAISS untuk chatbot RAG Reza Catering.

Sumber katalog: data-science/katalog_menu/<CATALOG_PERIOD>/ (5 tabel relasional).
Jalankan sekali dari root repo:
    python ai/scripts/build_rag_index.py
"""

from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import pandas as pd

AI_DIR = Path(__file__).resolve().parents[1]
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

import config  # noqa: E402

FAQ_DOCS = [
    {
        "id": "faq-jam-operasional",
        "type": "faq",
        "title": "FAQ Jam Operasional",
        "text": (
            "FAQ Reza Catering Surabaya - Jam Operasional. "
            "Kantor dan admin Reza Catering melayani konsultasi pesanan pada hari "
            "Senin sampai Sabtu pukul 08.00-20.00 WIB dan Minggu pukul 09.00-17.00 WIB. "
            "Pesan WhatsApp di luar jam tersebut akan dibalas pada jam operasional berikutnya."
        ),
    },
    {
        "id": "faq-cara-pemesanan",
        "type": "faq",
        "title": "FAQ Cara Pemesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Cara Pemesanan. "
            "Pemesanan dilakukan melalui WhatsApp admin Reza Catering. Kirimkan tanggal acara, "
            "jenis acara, jumlah tamu, paket atau menu yang diminati, serta alamat pengiriman. "
            "Admin akan mengecek ketersediaan, menghitung total, lalu mengirim konfirmasi dan "
            "instruksi pembayaran DP."
        ),
    },
    {
        "id": "faq-minimal-pemesanan",
        "type": "faq",
        "title": "FAQ Minimal Pemesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Minimal Pemesanan. "
            "Minimal pemesanan mengikuti jenis menu: paket prasmanan umumnya minimal 150 pax, "
            "paket nasi box minimal 100 box, dan menu joglo atau menu pilihan biasanya minimal "
            "100 porsi. Minimum order setiap menu juga tercantum pada katalog. Untuk jumlah "
            "khusus, silakan konsultasikan dengan admin."
        ),
    },
    {
        "id": "faq-kebijakan-h7-kuota",
        "type": "faq",
        "title": "FAQ Pemesanan H-7 dan Kuota Harian",
        "text": (
            "FAQ Reza Catering Surabaya - Pemesanan H-7 dan Kuota Penuh. "
            "Pemesanan sebaiknya dikonfirmasi paling lambat H-7 sebelum acara agar bahan dan "
            "jadwal produksi dapat disiapkan. Kuota harian terbatas; jika tanggal yang diminta "
            "sudah penuh, admin akan menawarkan tanggal alternatif atau menu pengganti yang "
            "tersedia. Pemesanan mendadak tetap dapat ditanyakan, tetapi bergantung pada kuota."
        ),
    },
    {
        "id": "faq-area-layanan",
        "type": "faq",
        "title": "FAQ Area Layanan",
        "text": (
            "FAQ Reza Catering Surabaya - Area Layanan. "
            "Reza Catering melayani area Surabaya dan sekitarnya, termasuk Sidoarjo dan Gresik. "
            "Pengiriman ke luar area tersebut dapat dipertimbangkan dengan biaya transportasi "
            "tambahan sesuai jarak dan jumlah pesanan. Konfirmasikan alamat lengkap kepada admin "
            "untuk mendapatkan estimasi biaya pengiriman."
        ),
    },
    {
        "id": "faq-pembayaran-dp",
        "type": "faq",
        "title": "FAQ Pembayaran dan DP",
        "text": (
            "FAQ Reza Catering Surabaya - Pembayaran dan DP. "
            "Pesanan dikonfirmasi setelah pembayaran uang muka (DP). Sisa pembayaran dilunasi "
            "sesuai kesepakatan dengan admin, umumnya sebelum atau pada hari acara. Simpan bukti "
            "transfer dan konfirmasikan kembali kepada admin agar pesanan tercatat dengan benar."
        ),
    },
    {
        "id": "faq-perubahan-pesanan",
        "type": "faq",
        "title": "FAQ Perubahan dan Pembatalan Pesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Perubahan dan Pembatalan. "
            "Perubahan jumlah porsi atau menu sebaiknya disampaikan sesegera mungkin dan paling "
            "lambat sebelum jadwal produksi dimulai. Pembatalan atau perubahan mendekati hari "
            "acara dapat memengaruhi biaya yang sudah diproses. Hubungi admin untuk membahas "
            "kebijakan yang berlaku pada pesanan Anda."
        ),
    },
]

SOURCE_LABELS = [
    ("Paket Utama", "paket"),
    ("Menu Pilihan", "menu_pilihan"),
    ("Menu Joglo", "menu_joglo"),
    ("Snack Box", "snack_box"),
    ("Ringkasan", "ringkasan"),
    ("FAQ", "faq"),
]


def _clean(value: object) -> str:
    if value is None:
        return ""
    try:
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    return "" if text.lower() == "nan" else text


def _format_number(value: object) -> str:
    text = _clean(value)
    if not text:
        return ""
    try:
        number = float(text)
    except ValueError:
        return text
    if number.is_integer():
        return str(int(number))
    return f"{number:g}"


def _format_rupiah(value: object) -> str:
    text = _clean(value)
    if not text:
        return ""
    try:
        number = float(text)
    except ValueError:
        return text
    if number.is_integer():
        return f"Rp {int(number):,}".replace(",", ".")
    return f"Rp {number:,.0f}".replace(",", ".")


def _unit_label(satuan: object) -> str:
    text = _clean(satuan).lower()
    mapping = {
        "per pax": "porsi",
        "per porsi": "porsi",
        "per box": "box",
        "per pcs": "pcs",
        "per piece": "pcs",
        "per tumpeng": "tumpeng",
        "per paket": "paket",
        "per ekor": "ekor",
    }
    if text in mapping:
        return mapping[text]
    if text.startswith("per "):
        return text[4:].strip()
    return text


def _price_with_unit(value: object, satuan: object) -> str:
    price = _format_rupiah(value)
    if not price:
        return ""
    unit = _clean(satuan)
    return f"{price} {unit}".strip()


def _min_order_text(value: object, satuan: object) -> str:
    amount = _format_number(value)
    if not amount:
        return ""
    unit = _unit_label(satuan)
    return f"{amount} {unit}".strip()


def _sort_order(value: object) -> float:
    text = _format_number(value)
    if not text:
        return float("inf")
    try:
        return float(text)
    except ValueError:
        return float("inf")


def _read_csv(directory: Path, filename: str) -> pd.DataFrame:
    path = directory / filename
    if not path.exists():
        raise FileNotFoundError(f"File katalog tidak ditemukan: {path}")
    return pd.read_csv(path)


def _paket_component_line(row: pd.Series, order: int, package_names: dict[str, str]) -> str:
    urutan = _format_number(row.get("urutan")) or str(order)
    jenis = _clean(row.get("jenis_komponen"))
    nama = _clean(row.get("nama_komponen")) or "Komponen"
    kategori = _clean(row.get("kategori_aneka"))
    daftar = _clean(row.get("daftar_pilihan"))
    jumlah = _format_number(row.get("jumlah_pilihan")) or "1"
    harga_joglo = _format_rupiah(row.get("harga_joglo_rp"))
    qty_pax = _format_number(row.get("qty_pax"))
    ref_id = _clean(row.get("ref_id"))

    if jenis == "TETAP":
        detail = f"{nama} (komponen tetap, sudah termasuk)"
    elif jenis == "PILIH_MENU":
        detail = f"{nama} — pilih {jumlah} menu"
        if kategori:
            detail += f" dari kategori aneka {kategori}"
        if daftar:
            detail += f" (pilihan: {daftar})"
    elif jenis == "PILIH_DARI_DAFTAR":
        detail = f"{nama} — pilih {jumlah} dari daftar: {daftar or nama}"
    elif jenis == "PILIH_JOGLO":
        detail = f"{nama} — pilih {jumlah} Menu Joglo"
        if harga_joglo:
            detail += f" ({harga_joglo})"
        if qty_pax:
            detail += f" untuk {qty_pax} pax"
    elif jenis == "PAKET":
        label = nama
        if ref_id and package_names.get(ref_id):
            label = f"{nama} (ref {ref_id})"
        detail = f"Termasuk {label}"
        if qty_pax:
            detail += f" untuk {qty_pax} pax"
    else:
        detail = nama
        extras = [part for part in (kategori, daftar) if part]
        if extras:
            detail += f" ({'; '.join(extras)})"

    return f"{urutan}. {jenis or 'KOMPONEN'}: {detail}"


def _paket_documents(paket: pd.DataFrame, isi: pd.DataFrame) -> list[dict]:
    package_names: dict[str, str] = {}
    for _, row in paket.iterrows():
        paket_id = _clean(row.get("paket_id"))
        nama = _clean(row.get("nama_paket"))
        if paket_id and nama:
            package_names[paket_id] = nama

    by_id: dict[str, list[pd.Series]] = defaultdict(list)
    by_name: dict[str, list[pd.Series]] = defaultdict(list)
    for _, row in isi.iterrows():
        paket_id = _clean(row.get("paket_id"))
        nama = _clean(row.get("nama_paket"))
        if paket_id:
            by_id[paket_id].append(row)
        if nama:
            by_name[nama].append(row)

    documents: list[dict] = []
    for position, (_, row) in enumerate(paket.iterrows(), start=1):
        paket_id = _clean(row.get("paket_id")) or f"P{position:02d}"
        nama = _clean(row.get("nama_paket")) or f"Paket {position}"
        kelompok = _clean(row.get("kelompok")) or "Paket Utama"
        harga = _price_with_unit(row.get("harga_rp"), row.get("satuan"))
        min_order = _min_order_text(row.get("min_order"), row.get("satuan"))
        kapasitas = _format_number(row.get("kapasitas"))
        kapasitas_satuan = _clean(row.get("kapasitas_satuan"))

        details = by_id.get(_clean(row.get("paket_id"))) or by_name.get(nama) or []
        details = sorted(details, key=lambda detail: _sort_order(detail.get("urutan")))

        lines = [
            f"Paket Utama: {nama}",
            f"Kelompok: {kelompok}",
            f"Harga: {harga or 'Tidak tercantum; konfirmasi ke admin Reza Catering.'}",
            f"Minimum order: {min_order or 'Fleksibel'}",
        ]
        if kapasitas:
            lines.append(f"Kapasitas: {kapasitas} {kapasitas_satuan}".strip())

        if details:
            lines.append(
                "Cara memilih menu: Komponen PILIH_MENU, PILIH_DARI_DAFTAR, dan PILIH_JOGLO "
                "dapat dipilih sesuai jumlah pilihan yang tercantum; komponen TETAP sudah "
                "termasuk dalam paket dan tidak dapat diganti."
            )
            lines.append(f"Daftar lengkap isi/komponen paket ({len(details)} komponen):")
            for order, detail in enumerate(details, start=1):
                lines.append(_paket_component_line(detail, order, package_names))
        else:
            lines.append(
                "Cara memilih menu / catatan: Rincian isi paket ini belum tercantum pada data "
                "2_isi_paket.csv; konfirmasi isi paket kepada admin Reza Catering."
            )

        documents.append(
            {
                "id": f"paket-{paket_id.casefold()}",
                "type": "paket",
                "title": nama,
                "nama_item": nama,
                "kategori": kelompok,
                "kelompok": "Paket Utama",
                "paket_id": paket_id,
                "text": "\n".join(lines),
            }
        )
    return documents


def _menu_pilihan_documents(menu: pd.DataFrame) -> list[dict]:
    has_price = "harga_rp" in menu.columns
    has_min_order = "min_order" in menu.columns
    documents: list[dict] = []

    for position, (_, row) in enumerate(menu.iterrows(), start=1):
        nama = _clean(row.get("nama_menu")) or _clean(row.get("nama_item"))
        if not nama:
            continue
        menu_id = _clean(row.get("menu_id")) or f"MP{position:03d}"
        kategori = _clean(row.get("kategori_aneka")) or "Menu Pilihan"
        harga = _price_with_unit(row.get("harga_rp"), row.get("satuan")) if has_price else ""
        dipakai = _clean(row.get("dipakai_di_paket"))
        status = _clean(row.get("rekomendasi"))

        lines = [
            f"Menu Pilihan: {nama}",
            "Kelompok: Menu Pilihan",
            f"Kategori aneka: {kategori}",
        ]
        if harga:
            lines.append(f"Harga: {harga}")
        else:
            lines.append(
                "Harga: Tidak tercantum secara terpisah; tersedia sebagai pilihan dalam paket "
                "utama dan mengikuti harga paket. Konfirmasi harga akhir kepada admin Reza "
                "Catering."
            )
        if has_min_order:
            min_order = _min_order_text(row.get("min_order"), row.get("satuan"))
            if min_order:
                lines.append(f"Minimum order: {min_order}")
        else:
            lines.append("Minimum order: Mengikuti paket utama yang dipilih.")
        if dipakai:
            lines.append(f"Dipakai di paket: {dipakai}")
        if status:
            meaning = "menu rekomendasi pilihan" if status.lower() == "ya" else "pilihan alternatif"
            lines.append(f"Rekomendasi: {status} ({meaning})")

        documents.append(
            {
                "id": f"menu-pilihan-{menu_id.casefold()}",
                "type": "menu_pilihan",
                "title": nama,
                "nama_item": nama,
                "kategori": kategori,
                "kelompok": "Menu Pilihan",
                "menu_id": menu_id,
                "text": "\n".join(lines),
            }
        )
    return documents


def _menu_joglo_documents(menu: pd.DataFrame) -> list[dict]:
    documents: list[dict] = []
    for position, (_, row) in enumerate(menu.iterrows(), start=1):
        nama = _clean(row.get("nama_menu"))
        if not nama:
            continue
        menu_id = _clean(row.get("menu_id")) or f"J{position:02d}"
        satuan = _clean(row.get("satuan"))
        golongan = _clean(row.get("golongan_harga"))
        harga = _price_with_unit(row.get("harga_rp"), satuan)
        min_order = _min_order_text(row.get("min_order"), satuan)

        lines = [
            f"Menu Joglo / Gubukan: {nama}",
            "Kelompok: Menu Joglo (Gubukan)",
        ]
        if golongan:
            lines.append(f"Golongan harga: {golongan}")
        if harga:
            lines.append(f"Harga: {harga}")
        else:
            lines.append("Harga: Belum tercantum; konfirmasi kepada admin Reza Catering.")
        if satuan:
            lines.append(f"Satuan: {satuan}")
        if min_order:
            lines.append(f"Minimum order: {min_order}")
        if "dipakai_di_bundling" in menu.columns:
            bundling = _clean(row.get("dipakai_di_bundling"))
            if bundling:
                lines.append(f"Dipakai di bundling: {bundling}")

        documents.append(
            {
                "id": f"menu-joglo-{menu_id.casefold()}",
                "type": "menu_joglo",
                "title": nama,
                "nama_item": nama,
                "kategori": golongan or "Menu Joglo",
                "kelompok": "Menu Joglo",
                "menu_id": menu_id,
                "text": "\n".join(lines),
            }
        )
    return documents


def _snack_box_documents(snack: pd.DataFrame) -> list[dict]:
    documents: list[dict] = []
    for position, (_, row) in enumerate(snack.iterrows(), start=1):
        nama = _clean(row.get("nama_kue")) or _clean(row.get("nama_menu"))
        if not nama:
            continue
        snack_id = _clean(row.get("snack_id")) or f"S{position:02d}"
        satuan = _clean(row.get("satuan"))
        harga = _price_with_unit(row.get("harga_rp"), satuan)
        min_order = _min_order_text(row.get("min_order"), satuan)

        lines = [
            f"Snack Box: {nama}",
            "Kelompok: Snack Box",
            f"Harga: {harga or 'Belum tercantum; konfirmasi kepada admin Reza Catering.'}",
        ]
        if satuan:
            lines.append(f"Satuan: {satuan}")
        if min_order:
            lines.append(f"Minimum order: {min_order}")

        documents.append(
            {
                "id": f"snack-box-{snack_id.casefold()}",
                "type": "snack_box",
                "title": nama,
                "nama_item": nama,
                "kategori": "Snack Box",
                "kelompok": "Snack Box",
                "snack_id": snack_id,
                "text": "\n".join(lines),
            }
        )
    return documents


def _to_float(value: object) -> float | None:
    text = _clean(value)
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _compact_price_groups(
    data: pd.DataFrame,
    name_column: str,
    price_column: str,
    satuan_column: str | None,
    min_order_column: str | None = None,
) -> list[str]:
    groups: dict[tuple[float, str], list[tuple[str, str]]] = defaultdict(list)
    for _, row in data.iterrows():
        name = _clean(row.get(name_column))
        price = _to_float(row.get(price_column))
        if not name or price is None:
            continue
        unit = _clean(row.get(satuan_column)) if satuan_column else ""
        min_order = (
            _min_order_text(row.get(min_order_column), unit)
            if min_order_column
            else ""
        )
        groups[(price, unit)].append((name, min_order))

    lines: list[str] = []
    for (price, unit), entries in sorted(groups.items(), key=lambda item: item[0][0]):
        price_text = _format_rupiah(price)
        if unit:
            price_text += f" {unit}"
        names = ", ".join(name for name, _ in entries)
        line = f"  - {price_text}: {names}"
        min_orders = sorted({min_order for _, min_order in entries if min_order})
        if len(min_orders) == 1:
            line += f" (min. order {min_orders[0]})"
        lines.append(line)
    return lines


def _price_extreme(
    data: pd.DataFrame, name_column: str, price_column: str, satuan_column: str | None
) -> dict | None:
    if price_column not in data.columns or data.empty:
        return None
    prices = pd.to_numeric(data[price_column], errors="coerce")
    valid = data.assign(_harga=prices).dropna(subset=["_harga"])
    if valid.empty:
        return None

    def pick(rows: pd.DataFrame) -> tuple[float, list[str], str]:
        names = [name for name in (_clean(value) for value in rows[name_column]) if name]
        unit = _clean(rows.iloc[0].get(satuan_column)) if satuan_column else ""
        return float(rows["_harga"].iloc[0]), names, unit

    min_price, min_names, min_unit = pick(valid[valid["_harga"] == valid["_harga"].min()])
    max_price, max_names, max_unit = pick(valid[valid["_harga"] == valid["_harga"].max()])
    return {
        "min_price": min_price,
        "min_names": min_names,
        "min_unit": min_unit,
        "max_price": max_price,
        "max_names": max_names,
        "max_unit": max_unit,
    }


def _extreme_short(names: list[str], limit: int = 3) -> str:
    if len(names) <= limit:
        return " dan ".join(names)
    return f"{', '.join(names[:limit])}, dan {len(names) - limit} kue/snack lain"


def _extreme_sentence(
    label: str, names: list[str], price: float, unit: str, noun: str = "menu"
) -> str:
    price_text = _format_rupiah(price)
    unit_text = f" {unit}" if unit else ""
    if len(names) == 1:
        return f"{label}: {names[0]} ({price_text}{unit_text})."
    if len(names) <= 3:
        return f"{label}: {' dan '.join(names)} (masing-masing {price_text}{unit_text})."
    shown = ", ".join(names[:3])
    return (
        f"{label}: {shown}, dan {len(names) - 3} {noun} lain "
        f"(masing-masing {price_text}{unit_text})."
    )


def _ringkasan_document(
    paket: pd.DataFrame,
    pilihan: pd.DataFrame,
    joglo: pd.DataFrame,
    snack: pd.DataFrame,
    period: str,
) -> dict:
    n_paket = len(paket)
    n_pilihan = len(pilihan)
    n_joglo = len(joglo)
    n_snack = len(snack)
    total = n_paket + n_pilihan + n_joglo + n_snack

    subgroup_counts: dict[str, int] = {}
    if "kelompok" in paket.columns:
        for value in paket["kelompok"]:
            label = _clean(value)
            if label:
                subgroup_counts[label] = subgroup_counts.get(label, 0) + 1
    subgroup_text = ", ".join(f"{label} {count}" for label, count in subgroup_counts.items())
    paket_text = f"Paket Utama: {n_paket} paket"
    if subgroup_text:
        paket_text += f" (subkelompok: {subgroup_text})"

    paket_ext = _price_extreme(paket, "nama_paket", "harga_rp", "satuan")
    joglo_ext = _price_extreme(joglo, "nama_menu", "harga_rp", "satuan")
    snack_ext = _price_extreme(snack, "nama_kue", "harga_rp", "satuan")

    lines = [
        f"Ringkasan Katalog Menu Reza Catering {period}",
        "Daftar kelompok menu: Paket Utama, Menu Pilihan, Menu Joglo / Gubukan, Snack Box.",
        f"Total entri katalog: {total} menu/paket.",
    ]
    if paket_ext:
        lines.append(
            "Paket termurah di Reza Catering: "
            f"{' dan '.join(paket_ext['min_names'])} "
            f"({_format_rupiah(paket_ext['min_price'])} {paket_ext['min_unit']}). "
            "Paket termahal: "
            f"{' dan '.join(paket_ext['max_names'])} "
            f"({_format_rupiah(paket_ext['max_price'])} {paket_ext['max_unit']})."
        )
    if joglo_ext:
        lines.append(
            "Menu Joglo / Gubukan termurah: "
            f"{' dan '.join(joglo_ext['min_names'])} "
            f"({_format_rupiah(joglo_ext['min_price'])} {joglo_ext['min_unit']}); "
            "termahal: "
            f"{' dan '.join(joglo_ext['max_names'])} "
            f"({_format_rupiah(joglo_ext['max_price'])} {joglo_ext['max_unit']})."
        )
    if snack_ext:
        lines.append(
            "Snack Box termurah: "
            f"{_extreme_short(snack_ext['min_names'])} "
            f"({_format_rupiah(snack_ext['min_price'])} {snack_ext['min_unit']}); "
            "termahal: "
            f"{' dan '.join(snack_ext['max_names'])} "
            f"({_format_rupiah(snack_ext['max_price'])} {snack_ext['max_unit']})."
        )

    lines.extend(
        [
            "",
            "Kelompok menu yang tersedia dan jumlah item:",
            f"- {paket_text}.",
            f"- Menu Pilihan: {n_pilihan} menu pilihan lauk/aneka.",
            f"- Menu Joglo / Gubukan: {n_joglo} menu.",
            f"- Snack Box: {n_snack} kue/snack.",
            "",
            "Rentang harga per kelompok:",
        ]
    )

    if paket_ext:
        lines.append(
            f"- Paket Utama: {n_paket} paket, harga termurah "
            f"{_format_rupiah(paket_ext['min_price'])} sampai termahal "
            f"{_format_rupiah(paket_ext['max_price'])}."
        )
        lines.append(
            _extreme_sentence(
                "  Paket termurah di Reza Catering",
                paket_ext["min_names"],
                paket_ext["min_price"],
                paket_ext["min_unit"],
                "paket",
            )
        )
        lines.append(
            _extreme_sentence(
                "  Paket termahal",
                paket_ext["max_names"],
                paket_ext["max_price"],
                paket_ext["max_unit"],
                "paket",
            )
        )

    if joglo_ext:
        lines.append(
            f"- Menu Joglo / Gubukan: {n_joglo} menu, harga "
            f"{_format_rupiah(joglo_ext['min_price'])} sampai "
            f"{_format_rupiah(joglo_ext['max_price'])}."
        )
        lines.append(
            _extreme_sentence(
                "  Menu Joglo termurah",
                joglo_ext["min_names"],
                joglo_ext["min_price"],
                joglo_ext["min_unit"],
            )
        )
        lines.append(
            _extreme_sentence(
                "  Menu Joglo termahal",
                joglo_ext["max_names"],
                joglo_ext["max_price"],
                joglo_ext["max_unit"],
            )
        )

    if snack_ext:
        lines.append(
            f"- Snack Box: {n_snack} kue/snack, harga "
            f"{_format_rupiah(snack_ext['min_price'])} sampai "
            f"{_format_rupiah(snack_ext['max_price'])}."
        )
        lines.append(
            _extreme_sentence(
                "  Snack Box termurah",
                snack_ext["min_names"],
                snack_ext["min_price"],
                snack_ext["min_unit"],
                "kue/snack",
            )
        )
        lines.append(
            _extreme_sentence(
                "  Snack Box termahal",
                snack_ext["max_names"],
                snack_ext["max_price"],
                snack_ext["max_unit"],
                "kue/snack",
            )
        )

    if "kategori_aneka" in pilihan.columns:
        category_counts = Counter(
            label
            for label in (_clean(value) for value in pilihan["kategori_aneka"])
            if label
        )
        category_text = ", ".join(
            f"{label} {count}" for label, count in category_counts.items()
        )
    else:
        category_text = ""
    pilihan_note = (
        "- Menu Pilihan: Tidak memiliki harga satuan terpisah; tersedia sebagai pilihan dalam "
        "paket utama dan mengikuti harga paket."
    )
    if category_text:
        pilihan_note += f" Kategori aneka: {category_text}."
    lines.append(pilihan_note)

    lines.extend(["", f"Daftar Paket Utama dan harga ({n_paket} paket):"])
    for kelompok in subgroup_counts:
        lines.append(f"- {kelompok}:")
        subset = paket[paket["kelompok"].map(_clean) == kelompok]
        for _, row in subset.iterrows():
            nama = _clean(row.get("nama_paket"))
            harga = _price_with_unit(row.get("harga_rp"), row.get("satuan"))
            min_order = _min_order_text(row.get("min_order"), row.get("satuan"))
            detail = f"  - {nama}: {harga or 'harga belum tercantum'}"
            if min_order:
                detail += f", min. order {min_order}"
            lines.append(detail)

    lines.extend(["", f"Daftar Menu Joglo / Gubukan dan harga ({n_joglo} menu):"])
    lines.extend(
        _compact_price_groups(joglo, "nama_menu", "harga_rp", "satuan", "min_order")
    )

    lines.extend(["", f"Daftar Snack Box dan harga ({n_snack} kue/snack):"])
    lines.extend(
        _compact_price_groups(snack, "nama_kue", "harga_rp", "satuan", "min_order")
    )

    return {
        "id": f"ringkasan-katalog-{period}",
        "type": "ringkasan",
        "title": f"Ringkasan Katalog Menu Reza Catering {period}",
        "text": "\n".join(lines),
    }


def build_documents(catalog_dir: Path | None = None) -> list[dict]:
    directory = Path(catalog_dir) if catalog_dir else config.CATALOG_MENU_DIR
    paket = _read_csv(directory, "1_paket_utama.csv")
    isi = _read_csv(directory, "2_isi_paket.csv")
    pilihan = _read_csv(directory, "3_menu_pilihan.csv")
    joglo = _read_csv(directory, "4_menu_joglo.csv")
    snack = _read_csv(directory, "5_snack_box.csv")

    return (
        _paket_documents(paket, isi)
        + _menu_pilihan_documents(pilihan)
        + _menu_joglo_documents(joglo)
        + _snack_box_documents(snack)
        + [
            _ringkasan_document(
                paket, pilihan, joglo, snack, str(config.CATALOG_PERIOD)
            )
        ]
        + FAQ_DOCS
    )


def _counts_by_source(documents: list[dict]) -> Counter:
    return Counter(document.get("type", "lainnya") for document in documents)


def _embed_documents(texts: list[str]) -> np.ndarray:
    from sentence_transformers import SentenceTransformer

    model = SentenceTransformer(config.RAG_EMBED_MODEL)
    matrix = model.encode(
        texts,
        batch_size=config.RAG_EMBED_BATCH_SIZE,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=True,
    )
    return np.ascontiguousarray(matrix.astype(np.float32))


def main() -> None:
    import faiss

    documents = build_documents()
    counts = _counts_by_source(documents)
    breakdown = ", ".join(
        f"{label}: {counts.get(key, 0)}" for label, key in SOURCE_LABELS
    )
    texts = [document["text"] for document in documents]

    print(
        f"Menyiapkan {len(documents)} dokumen RAG periode {config.CATALOG_PERIOD} "
        f"dari {config.CATALOG_MENU_DIR} ({breakdown})..."
    )
    print(f"Embedding lokal dengan {config.RAG_EMBED_MODEL}...")
    vectors = _embed_documents(texts)
    print(f"Embedding selesai: {vectors.shape[0]} vektor, dimensi {vectors.shape[1]}.")

    index = faiss.IndexFlatIP(vectors.shape[1])
    index.add(vectors)
    if index.ntotal != len(documents):
        raise RuntimeError(
            f"Jumlah vektor ({index.ntotal}) tidak cocok dengan dokumen ({len(documents)})."
        )

    config.RAG_INDEX_PATH.parent.mkdir(parents=True, exist_ok=True)
    config.RAG_DOCS_PATH.parent.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(config.RAG_INDEX_PATH))
    with config.RAG_DOCS_PATH.open("w", encoding="utf-8") as handle:
        json.dump(documents, handle, ensure_ascii=False, indent=2)

    print(f"Indeks FAISS disimpan di: {config.RAG_INDEX_PATH}")
    print(f"Metadata dokumen disimpan di: {config.RAG_DOCS_PATH}")


if __name__ == "__main__":
    main()
