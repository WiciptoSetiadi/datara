"""Service inferensi rekomendasi click-item Reza Catering."""

from __future__ import annotations

import math
import threading
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

try:
    from .. import config
except ImportError:  # dijalankan dari folder ai/
    import config


class ClickItemRecommender:
    """Memuat artefak sekali dan menjalankan seluruh logika rekomendasi."""

    def __init__(
        self,
        artifact_path: str | Path | None = None,
        alpha: float | None = None,
        beta: float | None = None,
        gamma: float | None = None,
        decay: float | None = None,
    ):
        path = Path(artifact_path) if artifact_path else config.resolve_artifact_path()
        data = joblib.load(path)

        required = ("katalog", "content_sim_matrix", "cooc_sim_matrix", "pop_score")
        missing = [key for key in required if key not in data]
        if missing:
            raise ValueError(f"Artefak tidak lengkap, key hilang: {missing}")

        self.artifact_path = path
        self.katalog = pd.DataFrame(data["katalog"]).reset_index(drop=True).copy()
        self.content_sim = np.asarray(data["content_sim_matrix"], dtype=float)
        self.cooc_sim = np.asarray(data["cooc_sim_matrix"], dtype=float)
        self.pop_score = np.asarray(data["pop_score"], dtype=float).reshape(-1)
        self.metadata = dict(data.get("metadata") or {})

        n = len(self.katalog)
        if (
            self.pop_score.shape[0] != n
            or self.content_sim.shape != (n, n)
            or self.cooc_sim.shape != (n, n)
        ):
            raise ValueError("Ukuran katalog dan matriks artefak tidak konsisten")

        hybrid = data.get("hybrid_sim_matrix")
        self.hybrid_sim = None if hybrid is None else np.asarray(hybrid, dtype=float)
        if self.hybrid_sim is not None and self.hybrid_sim.shape != (n, n):
            raise ValueError("Ukuran hybrid_sim_matrix tidak konsisten dengan katalog")

        # Bobot diambil dari artefak; argumen eksplisit hanya untuk override manual.
        weights = data.get("weights") or {}
        self.alpha = float(
            alpha if alpha is not None else weights.get("alpha_content", config.ALPHA)
        )
        self.beta = float(
            beta if beta is not None else weights.get("beta_cooc", config.BETA)
        )
        self.gamma = float(
            gamma if gamma is not None else weights.get("gamma_pop", config.GAMMA)
        )
        self.decay = float(config.DECAY if decay is None else decay)

        self.category_col = next(
            (col for col in ("sub_kategori", "kelompok") if col in self.katalog.columns),
            None,
        )
        self.price_col = next(
            (col for col in ("harga_rp", "harga") if col in self.katalog.columns),
            None,
        )
        if self.price_col is None:
            self._enrich_prices()

        self.categories = (
            self.katalog[self.category_col]
            if self.category_col
            else pd.Series([None] * n, dtype=object)
        )
        self._item_lookup = self._build_lookup(data.get("item_to_idx", {}))

    def _enrich_prices(self) -> None:
        """Lengkapi harga dari katalog CSV jika artefak tidak punya kolom harga."""
        if not config.KATALOG_CSV_PATH.exists():
            return
        try:
            ref = pd.read_csv(config.KATALOG_CSV_PATH, usecols=["nama_item", "harga_rp"])
            ref = ref.drop_duplicates("nama_item")
            self.katalog = self.katalog.merge(ref, on="nama_item", how="left")
            if "harga_rp" in self.katalog.columns:
                self.price_col = "harga_rp"
        except Exception:
            # Harga bersifat pelengkap; artefak tetap bisa melayani rekomendasi.
            self.price_col = None

    @staticmethod
    def _normalize_key(value: object) -> str:
        return " ".join(str(value).strip().split()).casefold()

    def _build_lookup(self, item_to_idx: dict) -> dict[str, int]:
        n = len(self.katalog)
        lookup: dict[str, int] = {}
        if "nama_item" in self.katalog.columns:
            for idx, name in enumerate(self.katalog["nama_item"]):
                lookup[self._normalize_key(name)] = idx
        if "item_key" in self.katalog.columns:
            for idx, key in enumerate(self.katalog["item_key"]):
                lookup.setdefault(self._normalize_key(key), idx)
        for key, idx in item_to_idx.items():
            try:
                idx_int = int(idx)
            except (TypeError, ValueError):
                continue
            if 0 <= idx_int < n:
                lookup.setdefault(self._normalize_key(key), idx_int)
        return lookup

    @property
    def total_items(self) -> int:
        return int(len(self.katalog))

    @property
    def weights(self) -> dict[str, float]:
        return {
            "alpha": self.alpha,
            "beta": self.beta,
            "gamma": self.gamma,
            "decay": self.decay,
        }

    @staticmethod
    def _clean(value: object) -> object:
        """Konversi NaN/NA/numpy scalar menjadi tipe Python yang valid untuk JSON."""
        if value is None:
            return None
        try:
            if pd.isna(value):
                return None
        except (TypeError, ValueError):
            pass
        if isinstance(value, np.integer):
            return int(value)
        if isinstance(value, (np.floating, float)):
            number = float(value)
            if not math.isfinite(number):
                return None
            return int(number) if number.is_integer() else number
        return value

    def _category_value(self, idx: int) -> object:
        if not self.category_col:
            return None
        return self.categories.iloc[idx]

    def _price_value(self, idx: int) -> object:
        if not self.price_col or self.price_col not in self.katalog.columns:
            return None
        return self.katalog[self.price_col].iloc[idx]

    def _min_order_value(self, idx: int) -> object:
        if "min_order" not in self.katalog.columns:
            return None
        return self.katalog["min_order"].iloc[idx]

    def _item_payload(self, idx: int, score: float | None = None) -> dict:
        payload = {
            "nama_item": self._clean(self.katalog["nama_item"].iloc[idx]),
            "kategori": self._clean(self._category_value(idx)),
            "kelompok": (
                self._clean(self.katalog["kelompok"].iloc[idx])
                if "kelompok" in self.katalog.columns
                else None
            ),
            "harga_rp": self._clean(self._price_value(idx)),
            "min_order": self._clean(self._min_order_value(idx)),
        }
        if score is not None:
            payload["skor"] = round(float(score), 4)
        return payload

    def all_items(self) -> list[dict]:
        return [self._item_payload(i) for i in range(self.total_items)]

    def resolve_clicked(self, clicked_items: list[str]) -> list[int]:
        matched: list[int] = []
        for item in clicked_items:
            idx = self._item_lookup.get(self._normalize_key(item))
            if idx is not None:
                matched.append(idx)
        return matched

    def _top_indices(self, scores: np.ndarray, mask: np.ndarray, limit: int) -> list[int]:
        masked = np.where(mask, scores, -np.inf)
        order = np.argsort(-masked, kind="stable")
        return [int(i) for i in order[:limit] if np.isfinite(masked[i])]

    def cold_start(self, top_k: int) -> list[dict]:
        idxs = self._top_indices(
            self.pop_score, np.ones(self.total_items, dtype=bool), top_k
        )
        return [self._item_payload(i, self.pop_score[i]) for i in idxs]

    def _hybrid_scores(self, idx: int) -> np.ndarray:
        """Baris skor hybrid dari artefak, atau hitung ulang bila tidak tersedia."""
        if self.hybrid_sim is not None:
            return self.hybrid_sim[idx]
        return self.alpha * self.content_sim[idx] + self.beta * self.cooc_sim[idx]

    def session_recommendations(
        self,
        clicked_idxs: list[int],
        top_k: int,
        decay: float | None = None,
    ) -> list[dict]:
        decay_value = self.decay if decay is None else float(decay)
        scores = np.zeros(self.total_items, dtype=float)
        n = len(clicked_idxs)
        for pos, idx in enumerate(clicked_idxs):
            recency = decay_value ** (n - 1 - pos)
            scores += recency * self._hybrid_scores(idx)
        scores += self.gamma * self.pop_score

        mask = np.ones(self.total_items, dtype=bool)
        mask[clicked_idxs] = False
        idxs = self._top_indices(scores, mask, top_k)
        return [self._item_payload(i, scores[i]) for i in idxs]

    def similar_items(self, clicked_idxs: list[int], top_k: int) -> list[dict]:
        last_idx = clicked_idxs[-1]
        target_category = self._category_value(last_idx)
        # NaN != NaN, jadi cocokkan kategori kosong dengan isna().
        if pd.notna(target_category):
            mask = (self.categories == target_category).to_numpy(dtype=bool)
        else:
            mask = self.categories.isna().to_numpy(dtype=bool)
        mask &= ~np.isin(np.arange(self.total_items), clicked_idxs)

        idxs = self._top_indices(self.content_sim[last_idx], mask, top_k)
        return [self._item_payload(i, self.content_sim[last_idx][i]) for i in idxs]

    def frequently_ordered_together(self, clicked_idxs: list[int]) -> list[dict]:
        last_idx = clicked_idxs[-1]
        row = self.cooc_sim[last_idx]
        mask = row > 0
        mask &= ~np.isin(np.arange(self.total_items), clicked_idxs)
        idxs = self._top_indices(row, mask, 4)
        return [self._item_payload(i, row[i]) for i in idxs]

    def recommend(
        self,
        clicked_items: list[str] | None = None,
        top_k: int = config.DEFAULT_TOP_K,
        decay: float | None = None,
    ) -> dict:
        clicked_items = list(clicked_items or [])
        if decay is not None:
            decay = float(decay)

        clicked_idxs = self.resolve_clicked(clicked_items)
        if not clicked_idxs:
            return {
                "mode": "cold_start",
                "clicked_items": clicked_items,
                "session_recommendations": self.cold_start(top_k),
                "similar_items": [],
                "frequently_ordered_together": [],
            }

        return {
            "mode": "session_hybrid",
            "clicked_items": clicked_items,
            "session_recommendations": self.session_recommendations(
                clicked_idxs, top_k, decay
            ),
            "similar_items": self.similar_items(clicked_idxs, top_k),
            "frequently_ordered_together": self.frequently_ordered_together(clicked_idxs),
        }


_instance: ClickItemRecommender | None = None
_lock = threading.Lock()


def get_recommender() -> ClickItemRecommender:
    """Singleton: artefak dimuat satu kali saat startup."""
    global _instance
    if _instance is None:
        with _lock:
            if _instance is None:
                _instance = ClickItemRecommender()
    return _instance


def reset_recommender() -> None:
    global _instance
    with _lock:
        _instance = None
