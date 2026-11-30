import re

with open("backend/lib/speech_engine.py", "r", encoding="utf-8") as f:
    text = f.read()

# 1. Update silence threshold
text = text.replace(
    'is_silent = rms_db < -42.0 or duration < 0.35',
    'is_silent = rms_db < -58.0 or duration < 0.15'
)

# 2. Update transcribe vad_filter to False so it doesn't drop short/soft speech
text = text.replace(
    '''segments, info = self.whisper_model.transcribe(
                    samples,
                    language=lang_param,
                    beam_size=5,
                    vad_filter=True,
                    vad_parameters=dict(min_silence_duration_ms=400),
                )''',
    '''segments, info = self.whisper_model.transcribe(
                    samples,
                    language=lang_param,
                    beam_size=5,
                    vad_filter=False,
                )'''
)

# 3. Add rich categories to CIVIC_KEYWORD_TAXONOMY
tax_find = re.search(r'CIVIC_KEYWORD_TAXONOMY = \{.+?\}\n\}', text, re.DOTALL)
if tax_find:
    new_taxonomy = '''CIVIC_KEYWORD_TAXONOMY = {
    "water": {
        "en": ["water", "leak", "pipe", "burst", "pipeline", "drinking", "tap", "overflow", "flooding", "broken pipe"],
        "kn": ["ನೀರು", "ಪೈಪ್", "ಸೋರಿಕೆ", "ಒಡೆದಿದೆ", "ಕೊಳಾಯಿ", "ಕುಡಿಯುವ ನೀರು", "ಹರಿಯುತ್ತಿದೆ", "neeru", "pipe", "odedide", "hariyuttide"],
        "hi": ["पानी", "पाइप", "लीक", "फूट", "नल", "बहाव", "paani", "pani", "leakage", "phoot"],
        "ta": ["தண்ணீர்", "குழாய்", "கசிவு", "வெடிப்பு", "தண்ணீர் குழாய்", "thanneer"],
        "te": ["నీరు", "పైపు", "లీకేజీ", "పగిలింది", "neeru", "neeti pipe"],
    },
    "electrical": {
        "en": ["electric", "wire", "transformer", "spark", "current", "shock", "power cut", "pole", "light out", "hum", "short circuit", "voltage"],
        "kn": ["ವಿದ್ಯುತ್", "ತಂತಿ", "ಟ್ರಾನ್ಸ್‌ಫಾರ್ಮರ್", "ಕಿಡಿ", "ಕರೆಂಟ್", "ಕಂಬ", "ವಿದ್ಯುತ್ ತಂತಿ", "vidyut", "tanti", "current", "transformer"],
        "hi": ["बिजली", "तार", "ट्रांसफार्मर", "चिंगारी", "करंट", "शॉर्ट सर्किट", "खंभा", "bijli", "tar", "chingari"],
        "ta": ["மின்சாரம்", "கம்பி", "மின்மாற்றி", "தீப்பொறி", "மின்கம்பம்", "minsaram"],
        "te": ["విద్యుత్", "వైరు", "ట್ರಾన్స్‌ಫಾರ್ಮರ್", "నిప్పురవ్వలు", "కరెంట్", "స్తంభం", "vidyut"],
    },
    "roads": {
        "en": ["pothole", "road", "collapsed", "asphalt", "traffic", "accident", "divider", "tar", "trench", "street", "crater"],
        "kn": ["ಗುಂಡಿ", "ರಸ್ತೆ", "ಹಾಳಾಗಿದೆ", "ವಾಹನ ಸಂಚಾರ", "ಅಪಘಾತ", "ಡಾಂಬರು", "ಕುಸಿತ", "gundi", "raste", "halagide"],
        "hi": ["गड्ढा", "सड़क", "धंस", "जाम", "दुर्घटना", "टूटी सड़क", "डामर", "gaddha", "sadak", "jam"],
        "ta": ["பள்ளம்", "சாலை", "போக்குவரத்து", "விபத்து", "சேதம்", "pallam", "salai"],
        "te": ["గుంత", "రోడ్డు", "ట్రాఫిక్", "ప్రమాదం", "పాడైపోయింది", "gunta", "roadu"],
    },
    "drainage": {
        "en": ["drainage", "sewage", "sewer", "drain", "gutter", "clogged", "overflowing", "foul water", "stagnant"],
        "kn": ["ಚರಂಡಿ", "ಗಟಾರ", "ಕೊಳಚೆ", "ಒಳಚರಂಡಿ", "ತುಂಬಿ ಹರಿಯುತ್ತಿದೆ", "charandi", "gatara", "kolache"],
        "hi": ["नाली", "सीवर", "गंदा पानी", "जलभराव", "उफान", "naali", "sewer", "ganda pani"],
        "ta": ["வடிகால்", "சாக்கடை", "சாக்கடை நீர்"],
        "te": ["కాలువ", "మురుగునీరు", "మురుగు కాలువ"],
    },
    "garbage": {
        "en": ["garbage", "trash", "waste", "dump", "smell", "odor", "debris", "bin", "dirt", "cleaning", "dumping"],
        "kn": ["ಕಸ", "ತ್ಯಾಜ್ಯ", "ದುರ್ನಾತ", "ಕಸದ ರಾಶಿ", "ಸ್ವಚ್ಛತೆ", "ಕೊಳಕು", "kasa", "tyajya"],
        "hi": ["कचरा", "कूड़ा", "गंदगी", "बदबू", "सफाई", "कचरे का ढेर", "kachra", "kuda"],
        "ta": ["குப்பை", "கழிவு", "துர்நாற்றம்", "சுத்தம்"],
        "te": ["చెత్త", "వ్యర్థాలు", "దుర్వాసన", "శుభ్రత"],
    },
    "vibration": {
        "en": ["vibration", "shaking", "thud", "tremor", "rumble", "flyover", "infrasound", "resonance", "humming"],
        "kn": ["ಕಂಪನ", "ಅಲುಗಾಡುತ್ತಿದೆ", "ಶಬ್ದ", "ಫ್ಲೈಓವರ್", "ಭಾರೀ ಶಬ್ದ"],
        "hi": ["कंपन", "हिलना", "आवाज", "फ्लाईओवर", "गड़गड़ाहट"],
        "ta": ["அதிர்வு", "சத்தம்", "பாலம்"],
        "te": ["కంపనం", "శబ్దం", "ఫ్లైఓవర్"],
    },
}'''
    text = text[:tax_find.start()] + new_taxonomy + text[tax_find.end():]

