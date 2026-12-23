from __future__ import annotations

import hmac
import os
import boto3
from fastapi import FastAPI, Header, HTTPException
from .asr import transcribe_with_fallback
from .extractor import extract_assertions_from_transcript
from .linkage import deduplicate_individuals
from .models import (
    DeduplicateRequest,
    DeduplicateResponse,
    TransliterateRequest,
    VoiceExtractRequest,
    VoiceExtractResponse,
)
from .transliteration import indic_to_roman, normalize_indic_phonetic

app = FastAPI(title="ProudLineage AI & Entity-Resolution Worker", version="3.0.0")


def _verify_secret(secret: str | None) -> None:
    expected = os.getenv("AI_WORKER_SHARED_SECRET", "")
    if not expected:
        # Fail closed: an unconfigured shared secret must not expose the worker.
        raise HTTPException(status_code=503, detail="AI worker shared secret is not configured")
    if not secret or not hmac.compare_digest(secret.encode("utf-8"), expected.encode("utf-8")):
        raise HTTPException(status_code=401, detail="Invalid worker shared secret")


def _download_from_r2(r2_key: str) -> bytes:
    endpoint = os.getenv("R2_ENDPOINT", "")
    access_key = os.getenv("R2_ACCESS_KEY_ID", "")
    secret_key = os.getenv("R2_SECRET_ACCESS_KEY", "")
    bucket = os.getenv("R2_BUCKET_NAME", "proudlineage-media")
    if not endpoint or not access_key or not secret_key:
        raise HTTPException(status_code=503, detail="R2 credentials not configured in AI worker")

    s3 = boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name="auto",
    )
    obj = s3.get_object(Bucket=bucket, Key=r2_key)
    return obj["Body"].read()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "proudlineage-ai-worker", "version": "3.0.0"}


@app.post("/v1/voice/extract", response_model=VoiceExtractResponse)
async def voice_extract(
    req: VoiceExtractRequest,
    x_worker_secret: str | None = Header(default=None),
) -> VoiceExtractResponse:
    _verify_secret(x_worker_secret)
    audio_bytes = _download_from_r2(req.r2ObjectKey)
    filename = req.r2ObjectKey.rsplit("/", 1)[-1]
    asr_res = await transcribe_with_fallback(audio_bytes, filename, req.keyterms, req.preferred_provider)
    proposals = await extract_assertions_from_transcript(asr_res.transcript, asr_res.segments, req.keyterms)
    return VoiceExtractResponse(
        asr_provider=asr_res.provider,
        transcript_text=asr_res.transcript,
        segments=asr_res.segments,
        proposals=proposals,
    )


@app.post("/v1/linkage/deduplicate", response_model=DeduplicateResponse)
def linkage_deduplicate(
    req: DeduplicateRequest,
    x_worker_secret: str | None = Header(default=None),
) -> DeduplicateResponse:
    _verify_secret(x_worker_secret)
    engine, matches = deduplicate_individuals(req.existing_persons, req.staged_individuals)
    return DeduplicateResponse(engine=engine, matches=matches)


@app.post("/v1/transliterate")
def transliterate(req: TransliterateRequest) -> dict[str, str]:
    return {
        "input": req.text,
        "romanized": indic_to_roman(req.text, req.lang),
        "phonetic_key": normalize_indic_phonetic(req.text),
    }
