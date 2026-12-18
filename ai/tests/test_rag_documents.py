"""Uji pembentukan dokumen RAG dari katalog relasional 5 tabel 2027."""

from __future__ import annotations

import re
import sys
from collections import Counter
from pathlib import Path

AI_DIR = Path(__file__).resolve().parents[1]
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

from scripts.build_rag_index import FAQ_DOCS, build_documents  # noqa: E402


def _documents() -> list[dict]:
    return build_documents()


def _by_title(documents: list[dict], title: str) -> dict:
    for document in documents:
        if document["title"] == title:
            return document
    raise AssertionError(f"Dokumen {title!r} tidak ditemukan")


def test_jumlah_dokumen_dan_sumber():
    documents = _documents()
    assert Counter(document["type"] for document in documents) == {
        "paket": 19,
        "menu_pilihan": 85,
        "menu_joglo": 30,
        "snack_box": 45,
        "ringkasan": 1,
        "faq": 7,
    }
    assert len(documents) == 187
    assert len({document["id"] for document in documents}) == len(documents)
    for document in documents:
        assert not re.search(r"\b(nan|NaN)\b|Rp\s*nan", document["text"])


def test_paket_utama_memuat_rincian_isi_paket():
    paket = _by_title(_documents(), "Paket Spesial 1")
    assert paket["type"] == "paket"
    assert "Harga: Rp 37.000 per pax" in paket["text"]
    assert "Minimum order: 150 porsi" in paket["text"]
    assert "Daftar lengkap isi/komponen paket (10 komponen)" in paket["text"]
    for component in (
        "Aneka Sup",
        "Aneka Daging",
        "Nasi Putih",
        "Air Mineral",
        "Acar",
    ):
        assert component in paket["text"]

    tumpeng = _by_title(_documents(), "Nasi Tumpeng 10 Orang")
    assert "Rincian isi paket ini belum tercantum" in tumpeng["text"]


def test_menu_pilihan_joglo_dan_snack_box():
    documents = _documents()

    sup = _by_title(documents, "Sup Juanlo")
    assert sup["type"] == "menu_pilihan"
    assert "tersedia sebagai pilihan dalam paket utama" in sup["text"]
    assert "Paket Spesial 2" in sup["text"]

    joglo = _by_title(documents, "Ice Cone/Es Puter")
    assert joglo["type"] == "menu_joglo"
    assert "Rp 6.000 per pax" in joglo["text"]
    assert "Minimum order: 300 porsi" in joglo["text"]

    snack = _by_title(documents, "Bolu Pandan")
    assert snack["type"] == "snack_box"
    assert "Rp 4.000 per pcs" in snack["text"]
    assert "Minimum order: 100 pcs" in snack["text"]


def test_prioritas_retrieval_nama_dan_ringkasan():
    from services.rag_chatbot import CateringRAGChatbot

    documents = [
        {"id": "paket-p03", "title": "Paket Spesial 1", "type": "paket"},
        {"id": "menu-joglo-01", "title": "Ice Cone/Es Puter", "type": "menu_joglo"},
        {"id": "ringkasan-katalog-2027", "title": "Ringkasan Katalog", "type": "ringkasan"},
    ]
    named = CateringRAGChatbot._named_documents(
        "Apa saja isi Paket Spesial 1 dan berapa harganya?", documents
    )
    assert [document["id"] for document in named] == ["paket-p03"]
    alias = CateringRAGChatbot._named_documents("Berapa harga Es Puter?", documents)
    assert [document["id"] for document in alias] == ["menu-joglo-01"]
    assert CateringRAGChatbot._is_catalog_overview("Daftar menu Joglo dan harganya?")
    assert not CateringRAGChatbot._is_catalog_overview("Berapa harga Paket Spesial 1?")


def test_ringkasan_dan_faq():
    documents = _documents()
    summary = next(doc for doc in documents if doc["type"] == "ringkasan")
    assert "Total entri katalog: 179 menu/paket" in summary["text"]
    assert "Paket Utama: 19 paket" in summary["text"]
    assert "Menu Pilihan: 85" in summary["text"]
    assert "Menu Joglo / Gubukan: 30" in summary["text"]
    assert "Snack Box: 45" in summary["text"]
    assert "Nasi Box Paket Hemat (Rp 27.000 per box)" in summary["text"]
    assert "Wedding Package Gold A dan Wedding Package Gold B" in summary["text"]

    faq_ids = {document["id"] for document in documents if document["type"] == "faq"}
    assert faq_ids == {document["id"] for document in FAQ_DOCS}
