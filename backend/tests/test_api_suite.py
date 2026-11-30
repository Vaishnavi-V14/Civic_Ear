import sys
import unittest
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))
sys.path.insert(0, str(BASE_DIR / "backend"))

from lib.civic_db import init_db
from models.civic import InvestigationDialogRequest, ReportCreate
from routers.civic import (
    analyze_demo_audio,
    create_report,
    get_emerging_anomalies,
    get_report,
    get_report_links,
    investigate_dialog,
    list_reports,
    meta,
    stats,
)


class TestCivicApiSuite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db(reseed=True)

    def test_meta_and_stats(self):
        m = meta()
        self.assertGreater(len(m.wards), 10)
        self.assertGreater(len(m.categories), 5)

        st = stats()
        self.assertGreater(st.total_reports, 0)
        self.assertGreater(st.active_incidents, 0)

    def test_reports_and_priority(self):
        reps = list_reports(limit=50)
        self.assertGreater(len(reps), 0)
        first = reps[0]
        self.assertIn("priority_score", first)
        self.assertIn("factors", first)
        self.assertIn("priority_level", first)

    def test_emerging_anomalies(self):
        anomalies = get_emerging_anomalies()
        self.assertIsInstance(anomalies, list)
        if anomalies:
            self.assertIn("hypothesis", anomalies[0])
            self.assertIn("severity_tier", anomalies[0])
            self.assertIn("cluster_size", anomalies[0])

    def test_real_audio_inference(self):
        res = analyze_demo_audio("water")
        self.assertIn("primary_event", res)
        self.assertIn("top_candidates", res)
        self.assertIn("quality", res)
        self.assertIn("spectrogram_matrix", res)
        self.assertIn("waveform_preview", res)
        self.assertGreater(len(res["spectrogram_matrix"]), 0)
        self.assertGreater(len(res["waveform_preview"]), 0)
        self.assertGreater(res["latency_ms"], 0)

    def test_investigation_dialog(self):
        req = InvestigationDialogRequest(
            transcript="Water pipeline burst and leaking heavily",
            audio_event="Water tap, faucet",
            audio_confidence=0.88,
            ward="Koramangala",
            language="en-IN",
            history=[]
        )
        inv = investigate_dialog(req)
        self.assertIn("next_question", inv)
        self.assertIn("uncertainty_score", inv)
        self.assertIn("completeness_score", inv)
        self.assertIn("suggested_options", inv)

    def test_create_and_link_report(self):
        rep = create_report(
            ReportCreate(
                description="Massive water pipeline leak flooding the main road near Sony Signal",
                ward="Koramangala",
                language="en-IN",
                source="voice",
                category="Water Supply",
                audio_event="Water tap, faucet",
                audio_confidence=0.92,
            )
        )
        self.assertEqual(rep["category"], "Water Supply")
        self.assertEqual(rep["ward"], "Koramangala")
        self.assertEqual(rep["audio_event"], "Water tap, faucet")

        # Test fetching report and links
        r_fetched = get_report(rep["id"])
        self.assertEqual(r_fetched["id"], rep["id"])
        links = get_report_links(rep["id"])
        self.assertIsInstance(links, list)


    def test_status_update_on_custom_and_existing_id(self):
        from models.civic import StatusUpdate
        from routers.civic import update_status, upvote
        res = update_status("rep-001", StatusUpdate(status="in_progress"))
        self.assertEqual(res["status"], "in_progress")
        res2 = update_status("rep-001", StatusUpdate(status="resolved"))
        self.assertEqual(res2["status"], "resolved")
        res3 = upvote("rep-001")
        self.assertGreater(res3["upvotes"], 0)


if __name__ == "__main__":
    unittest.main()
