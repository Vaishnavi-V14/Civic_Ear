"""Deterministic synthetic Bengaluru civic incident dataset (relative to 'now')."""
import random
import uuid
from datetime import datetime, timedelta, timezone

from lib.civic_rules import WARDS, analyze_text

LANDMARKS = {
    "Indiranagar": ["100 Feet Road", "CMH Road", "12th Main", "Indiranagar metro station"],
    "Koramangala": ["80 Feet Road", "Sony Signal", "Forum Mall junction", "5th Block"],
    "Silk Board": ["Silk Board junction", "BTM 2nd Stage", "Hosur Road flyover", "Madiwala underpass"],
    "HSR Layout": ["27th Main", "Agara lake road", "Sector 2", "HSR BDA complex"],
    "Whitefield": ["ITPL Main Road", "Kadugodi", "Hope Farm junction", "Varthur Road"],
    "Marathahalli": ["Outer Ring Road", "Marathahalli bridge", "Kundalahalli gate", "Munnekolala"],
    "Jayanagar": ["4th Block complex", "South End Circle", "9th Block", "Jayanagar shopping complex"],
    "Malleshwaram": ["Sampige Road", "8th Cross", "Mantri Mall", "18th Cross market"],
    "Hebbal": ["Hebbal flyover", "Kempapura", "Hebbal lake road", "Esteem Mall"],
    "Yelahanka": ["Yelahanka New Town", "Doddaballapur Road", "Yelahanka old town bus stand"],
    "Electronic City": ["Phase 1 toll", "Neeladri Road", "Hosur Road service lane", "Infosys gate"],
    "Rajajinagar": ["Dr Rajkumar Road", "Navarang circle", "1st Block"],
    "Basavanagudi": ["Gandhi Bazaar", "Bull Temple Road", "DVG Road"],
    "MG Road": ["Brigade Road", "Trinity circle", "Shivajinagar bus stand", "Church Street"],
    "Banashankari": ["Banashankari temple road", "BDA complex", "Kathriguppe"],
}

EN_TEMPLATES = {
    "Roads & Potholes": [
        "Deep pothole on {lm}, two-wheeler riders are skidding every evening.",
        "Road surface completely broken near {lm} after the rains, urgent repair needed.",
        "Small pothole forming near {lm}, minor but getting bigger.",
    ],
    "Water Supply": [
        "No water supply near {lm} for three days, residents buying tankers.",
        "Main water pipeline burst at {lm}, water flowing on the road.",
        "Pipe leak near {lm} wasting drinking water since morning.",
    ],
    "Drainage & Flooding": [
        "Storm drain overflowing at {lm}, road flooded after rain.",
        "Open manhole near {lm}, very dangerous for school children.",
        "Sewage overflow near {lm}, bad smell and mosquitoes everywhere.",
    ],
    "Garbage & Sanitation": [
        "Garbage dump piling up near {lm}, foul smell and mosquito breeding.",
        "Waste not collected for days at {lm}, stray dogs spreading trash.",
        "Minor litter around {lm} bus stop, needs cleaning.",
    ],
    "Streetlights": [
        "Five streetlights off along {lm}, dark stretch unsafe for women at night.",
        "Streetlight flickering near {lm} for a week.",
        "Street light pole damaged near {lm}, area is dark at night.",
    ],
    "Traffic & Signals": [
        "Traffic signal not working at {lm}, massive jam during peak hours.",
        "Signal timer broken at {lm}, ambulances stuck in traffic.",
        "Heavy congestion at {lm} due to illegal parking.",
    ],
    "Trees & Parks": [
        "Large tree branch hanging dangerously over {lm}.",
        "Fallen tree blocking one lane at {lm} after storm.",
        "Park near {lm} has broken benches and overgrown grass.",
    ],
    "Power & Electrical": [
        "Live wire hanging low near {lm}, sparking during rain.",
        "Transformer making loud noise near {lm}, frequent power cut.",
        "Electric pole tilted near {lm}, risk of collapse.",
    ],
}

