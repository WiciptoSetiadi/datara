"""Endpoint REST API rekomendasi click-item Reza Catering."""

from __future__ import annotations

import math

from flask import Blueprint, jsonify, request

try:
    from .. import config
    from ..services.recommender import get_recommender
except ImportError:  # dijalankan dari folder ai/
    import config
    from services.recommender import get_recommender


bp = Blueprint("recommendations", __name__, url_prefix="/api")


def _error(message: str, status: int = 400):
    return jsonify({"error": message}), status


def _parse_top_k(raw: object) -> int:
    if raw is None or raw == "":
        return config.DEFAULT_TOP_K
    if isinstance(raw, bool):
        raise ValueError("top_k harus berupa angka bulat")
    if isinstance(raw, float) and not raw.is_integer():
        raise ValueError("top_k harus berupa angka bulat")
    try:
        value = int(raw)
    except (TypeError, ValueError):
        raise ValueError("top_k harus berupa angka bulat") from None
    return max(config.MIN_TOP_K, min(config.MAX_TOP_K, value))


def _parse_decay(raw: object) -> float | None:
    if raw is None or raw == "":
        return None
    if isinstance(raw, bool):
        raise ValueError("decay harus berupa angka 0 < decay <= 1")
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise ValueError("decay harus berupa angka 0 < decay <= 1") from None
    if not math.isfinite(value) or not 0 < value <= 1:
        raise ValueError("decay harus berupa angka 0 < decay <= 1")
    return value


@bp.get("/health")
def health():
    """Status layanan dan metadata artefak rekomendasi.
    ---
    tags:
      - Health
    summary: Health check layanan AI
    description: >
      Mengembalikan status layanan, jumlah item katalog aktif, bobot model
      hybrid, dan metadata artefak (periode katalog serta file interaksi).
    responses:
      200:
        description: Layanan siap digunakan.
        schema:
          type: object
          properties:
            status:
              type: string
              example: ok
            total_items:
              type: integer
              example: 179
            weights:
              type: object
              properties:
                alpha:
                  type: number
                  example: 0.15
                beta:
                  type: number
                  example: 0.75
                gamma:
                  type: number
                  example: 0.1
                decay:
                  type: number
                  example: 0.7
              example:
                alpha: 0.15
                beta: 0.75
                gamma: 0.1
                decay: 0.7
            metadata:
              type: object
              properties:
                catalog_period:
                  type: string
                  example: "2027"
                interaction_file:
                  type: string
                  example: booking_items_final.csv
              example:
                catalog_period: "2027"
                interaction_file: booking_items_final.csv
    """
    rec = get_recommender()
    return jsonify(
        {
            "status": "ok",
            "total_items": rec.total_items,
            "weights": rec.weights,
            "metadata": rec.metadata,
        }
    )


@bp.get("/katalog")
def katalog():
    """Cari dan filter katalog menu Reza Catering 2027.
    ---
    tags:
      - Catalog
    summary: Cari katalog menu
    description: >
      Mengembalikan item katalog yang cocok dengan pencarian nama serta filter
      kategori/kelompok (tidak peka huruf besar-kecil). Nilai kelompok `semua`
      diabaikan. Kelompok `Paket Utama` mencakup subkelompok Paket Prasmanan,
      Paket Nasi Box, Nasi Tumpeng, Paket Bundling, dan Paket Menu Tradisional.
      Contoh nilai kelompok: Menu Joglo, Snack Box, Menu Pilihan, Paket
      Prasmanan, Paket Nasi Box.
    parameters:
      - name: q
        in: query
        required: false
        type: string
        description: Kata kunci nama item (case-insensitive).
        default: paket
      - name: kelompok
        in: query
        required: false
        type: string
        enum:
          - Menu Pilihan
          - Snack Box
          - Menu Joglo
          - Paket Prasmanan
          - Paket Nasi Box
          - Nasi Tumpeng
          - Paket Bundling
          - Paket Menu Tradisional
        description: >
          Kelompok katalog. Contoh: Menu Joglo, Snack Box, Menu Pilihan, atau
          subkelompok Paket Utama (Paket Prasmanan, Paket Nasi Box, Nasi
          Tumpeng, Paket Bundling, Paket Menu Tradisional). Nilai `semua`
          diabaikan.
        default: Menu Joglo
      - name: kategori
        in: query
        required: false
        type: string
        description: Kategori (sub_kategori) item, misalnya Paket Nasi Box.
        default: Paket Nasi Box
      - name: limit
        in: query
        required: false
        type: integer
        minimum: 1
        default: 50
        description: Jumlah maksimum item yang dikembalikan (harus bilangan bulat positif).
    responses:
      200:
        description: Daftar item katalog yang cocok.
        schema:
          type: object
          properties:
            total:
              type: integer
              example: 2
            items:
              type: array
              items:
                type: object
                properties:
                  nama_item:
                    type: string
                    example: Nasi Box Paket Hemat
                  kategori:
                    type: string
                    example: Paket Nasi Box
                  kelompok:
                    type: string
                    example: Paket Nasi Box
                  harga_rp:
                    type: number
                    x-nullable: true
                    example: 27000
                  min_order:
                    type: integer
                    x-nullable: true
                    example: 100
      400:
        description: Parameter limit tidak valid.
        schema:
          $ref: '#/definitions/ErrorResponse'
    """
    rec = get_recommender()
    q = (request.args.get("q") or "").strip().casefold()
    kategori = (request.args.get("kategori") or "").strip().casefold()
    kelompok = (request.args.get("kelompok") or "").strip().casefold()
    if kelompok == "semua":
        kelompok = ""

    raw_limit = request.args.get("limit", config.DEFAULT_KATALOG_LIMIT)
    try:
        limit = int(raw_limit)
    except (TypeError, ValueError):
        return _error("limit harus berupa angka bulat positif")
    if limit < 1:
        return _error("limit harus berupa angka bulat positif")

    items = rec.all_items()
    if q:
        items = [item for item in items if q in str(item["nama_item"]).casefold()]
    if kategori:
        items = [
            item
            for item in items
            if item["kategori"] is not None
            and str(item["kategori"]).casefold() == kategori
        ]
    if kelompok:
        items = [
            item
            for item in items
            if item["kelompok"] is not None
            and str(item["kelompok"]).casefold() == kelompok
        ]
    items = items[:limit]
    return jsonify({"total": len(items), "items": items})


