"""Rule-based civic intelligence (no API keys needed).

- analyze_text: multilingual (English / Kannada / Hindi) keyword extraction of
  category, severity, safety context and ward.
- score_reports: explainable 0-100 priority score with a per-factor breakdown.
- detect_hotspots: ward-level clustering, emerging growth and recurrence.
"""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from lib.anomaly_detector import calculate_transparent_priority
from lib.evidence_fusion import EvidenceFusionEngine

WARDS: list[dict] = [
    {"name": "Indiranagar", "lat": 12.9784, "lng": 77.6408, "aliases": ["indiranagar", "indira nagar", "100 feet", "100ft", "ಇಂದಿರಾನಗರ", "इंदिरानगर"]},
    {"name": "Koramangala", "lat": 12.9352, "lng": 77.6245, "aliases": ["koramangala", "80 feet", "sony signal", "ಕೋರಮಂಗಲ", "कोरमंगला"]},
    {"name": "Silk Board", "lat": 12.9172, "lng": 77.6228, "aliases": ["silk board", "btm", "ಸಿಲ್ಕ್ ಬೋರ್ಡ್", "सिल्क बोर्ड"]},
    {"name": "HSR Layout", "lat": 12.9116, "lng": 77.6474, "aliases": ["hsr", "agara", "ಎಚ್ಎಸ್ಆರ್", "एचएसआर"]},
    {"name": "Whitefield", "lat": 12.9698, "lng": 77.7500, "aliases": ["whitefield", "itpl", "kadugodi", "ವೈಟ್‌ಫೀಲ್ಡ್", "ವೈಟ್ಫೀಲ್ಡ್", "व्हाइटफील्ड"]},
    {"name": "Marathahalli", "lat": 12.9569, "lng": 77.7011, "aliases": ["marathahalli", "outer ring road", "orr", "ಮಾರತಹಳ್ಳಿ", "मराठाहल्ली"]},
    {"name": "Jayanagar", "lat": 12.9250, "lng": 77.5838, "aliases": ["jayanagar", "4th block", "ಜಯನಗರ", "जयनगर"]},
    {"name": "Malleshwaram", "lat": 13.0031, "lng": 77.5643, "aliases": ["malleshwaram", "malleswaram", "sampige", "ಮಲ್ಲೇಶ್ವರಂ", "मल्लेश्वरम"]},
    {"name": "Hebbal", "lat": 13.0358, "lng": 77.5970, "aliases": ["hebbal", "ಹೆಬ್ಬಾಳ", "हेब्बल"]},
    {"name": "Yelahanka", "lat": 13.1007, "lng": 77.5963, "aliases": ["yelahanka", "ಯಲಹಂಕ", "येलहंका"]},
    {"name": "Electronic City", "lat": 12.8452, "lng": 77.6602, "aliases": ["electronic city", "e-city", "hosur road", "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ", "इलेक्ट्रॉनिक सिटी"]},
    {"name": "Rajajinagar", "lat": 12.9915, "lng": 77.5554, "aliases": ["rajajinagar", "ರಾಜಾಜಿನಗರ", "राजाजीनगर"]},
    {"name": "Basavanagudi", "lat": 12.9422, "lng": 77.5755, "aliases": ["basavanagudi", "gandhi bazaar", "ಬಸವನಗುಡಿ", "बसवनगुडी"]},
    {"name": "MG Road", "lat": 12.9756, "lng": 77.6050, "aliases": ["mg road", "brigade", "shivajinagar", "ಎಂಜಿ ರಸ್ತೆ", "एमजी रोड"]},
    {"name": "Banashankari", "lat": 12.9255, "lng": 77.5468, "aliases": ["banashankari", "ಬನಶಂಕರಿ", "बनशंकरी"]},
]
WARD_BY_NAME = {w["name"]: w for w in WARDS}

