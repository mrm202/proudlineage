"""
Provider-agnostic ASR Adapter supporting:
  1. Sarvam AI `saaras:v4` (Indic + Hinglish + 50-keyterm prompting)
  2. Deepgram `nova-3` (English/multilingual with mandatory per-request data-training opt-out)
Automatic bidirectional fallback on 5xx outages.
"""

from __future__ import annotations

import os
from abc import ABC, abstractmethod
import httpx
from .models import TranscriptSegment


class AsrResult:
    def __init__(self, provider: str, transcript: str, segments: list[TranscriptSegment]):
        self.provider = provider
        self.transcript = transcript
        self.segments = segments


class AsrProviderAdapter(ABC):
    @abstractmethod
    async def transcribe(self, audio_bytes: bytes, filename: str, keyterms: list[str]) -> AsrResult:
        raise NotImplementedError


class SarvamSaarasV4Adapter(AsrProviderAdapter):
    def __init__(self, api_key: str | None = None, model: str = "saaras:v4"):
        self.api_key = api_key or os.getenv("SARVAM_API_KEY", "")
        self.model = model

    async def transcribe(self, audio_bytes: bytes, filename: str, keyterms: list[str]) -> AsrResult:
        if not self.api_key:
            raise RuntimeError("SARVAM_API_KEY is not configured")

        # Inject up to 50 vault-specific relative names, hometowns, and gotras via Keyterm Prompting
        prompt_terms = ", ".join(keyterms[:50])
        headers = {"api-subscription-key": self.api_key}
        files = {"file": (filename, audio_bytes, "audio/mp4")}
        data = {
            "model": self.model,
            "with_timestamps": "true",
            "with_diarization": "true",
        }
        if prompt_terms:
            data["prompt"] = prompt_terms

        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post("https://api.sarvam.ai/speech-to-text", headers=headers, files=files, data=data)
            if resp.status_code >= 500:
                raise RuntimeError(f"Sarvam 5xx outage: {resp.status_code}")
            resp.raise_for_status()
            payload = resp.json()

        transcript = payload.get("transcript", "")
        raw_timestamps = payload.get("timestamps", {}) or {}
        words = raw_timestamps.get("words", [])
        starts = raw_timestamps.get("start_time_seconds", [])
        ends = raw_timestamps.get("end_time_seconds", [])

        segments: list[TranscriptSegment] = []
        if words and len(words) == len(starts) == len(ends):
            segments.append(
                TranscriptSegment(
                    start_ms=int(float(starts[0]) * 1000),
                    end_ms=int(float(ends[-1]) * 1000),
                    speaker="SPEAKER_0",
                    text=" ".join(words),
                )
            )
        elif transcript:
            segments.append(TranscriptSegment(start_ms=0, end_ms=1000, speaker="SPEAKER_0", text=transcript))

        return AsrResult(provider=f"sarvam:{self.model}", transcript=transcript, segments=segments)


class DeepgramNova3Adapter(AsrProviderAdapter):
    def __init__(self, api_key: str | None = None, model: str = "nova-3"):
        self.api_key = api_key or os.getenv("DEEPGRAM_API_KEY", "")
        self.model = model

    async def transcribe(self, audio_bytes: bytes, filename: str, keyterms: list[str]) -> AsrResult:
        if not self.api_key:
            raise RuntimeError("DEEPGRAM_API_KEY is not configured")

        # Mandatory per-request data-training opt-out per Privacy Matrix #4
        params: list[tuple[str, str]] = [
            ("model", self.model),
            ("smart_format", "true"),
            ("diarize", "true"),
            ("utterances", "true"),
            ("detect_language", "true"),
            ("opt_out", "true"),
        ]
        for term in keyterms[:50]:
            params.append(("keyterm", term))

        headers = {
            "Authorization": f"Token {self.api_key}",
            "Content-Type": "audio/mp4",
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                "https://api.deepgram.com/v1/listen",
                params=params,
                headers=headers,
                content=audio_bytes,
            )
            if resp.status_code >= 500:
                raise RuntimeError(f"Deepgram 5xx outage: {resp.status_code}")
            resp.raise_for_status()
            payload = resp.json()

        results = payload.get("results", {})
        channels = results.get("channels", [{}])
        alt = channels[0].get("alternatives", [{}])[0]
        transcript = alt.get("transcript", "")
        utterances = results.get("utterances", [])

        segments = [
            TranscriptSegment(
                start_ms=int(float(u.get("start", 0)) * 1000),
                end_ms=int(float(u.get("end", 0)) * 1000),
                speaker=f"SPEAKER_{u.get('speaker', 0)}",
                text=u.get("transcript", ""),
            )
            for u in utterances
            if u.get("transcript")
        ]
        if not segments and transcript:
            segments.append(TranscriptSegment(start_ms=0, end_ms=1000, speaker="SPEAKER_0", text=transcript))

        return AsrResult(provider=f"deepgram:{self.model}", transcript=transcript, segments=segments)


async def transcribe_with_fallback(
    audio_bytes: bytes,
    filename: str,
    keyterms: list[str],
    preferred: str = "sarvam",
) -> AsrResult:
    primary: AsrProviderAdapter = SarvamSaarasV4Adapter() if preferred == "sarvam" else DeepgramNova3Adapter()
    secondary: AsrProviderAdapter = DeepgramNova3Adapter() if preferred == "sarvam" else SarvamSaarasV4Adapter()

    try:
        return await primary.transcribe(audio_bytes, filename, keyterms)
    except Exception:
        return await secondary.transcribe(audio_bytes, filename, keyterms)
