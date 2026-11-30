import queue
import re
import time
import av
import numpy as np
from scipy.signal import resample_poly
import streamlit as st
from streamlit_webrtc import (
    AudioProcessorBase,
    ClientSettings,
    RTCConfiguration,
    webrtc_streamer,
)
from faster_whisper import WhisperModel

# ---------------- PAGE CONFIG & STYLING ----------------
st.set_page_config(
    page_title="CIVIC EAR | Live Voice Streaming & Civic Detector",
    page_icon="🎙️",
    layout="wide",
)

st.markdown(
    """
<style>
.stApp {
    background: radial-gradient(circle at 50% 10%, #0b1430 0%, #050817 60%, #03040a 100%);
    color: #e2e8f0;
}
h1, h2, h3 { color: #f8fafc; font-weight: 700; }
div[data-testid="stMetric"] {
    background: #0d1633;
    border: 1px solid #1e293b;
    border-radius: 12px;
    padding: 12px;
}
.civic-card {
    border-radius: 14px;
    padding: 16px;
    margin-bottom: 12px;
    background: #091128;
    border: 1px solid #1e293b;
}
.badge-critical {
    background: #4c0519;
    color: #fda4af;
    border: 1px solid #f43f5e;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
}
.badge-high {
    background: #451a03;
    color: #fcd34d;
    border: 1px solid #f59e0b;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
}
.badge-water {
    background: #172554;
    color: #93c5fd;
    border: 1px solid #3b82f6;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
}
.badge-roads {
    background: #2e1065;
    color: #c084fc;
    border: 1px solid #a855f7;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
}
</style>
""",
    unsafe_allow_html=True,
)

# ---------------- LANGUAGE REGISTRY ----------------
LANGUAGES = {
    "kn": {"name": "Kannada", "native": "ಕನ್ನಡ", "flag": "🇮🇳"},
    "hi": {"name": "Hindi", "native": "हिन्दी", "flag": "🇮🇳"},
    "en": {"name": "English", "native": "English", "flag": "🇬🇧"},
    "ta": {"name": "Tamil", "native": "தமிழ்", "flag": "🇮🇳"},
    "te": {"name": "Telugu", "native": "తెలుగు", "flag": "🇮🇳"},
    "ml": {"name": "Malayalam", "native": "മലയാളം", "flag": "🇮🇳"},
    "mr": {"name": "Marathi", "native": "मराठी", "flag": "🇮🇳"},
    "bn": {"name": "Bengali", "native": "বাংলা", "flag": "🇮🇳"},
    "gu": {"name": "Gujarati", "native": "ગુજરાતી", "flag": "🇮🇳"},
    "pa": {"name": "Punjabi", "native": "ਪੰਜਾਬੀ", "flag": "🇮🇳"},
    "ur": {"name": "Urdu", "native": "اردو", "flag": "🇮🇳"},
    "fr": {"name": "French", "native": "Français", "flag": "🇫🇷"},
    "es": {"name": "Spanish", "native": "Español", "flag": "🇪🇸"},
    "de": {"name": "German", "native": "Deutsch", "flag": "🇩🇪"},
    "it": {"name": "Italian", "native": "Italiano", "flag": "🇮🇹"},
    "ja": {"name": "Japanese", "native": "日本語", "flag": "🇯🇵"},
    "ko": {"name": "Korean", "native": "한국어", "flag": "🇰🇷"},
    "zh": {"name": "Chinese", "native": "中文", "flag": "🇨🇳"},
    "ar": {"name": "Arabic", "native": "العربية", "flag": "🇸🇦"},
    "ru": {"name": "Russian", "native": "Русский", "flag": "🇷🇺"},
}

