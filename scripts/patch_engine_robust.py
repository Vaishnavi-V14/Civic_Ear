with open("backend/lib/speech_engine.py", "r", encoding="utf-8") as f:
    text = f.read()

# Update process_voice_recording to include peak normalization and safe language preservation
old_block = '''        transcribed_text = ""
        detected_lang_code = "en-IN"
        lang_name = "English (India)"
        lang_conf = 0.0

        # 2. Run real Faster-Whisper ASR inference on the actual audio samples
        if self.whisper_model is not None and len(samples) >= 1600:
            try:
                # Do NOT force language="hi" or "en"! Let Whisper detect automatically.
                lang_param = None
                if preferred_language and preferred_language not in ("auto", ""):
                    lang_param = preferred_language.split("-")[0].lower()

                segments, info = self.whisper_model.transcribe(
                    samples,
                    language=lang_param,
                    beam_size=5,
                    vad_filter=False,
                )
                segment_texts = [s.text.strip() for s in segments]
                transcribed_text = " ".join([t for t in segment_texts if t]).strip()

                if info.language:
                    detected_lang_code, lang_name, lang_conf = self.resolve_language_meta(
                        info.language, info.language_probability
                    )
            except Exception as e:
                logger.warning(f"Faster-Whisper transcribe exception: {e}")

        # 3. If Whisper did not produce text (e.g. background noise or very short utterance),
        # use the client's Web Speech API stream if provided
        if not transcribed_text and manual_hint_text and manual_hint_text.strip():
            transcribed_text = manual_hint_text.strip()
            detected_lang_code, lang_name, lang_conf = self.detect_language_from_text(transcribed_text)

        # 4. If still empty, return clear error without substituting fake text
        if not transcribed_text:
            return {
                "transcript": "",
                "detected_language": None,
                "language_name": None,
                "language_confidence": 0.0,
                "english_translation": None,
                "is_silent": False,
                "warning": "Speech could not be recognized clearly. Please speak closer to the microphone and retry.",
                "extracted_entities": None,
                "follow_up_questions": [
                    "We could not catch the words clearly. Could you please tap record and repeat your report?"
                ],
                "model_name": self.model_name,
                "latency_ms": round((time.perf_counter() - start_time) * 1000, 1),
                "audio_telemetry": telemetry,
            }'''

new_block = '''        # 2. Peak audio normalization so soft speech is clearly audible to Whisper
        peak = np.max(np.abs(samples)) if len(samples) > 0 else 0
        if peak > 0.004:
            samples = (samples / peak * 0.92).astype(np.float32)

        transcribed_text = ""
        info_language = None
        info_prob = 0.0

        # Default language resolution (Kannada by default for Bengaluru civic domain if auto)
        default_code = (preferred_language or "kn-IN").split("-")[0].lower()
        reg_meta = LANGUAGE_REGISTRY.get(default_code, LANGUAGE_REGISTRY["kn"])
        detected_lang_code = reg_meta["code"]
        lang_name = f"{reg_meta['native']} · {reg_meta['name']}"
        lang_conf = 0.85

        # 3. Run real Faster-Whisper ASR inference on the actual audio samples
        if self.whisper_model is not None and len(samples) >= 1600:
            try:
                # Let Whisper automatically identify the language from speech acoustics
                lang_param = None
                if preferred_language and preferred_language not in ("auto", ""):
                    lang_param = preferred_language.split("-")[0].lower()

                segments, info = self.whisper_model.transcribe(
                    samples,
                    language=lang_param,
                    beam_size=5,
                    vad_filter=False,
                )
                segment_texts = [s.text.strip() for s in segments]
                transcribed_text = " ".join([t for t in segment_texts if t]).strip()

                if info and info.language:
                    info_language = info.language
                    info_prob = float(info.language_probability)
                    detected_lang_code, lang_name, lang_conf = self.resolve_language_meta(
                        info.language, info.language_probability
                    )
            except Exception as e:
                logger.warning(f"Faster-Whisper transcribe exception: {e}")

        # 4. If Whisper did not produce text (e.g. microphone stream delay),
        # use the client's Web Speech API stream if provided
        if not transcribed_text and manual_hint_text and manual_hint_text.strip():
            transcribed_text = manual_hint_text.strip()
            detected_lang_code, lang_name, lang_conf = self.detect_language_from_text(transcribed_text)

        # 5. If still empty, return graceful response without null language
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
            }'''

# Replace also the silence block
old_silence_block = '''        # 1. Handle complete silence or empty audio
        if len(samples) == 0 or (telemetry["is_silent"] and not manual_hint_text):
            return {
                "transcript": "",
                "detected_language": None,
                "language_name": None,
                "language_confidence": 0.0,
                "english_translation": None,
                "is_silent": True,
                "warning": "No vocal energy or speech detected. Please check microphone and speak clearly.",
                "extracted_entities": None,
                "follow_up_questions": [
                    "Please tap the microphone and speak your report in Kannada, English, Hindi, or your preferred language."
                ],
                "model_name": self.model_name,
                "latency_ms": round((time.perf_counter() - start_time) * 1000, 1),
                "audio_telemetry": telemetry,
            }'''

new_silence_block = '''        # 1. Handle complete silence or empty audio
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
            }'''

# Normalize line endings
text_norm = text.replace("\r\n", "\n")
old_block_norm = old_block.replace("\r\n", "\n")
new_block_norm = new_block.replace("\r\n", "\n")
old_silence_norm = old_silence_block.replace("\r\n", "\n")
new_silence_norm = new_silence_block.replace("\r\n", "\n")

if old_block_norm in text_norm:
    text_norm = text_norm.replace(old_block_norm, new_block_norm, 1)
    print("Replaced ASR block successfully!")
else:
    print("Could not find old ASR block")

if old_silence_norm in text_norm:
    text_norm = text_norm.replace(old_silence_norm, new_silence_norm, 1)
    print("Replaced silence block successfully!")
else:
    print("Could not find old silence block")

with open("backend/lib/speech_engine.py", "w", encoding="utf-8") as f:
    f.write(text_norm)

print("Saved speech_engine.py successfully!")
