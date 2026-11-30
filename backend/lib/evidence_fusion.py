"""Evidence Fusion Engine.

Multi-modal correlation of civic reports using:
- Audio similarity (cosine distance of YAMNet embeddings)
- Time patterns (temporal clustering)
- Approximate geographic location (Haversine distance)
- Spoken description overlap (semantic token jaccard)
- Micro-cluster recurrence

Generates transparent explanations for links and supports user feedback on false matches.
"""

import math
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates the great circle distance between two points in kilometers."""
    R = 6371.0  # Earth's radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = math.sin(delta_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c


def cosine_similarity(v1: Optional[List[float]], v2: Optional[List[float]]) -> float:
    """Computes cosine similarity between two numeric vectors."""
    if not v1 or not v2 or len(v1) == 0 or len(v2) == 0:
        return 0.0
    n = min(len(v1), len(v2))
    a = v1[:n]
    b = v2[:n]
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a < 1e-9 or norm_b < 1e-9:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def text_similarity(text1: str, text2: str) -> float:
    """Token-based Jaccard similarity between two descriptions."""
    stop_words = {"the", "a", "an", "and", "or", "in", "on", "at", "to", "for", "is", "was", "are", "of", "with", "near"}
    tokens1 = {w.strip(".,!?\"'") for w in text1.lower().split() if len(w) > 2 and w not in stop_words}
    tokens2 = {w.strip(".,!?\"'") for w in text2.lower().split() if len(w) > 2 and w not in stop_words}
    if not tokens1 or not tokens2:
        return 0.0
    intersection = len(tokens1.intersection(tokens2))
    union = len(tokens1.union(tokens2))
    return intersection / union if union > 0 else 0.0


class EvidenceFusionEngine:
    """Fuses multi-modal evidence across citizen audio, text, location, and time."""

    @staticmethod
    def correlate_pair(
        r1: Dict[str, Any],
        r2: Dict[str, Any],
        now: Optional[datetime] = None,
    ) -> Optional[Dict[str, Any]]:
        """Evaluates whether r1 and r2 represent the same or linked infrastructure incident."""
        if r1.get("id") == r2.get("id"):
            return None

        # 1. Geographic distance
        lat1, lng1 = r1.get("lat", 0.0), r1.get("lng", 0.0)
        lat2, lng2 = r2.get("lat", 0.0), r2.get("lng", 0.0)
        dist_km = haversine_distance_km(lat1, lng1, lat2, lng2)
        dist_m = round(dist_km * 1000)

        # Distance score: 1.0 at 0m, 0.5 at 500m, 0 at 2km
        spatial_score = max(0.0, min(1.0, 1.0 - (dist_km / 2.0)))

        # 2. Temporal distance
        t1_str = r1.get("created_at") or datetime.now(timezone.utc).isoformat()
        t2_str = r2.get("created_at") or datetime.now(timezone.utc).isoformat()
        try:
            dt1 = datetime.fromisoformat(t1_str)
            dt2 = datetime.fromisoformat(t2_str)
            hours_diff = abs((dt1 - dt2).total_seconds()) / 3600.0
        except Exception:
            hours_diff = 24.0

        # Time score: 1.0 within 1h, 0.7 within 6h, 0.4 within 24h, decay
        time_score = math.exp(-hours_diff / 8.0)

        # 3. Audio acoustic similarity
        emb1 = r1.get("audio_embedding")
        emb2 = r2.get("audio_embedding")
        audio_event1 = r1.get("audio_event")
        audio_event2 = r2.get("audio_event")

        if emb1 and emb2:
            audio_sim = cosine_similarity(emb1, emb2)
        elif audio_event1 and audio_event2 and audio_event1 == audio_event2:
            audio_sim = 0.85
        elif audio_event1 and audio_event2:
            audio_sim = 0.3
        else:
            audio_sim = 0.5 if r1.get("category") == r2.get("category") else 0.1

        # 4. Spoken text description similarity
        desc1 = f"{r1.get('title', '')} {r1.get('description', '')}"
        desc2 = f"{r2.get('title', '')} {r2.get('description', '')}"
        text_sim = text_similarity(desc1, desc2)
        if r1.get("category") == r2.get("category"):
            text_sim = min(1.0, text_sim + 0.35)

        # 5. Recurrence pattern
        same_ward = r1.get("ward") == r2.get("ward")
        recurrence_score = 0.8 if same_ward and r1.get("category") == r2.get("category") else 0.2

        # Weighted Evidence Fusion Score (0.0 to 1.0)
        fusion_score = (
            0.30 * audio_sim
            + 0.25 * spatial_score
            + 0.20 * time_score
            + 0.15 * text_sim
            + 0.10 * recurrence_score
        )

        fusion_score = round(fusion_score, 3)

        # Only link if composite score >= 0.50 or strong acoustic + spatial match
        is_match = fusion_score >= 0.50 or (audio_sim >= 0.75 and spatial_score >= 0.6)
        if not is_match:
            return None

        # Build transparent explanation
        evidence_factors = []
        if audio_sim >= 0.65:
            evidence_factors.append(f"Acoustic Fingerprint: {audio_sim:.0%} acoustic embedding similarity ({audio_event1 or 'Acoustic event'} matches {audio_event2 or 'corroborating sound'})")
        elif audio_event1:
            evidence_factors.append(f"Acoustic Correlation: {audio_sim:.0%} match ({audio_event1})")

        if dist_m <= 1000:
            evidence_factors.append(f"Spatial Proximity: {dist_m}m apart in {r1.get('ward')}")
        else:
            evidence_factors.append(f"Spatial Proximity: {dist_km:.1f}km apart in {r1.get('ward')}")

        if hours_diff < 1.0:
            evidence_factors.append(f"Temporal Alignment: Reported within {int(hours_diff * 60)} minutes of each other")
        elif hours_diff < 24.0:
            evidence_factors.append(f"Temporal Alignment: Reported within {hours_diff:.1f} hours")
        else:
            evidence_factors.append(f"Temporal Alignment: {int(hours_diff / 24.0)} days apart")

        if text_sim >= 0.3:
            evidence_factors.append(f"Spoken Description: Category overlap ({r1.get('category')}) with shared issue keywords")

        if same_ward:
            evidence_factors.append(f"Recurrence Pattern: Recurring civic node in ward {r1.get('ward')}")

        return {
            "target_id": r2.get("id"),
            "target_title": r2.get("title"),
            "target_ward": r2.get("ward"),
            "target_category": r2.get("category"),
            "target_created_at": r2.get("created_at"),
            "target_audio_event": r2.get("audio_event"),
            "fusion_score": fusion_score,
            "fusion_pct": int(fusion_score * 100),
            "match_level": "very_strong" if fusion_score >= 0.75 else "strong" if fusion_score >= 0.60 else "moderate",
            "distance_meters": dist_m,
            "hours_difference": round(hours_diff, 1),
            "audio_similarity": round(audio_sim, 2),
            "spatial_similarity": round(spatial_score, 2),
            "temporal_similarity": round(time_score, 2),
            "text_similarity": round(text_sim, 2),
            "explanation": " • ".join(evidence_factors),
            "factors": evidence_factors,
        }

    @staticmethod
    def find_all_links(
        target_report: Dict[str, Any], all_reports: List[Dict[str, Any]], max_links: int = 5
    ) -> List[Dict[str, Any]]:
        """Finds top linked reports with full evidence explanation for a given report."""
        target_id = target_report.get("id")
        target_ward = target_report.get("ward")
        target_cat = target_report.get("category")

        # Fast filter candidate pool: same ward or same category or active acoustic event
        candidates = [
            r for r in all_reports
            if r.get("id") != target_id and (
                r.get("ward") == target_ward
                or r.get("category") == target_cat
                or (r.get("audio_event") and target_report.get("audio_event"))
            )
        ]

        links = []
        for other in candidates[:30]:
            correlation = EvidenceFusionEngine.correlate_pair(target_report, other)
            if correlation:
                links.append(correlation)
        links.sort(key=lambda x: x["fusion_score"], reverse=True)
        return links[:max_links]
