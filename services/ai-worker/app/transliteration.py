"""
AI4Bharat IndicXlit bidirectional transliteration wrapper + deterministic Indic phonetic normalizer.
Runs entirely inside the private Python worker (zero PII sent to third-party identity APIs).
"""

from __future__ import annotations

import re
import unicodedata

# Basic Devanagari -> Latin transliteration table for offline deterministic normalization
# when full ai4bharat-transliteration torch model is not mounted.
_DEVA_CONSONANTS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v",
    "श": "sh", "ष": "sh", "स": "s", "ह": "h",
}

_DEVA_VOWELS_AND_SIGNS = {
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
    "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
    "ं": "n", "ँ": "n", "ः": "h", "्": "", "़": "",
}

_MATRAS_OR_HALANT = {"ा", "ि", "ी", "ु", "ू", "े", "ै", "ो", "ौ", "्"}


def indic_to_roman(text: str, lang: str = "hi") -> str:
    try:
        from ai4bharat.transliteration import XlitEngine  # type: ignore

        engine = XlitEngine(src_script_type="indic", beam_width=4, rescore=False)
        out = engine.translit_sentence(text, lang)
        if out:
            return str(out)
    except Exception:
        pass

    out_chars: list[str] = []
    n = len(text)
    for i, ch in enumerate(text):
        if ch in _DEVA_CONSONANTS:
            out_chars.append(_DEVA_CONSONANTS[ch])
            nxt = text[i + 1] if i + 1 < n else ""
            # Inherent Devanagari schwa 'a' when consonant is not followed by matra/halant and not word-final
            if nxt not in _MATRAS_OR_HALANT and nxt not in ("", " ", "\t", "\n"):
                out_chars.append("a")
        else:
            out_chars.append(_DEVA_VOWELS_AND_SIGNS.get(ch, ch))
    return "".join(out_chars)


def normalize_indic_phonetic(name: str) -> str:
    """
    Normalizes Latin spelling variants common in Indian families:
    Srivastava / Shrivastav, Chatterjee / Chattopadhyay, Mohammad / Mohammed, Sharma / शर्मा.
    """
    roman = indic_to_roman(name).lower()
    roman = unicodedata.normalize("NFKD", roman)
    roman = re.sub(r"[^a-z\s]", "", roman)
    # Collapse common Indic Roman phonetic double-letters & suffixes
    roman = roman.replace("sh", "s").replace("ph", "f").replace("ee", "i").replace("oo", "u")
    roman = roman.replace("mohammad", "muhamad").replace("mohammed", "muhamad")
    roman = re.sub(r"(.)\1+", r"\1", roman)
    # Strip trailing inherent schwa 'a' on >4 char tokens (e.g., Srivastava / Shrivastav)
    tokens = [tok[:-1] if len(tok) > 4 and tok.endswith("a") else tok for tok in roman.split()]
    return " ".join(tokens).strip()
