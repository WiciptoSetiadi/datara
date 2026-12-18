"""Entry point Flask API rekomendasi click-item Reza Catering."""

from __future__ import annotations

from flask import Flask, jsonify
from flask_cors import CORS
from flasgger import Swagger
from werkzeug.exceptions import HTTPException

try:
    from . import config
    from .routes.chat import bp as chat_bp
    from .routes.recommendations import bp as recommendations_bp
    from .services.rag_chatbot import get_chatbot
    from .services.recommender import get_recommender
except ImportError:  # dijalankan dari folder ai/
    import config
    from routes.chat import bp as chat_bp
    from routes.recommendations import bp as recommendations_bp
    from services.rag_chatbot import get_chatbot
    from services.recommender import get_recommender


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(recommendations_bp)
    app.register_blueprint(chat_bp)

    Swagger(
        app,
        template={
            "info": {
                "title": "Reza Catering AI Service API (Asah 2026)",
                "version": "1.0.0",
                "description": (
                    "REST API Flask untuk Hybrid Click-Item Recommender "
                    "(rekomendasi menu berdasarkan klik pengguna) dan RAG Q&A "
                    "Chatbot Reza Catering (katalog menu 2027 + FAQ layanan)."
                ),
            },
            "tags": [
                {
                    "name": "Health",
                    "description": "Status layanan dan metadata artefak model.",
                },
                {
                    "name": "Catalog",
                    "description": (
                        "Pencarian dan filter katalog menu Reza Catering 2027."
                    ),
                },
                {
                    "name": "Recommendation",
                    "description": (
                        "Rekomendasi click-item hybrid: content-based, "
                        "co-occurrence, dan popularitas."
                    ),
                },
                {
                    "name": "Chatbot",
                    "description": (
                        "Chatbot Q&A berbasis RAG untuk katalog menu dan FAQ."
                    ),
                },
            ],
            "definitions": {
                "ErrorResponse": {
                    "type": "object",
                    "properties": {
                        "error": {
                            "type": "string",
                            "example": "limit harus berupa angka bulat positif",
                        },
                        "message": {
                            "type": "string",
                            "example": "Pesan error yang dapat ditampilkan ke pengguna.",
                        },
                    },
                },
                "RecommendationItem": {
                    "type": "object",
                    "properties": {
                        "nama_item": {
                            "type": "string",
                            "example": "Cap Cay Goreng",
                        },
                        "kategori": {
                            "type": "string",
                            "x-nullable": True,
                            "example": "Aneka Cah",
                        },
                        "kelompok": {
                            "type": "string",
                            "example": "Menu Pilihan",
                        },
                        "harga_rp": {
                            "type": "number",
                            "x-nullable": True,
                            "example": None,
                        },
                        "min_order": {
                            "type": "integer",
                            "x-nullable": True,
                            "example": None,
                        },
                        "skor": {
                            "type": "number",
                            "example": 0.4755,
                        },
                    },
                },
                "RecommendationResponse": {
                    "type": "object",
                    "properties": {
                        "mode": {
                            "type": "string",
                            "enum": ["session_hybrid", "cold_start"],
                            "example": "session_hybrid",
                        },
                        "clicked_items": {
                            "type": "array",
                            "items": {"type": "string"},
                            "example": ["Paket Spesial 1", "Batagor"],
                        },
                        "session_recommendations": {
                            "type": "array",
                            "items": {
                                "$ref": "#/definitions/RecommendationItem"
                            },
                        },
                        "similar_items": {
                            "type": "array",
                            "items": {
                                "$ref": "#/definitions/RecommendationItem"
                            },
                        },
                        "frequently_ordered_together": {
                            "type": "array",
                            "items": {
                                "$ref": "#/definitions/RecommendationItem"
                            },
                        },
                    },
                },
            },
        },
        config={
            "headers": [],
            "specs": [
                {
                    "endpoint": "apispec_1",
                    "route": "/apispec_1.json",
                    "rule_filter": lambda rule: True,
                    "model_filter": lambda tag: True,
                }
            ],
            "static_url_path": "/flasgger_static",
            "swagger_ui": True,
            "specs_route": "/apidocs/",
        },
    )

    # Muat artefak rekomendasi & indeks RAG satu kali saat startup.
    get_recommender()
    get_chatbot()

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        return (
            jsonify(
                {
                    "error": error.name,
                    "message": error.description,
                }
            ),
            error.code,
        )

    @app.errorhandler(Exception)
    def handle_error(error: Exception):
        app.logger.exception("Terjadi error tak terduga: %s", error)
        return jsonify({"error": "Internal Server Error", "message": str(error)}), 500

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host=config.HOST, port=config.PORT, debug=False)