CATEGORIES: dict[str, list[str]] = {
    "Roads & Potholes": ["pothole", "road damage", "crater", "broken road", "ಗುಂಡಿ", "ರಸ್ತೆ", "ರೋಡ್", "गड्ढा", "सड़क"],
    "Water Supply": ["water supply", "pipeline", "pipe", "no water", "tanker", "leak", "ನೀರ", "ಪೈಪ್", "पानी", "पाइप"],
    "Drainage & Flooding": ["drain", "flood", "waterlog", "sewage", "overflow", "manhole", "ಚರಂಡಿ", "ಪ್ರವಾಹ", "नाली", "बाढ़", "सीवर"],
    "Garbage & Sanitation": ["garbage", "waste", "trash", "dump", "litter", "ಕಸ", "ತ್ಯಾಜ್ಯ", "कचरा", "कूड़ा"],
    "Streetlights": ["streetlight", "street light", "lamp", "lights off", "ದೀಪ", "बत्ती", "लाइट"],
    "Traffic & Signals": ["signal", "traffic", "congestion", "ಟ್ರಾಫಿಕ್", "ಸಿಗ್ನಲ್", "ट्रैफिक", "सिग्नल"],
    "Trees & Parks": ["tree", "branch", "park", "ಮರ", "पेड़"],
    "Power & Electrical": ["live wire", "electric", "transformer", "power cut", "ವಿದ್ಯುತ್", "ಕರೆಂಟ್", "बिजली", "तार"],
}

CRITICAL_WORDS = ["accident", "injur", "electrocut", "live wire", "open manhole", "collapse", "fire", "sparking",
                  "ಅಪಘಾತ", "ಬೀಳುತ್ತಿ", "ಬೆಂಕಿ", "दुर्घटना", "घायल", "करंट", "आग"]
HIGH_WORDS = ["burst", "flood", "deep", "urgent", "blocked", "huge", "massive", "days", "overflowing",
              "ತಕ್ಷಣ", "ದೊಡ್ಡ", "ತುಂಬಿ", "तुरंत", "भारी", "टूट"]
LOW_WORDS = ["minor", "small", "slight", "ಸಣ್ಣ", "छोटा", "थोड़ा"]

SAFETY_SIGNALS: dict[str, list[str]] = {
    "Children / school zone": ["child", "school", "kids", "ಮಕ್ಕಳ", "ಶಾಲೆ", "बच्च", "स्कूल"],
    "Night-time safety": ["night", "dark", "women", "ರಾತ್ರಿ", "ಕತ್ತಲ", "रात", "अंधेर"],
    "Two-wheeler risk": ["two-wheeler", "bike", "skid", "rider", "ಸವಾರ", "बाइक"],
    "Health hazard": ["mosquito", "dengue", "smell", "sewage", "stink", "ಸೊಳ್ಳೆ", "ದುರ್ವಾಸನೆ", "मच्छर", "बदबू"],
    "Hospital / elderly access": ["hospital", "ambulance", "elderly", "senior", "ಆಸ್ಪತ್ರೆ", "अस्पताल"],
    "Traffic gridlock": ["jam", "gridlock", "stuck", "ಜಾಮ್", "जाम"],
}

STATUSES = ("open", "in_progress", "resolved")


def _hits(text: str, words: list[str]) -> int:
    return sum(1 for w in words if w in text)


def analyze_text(text: str) -> dict:
    """Extract category, severity (1-5), safety flags and ward from a free-text report."""
    t = text.lower()
    scores = {cat: _hits(t, kws) for cat, kws in CATEGORIES.items()}
    best = max(scores, key=lambda c: scores[c])
    category = best if scores[best] > 0 else "General Civic"
    confidence = min(0.95, 0.35 + 0.2 * scores[best]) if scores[best] else 0.2

    if _hits(t, CRITICAL_WORDS):
        severity = 5
    elif _hits(t, HIGH_WORDS):
        severity = 4
    elif _hits(t, LOW_WORDS):
        severity = 2
    else:
        severity = 3

    flags = [name for name, kws in SAFETY_SIGNALS.items() if _hits(t, kws)]
    ward = next((w["name"] for w in WARDS if any(a in t for a in w["aliases"])), None)
    keywords = [kw for kws in CATEGORIES.values() for kw in kws if kw in t][:6]
    return {
        "category": category,
        "confidence": round(confidence, 2),
        "severity": severity,
        "safety_flags": flags,
        "ward": ward,
        "keywords": keywords,
    }


