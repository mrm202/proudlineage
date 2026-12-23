import asyncio
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import asr, eval_golden, extractor
from app.models import TranscriptSegment


class _FakeResponse:
    def __init__(self, status_code: int, payload: dict):
        self.status_code = status_code
        self._payload = payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")

    def json(self):
        return self._payload


class TestAiWorkerEvalAndSafety(unittest.TestCase):
    def test_golden_eval_passes_when_precision_recall_and_hallucination_meet_p1_gate(self):
        data = [
            {
                "transcript": "My grandfather Harish Chandra Sharma was born in 1932 in Jaipur.",
                "gold_entities": [
                    {"entity_type": "PERSON", "field_name": "birth_date", "value": {"year": 1932}},
                    {"entity_type": "PERSON", "field_name": "hometown", "value": {"city": "Jaipur"}},
                ],
                "predicted_proposals": [
                    {
                        "entity_type": "PERSON",
                        "field_name": "birth_date",
                        "proposed_value": {"year": 1932},
                        "transcript_verbatim": "born in 1932",
                    },
                    {
                        "entity_type": "PERSON",
                        "field_name": "hometown",
                        "proposed_value": {"city": "Jaipur"},
                        "transcript_verbatim": "in Jaipur",
                    },
                ],
            }
        ]
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tmp:
            json.dump(data, tmp)
            tmp_path = Path(tmp.name)
        try:
            report = eval_golden.evaluate_predictions(tmp_path)
            self.assertEqual(report["precision"], 1.0)
            self.assertEqual(report["recall"], 1.0)
            self.assertEqual(report["hallucination_rate"], 0.0)
            self.assertTrue(report["passed_p1_gate"])
        finally:
            tmp_path.unlink(missing_ok=True)

    def test_golden_eval_fails_when_ungrounded_hallucination_exceeds_two_percent(self):
        data = [
            {
                "transcript": "My grandfather lived in Varanasi.",
                "gold_entities": [
                    {"entity_type": "PERSON", "field_name": "hometown", "value": {"city": "Varanasi"}},
                ],
                "predicted_proposals": [
                    {
                        "entity_type": "PERSON",
                        "field_name": "hometown",
                        "proposed_value": {"city": "Mumbai"},
                        "transcript_verbatim": "lived in Mumbai in 1940",
                    }
                ],
            }
        ]
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tmp:
            json.dump(data, tmp)
            tmp_path = Path(tmp.name)
        try:
            report = eval_golden.evaluate_predictions(tmp_path)
            self.assertEqual(report["hallucination_rate"], 1.0)
            self.assertFalse(report["passed_p1_gate"])
        finally:
            tmp_path.unlink(missing_ok=True)

    def test_extractor_discards_ungrounded_llm_claims(self):
        llm_json = json.dumps(
            {
                "proposals": [
                    {
                        "entity_type": "PERSON",
                        "field_name": "hometown",
                        "proposed_value": {"hometown": "Lucknow"},
                        "transcript_span_start_ms": 0,
                        "transcript_span_end_ms": 1800,
                        "transcript_verbatim": "Dada ji grew up in Lucknow",
                        "confidence_score": 0.94,
                    },
                    {
                        "entity_type": "LIFE_EVENT",
                        "field_name": "graduation",
                        "proposed_value": {"year": 1955},
                        "transcript_span_start_ms": 2000,
                        "transcript_span_end_ms": 3000,
                        "transcript_verbatim": "graduated from Cambridge in 1955",
                        "confidence_score": 0.88,
                    },
                ]
            }
        )

        class _FakeAsyncClient:
            def __init__(self, *args, **kwargs):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, *args):
                return False

            async def post(self, *args, **kwargs):
                return _FakeResponse(200, {"choices": [{"message": {"content": llm_json}}]})

        transcript = "Dada ji grew up in Lucknow before moving to Delhi."
        segments = [TranscriptSegment(start_ms=0, end_ms=3500, speaker="SPEAKER_0", text=transcript)]

        with patch.dict(os.environ, {"SARVAM_API_KEY": "test_sarvam_key"}), patch.object(
            extractor.httpx, "AsyncClient", _FakeAsyncClient
        ):
            proposals = asyncio.run(extractor.extract_assertions_from_transcript(transcript, segments, ["Lucknow"]))

        self.assertEqual(len(proposals), 1)
        self.assertEqual(proposals[0].transcript_verbatim, "Dada ji grew up in Lucknow")

    def test_asr_falls_back_from_sarvam_5xx_to_deepgram_with_opt_out(self):
        captured_calls: list[tuple[str, object]] = []

        class _FakeAsrClient:
            def __init__(self, *args, **kwargs):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, *args):
                return False

            async def post(self, url, **kwargs):
                captured_calls.append((url, kwargs.get("params")))
                if "sarvam" in url:
                    return _FakeResponse(503, {"error": "upstream unavailable"})
                return _FakeResponse(
                    200,
                    {
                        "results": {
                            "channels": [{"alternatives": [{"transcript": "Chacha ji visited Jaipur."}]}],
                            "utterances": [
                                {"start": 0.0, "end": 1.5, "speaker": 0, "transcript": "Chacha ji visited Jaipur."}
                            ],
                        }
                    },
                )

        with patch.dict(
            os.environ,
            {"SARVAM_API_KEY": "test_sarvam_key", "DEEPGRAM_API_KEY": "test_deepgram_key"},
        ), patch.object(asr.httpx, "AsyncClient", _FakeAsrClient):
            result = asyncio.run(asr.transcribe_with_fallback(b"fake-m4a", "clip.m4a", ["Jaipur"], preferred="sarvam"))

        self.assertEqual(result.provider, "deepgram:nova-3")
        self.assertIn("Jaipur", result.transcript)
        deepgram_params = captured_calls[1][1]
        self.assertIn(("opt_out", "true"), deepgram_params)


if __name__ == "__main__":
    unittest.main()
