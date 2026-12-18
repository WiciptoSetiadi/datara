"""Endpoint chatbot RAG Reza Catering."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

try:
    from .. import config
    from ..services.rag_chatbot import (
        ChatbotUnavailable,
        ChatbotUpstreamError,
        get_chatbot,
    )
except ImportError:  # dijalankan dari folder ai/
    import config
    from services.rag_chatbot import (
        ChatbotUnavailable,
        ChatbotUpstreamError,
        get_chatbot,
    )


bp = Blueprint("chat", __name__, url_prefix="/api")


def _error(code: str, message: str, status: int):
    return jsonify({"error": code, "message": message}), status


@bp.post("/chat")
def chat():
    """Tanya jawab katalog dan FAQ Reza Catering berbasis RAG.
    ---
    tags:
      - Chatbot
    summary: Chatbot RAG Reza Catering
    description: >
      Mengirim pertanyaan seputar katalog menu, harga, minimum order, jam
      operasional, pembayaran, atau area layanan Reza Catering. Backend
      melakukan retrieval dokumen RAG (FAISS + embedding lokal), menyisipkan
      rekomendasi pelengkap dari `clicked_items`, lalu memanggil model
      generatif Gemini. Pertanyaan di luar konteks layanan katering ditolak
      dengan sopan oleh guardrail prompt.
    parameters:
      - in: body
        name: body
        required: true
        description: Pesan pengguna dan konteks riwayat/klik (opsional).
        schema:
          type: object
          required:
            - message
          properties:
            message:
              type: string
              maxLength: 500
              description: Pertanyaan pengguna (wajib, maksimal 500 karakter).
              example: Paket nasi box termurah di Reza Catering berapa?
            history:
              type: array
              description: Riwayat percakapan sebelumnya (opsional, maksimal 6 pesan terakhir dipakai).
              items:
                type: object
                properties:
                  role:
                    type: string
                    enum: [user, assistant, model]
                    example: user
                  content:
                    type: string
                    example: Halo, saya mau tanya menu katering.
              example:
                - role: user
                  content: Halo, saya mau tanya menu katering.
                - role: assistant
                  content: Halo, ada yang bisa saya bantu terkait menu Reza Catering?
            clicked_items:
              type: array
              items:
                type: string
              description: Nama item yang diklik pengguna untuk konteks rekomendasi pelengkap.
              example:
                - Paket Spesial 1
                - Batagor
          example:
            message: Paket nasi box termurah di Reza Catering berapa?
            history: []
            clicked_items:
              - Paket Spesial 1
    responses:
      200:
        description: Jawaban chatbot beserta judul sumber dokumen RAG.
        schema:
          type: object
          properties:
            reply:
              type: string
              example: >-
                Halo! Paket termurah di Reza Catering adalah Nasi Box Paket
                Hemat seharga Rp 27.000 per box (minimum order 100 box).
            sources:
              type: array
              items:
                type: string
              example:
                - Ringkasan Katalog Menu Reza Catering 2027
                - FAQ Minimal Pemesanan
                - Nasi Box Paket Hemat
      400:
        description: >
          Input tidak valid dengan kode `invalid_json`, `invalid_message`,
          `message_too_long`, `invalid_history`, atau `invalid_clicked_items`.
        schema:
          type: object
          properties:
            error:
              type: string
              example: invalid_message
            message:
              type: string
              example: Pesan wajib diisi.
      503:
        description: >
          Layanan RAG belum siap (`chat_unavailable`) atau layanan Gemini
          gagal/kuota habis (`chat_upstream_error`).
        schema:
          type: object
          properties:
            error:
              type: string
              example: chat_unavailable
            message:
              type: string
              example: >-
                Layanan chat belum siap. Pastikan kredensial Gemini (Vertex AI
                atau GEMINI_API_KEY) dan indeks RAG sudah dikonfigurasi.
      500:
        description: Kendala internal saat memproses pesan (`chat_internal_error`).
        schema:
          type: object
          properties:
            error:
              type: string
              example: chat_internal_error
            message:
              type: string
              example: Terjadi kendala saat memproses pesan. Silakan coba lagi.
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return _error("invalid_json", "Body harus berupa JSON object yang valid.", 400)

    message = payload.get("message")
    if not isinstance(message, str) or not message.strip():
        return _error("invalid_message", "Pesan wajib diisi.", 400)
    message = message.strip()
    if len(message) > config.CHAT_MAX_MESSAGE_LENGTH:
        return _error(
            "message_too_long",
            f"Pesan maksimal {config.CHAT_MAX_MESSAGE_LENGTH} karakter.",
            400,
        )

    history = payload.get("history", [])
    if history is None:
        history = []
    if not isinstance(history, list) or not all(
        isinstance(item, dict) for item in history
    ):
        return _error(
            "invalid_history",
            "history harus berupa list pesan dengan role dan content.",
            400,
        )

    clicked_items = payload.get("clicked_items", [])
    if clicked_items is None:
        clicked_items = []
    if not isinstance(clicked_items, list) or not all(
        isinstance(item, str) for item in clicked_items
    ):
        return _error(
            "invalid_clicked_items",
            "clicked_items harus berupa list string.",
            400,
        )

    try:
        result = get_chatbot().chat(
            message=message,
            history=history,
            clicked_items=clicked_items,
        )
        return jsonify(result)
    except ChatbotUnavailable:
        return _error(
            "chat_unavailable",
            "Layanan chat belum siap. Pastikan kredensial Gemini (Vertex AI atau "
            "GEMINI_API_KEY) dan indeks RAG sudah dikonfigurasi.",
            503,
        )
    except ChatbotUpstreamError as exc:
        return _error("chat_upstream_error", str(exc), 503)
    except ValueError as exc:
        return _error("invalid_message", str(exc), 400)
    except Exception:
        return _error(
            "chat_internal_error",
            "Terjadi kendala saat memproses pesan. Silakan coba lagi.",
            500,
        )
