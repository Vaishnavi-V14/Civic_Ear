import re

with open('backend/lib/speech_engine.py', 'r', encoding='utf-8') as f:
    code = f.read()

# Add tempfile to imports
if 'import tempfile' not in code:
    code = code.replace('import time\n', 'import tempfile\nimport time\n', 1)

# Add full 30 languages from Streamlit code to LANGUAGE_REGISTRY
stream_languages = '''# Supported Indian & International Languages mapping from Whisper 2-letter codes (Streamlit spec)
LANGUAGE_REGISTRY: Dict[str, Dict[str, str]] = {
    "kn": {"name": "Kannada", "native": "ಕನ್ನಡ", "code": "kn-IN"},
    "hi": {"name": "Hindi", "native": "हिन्दी", "code": "hi-IN"},
    "en": {"name": "English", "native": "English (India)", "code": "en-IN"},
    "ta": {"name": "Tamil", "native": "தமிழ்", "code": "ta-IN"},
    "te": {"name": "Telugu", "native": "తెలుగు", "code": "te-IN"},
    "ml": {"name": "Malayalam", "native": "മലയാളം", "code": "ml-IN"},
    "mr": {"name": "Marathi", "native": "मराठी", "code": "mr-IN"},
    "bn": {"name": "Bengali", "native": "বাংলা", "code": "bn-IN"},
    "gu": {"name": "Gujarati", "native": "ગુજરાતી", "code": "gu-IN"},
    "pa": {"name": "Punjabi", "native": "ਪੰਜਾਬੀ", "code": "pa-IN"},
    "ur": {"name": "Urdu", "native": "اردو", "code": "ur-IN"},
    "fr": {"name": "French", "native": "Français", "code": "fr-FR"},
    "es": {"name": "Spanish", "native": "Español", "code": "es-ES"},
    "de": {"name": "German", "native": "Deutsch", "code": "de-DE"},
    "it": {"name": "Italian", "native": "Italiano", "code": "it-IT"},
    "ja": {"name": "Japanese", "native": "日本語", "code": "ja-JP"},
    "ko": {"name": "Korean", "native": "한국어", "code": "ko-KR"},
    "zh": {"name": "Chinese", "native": "中文", "code": "zh-CN"},
    "ar": {"name": "Arabic", "native": "العربية", "code": "ar-SA"},
    "ru": {"name": "Russian", "native": "Русский", "code": "ru-RU"},
    "pt": {"name": "Portuguese", "native": "Português", "code": "pt-PT"},
    "id": {"name": "Indonesian", "native": "Bahasa Indonesia", "code": "id-ID"},
    "th": {"name": "Thai", "native": "ไทย", "code": "th-TH"},
    "vi": {"name": "Vietnamese", "native": "Tiếng Việt", "code": "vi-VN"},
    "tr": {"name": "Turkish", "native": "Türkçe", "code": "tr-TR"},
    "nl": {"name": "Dutch", "native": "Nederlands", "code": "nl-NL"},
    "pl": {"name": "Polish", "native": "Polski", "code": "pl-PL"},
    "uk": {"name": "Ukrainian", "native": "Українська", "code": "uk-UA"},
    "fa": {"name": "Persian", "native": "فارسی", "code": "fa-IR"},
    "sw": {"name": "Swahili", "native": "Kiswahili", "code": "sw-KE"},
}'''

reg_pattern = r"# Supported Indian & International Languages mapping from Whisper 2-letter codes[\s\S]*?LANGUAGE_REGISTRY: Dict\[str, Dict\[str, str\]\] = \{[\s\S]*?\n\}"
code = re.sub(reg_pattern, stream_languages, code, count=1)

# Update process_voice_recording to use the exact dual-pass tempfile Faster-Whisper pipeline
old_process = '''    def process_voice_recording(
        self,
        audio_bytes: bytes,
        manual_hint_text: Optional[str] = None,
        preferred_language: Optional[str] = None,
    ) -> Dict[str, Any]:'''

