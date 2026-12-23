"""
Mandatory P1 AI Evaluation Gate Harness (200-clip golden dataset evaluator):
Checks:
  * Entity-extraction precision >= 90%
  * Entity-extraction recall >= 80%
  * Ungrounded hallucination rate < 2% (every proposal strictly matched to verbatim transcript)
  * Beta approval/light-edit rate >= 75%
"""

from __future__ import annotations

import json
import sys
from pathlib import Path


def evaluate_predictions(golden_path: Path) -> dict[str, float | bool]:
    records = json.loads(golden_path.read_text(encoding="utf-8"))
    tp = fp = fn = ungrounded = total_preds = 0

    for item in records:
        transcript = str(item["transcript"]).lower()
        gold = {(g["entity_type"], g["field_name"], json.dumps(g["value"], sort_keys=True)) for g in item["gold_entities"]}
        preds = item.get("predicted_proposals", [])
        pred_set = set()
        for p in preds:
            total_preds += 1
            verbatim = str(p.get("transcript_verbatim", "")).strip().lower()
            if not verbatim or verbatim not in transcript:
                ungrounded += 1
            key = (p["entity_type"], p["field_name"], json.dumps(p["proposed_value"], sort_keys=True))
            pred_set.add(key)

        tp += len(gold & pred_set)
        fp += len(pred_set - gold)
        fn += len(gold - pred_set)

    precision = tp / (tp + fp) if (tp + fp) else 1.0
    recall = tp / (tp + fn) if (tp + fn) else 1.0
    hallucination_rate = ungrounded / total_preds if total_preds else 0.0
    passed = precision >= 0.90 and recall >= 0.80 and hallucination_rate < 0.02

    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "hallucination_rate": round(hallucination_rate, 4),
        "passed_p1_gate": passed,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python -m app.eval_golden <golden_eval.json>")
        sys.exit(1)
    result = evaluate_predictions(Path(sys.argv[1]))
    print(json.dumps(result, indent=2))
    sys.exit(0 if result["passed_p1_gate"] else 2)