KN_TEMPLATES = {
    "Roads & Potholes": "{lm} ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಬಿದ್ದಿದೆ, ಬೈಕ್ ಸವಾರರು ಬೀಳುತ್ತಿದ್ದಾರೆ.",
    "Garbage & Sanitation": "{lm} ಹತ್ತಿರ ಕಸ ತುಂಬಿದೆ, ದುರ್ವಾಸನೆ ಮತ್ತು ಸೊಳ್ಳೆಗಳ ಕಾಟ.",
    "Streetlights": "{lm} ಬಳಿ ಬೀದಿ ದೀಪ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ, ರಾತ್ರಿ ಕತ್ತಲೆ.",
    "Drainage & Flooding": "{lm} ಹತ್ತಿರ ಚರಂಡಿ ತುಂಬಿ ರಸ್ತೆಗೆ ನೀರು ಬರುತ್ತಿದೆ.",
    "Water Supply": "{lm} ಪ್ರದೇಶದಲ್ಲಿ ಮೂರು ದಿನದಿಂದ ನೀರಿನ ಸರಬರಾಜು ಇಲ್ಲ.",
}

HI_TEMPLATES = {
    "Roads & Potholes": "{lm} पर बड़ा गड्ढा है, बाइक वाले गिर रहे हैं।",
    "Water Supply": "{lm} के पास पानी की पाइप टूट गई है, सड़क पर पानी बह रहा है।",
    "Traffic & Signals": "{lm} पर ट्रैफिक सिग्नल खराब है, भारी जाम लगा है।",
    "Garbage & Sanitation": "{lm} के पास कचरा जमा है, बदबू और मच्छर बहुत हैं।",
}

TITLE_PREFIX = {
    "Roads & Potholes": "Road damage",
    "Water Supply": "Water supply issue",
    "Drainage & Flooding": "Drainage / flooding",
    "Garbage & Sanitation": "Garbage pile-up",
    "Streetlights": "Streetlight outage",
    "Traffic & Signals": "Signal / traffic issue",
    "Trees & Parks": "Tree / park hazard",
    "Power & Electrical": "Electrical hazard",
    "General Civic": "Civic issue",
}

# Ward weights + category bias create realistic hotspots (Silk Board traffic, Koramangala drains...).
WARD_WEIGHTS = {
    "Silk Board": 14, "Koramangala": 12, "Whitefield": 12, "Indiranagar": 10, "HSR Layout": 9,
    "Marathahalli": 8, "Jayanagar": 6, "MG Road": 6, "Hebbal": 6, "Electronic City": 6,
}
WARD_BIAS = {
    "Silk Board": ["Traffic & Signals", "Drainage & Flooding", "Roads & Potholes"],
    "Koramangala": ["Drainage & Flooding", "Garbage & Sanitation"],
    "Whitefield": ["Roads & Potholes", "Streetlights", "Water Supply"],
    "Indiranagar": ["Roads & Potholes", "Garbage & Sanitation"],
    "HSR Layout": ["Garbage & Sanitation", "Drainage & Flooding"],
    "Marathahalli": ["Traffic & Signals", "Roads & Potholes"],
    "Hebbal": ["Traffic & Signals", "Trees & Parks"],
}
EMERGING_WARDS = {"Whitefield", "HSR Layout"}


def make_title(category: str, ward: str) -> str:
    return f"{TITLE_PREFIX.get(category, 'Civic issue')} · {ward}"