# ---------------- CIVIC ISSUE DETECTOR LOGIC ----------------
CIVIC_TAXONOMY = {
    "💧 Water Supply & Leakage": {
        "keywords": [
            "water", "leak", "pipe", "burst", "pipeline", "tap", "overflow", "kaveri",
            "ನೀರು", "ನೀರಿನ", "ಸೋರಿಕೆ", "ಪೈಪ್", "ಒಡೆದಿದೆ", "ಕೊಳಾಯಿ",
            "पानी", "पाइप", "लीक", "फूट", "नल", "जलभराव",
            "தண்ணீர்", "குழாய்", "கசிவு",
            "నీరు", "పైపు", "లీకేజీ",
        ],
        "badge_class": "badge-water",
    },
    "🚧 Road Damage & Potholes": {
        "keywords": [
            "pothole", "potholes", "road", "collapsed", "asphalt", "traffic", "accident", "crater", "damage",
            "ಗುಂಡಿ", "ಗುಂಡಿಗಳು", "ರಸ್ತೆ", "ಹಾಳಾಗಿದೆ", "ಅಪಘಾತ", "ಬೀಳುತ್ತಿದ್ದಾರೆ", "ರೋಡ್",
            "गड्ढा", "गड्ढे", "सड़क", "टूटी", "दुर्घटना",
            "பள்ளம்", "சாலை", "விபத்து",
            "గుంత", "రోడ్డు", "ప్రమాదం",
        ],
        "badge_class": "badge-roads",
    },
    "⚡ Electrical Hazard": {
        "keywords": [
            "electric", "wire", "spark", "transformer", "shock", "blackout", "live wire", "power cut",
            "ವಿದ್ಯುತ್", "ತಂತಿ", "ಕಿಡಿ", "ಕರೆಂಟ್", "ಟ್ರಾನ್ಸ್‌ಫಾರ್ಮರ್", "ಕಂಬ",
            "बिजली", "तार", "चिंगारी", "करंट", "शॉर्ट सर्किट", "ट्रांसफार्मर",
            "மின்சாரம்", "கம்பி", "தீப்பொறி",
        ],
        "badge_class": "badge-critical",
    },
    "🌊 Drainage & Sewage Overflow": {
        "keywords": [
            "drain", "drainage", "sewage", "gutter", "manhole", "overflow", "smell", "flood",
            "ಚರಂಡಿ", "ಒಳಚರಂಡಿ", "ಮ್ಯಾನ್‌ಹೋಲ್", "ದುರ್ವಾಸನೆ", "ಕೊಳಚೆ", "ತುಂಬಿ",
            "नाली", "सीवर", "मैनहोल", "गटर", "बदबू", "गंदा पानी",
        ],
        "badge_class": "badge-high",
    },
    "🗑️ Sanitation & Garbage Dump": {
        "keywords": [
            "garbage", "waste", "trash", "dump", "debris", "litter", "plastic", "bin",
            "ಕಸ", "ತ್ಯಾಜ್ಯ", "ಕಸದ ರಾಶಿ", "ಕಸದ ಬುಟ್ಟಿ", "ಸ್ವಚ್ಛತೆ",
            "कचरा", "कूड़ा", "गंदगी", "सफाई", "कूड़ेदान",
        ],
        "badge_class": "badge-high",
    },
    "💡 Streetlights & Darkness": {
        "keywords": [
            "streetlight", "street light", "lamp", "lights off", "darkness", "dark",
            "ಬೆಳಕು ಇಲ್ಲ", "ದೀಪ", "ಕತ್ತಲೆ", "ಕಂಬದ ದೀಪ",
            "बत्ती गुल", "अंधेरा", "स्ट्रीट लाइट",
        ],
        "badge_class": "badge-high",
    },
}

BENGALURU_LOCATIONS = {
    "Indiranagar": ["indiranagar", "ಇಂದಿರಾನಗರ", "इंदिरानगर", "100 feet", "100 ಫೀಟ್"],
    "Koramangala": ["koramangala", "ಕೋರಮಂಗಲ", "कोरोमंगला", "sony signal", "80ft"],
    "Silk Board": ["silk board", "ಸಿಲ್ಕ್ ಬೋರ್ಡ್", "सिल्क बोर्ड"],
    "Whitefield": ["whitefield", "ವೈಟ್‌ಫೀಲ್ಡ್", "व्हाइटफील्ड", "itpl"],
    "HSR Layout": ["hsr", "ಹೆಚ್‌ಎಸ್ಆರ್", "एचएसआर"],
    "Jayanagar": ["jayanagar", "ಜಯನಗರ", "जयनगर"],
    "Hebbal": ["hebbal", "ಹೆಬ್ಬಾಳ", "हेब्बाल"],
    "Malleshwaram": ["malleshwaram", "ಮಲ್ಲೇಶ್ವರಂ", "मल्लेश्वरम"],
    "Electronic City": ["electronic city", "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ"],
    "MG Road": ["mg road", "ಎಂ ಜಿ ರೋಡ್", "brigade road"],
}