def _parse_request() -> tuple[list[str], int, float | None]:
    if request.method == "POST":
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            raise ValueError("Body harus JSON object yang valid")

        clicked = payload.get("clicked_items", [])
        if clicked is None:
            clicked = []
        if not isinstance(clicked, list) or not all(isinstance(x, str) for x in clicked):
            raise ValueError("clicked_items harus berupa list string")

        top_k = _parse_top_k(payload.get("top_k"))
        decay = _parse_decay(payload.get("decay"))
        return clicked, top_k, decay

    clicked: list[str] = []
    for raw_item in request.args.getlist("item"):
        clicked.extend(part.strip() for part in raw_item.split(",") if part.strip())
    raw_clicked = request.args.get("clicked_items")
    if not clicked and raw_clicked:
        clicked = [part.strip() for part in raw_clicked.split(",") if part.strip()]

    top_k = _parse_top_k(request.args.get("top_k"))
    decay = _parse_decay(request.args.get("decay"))
    return clicked, top_k, decay


def _handle_recommendations():
    try:
        clicked_items, top_k, decay = _parse_request()
    except ValueError as exc:
        return _error(str(exc))

    rec = get_recommender()
    result = rec.recommend(clicked_items=clicked_items, top_k=top_k, decay=decay)
    return jsonify(result)


@bp.get("/recommendations")
def get_recommendations():
    """Ambil rekomendasi click-item lewat query string.
    ---
    tags:
      - Recommendation
    summary: Rekomendasi click-item (GET)
    description: >
      Menghasilkan rekomendasi session-based hybrid dari item yang diklik
      pengguna. `clicked_items` kosong atau tidak dikenal memicu mode
      `cold_start` berdasarkan popularitas.
    parameters:
      - name: item
        in: query
        required: false
        type: string
        description: >
          Nama item yang diklik, dipisahkan koma. Contoh nama katalog 2027:
          Paket Spesial 1, Batagor, Paket Ekonomis 2.
        default: Paket Ekonomis 2,Batagor
      - name: clicked_items
        in: query
        required: false
        type: string
        description: Alternatif daftar nama item dipisahkan koma.
      - name: top_k
        in: query
        required: false
        type: integer
        minimum: 1
        maximum: 20
        default: 6
        description: Jumlah rekomendasi per rak (dibatasi rentang 1-20).
      - name: decay
        in: query
        required: false
        type: number
        minimum: 0
        maximum: 1
        default: 0.7
        description: Recency decay untuk klik berurutan (0 < decay <= 1).
    responses:
      200:
        description: Rekomendasi berhasil dibuat.
        schema:
          $ref: '#/definitions/RecommendationResponse'
      400:
        description: Input tidak valid (top_k, decay, atau clicked_items).
        schema:
          $ref: '#/definitions/ErrorResponse'
      503:
        description: Artefak model atau layanan rekomendasi belum siap.
        schema:
          $ref: '#/definitions/ErrorResponse'
    """
    return _handle_recommendations()


@bp.post("/recommendations")
def post_recommendations():
    """Ambil rekomendasi click-item lewat body JSON.
    ---
    tags:
      - Recommendation
    summary: Rekomendasi click-item (POST)
    description: >
      Menghasilkan rekomendasi session-based hybrid untuk urutan item yang
      diklik pengguna dalam satu sesi. Contoh item katalog 2027: Paket Spesial 1
      dan Batagor. Jika `clicked_items` kosong atau tidak ada yang cocok,
      endpoint mengembalikan `mode: cold_start` berisi Top-K popularitas.
    parameters:
      - in: body
        name: body
        required: true
        description: Item yang diklik dan opsi ranking.
        schema:
          type: object
          properties:
            clicked_items:
              type: array
              items:
                type: string
              description: Nama item katalog yang diklik berurutan.
              example:
                - Paket Spesial 1
                - Batagor
            top_k:
              type: integer
              default: 6
              minimum: 1
              maximum: 20
              description: Jumlah rekomendasi per rak (dibatasi rentang 1-20).
              example: 6
            decay:
              type: number
              default: 0.7
              minimum: 0
              maximum: 1
              description: Recency decay untuk klik berurutan (0 < decay <= 1).
              example: 0.7
          example:
            clicked_items:
              - Paket Spesial 1
              - Batagor
            top_k: 6
            decay: 0.7
    responses:
      200:
        description: Rekomendasi berhasil dibuat.
        schema:
          $ref: '#/definitions/RecommendationResponse'
      400:
        description: Body JSON, clicked_items, top_k, atau decay tidak valid.
        schema:
          $ref: '#/definitions/ErrorResponse'
      503:
        description: Artefak model atau layanan rekomendasi belum siap.
        schema:
          $ref: '#/definitions/ErrorResponse'
    """
    return _handle_recommendations()