def parse_dt(value: str) -> datetime:
    dt = datetime.fromisoformat(value)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def priority_level(score: int) -> str:
    if score >= 75:
        return "critical"
    if score >= 55:
        return "high"
    if score >= 35:
        return "medium"
    return "low"


def score_reports(reports: list[dict], now: datetime | None = None) -> list[dict]:
    """Annotate each report with transparent priority_score, priority_level, factors, recurring flag, and linked evidence."""
    now = now or datetime.now(timezone.utc)
    ward_active_14d: Counter = Counter()
    ward_cat_30d: Counter = Counter()
    for r in reports:
        created = parse_dt(r["created_at"])
        if r["status"] != "resolved" and created >= now - timedelta(days=14):
            ward_active_14d[r["ward"]] += 1
        if created >= now - timedelta(days=30):
            ward_cat_30d[(r["ward"], r["category"])] += 1

    out = []
    for r in reports:
        created = parse_dt(r["created_at"])
        days_open = max(0, (now - created).days)
        resolved = r["status"] == "resolved"
        flags = r.get("safety_flags") or []
        upvotes = int(r.get("upvotes") or 0)
        recurrence = ward_cat_30d[(r["ward"], r["category"])]

        # Multi-modal evidence links
        links = r.get("linked_reports") or []

        max_fusion = max([l.get("fusion_score", 0.0) for l in links], default=0.0)
        has_audio = bool(r.get("audio_event"))

        # Calculate transparent priority
        p_res = calculate_transparent_priority(
            severity_level=r["severity"],
            recurrence_count=recurrence,
            safety_flags=flags,
            upvotes=upvotes,
            evidence_links_count=len(links),
            max_fusion_score=max_fusion,
            uncertainty_score=0.15 if has_audio else 0.35,
            has_audio_corroboration=has_audio,
            is_resolved=resolved,
            days_open=days_open,
        )

        out.append({
            **r,
            "priority_score": p_res["score"],
            "priority_level": p_res["level"],
            "factors": p_res["factors"],
            "recurring": recurrence >= 4,
            "recurrence_count": recurrence,
            "linked_reports": links,
        })
    return out


def detect_hotspots(scored: list[dict], now: datetime | None = None) -> list[dict]:
    """Ward-level clusters of active incidents with 7-day growth and recurring categories."""
    now = now or datetime.now(timezone.utc)
    by_ward: dict[str, list[dict]] = defaultdict(list)
    for r in scored:
        by_ward[r["ward"]].append(r)

    hotspots = []
    for ward, items in by_ward.items():
        active = [r for r in items if r["status"] != "resolved"]
        if not active:
            continue
        recent = sum(1 for r in items if parse_dt(r["created_at"]) >= now - timedelta(days=7))
        previous = sum(1 for r in items if now - timedelta(days=14) <= parse_dt(r["created_at"]) < now - timedelta(days=7))
        growth = round((recent - previous) / previous * 100) if previous else (100 if recent else 0)
        cat_counts = Counter(r["category"] for r in active)
        recent_30 = Counter(r["category"] for r in items if parse_dt(r["created_at"]) >= now - timedelta(days=30))
        avg_priority = round(sum(r["priority_score"] for r in active) / len(active))
        n = len(active)
        level = "critical" if n >= 10 or avg_priority >= 65 else "elevated" if n >= 5 else "watch"
        hotspots.append({
            "ward": ward,
            "lat": round(sum(r["lat"] for r in active) / n, 5),
            "lng": round(sum(r["lng"] for r in active) / n, 5),
            "active_count": n,
            "recent_count": recent,
            "previous_count": previous,
            "growth_pct": growth,
            "top_category": cat_counts.most_common(1)[0][0],
            "avg_priority": avg_priority,
            "level": level,
            "emerging": recent >= 5 and recent >= previous * 2,
            "recurring_categories": [c for c, k in recent_30.items() if k >= 4],
        })
    hotspots.sort(key=lambda h: (h["active_count"], h["avg_priority"]), reverse=True)
    return hotspots