def detect_civic_issue(text: str):
    """Analyzes text in any language to extract civic issue, location, and urgency."""
    if not text or not text.strip():
        return None

    txt = text.lower()

    # 1. Category
    best_cat = "⚠️ General Civic Issue"
    best_score = 0
    badge = "badge-high"

    for cat, info in CIVIC_TAXONOMY.items():
        score = sum(2 if len(k) > 4 else 1 for k in info["keywords"] if k.lower() in txt)
        if score > best_score:
            best_score = score
            best_cat = cat
            badge = info["badge_class"]

    # 2. Location
    detected_loc = "Location Unspecified (City Zone)"
    for loc, aliases in BENGALURU_LOCATIONS.items():
        if any(a.lower() in txt for a in aliases):
            detected_loc = f"{loc} Ward"
            break

    # 3. Severity
    severity = "MODERATE"
    if any(w in txt for w in ["ಬೀಳುತ್ತಿದ್ದಾರೆ", "ಅಪಘಾತ", "danger", "burst", "accident", "shock", "spark", "critical", "ತಕ್ಷಣ"]):
        severity = "CRITICAL"
    elif any(w in txt for w in ["heavy", "blocked", "overflow", "severe", "urgent", "ತುಂಬಿ"]):
        severity = "HIGH"

    return {
        "category": best_cat,
        "badge": badge,
        "location": detected_loc,
        "severity": severity,
        "score": best_score,
    }


# ---------------- MODEL LOADER ----------------
@st.cache_resource(show_spinner=False)
def load_model():
    return WhisperModel(
        "base",
        device="cpu",
        compute_type="int8",
    )


# ---------------- HEADER ----------------
st.title("🎙️ CIVIC EAR — Live Voice Streaming & Civic Detector")
st.markdown(
    "**Continuous real-time microphone stream with automatic language detection, "
    "translation to English, and instant municipal problem classification.**"
)

# ---------------- SIDEBAR CONTROLS ----------------
with st.sidebar:
    st.header("⚙️ Streaming Configuration")
    chunk_seconds = st.select_slider(
        "Audio Chunk Duration (seconds)",
        options=[2, 3, 4, 5],
        value=3,
        help="Shorter intervals provide faster updates; longer intervals improve context.",
    )

    vad_threshold = st.slider(
        "Silence Gate Threshold",
        min_value=0.002,
        max_value=0.050,
        value=0.008,
        step=0.002,
        format="%.3f",
        help="Audio below this energy is treated as background silence.",
    )

    st.divider()
    st.markdown("### Supported Municipal Languages")
    st.write("🇮🇳 Kannada • 🇮🇳 Hindi • 🇬🇧 English • 🇮🇳 Tamil • 🇮🇳 Telugu • 🇮🇳 Marathi • and 15+ more")

    st.divider()
    if st.button("🗑️ Clear Live Feed", use_container_width=True):
        st.session_state.transcripts = []
        st.session_state.audio_buffer = []
        st.rerun()

# ---------------- WEBRTC AUDIO PROCESSOR ----------------
class AudioProcessor(AudioProcessorBase):
    def __init__(self):
        self.audio_queue = queue.Queue()

    def recv(self, frame: av.AudioFrame) -> av.AudioFrame:
        audio = frame.to_ndarray()

        if audio.ndim == 2:
            audio = np.mean(audio, axis=0)
        else:
            audio = audio.flatten()

        audio = audio.astype(np.float32) / 32768.0

        self.audio_queue.put({
            "audio": audio,
            "sample_rate": frame.sample_rate,
        })

        return frame


# ---------------- MAIN STREAMING COCKPIT ----------------
col_stream, col_stats = st.columns([2, 1])

with col_stream:
    st.subheader("🔴 Live Microphone Stream")
    ctx = webrtc_streamer(
        key="live-multilingual-audio",
        audio_processor_factory=AudioProcessor,
        media_stream_constraints={"audio": True, "video": False},
        rtc_configuration=RTCConfiguration({
            "iceServers": [{"urls": ["stun:stun.l.google.com:19302"]}]
        }),
        async_processing=True,
    )

with col_stats:
    st.subheader("📊 Live Telemetry")
    total_chunks = len(st.session_state.get("transcripts", []))
    st.metric("Processed Voice Chunks", total_chunks)