# 4. In extract_structured_entities, map new categories
text = text.replace(
'''        best_cat, best_score = max(cat_scores.items(), key=lambda x: x[1])
        if best_score > 0:
            if best_cat == "water":
                detected_category = "Water Supply & Drainage"
            elif best_cat == "electrical":
                detected_category = "Electrical & Power Grid"
            else:
                detected_category = "Roads & Infrastructure"
        else:
            detected_category = "General Civic Issue"''',
'''        best_cat, best_score = max(cat_scores.items(), key=lambda x: x[1])
        if best_score > 0:
            if best_cat == "water":
                detected_category = "Water Supply & Pipeline"
            elif best_cat == "electrical":
                detected_category = "Electrical & Power Grid"
            elif best_cat == "roads":
                detected_category = "Roads & Infrastructure"
            elif best_cat == "drainage":
                detected_category = "Drainage & Sewer Flooding"
            elif best_cat == "garbage":
                detected_category = "Garbage & Sanitation"
            elif best_cat == "vibration":
                detected_category = "Structural Resonance & Infrasound"
            else:
                detected_category = "General Civic Issue"
        else:
            detected_category = "General Civic Issue"'''
)

with open("backend/lib/speech_engine.py", "w", encoding="utf-8") as f:
    f.write(text)

print("Engine updated successfully!")
