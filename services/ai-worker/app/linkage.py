"""
Splink 4 (MIT Fellegi-Sunter probabilistic record linkage) over DuckDB,
combining IndicXlit script normalization, Indic phonetic blocking, and birth-year proximity.
"""

from __future__ import annotations

from difflib import SequenceMatcher
from .models import DeduplicateMatch, ExistingPersonRow, StagedIndividualRow
from .transliteration import normalize_indic_phonetic


def _birth_year(date_str: str | None) -> int | None:
    if not date_str or len(date_str) < 4:
        return None
    try:
        return int(date_str[:4])
    except ValueError:
        return None


def deduplicate_individuals(
    existing: list[ExistingPersonRow],
    staged: list[StagedIndividualRow],
) -> tuple[str, list[DeduplicateMatch]]:
    if not existing or not staged:
        return ("splink4-duckdb", [])

    # Try full Splink 4 + DuckDB probabilistic linkage when dataset has >= 2 records per table
    try:
        import duckdb  # type: ignore
        import splink.comparison_library as cl  # type: ignore
        from splink import DuckDBAPI, Linker, SettingsCreator, block_on  # type: ignore

        con = duckdb.connect(":memory:")
        existing_rows = [
            {
                "unique_id": p.id,
                "norm_name": normalize_indic_phonetic(p.full_name),
                "birth_year": _birth_year(p.birth_date),
                "gender": p.gender,
            }
            for p in existing
        ]
        staged_rows = [
            {
                "unique_id": s.xref,
                "norm_name": normalize_indic_phonetic(s.full_name),
                "birth_year": _birth_year(s.birth_date),
                "gender": s.gender,
            }
            for s in staged
        ]

        con.execute("CREATE TABLE df_l (unique_id VARCHAR, norm_name VARCHAR, birth_year INTEGER, gender VARCHAR)")
        con.execute("CREATE TABLE df_r (unique_id VARCHAR, norm_name VARCHAR, birth_year INTEGER, gender VARCHAR)")
        con.executemany("INSERT INTO df_l VALUES (?, ?, ?, ?)", [(r["unique_id"], r["norm_name"], r["birth_year"], r["gender"]) for r in existing_rows])
        con.executemany("INSERT INTO df_r VALUES (?, ?, ?, ?)", [(r["unique_id"], r["norm_name"], r["birth_year"], r["gender"]) for r in staged_rows])

        settings = SettingsCreator(
            link_type="link_only",
            comparisons=[
                cl.JaroWinklerAtThresholds("norm_name", [0.92, 0.80]),
                cl.ExactMatch("gender"),
                cl.AbsoluteDateDifferenceAtThresholds("birth_year", input_is_string=False, metrics=["year"], thresholds=[2, 5])
                if hasattr(cl, "AbsoluteDateDifferenceAtThresholds")
                else cl.ExactMatch("birth_year"),
            ],
            blocking_rules_to_generate_predictions=[block_on("gender"), block_on("substr(norm_name, 1, 2)")],
        )
        db_api = DuckDBAPI(con)
        linker = Linker(["df_l", "df_r"], settings, db_api=db_api)
        preds = linker.inference.predict(threshold_match_probability=0.72).as_pandas_dataframe()

        matches: list[DeduplicateMatch] = []
        best_by_xref: dict[str, tuple[str, float]] = {}
        for _, row in preds.iterrows():
            xref = str(row["unique_id_r"])
            pid = str(row["unique_id_l"])
            prob = float(row["match_probability"])
            if xref not in best_by_xref or prob > best_by_xref[xref][1]:
                best_by_xref[xref] = (pid, prob)
        for xref, (pid, prob) in best_by_xref.items():
            matches.append(DeduplicateMatch(xref=xref, matched_person_id=pid, probability=round(prob, 3)))
        return ("splink4-duckdb", matches)
    except Exception:
        # Deterministic Fellegi-Sunter-style phonetic scoring fallback on tiny vaults
        matches = []
        for s in staged:
            s_norm = normalize_indic_phonetic(s.full_name)
            s_yr = _birth_year(s.birth_date)
            best_pid = None
            best_score = 0.0
            for e in existing:
                e_norm = normalize_indic_phonetic(e.full_name)
                name_sim = SequenceMatcher(None, s_norm, e_norm).ratio()
                gender_bonus = 0.1 if s.gender != "U" and s.gender == e.gender else 0.0
                e_yr = _birth_year(e.birth_date)
                year_bonus = 0.12 if (s_yr and e_yr and abs(s_yr - e_yr) <= 2) else 0.0
                score = min(0.99, name_sim * 0.8 + gender_bonus + year_bonus)
                if score > best_score:
                    best_score = score
                    best_pid = e.id
            if best_pid and best_score >= 0.78:
                matches.append(DeduplicateMatch(xref=s.xref, matched_person_id=best_pid, probability=round(best_score, 3)))
        return ("fellegi-sunter-phonetic-fallback", matches)
