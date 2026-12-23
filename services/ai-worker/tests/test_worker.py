import unittest
from app.linkage import deduplicate_individuals
from app.models import ExistingPersonRow, StagedIndividualRow
from app.transliteration import normalize_indic_phonetic


class TestAiWorker(unittest.TestCase):
    def test_indic_phonetic_normalization(self):
        self.assertEqual(normalize_indic_phonetic("शर्मा"), normalize_indic_phonetic("Sharma"))
        self.assertEqual(normalize_indic_phonetic("Srivastava"), normalize_indic_phonetic("Shrivastav"))

    def test_splink_or_phonetic_deduplication(self):
        existing = [
            ExistingPersonRow(id="p1", full_name="Harish Chandra Sharma", birth_date="1932-08-15", gender="M"),
        ]
        staged = [
            StagedIndividualRow(xref="@I1@", full_name="हरीश चंद्र शर्मा", birth_date="1932-01-01", gender="M"),
        ]
        _, matches = deduplicate_individuals(existing, staged)
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0].matched_person_id, "p1")


if __name__ == "__main__":
    unittest.main()