def generate_dataset(n: int = 180, seed: int = 42, now: datetime | None = None) -> list[dict]:
    rng = random.Random(seed)
    now = now or datetime.now(timezone.utc)
    names = [w["name"] for w in WARDS]
    weights = [WARD_WEIGHTS.get(name, 4) for name in names]
    categories = list(EN_TEMPLATES.keys())
    reports = []

    for _ in range(n):
        ward = rng.choices(names, weights=weights)[0]
        bias = WARD_BIAS.get(ward)
        category = rng.choice(bias) if bias and rng.random() < 0.6 else rng.choice(categories)
        lm = rng.choice(LANDMARKS[ward])

        lang_roll = rng.random()
        if lang_roll < 0.2 and category in KN_TEMPLATES:
            language, text = "kn-IN", KN_TEMPLATES[category].format(lm=lm)
        elif lang_roll < 0.35 and category in HI_TEMPLATES:
            language, text = "hi-IN", HI_TEMPLATES[category].format(lm=lm)
        else:
            language, text = "en-IN", rng.choice(EN_TEMPLATES[category]).format(lm=lm)

        days_ago = rng.uniform(0, 7) if ward in EMERGING_WARDS and rng.random() < 0.6 else rng.uniform(0, 30)
        created = now - timedelta(days=days_ago, minutes=rng.randint(0, 600))
        roll = rng.random()
        if days_ago > 10:
            status = "resolved" if roll < 0.6 else "in_progress" if roll < 0.75 else "open"
        else:
            status = "resolved" if roll < 0.12 else "in_progress" if roll < 0.4 else "open"
        resolved_at = (created + timedelta(days=rng.uniform(0.5, min(days_ago, 6) or 0.5))).isoformat() if status == "resolved" else None

        meta = analyze_text(text)
        base = next(w for w in WARDS if w["name"] == ward)

        # Generate realistic acoustic intelligence attributes
        audio_event = None
        audio_confidence = None
        audio_embedding = None
        acoustic_quality = None
        investigation_notes = None

        if category == "Water Supply" and rng.random() < 0.65:
            audio_event = "Water tap, faucet"
            audio_confidence = round(rng.uniform(0.78, 0.94), 2)
            acoustic_quality = {
                "snr_db": round(rng.uniform(16.0, 24.0), 1),
                "clipping_ratio": round(rng.uniform(0.0, 0.01), 3),
                "noise_floor_db": round(rng.uniform(-42.0, -35.0), 1),
                "spectral_centroid_hz": round(rng.uniform(1400.0, 2200.0), 1),
                "assessment": "High clarity / Low background noise",
                "quality_score": rng.randint(85, 96),
            }
            # Vector with high energy in water signature dimensions (bins 10-15)
            vec = [rng.uniform(-0.1, 0.1) for _ in range(64)]
            for i in range(10, 16):
                vec[i] = rng.uniform(0.6, 0.9)
            norm = sum(x * x for x in vec) ** 0.5
            audio_embedding = [round(x / norm, 4) for x in vec]
            investigation_notes = [
                {"key": "hazard", "question": "Is water entering homes?", "answer": "Entering ground floor shops near the cross road."}
            ]
        elif category == "Power & Electrical" and rng.random() < 0.65:
            audio_event = "Buzz"
            audio_confidence = round(rng.uniform(0.82, 0.96), 2)
            acoustic_quality = {
                "snr_db": round(rng.uniform(14.0, 20.0), 1),
                "clipping_ratio": 0.0,
                "noise_floor_db": round(rng.uniform(-44.0, -36.0), 1),
                "spectral_centroid_hz": round(rng.uniform(100.0, 240.0), 1),
                "assessment": "High clarity / Low frequency hum",
                "quality_score": rng.randint(82, 94),
            }
            vec = [rng.uniform(-0.1, 0.1) for _ in range(64)]
            for i in range(2, 6):
                vec[i] = rng.uniform(0.7, 0.95)
            norm = sum(x * x for x in vec) ** 0.5
            audio_embedding = [round(x / norm, 4) for x in vec]
            investigation_notes = [
                {"key": "hazard", "question": "Are there exposed wires?", "answer": "Live wire hanging over pedestrian pavement."}
            ]
        elif category == "Roads & Potholes" and rng.random() < 0.5:
            audio_event = "Jackhammer"
            audio_confidence = round(rng.uniform(0.72, 0.88), 2)
            acoustic_quality = {
                "snr_db": round(rng.uniform(12.0, 18.0), 1),
                "clipping_ratio": 0.01,
                "noise_floor_db": round(rng.uniform(-36.0, -28.0), 1),
                "spectral_centroid_hz": round(rng.uniform(2500.0, 3600.0), 1),
                "assessment": "Moderate ambient construction noise",
                "quality_score": rng.randint(70, 85),
            }
            vec = [rng.uniform(-0.1, 0.1) for _ in range(64)]
            for i in range(30, 36):
                vec[i] = rng.uniform(0.65, 0.9)
            norm = sum(x * x for x in vec) ** 0.5
            audio_embedding = [round(x / norm, 4) for x in vec]

        reports.append({
            "id": str(uuid.UUID(int=rng.getrandbits(128))),
            "title": make_title(category, ward),
            "description": text,
            "category": category,
            "ward": ward,
            "lat": round(base["lat"] + rng.uniform(-0.009, 0.009), 5),
            "lng": round(base["lng"] + rng.uniform(-0.009, 0.009), 5),
            "language": language,
            "source": "voice" if audio_event else "seed",
            "status": status,
            "severity": meta["severity"],
            "safety_flags": meta["safety_flags"],
            "upvotes": rng.randint(0, 8),
            "created_at": created.isoformat(),
            "resolved_at": resolved_at,
            "audio_event": audio_event,
            "audio_confidence": audio_confidence,
            "audio_embedding": audio_embedding,
            "acoustic_quality": acoustic_quality,
            "investigation_notes": investigation_notes or [],
        })
    return reports
