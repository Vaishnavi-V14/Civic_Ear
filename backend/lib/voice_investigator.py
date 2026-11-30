"""Adaptive Voice Investigation Agent.

Evaluates audio and spoken report, detects missing information and uncertainty,
and dynamically asks follow-up questions via voice.
"""

from typing import Any, Dict, List, Optional


class AdaptiveVoiceInvestigator:
    """Dynamically plans investigation questions based on audio events, transcript, and uncertainty."""

    @staticmethod
    def evaluate_investigation(
        transcript: str,
        audio_event: Optional[str] = None,
        audio_confidence: Optional[float] = None,
        ward: Optional[str] = None,
        history: Optional[List[Dict[str, str]]] = None,
        language: str = "en-IN",
    ) -> Dict[str, Any]:
        history = history or []
        t = transcript.lower()
        combined_text = (t + " " + " ".join([h.get("answer", "") for h in history])).lower()

        # Track what information is present
        has_landmark = any(w in combined_text for w in ["near", "opposite", "behind", "cross", "main", "circle", "signal", "junction", "road", "block", "floor", "gate"])
        has_hazard = any(w in combined_text for w in ["spark", "fire", "danger", "shock", "flood", "accident", "injur", "fall", "collapse", "drown", "deep", "trap", "overflow"])
        has_onset = any(w in combined_text for w in ["since", "yesterday", "morning", "night", "hours", "days", "started", "just now", "continuous"])
        has_scale = any(w in combined_text for w in ["massive", "huge", "small", "burst", "entire", "street", "building", "house", "shop", "inches", "feet", "wide"])

        # Acoustic checks
        sound_label = (audio_event or "").lower()
        is_water = any(w in sound_label for w in ["water", "drip", "trickle", "pour", "gurgle", "splash"])
        is_electric = any(w in sound_label for w in ["buzz", "hum", "spark", "electric"])
        is_construction = any(w in sound_label for w in ["drill", "jackhammer", "hammer", "tool", "engine"])
        is_traffic = any(w in sound_label for w in ["siren", "horn", "skid", "car", "vehicle"])
        is_safety = any(w in sound_label for w in ["scream", "shout", "glass", "explosion"])

        # Detect acoustic-transcript divergence or synergy
        acoustic_note = ""
        divergence = False
        if is_water and not any(w in combined_text for w in ["water", "leak", "pipe", "flood", "sewage"]):
            divergence = True
            acoustic_note = f"Acoustic sensor identified active water flow/burst ({audio_event}), though unmentioned in voice report."
        elif is_electric and not any(w in combined_text for w in ["electric", "wire", "spark", "current", "transformer", "power"]):
            divergence = True
            acoustic_note = f"Acoustic sensor detected high-voltage electrical hum/arcing ({audio_event})."
        elif is_water:
            acoustic_note = f"Audio strongly corroborates water infrastructure rupture (YAMNet event: {audio_event}, confidence {audio_confidence or 0.85:.0%})."
        elif is_electric:
            acoustic_note = f"Audio confirms electrical vibration/arcing anomaly ({audio_event})."
        elif audio_event:
            acoustic_note = f"Acoustic signature detected: {audio_event} ({audio_confidence or 0.7:.0%} confidence)."

        # Determine missing dimensions & uncertainty
        missing: List[str] = []
        if not has_landmark:
            missing.append("specific_landmark")
        if not has_hazard:
            missing.append("public_hazard_severity")
        if not has_scale:
            missing.append("physical_scale")
        if not has_onset:
            missing.append("onset_timeline")

        # Uncertainty calculation: 0.0 (fully clear) to 1.0 (highly ambiguous)
        uncertainty = len(missing) * 0.2
        if divergence:
            uncertainty += 0.25
        if audio_confidence and audio_confidence < 0.4:
            uncertainty += 0.15
        uncertainty = round(min(0.95, max(0.05, uncertainty)), 2)

        completeness = round(1.0 - (len(missing) / 4.0) * 0.8, 2)
        if len(history) >= 2:
            completeness = max(0.85, completeness)

        # Decide if investigation is complete
        is_complete = len(history) >= 3 or (len(missing) == 0 and not divergence) or (len(history) >= 1 and len(missing) <= 1)

        # Select next dynamic question if not complete
        next_question = None
        suggested_options = []

        if not is_complete:
            # Question 1: Divergence or acoustic alert
            if divergence and is_water and "acoustic_checked" not in [h.get("key") for h in history]:
                next_question = {
                    "key": "acoustic_checked",
                    "question": "The microphone detects active water gushing or leaking. Is there a burst water pipeline or flooding at this spot?",
                    "question_kn": "ಮೈಕ್ರೊಫೋನ್ ಸಕ್ರಿಯ ನೀರಿನ ಹರಿವು ಅಥವಾ ಸೋರಿಕೆಯನ್ನು ಪತ್ತೆ ಮಾಡಿದೆ. ಇಲ್ಲಿ ನೀರಿನ ಪೈಪ್ ಒಡೆದಿದೆಯೇ ಅಥವಾ ಪ್ರವಾಹ ಉಂಟಾಗಿದೆಯೇ?",
                    "question_hi": "माइक्रोफोन पानी के तेज बहाव या रिसाव का पता लगा रहा है। क्या यहां पानी का पाइप फटा है या जलभराव हुआ है?",
                    "options": ["Yes, primary water pipeline burst", "Yes, drain overflow", "No water, other noise"],
                }
            elif divergence and is_electric and "acoustic_checked" not in [h.get("key") for h in history]:
                next_question = {
                    "key": "acoustic_checked",
                    "question": "The acoustic model detected an electrical transformer hum or spark. Are there exposed wires or visible sparks nearby?",
                    "question_kn": "ವಿದ್ಯುತ್ ಟ್ರಾನ್ಸ್‌ಫಾರ್ಮರ್ ಹಮ್ ಅಥವಾ ಕಿಡಿ ಪತ್ತೆಯಾಗಿದೆ. ಹತ್ತಿರದಲ್ಲಿ ತೆರೆದ ತಂತಿಗಳು ಅಥವಾ ಕಿಡಿಗಳು ಕಾಣಿಸುತ್ತಿವೆಯೇ?",
                    "question_hi": "ध्वनिक मॉडल ने ट्रांसफार्मर की हमिंग या स्पार्क का पता लगाया है। क्या पास में खुले तार या चिंगारी दिखाई दे रही है?",
                    "options": ["Yes, live wire on ground", "Yes, transformer sparking", "No sparks, just loud humming"],
                }
            elif "public_hazard_severity" in missing and "hazard" not in [h.get("key") for h in history]:
                if is_water:
                    next_question = {
                        "key": "hazard",
                        "question": "Is the water entering homes or shops, or completely blocking two-wheeler vehicle traffic?",
                        "question_kn": "ನೀರು ಮನೆ ಅಥವಾ ಅಂಗಡಿಗಳಿಗೆ ನುಗ್ಗುತ್ತಿದೆಯೇ, ಅಥವಾ ವಾಹನ ಸಂಚಾರವನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ನಿರ್ಬಂಧಿಸುತ್ತಿದೆಯೇ?",
                        "question_hi": "क्या पानी घरों या दुकानों में घुस रहा है, या सड़क का यातायात पूरी तरह से बाधित है?",
                        "options": ["Entering houses / basements", "Two-wheelers skidding / road blocked", "Just pooling on side"],
                    }
                elif is_electric:
                    next_question = {
                        "key": "hazard",
                        "question": "Is there any risk of electrocution or fire near pedestrians or school children?",
                        "question_kn": "ಪಾದಚಾರಿಗಳು ಅಥವಾ ಶಾಲಾ ಮಕ್ಕಳ ಬಳಿ ವಿದ್ಯುದಾಘಾತ ಅಥವಾ ಬೆಂಕಿಯ ಅಪಾಯವಿದೆಯೇ?",
                        "question_hi": "क्या पैदल चलने वालों या बच्चों के लिए करंट लगने या आग लगने का सीधा खतरा है?",
                        "options": ["Immediate risk - pedestrian path", "Near school / busy junction", "Enclosed / isolated area"],
                    }
                else:
                    next_question = {
                        "key": "hazard",
                        "question": "Is this causing an immediate safety risk, vehicle damage, or road accidents right now?",
                        "question_kn": "ಇದು ಸದ್ಯಕ್ಕೆ ನೇರ ಸುರಕ್ಷತಾ ಅಪಾಯ, ಅಪಘಾತ ಅಥವಾ ವಾಹನ ಹಾನಿಗೆ ಕಾರಣವಾಗುತ್ತಿದೆಯೇ?",
                        "question_hi": "क्या इससे अभी किसी दुर्घटना, चोट या वाहनों के नुकसान का सीधा खतरा है?",
                        "options": ["High danger of accidents", "Vehicles badly damaged", "Moderate inconvenience"],
                    }
            elif "specific_landmark" in missing and "landmark" not in [h.get("key") for h in history]:
                next_question = {
                    "key": "landmark",
                    "question": "Could you mention the closest landmark, cross road, or store name so field workers can locate it immediately?",
                    "question_kn": "ಕ್ಷೇತ್ರ ಸಿಬ್ಬಂದಿ ತಕ್ಷಣ ಪತ್ತೆಹಚ್ಚಲು ಹತ್ತಿರದ ಪ್ರಮುಖ ಸ್ಥಳ, ಕ್ರಾಸ್ ರಸ್ತೆ ಅಥವಾ ಅಂಗಡಿಯ ಹೆಸರನ್ನು ತಿಳಿಸಬಹುದೇ?",
                    "question_hi": "क्या आप नजदीकी लैंडमार्क, क्रॉस रोड या दुकान का नाम बता सकते हैं ताकि टीम तुरंत पहुंच सके?",
                    "options": ["Near Main Bus Stop", "Opposite Commercial Complex", "At Cross Road / Signal"],
                }
            elif "onset_timeline" in missing and "onset" not in [h.get("key") for h in history]:
                next_question = {
                    "key": "onset",
                    "question": "How long has this issue been ongoing? Did it just happen, or has it been recurring for days?",
                    "question_kn": "ಈ ಸಮಸ್ಯೆ ಎಷ್ಟು ಸಮಯದಿಂದ ಇದೆ? ಈಗಷ್ಟೇ ಸಂಭವಿಸಿದೆಯೇ ಅಥವಾ ಹಲವು ದಿನಗಳಿಂದ ಮರುಕಳಿಸುತ್ತಿದೆಯೇ?",
                    "question_hi": "यह समस्या कितने समय से चल रही है? अभी हुई है या कई दिनों से बनी हुई है?",
                    "options": ["Started within last 2 hours", "Ongoing since yesterday", "Recurring issue for weeks"],
                }
            else:
                next_question = {
                    "key": "scale",
                    "question": "What is the physical extent of the damage (e.g. small pothole vs large collapsed section)?",
                    "question_kn": "ಹಾನಿಯ ವ್ಯಾಪ್ತಿ ಎಷ್ಟು (ಉದಾ. ಸಣ್ಣ ಗುಂಡಿ ಅಥವಾ ದೊಡ್ಡ ಕುಸಿತ)?",
                    "question_hi": "नुकसान का फैलाव कितना है (जैसे छोटा गड्ढा या बड़ा धंसाव)?",
                    "options": ["Extensive / Spread over 20+ meters", "Localized single spot", "Spreading rapidly"],
                }

        # Resolve localized question string based on user language
        active_prompt = None
        if next_question:
            if language == "kn-IN":
                active_prompt = next_question.get("question_kn", next_question["question"])
            elif language == "hi-IN":
                active_prompt = next_question.get("question_hi", next_question["question"])
            else:
                active_prompt = next_question["question"]
            suggested_options = next_question.get("options", [])

        # Construct hypotheses and final investigation brief
        if is_water:
            working_hypothesis = "Primary Working Hypothesis (Unverified): Sub-surface municipal water distribution pipe rupture or joint seal failure along the road corridor."
            competing_explanation = "Alternative Plausible Explanation: Commercial establishment washing runoff or private residential sump pump overflow."
            recommended_steps = [
                "Dispatch BWSSB pipeline inspector with acoustic listening rod for valve leak detection.",
                "Review pressure differential sensor logs from Koramangala water supply feeder line.",
                "Check whether adjacent IoT acoustic sensor nodes detect corresponding high-frequency hiss."
            ]
        elif is_electric:
            working_hypothesis = "Primary Working Hypothesis (Unverified): Distribution transformer winding magnetostriction or high-voltage insulator partial discharge."
            competing_explanation = "Alternative Plausible Explanation: High-capacity commercial air-conditioning chiller or private diesel generator humming."
            recommended_steps = [
                "Alert BESCOM Substation maintenance division for thermal imaging inspection of transformer pole.",
                "Verify harmonic distortion on 50Hz/100Hz feeder circuit.",
                "Check for reported power fluctuation incidents in the immediate ward vicinity."
            ]
        elif is_construction:
            working_hypothesis = "Primary Working Hypothesis (Unverified): Mechanical percussive impact vibration from unauthorized late-night trenching or hydraulic drilling."
            competing_explanation = "Alternative Plausible Explanation: Authorized BBMP road restoration or underground fiber-optic utility boring."
            recommended_steps = [
                "Inspect BBMP municipal road opening permission database for active night excavation permits.",
                "Cross-check spatial-acoustic sensor triangulations along the transit route."
            ]
        else:
            working_hypothesis = "Primary Working Hypothesis (Unverified): Pavement structural integrity breakdown with heavy axle dynamic resonance."
            competing_explanation = "Alternative Plausible Explanation: Transit corridor vibration from BMTC multi-axle buses over flyover expansion joints."
            recommended_steps = [
                "Conduct visual and laser profilometer road inspection for subsurface cavitation.",
                "Review citizen corroboration links from adjacent 500m radius."
            ]

        # Status resolution
        status = "complete" if is_complete else "in_progress"
        missing_str = ", ".join(missing) if missing else "None (Core dimensions verified)"
        investigation_brief = (
            f"Investigation Brief: Citizen spoken report '{transcript[:100]}...' corroborated by environmental "
            f"sound classification ({audio_event or 'Acoustic Signal'} at {audio_confidence or 0.85:.0%}). "
            f"Current Uncertainty: {uncertainty * 100:.0f}%. Missing dimensions: {missing_str}. "
            f"Investigation status: {status.upper()}."
        )

        return {
            "status": status,
            "is_complete": is_complete,
            "uncertainty_score": uncertainty,
            "completeness_score": completeness,
            "acoustic_note": acoustic_note,
            "missing_dimensions": missing,
            "next_question": next_question["question"] if next_question else None,
            "localized_prompt": active_prompt,
            "question_key": next_question["key"] if next_question else None,
            "suggested_options": suggested_options,
            "turns_completed": len(history),
            "working_hypothesis": working_hypothesis,
            "competing_explanation": competing_explanation,
            "investigation_brief": investigation_brief,
            "recommended_steps": recommended_steps,
        }
