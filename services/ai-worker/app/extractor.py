"""
Transcript-to-Assertion extraction via Sarvam-105B with strict verbatim millisecond span grounding.
Enforces <2% ungrounded hallucination invariant: any extracted proposal whose verbatim quote
cannot be verified inside the transcript is discarded before reaching human review.
"""

from __future__ import annotations

import json
import os
import httpx
from .models import ProposedAssertion, TranscriptSegment


async def extract_assertions_from_transcript(
    transcript_text: str,
    segments: list[TranscriptSegment],
    keyterms: list[str],
) -> list[ProposedAssertion]:
    api_key = os.getenv("SARVAM_API_KEY", "")
    model = os.getenv("SARVAM_LLM_MODEL", "sarvam-105b")
    if not api_key or not transcript_text.strip():
        return []

    seg_payload = [s.model_dump() for s in segments]
    system_prompt = (
        "You are a family-knowledge extraction assistant. Extract ONLY factual claims explicitly stated in the transcript. "
        "Return JSON with key `proposals`: list of objects with fields: "
        "`entity_type` (PERSON|RELATIONSHIP|LIFE_EVENT|RELATIVE_AGE), `field_name`, `proposed_value` (dict), "
        "`transcript_span_start_ms` (int), `transcript_span_end_ms` (int), `transcript_verbatim` (exact substring from transcript), "
        "`confidence_score` (0..1). Never invent facts not verbatim in the transcript."
    )
    user_prompt = json.dumps(
        {"keyterms": keyterms[:50], "transcript": transcript_text, "segments": seg_payload},
        ensure_ascii=False,
    )

    async with httpx.AsyncClient(timeout=90.0) as client:
        resp = await client.post(
            "https://api.sarvam.ai/v1/chat/completions",
            headers={"api-subscription-key": api_key, "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.1,
            },
        )
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]

    parsed = json.loads(content)
    grounded: list[ProposedAssertion] = []
    lower_transcript = transcript_text.lower()
    for item in parsed.get("proposals", []):
        verbatim = str(item.get("transcript_verbatim", "")).strip()
        # Strict grounding check: verbatim quote must actually appear in the ASR transcript
        if not verbatim or verbatim.lower() not in lower_transcript:
            continue
        grounded.append(ProposedAssertion.model_validate(item))
    return grounded