# ---------------- STREAM PROCESSING LOOP ----------------
if ctx.audio_processor:
    processor = ctx.audio_processor

    st.success("🟢 WebRTC microphone streaming active. Speak in Kannada, Hindi, English, or your preferred language.")

    if "transcripts" not in st.session_state:
        st.session_state.transcripts = []

    if "last_processed" not in st.session_state:
        st.session_state.last_processed = time.time()

    if "audio_buffer" not in st.session_state:
        st.session_state.audio_buffer = []

    # Drain audio packets from thread-safe WebRTC queue
    while not processor.audio_queue.empty():
        packet = processor.audio_queue.get()
        st.session_state.audio_buffer.append(packet)

    # Process audio chunk when duration window is reached
    if time.time() - st.session_state.last_processed >= chunk_seconds:
        packets = st.session_state.audio_buffer
        st.session_state.audio_buffer = []
        st.session_state.last_processed = time.time()

        if packets:
            audio_parts = []
            for packet in packets:
                audio = packet["audio"]
                sr = packet["sample_rate"]

                if sr != 16000:
                    audio = resample_poly(audio, 16000, sr).astype(np.float32)

                audio_parts.append(audio)

            if audio_parts:
                audio_data = np.concatenate(audio_parts)

                # Skip non-vocal background silence
                if np.max(np.abs(audio_data)) > vad_threshold:
                    with st.spinner("🤖 Analyzing speech & detecting civic problem..."):
                        model = load_model()
                        start_time = time.time()

                        # Pass 1: Transcribe & Automatic Language Detection
                        segments, info = model.transcribe(
                            audio_data,
                            task="transcribe",
                            language=None,
                            beam_size=3,
                            vad_filter=False,
                            condition_on_previous_text=False,
                            initial_prompt="Bengaluru municipal civic issue: water pipeline leak, road pothole, drainage, street light, electrical hazard, garbage. ಕನ್ನಡ, हिन्दी, English.",
                        )
                        original_text = " ".join(s.text.strip() for s in segments if s.text).strip()

                        detected_lang = info.language if info else "en"
                        confidence = info.language_probability if info else 0.90

                        # Unicode script verification fallback
                        if re.search(r"[\u0C80-\u0CFF]", original_text):
                            detected_lang = "kn"
                            confidence = max(confidence, 0.98)
                        elif re.search(r"[\u0900-\u097F]", original_text):
                            detected_lang = "hi"
                            confidence = max(confidence, 0.97)

                        # Pass 2: Translate into English
                        translation_segments, _ = model.transcribe(
                            audio_data,
                            task="translate",
                            language=None,
                            beam_size=3,
                            vad_filter=False,
                            condition_on_previous_text=False,
                        )
                        english_translation = " ".join(s.text.strip() for s in translation_segments if s.text).strip()

                        processing_time = time.time() - start_time

                        if original_text.strip():
                            # Civic Intelligence & Problem Detection
                            combined_text = f"{original_text} {english_translation}"
                            civic_info = detect_civic_issue(combined_text)

                            st.session_state.transcripts.append({
                                "language": detected_lang,
                                "confidence": confidence,
                                "original": original_text,
                                "english": english_translation or original_text,
                                "time": processing_time,
                                "civic": civic_info,
                            })

                            # Keep the latest 50 chunks
                            st.session_state.transcripts = st.session_state.transcripts[-50:]

                    st.rerun()

# ---------------- LIVE TRANSCRIPT & CIVIC DETECTION FEED ----------------
st.divider()
st.subheader("🌐 Live Transcriptions & Detected Civic Incidents")

if st.session_state.get("transcripts"):
    for idx, item in enumerate(reversed(st.session_state.transcripts)):
        lang_info = LANGUAGES.get(item["language"], {"name": item["language"].upper(), "native": "", "flag": "🌐"})
        lang_label = f"{lang_info['flag']} {lang_info['native']} • {lang_info['name']}".strip()
        civic = item.get("civic")

        with st.container(border=True):
            col_head1, col_head2, col_head3 = st.columns([2, 1, 1])

            with col_head1:
                st.markdown(f"**Detected Language:** `{lang_label}` (Code: `{item['language']}`)")

            with col_head2:
                st.markdown(f"**Confidence:** `{item['confidence']:.1%}`")

            with col_head3:
                st.caption(f"⚡ Latency: {item['time']:.2f}s")

            # Civic Problem Detection Panel
            if civic:
                col_c1, col_c2, col_c3 = st.columns(3)
                with col_c1:
                    st.markdown(f"**Issue Category:** `{civic['category']}`")
                with col_c2:
                    st.markdown(f"**Location:** `{civic['location']}`")
                with col_c3:
                    sev = civic["severity"]
                    st.markdown(f"**Urgency:** `{'🔴 ' if sev == 'CRITICAL' else '🟠 '}{sev}`")

            st.markdown("#### Spoken Words (Original)")
            st.write(item["original"])

            if item["language"] != "en":
                st.markdown("#### 🇬🇧 English Translation")
                st.write(item["english"])

else:
    st.info(
        "👋 Start the microphone stream above and speak your civic problem in any language. "
        "Audio will be transcribed, translated, and analyzed in real-time."
    )

st.divider()
st.caption("CIVIC EAR | Real-time WebRTC Multilingual Voice Streamer & Automated Municipal Issue Detector")