# Replace process_voice_recording body with Streamlit-based robust implementation
new_process_body = '''    def process_voice_recording(
        self,
        audio_bytes: bytes,
        manual_hint_text: Optional[str] = None,
        preferred_language: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Streamlit & Faster-Whisper Dual-Pass Multilingual Voice Intelligence Pipeline.
        1. Writes raw audio bytes to a temporary audio file (handles any format/sample rate).
        2. Pass 1 (Transcribe): Automatic neural language detection & transcription in original language.
        3. Pass 2 (Translate): Direct neural translation into English via Whisper task='translate'.
        4. Extracts structured civic entities (category, location, urgency) & contextual questions.
        5. Preserves original speech and translation separately without hardcoding.
        """
        start_time = time.perf_counter()
        samples, sr = self.decode_audio_bytes(audio_bytes)
        telemetry = self.calculate_voice_telemetry(samples, sr)

        # Handle complete silence or empty audio
        if len(samples) == 0 or (telemetry["is_silent"] and not manual_hint_text):
            pref = (preferred_language or "kn-IN").split("-")[0].lower()
            m = LANGUAGE_REGISTRY.get(pref, LANGUAGE_REGISTRY["kn"])
            return {
                "transcript": "",
                "detected_language": m["code"],
                "language_name": f"{m['native']} · {m['name']}",
                "language_confidence": 0.85,
                "english_translation": None,
                "is_silent": True,
                "warning": "No vocal speech detected. Please check microphone and speak clearly.",
                "extracted_entities": None,
                "follow_up_questions": [
                    "Please tap the microphone and speak your report in Kannada, English, Hindi, or your preferred language."
                ],
                "model_name": self.model_name,
                "latency_ms": round((time.perf_counter() - start_time) * 1000, 1),
                "audio_telemetry": telemetry,
            }

        temp_path = None
        transcribed_text = ""
        translated_text = ""
        detected_lang_code = "kn-IN"
        lang_name = "ಕನ್ನಡ · Kannada"
        lang_conf = 0.95

        try:
            # 1. Create temporary audio file for robust FFmpeg/PyAV decoding
            if audio_bytes and len(audio_bytes) > 100:
                with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as tf:
                    tf.write(audio_bytes)
                    temp_path = tf.name

            target_input = temp_path if temp_path and os.path.exists(temp_path) else samples

            # 2. PASS 1: TRANSCRIPTION & AUTOMATIC LANGUAGE DETECTION
            if self.whisper_model is not None and (len(samples) >= 1600 or (temp_path and os.path.getsize(temp_path) > 1000)):
                try:
                    segments, info = self.whisper_model.transcribe(
                        target_input,
                        task="transcribe",
                        language=None,  # Automatic language detection from speech
                        beam_size=5,
                        vad_filter=True,
                    )
                    original_segments = list(segments)
                    transcribed_text = " ".join(s.text.strip() for s in original_segments if s.text).strip()

                    if info and info.language:
                        detected_lang_code, lang_name, lang_conf = self.resolve_language_meta(
                            info.language, info.language_probability
                        )
                except Exception as e:
                    logger.warning(f"Whisper transcribe exception: {e}")

                # 3. PASS 2: TRANSLATE TO ENGLISH
                if transcribed_text:
                    try:
                        trans_segments, _ = self.whisper_model.transcribe(
                            target_input,
                            task="translate",
                            language=None,
                            beam_size=5,
                            vad_filter=True,
                        )
                        translated_text = " ".join(s.text.strip() for s in trans_segments if s.text).strip()
                    except Exception as e:
                        logger.warning(f"Whisper translation exception: {e}")

        except Exception as e:
            logger.warning(f"Voice processing exception: {e}")
        finally:
            if temp_path and os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except Exception:
                    pass

        # 4. Fallback to client's interim Web Speech API stream if audio decoding produced empty text
        if not transcribed_text and manual_hint_text and manual_hint_text.strip():
            transcribed_text = manual_hint_text.strip()
            detected_lang_code, lang_name, lang_conf = self.detect_language_from_text(transcribed_text)

        # 5. If still empty, return graceful guidance
        if not transcribed_text:
            return {
                "transcript": "",
                "detected_language": detected_lang_code,
                "language_name": lang_name,
                "language_confidence": lang_conf,
                "english_translation": None,
                "is_silent": True,
                "warning": "No clear speech recognized. Please speak closer to the microphone and describe the civic problem.",
                "extracted_entities": None,
                "follow_up_questions": [
                    "Tap the microphone and describe the civic problem (e.g. water pipe rupture, road pothole, electrical hazard)."
                ],
                "model_name": self.model_name,
                "latency_ms": round((time.perf_counter() - start_time) * 1000, 1),
                "audio_telemetry": telemetry,
            }

        # 6. Fallback translation if Pass 2 produced empty
        if not translated_text:
            trans_res = self.translate_to_english(
                audio_bytes=audio_bytes,
                text=transcribed_text,
                source_lang=detected_lang_code,
            )
            translated_text = trans_res.get("english_translation", "")

        # 7. Extract structured entities and adaptive follow-up questions
        entities = self.extract_structured_entities(transcribed_text, detected_lang_code)
        follow_ups = self.generate_contextual_questions(entities, detected_lang_code)
        latency_ms = round((time.perf_counter() - start_time) * 1000, 1)

        return {
            "transcript": transcribed_text,
            "detected_language": detected_lang_code,
            "language_name": lang_name,
            "language_confidence": lang_conf,
            "english_translation": translated_text or transcribed_text,
            "is_silent": False,
            "extracted_entities": entities,
            "follow_up_questions": follow_ups,
            "model_name": self.model_name,
            "latency_ms": latency_ms,
            "audio_telemetry": telemetry,
        }'''

# Replace from 'def process_voice_recording(' to end of method
method_pattern = r"    def process_voice_recording\([\s\S]*?audio_telemetry\": telemetry,\n        \}"
code = re.sub(method_pattern, new_process_body, code, count=1)

with open('backend/lib/speech_engine.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Updated backend/lib/speech_engine.py with Streamlit Faster-Whisper pipeline")
