"""Emerging Anomaly Detection & Transparent Incident Prioritization.

Detects unusual multi-report clusters and recurring signals indicating infrastructure failure.
Computes an explainable priority score:
Score = f(Recurrence, Evidence Strength, Severity, Uncertainty)
"""

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from lib.evidence_fusion import haversine_distance_km


def calculate_transparent_priority(
    severity_level: int,  # 1 to 5
    recurrence_count: int,
    safety_flags: List[str],
    upvotes: int,
    evidence_links_count: int,
    max_fusion_score: float = 0.0,
    uncertainty_score: float = 0.2,
    has_audio_corroboration: bool = False,
    is_resolved: bool = False,
    days_open: int = 0,
) -> Dict[str, Any]:
    """Calculates transparent 0-100 priority score with explicit factor points and mathematical explanations."""
    if is_resolved:
        return {
            "score": 0,
            "level": "low",
            "factors": [
                {"key": "status", "label": "Status", "points": 0, "max": 100, "reason": "Incident is marked resolved"}
            ],
            "formula_breakdown": "Incident resolved = 0 points",
        }

    # Factor 1: Severity (Max 35 points)
    # Severity 1-5 -> 7, 14, 21, 28, 35
    severity_pts = min(35, round((severity_level / 5.0) * 35))
    safety_bonus = min(10, len(safety_flags) * 5)
    total_sev_pts = min(35, severity_pts + (2 if safety_bonus > 0 else 0))

    # Factor 2: Recurrence (Max 25 points)
    # 0 -> 0, 1 -> 5, 2 -> 10, 3 -> 15, 4 -> 20, 5+ -> 25
    recurrence_pts = min(25, recurrence_count * 5)

    # Factor 3: Evidence Strength & Corroboration (Max 25 points)
    # Linked reports via Evidence Fusion + acoustic match + citizen upvotes
    fusion_bonus = round(max_fusion_score * 12)  # up to 12
    links_bonus = min(8, evidence_links_count * 4)  # up to 8
    upvotes_bonus = min(5, upvotes * 2)  # up to 5
    acoustic_bonus = 3 if has_audio_corroboration else 0
    evidence_pts = min(25, fusion_bonus + links_bonus + upvotes_bonus + acoustic_bonus)

    # Factor 4: Uncertainty & Verification (Max 15 points)
    # Lower uncertainty = higher certainty points (1.0 - uncertainty) * 15
    certainty = max(0.0, min(1.0, 1.0 - uncertainty_score))
    certainty_pts = round(certainty * 15)

    total_score = min(100, total_sev_pts + recurrence_pts + evidence_pts + certainty_pts)

    if total_score >= 75:
        level = "critical"
    elif total_score >= 55:
        level = "high"
    elif total_score >= 35:
        level = "medium"
    else:
        level = "low"

    factors = [
        {
            "key": "severity",
            "label": "Severity & Hazard",
            "points": total_sev_pts,
            "max": 35,
            "reason": f"Base severity {severity_level}/5 ({total_sev_pts} pts) with safety flags: {', '.join(safety_flags) if safety_flags else 'none'}",
        },
        {
            "key": "recurrence",
            "label": "Recurrence Rate",
            "points": recurrence_pts,
            "max": 25,
            "reason": f"{recurrence_count} historical incidents recorded in this sector ({recurrence_pts}/25 pts)",
        },
        {
            "key": "evidence_strength",
            "label": "Evidence Strength",
            "points": evidence_pts,
            "max": 25,
            "reason": f"{evidence_links_count} linked report(s) (fusion match {int(max_fusion_score * 100)}%), {upvotes} citizen upvote(s)" + (" + YAMNet acoustic verification" if has_audio_corroboration else ""),
        },
        {
            "key": "uncertainty",
            "label": "Verification & Certainty",
            "points": certainty_pts,
            "max": 15,
            "reason": f"Investigative certainty {int(certainty * 100)}% (Uncertainty penalty -{int(uncertainty_score * 100)}%)",
        },
    ]

    formula_str = f"Score = Severity ({total_sev_pts}/35) + Recurrence ({recurrence_pts}/25) + Evidence ({evidence_pts}/25) + Certainty ({certainty_pts}/15) = {total_score}/100"

    return {
        "score": total_score,
        "level": level,
        "factors": factors,
        "formula_breakdown": formula_str,
    }


