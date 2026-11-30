import io
import unittest
import wave
import numpy as np

from backend.lib.speech_engine import SpeechIntelligenceEngine


class TestSpeechIntelligenceEngine(unittest.TestCase):
    def setUp(self):
        self.engine = SpeechIntelligenceEngine.get_instance()

    def test_multilingual_language_detection_from_text(self):
        # Kannada
        code, name, conf = self.engine.detect_language_from_text("ಇಲ್ಲಿ ನೀರಿನ ಪೈಪ್ ಒಡೆದು ನೀರು ಪೋಲಾಗುತ್ತಿದೆ")
        self.assertEqual(code, "kn-IN")
        self.assertIn("Kannada", name)

        # Hindi
        code, name, conf = self.engine.detect_language_from_text("सड़क पर बहुत बड़ा गड्ढा हो गया है")
        self.assertEqual(code, "hi-IN")
        self.assertIn("Hindi", name)

        # English
        code, name, conf = self.engine.detect_language_from_text("Water pipe is broken and leaking severely on the road")
        self.assertEqual(code, "en-IN")
        self.assertIn("English", name)

        # Tamil
        code, name, conf = self.engine.detect_language_from_text("குடிநீர் குழாய் உடைந்து தண்ணீர் வீணாகிறது")
        self.assertEqual(code, "ta-IN")
        self.assertIn("Tamil", name)

        # Telugu
        code, name, conf = self.engine.detect_language_from_text("నీటి పైపు పగిలిపోయి నీరు రోడ్డుపై ప్రవహిస్తోంది")
        self.assertEqual(code, "te-IN")
        self.assertIn("Telugu", name)

    def test_structured_problem_identification(self):
        # 1. Kannada Water problem
        kn_res = self.engine.extract_structured_entities("ಇಲ್ಲಿ ನೀರಿನ ಪೈಪ್ ಒಡೆದು ರಸ್ತೆಯಲ್ಲಿ ನೀರು ಪೋಲಾಗುತ್ತಿದೆ", "kn-IN")
        self.assertIsNotNone(kn_res)
        self.assertEqual(kn_res["issue_category"], "Water Supply & Pipeline")
        kn_questions = self.engine.generate_contextual_questions(kn_res, "kn-IN")
        self.assertTrue(len(kn_questions) > 0)
        self.assertIn("ನೀರು", kn_questions[0])

        # 2. Hindi Road problem with location and severity
        hi_res = self.engine.extract_structured_entities("सड़क पर भारी गड्ढा है जिससे भयानक हादसा हो सकता है silk board के पास", "hi-IN")
        self.assertIsNotNone(hi_res)
        self.assertEqual(hi_res["issue_category"], "Roads & Infrastructure")
        self.assertEqual(hi_res["severity_indicators"], "critical")
        hi_questions = self.engine.generate_contextual_questions(hi_res, "hi-IN")
        self.assertTrue(len(hi_questions) > 0)
        self.assertIn("गड्ढे", hi_questions[0])

        # 3. English Electrical problem
        en_res = self.engine.extract_structured_entities("There is a live electric wire sparking on the pole near Koramangala signal", "en-IN")
        self.assertIsNotNone(en_res)
        self.assertEqual(en_res["issue_category"], "Electrical & Power Grid")
        self.assertEqual(en_res["severity_indicators"], "critical")
        self.assertIn("Koramangala", en_res["extracted_location"])
        en_questions = self.engine.generate_contextual_questions(en_res, "en-IN")
        self.assertTrue(len(en_questions) > 0)
        self.assertIn("wire", en_questions[0].lower())

        # 4. Drainage problem
        drain_res = self.engine.extract_structured_entities("ಚರಂಡಿ ನೀರು ತುಂಬಿ ರಸ್ತೆಗೆ ಹರಿಯುತ್ತಿದೆ ದುರ್ವಾಸನೆ ಬರುತ್ತಿದೆ", "kn-IN")
        self.assertIsNotNone(drain_res)
        self.assertEqual(drain_res["issue_category"], "Drainage & Sewer Flooding")

        # 5. Garbage problem
        garbage_res = self.engine.extract_structured_entities("कूड़े का ढेर सड़क पर लगा है बदबू आ रही है", "hi-IN")
        self.assertIsNotNone(garbage_res)
        self.assertEqual(garbage_res["issue_category"], "Garbage & Sanitation")

    def test_silence_detection(self):
        bio = io.BytesIO()
        with wave.open(bio, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(16000)
            wf.writeframes(np.zeros(16000, dtype=np.int16).tobytes())
        res = self.engine.process_voice_recording(bio.getvalue())
        self.assertTrue(res["is_silent"])
        self.assertIsNotNone(res["detected_language"])
        self.assertIsNotNone(res["language_name"])
        self.assertIn("No vocal speech detected", res["warning"])


if __name__ == "__main__":
    unittest.main()