def detect_emerging_anomalies(reports: List[Dict[str, Any]], now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Identifies multi-incident clusters and recurring acoustic signals pointing to infrastructure breakdown."""
    now = now or datetime.now(timezone.utc)
    active = [r for r in reports if r.get("status") != "resolved"]

    # Group active reports by ward and category
    groups: Dict[tuple, List[Dict[str, Any]]] = defaultdict(list)
    for r in active:
        key = (r.get("ward", "Unknown"), r.get("category", "General Civic"))
        groups[key].append(r)

    anomalies = []

    for (ward, category), items in groups.items():
        if len(items) < 2:
            continue

        # Check temporal clustering (within last 48h)
        recent_items = []
        for it in items:
            t_str = it.get("created_at")
            if t_str:
                try:
                    dt = datetime.fromisoformat(t_str)
                    if dt.tzinfo is None:
                        dt = dt.replace(tzinfo=timezone.utc)
                    if dt >= now - timedelta(hours=48):
                        recent_items.append(it)
                except Exception:
                    pass

        if len(recent_items) < 2:
            continue

        # Spatial cluster center
        avg_lat = sum(it.get("lat", 0.0) for it in recent_items) / len(recent_items)
        avg_lng = sum(it.get("lng", 0.0) for it in recent_items) / len(recent_items)

        # Check radius of recent items
        max_dist_km = max(
            haversine_distance_km(avg_lat, avg_lng, it.get("lat", avg_lat), it.get("lng", avg_lng))
            for it in recent_items
        )

        # Collect acoustic events
        audio_events = [it.get("audio_event") for it in recent_items if it.get("audio_event")]
        top_sound = Counter(audio_events).most_common(1)[0][0] if audio_events else None

        # Determine anomaly signature
        is_acoustic_anomaly = len(audio_events) >= 2 or (top_sound is not None and top_sound in ["Water tap, faucet", "Buzz", "Jackhammer", "Gurgling"])
        is_spatial_dense = max_dist_km <= 0.8  # within 800 meters

        if is_spatial_dense or len(recent_items) >= 3 or is_acoustic_anomaly:
            # Composite anomaly score
            cluster_size = len(recent_items)
            growth_pct = min(300, cluster_size * 50)
            avg_sev = sum(it.get("severity", 3) for it in recent_items) / cluster_size

            if cluster_size >= 4 or avg_sev >= 4.0:
                severity_tier = "critical"
            elif cluster_size >= 3 or is_acoustic_anomaly:
                severity_tier = "elevated"
            else:
                severity_tier = "warning"

            # Root cause explanation
            if category == "Water Supply" and (top_sound or "water" in category.lower()):
                hypothesis = f"Suspected main trunk water transmission pipeline breach in {ward}. Multi-point acoustic water discharge detected within {int(max_dist_km * 1000)}m."
            elif category == "Power & Electrical":
                hypothesis = f"Localized electrical substation or distribution transformer phase overload detected in {ward} with acoustic arcing/hum."
            elif category == "Drainage & Flooding":
                hypothesis = f"Stormwater catchment or major culvert blockage leading to progressive street backflow in {ward}."
            elif category == "Roads & Potholes":
                hypothesis = f"Structural road base failure or uncoordinated excavation hazard propagating along corridor in {ward}."
            else:
                hypothesis = f"Rapidly aggregating civic disruption cluster with {cluster_size} corroborating reports in {ward}."

            anomalies.append({
                "id": f"anomaly-{ward.lower()}-{category.lower().replace(' ', '-')}",
                "ward": ward,
                "category": category,
                "lat": round(avg_lat, 5),
                "lng": round(avg_lng, 5),
                "cluster_size": cluster_size,
                "radius_meters": int(max_dist_km * 1000),
                "severity_tier": severity_tier,
                "growth_pct": growth_pct,
                "primary_acoustic_event": top_sound or "Mixed Acoustic Signals",
                "hypothesis": hypothesis,
                "report_ids": [it.get("id") for it in recent_items],
                "first_detected": min(it.get("created_at", "") for it in recent_items),
                "last_detected": max(it.get("created_at", "") for it in recent_items),
            })

    anomalies.sort(key=lambda x: (x["severity_tier"] == "critical", x["cluster_size"]), reverse=True)
    return anomalies
