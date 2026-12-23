import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from causes import CAUSES, adapt, cause_from_title, clean


class Causes(unittest.TestCase):
    def test_official_titles_map_to_plain_causes(self):
        for title, cause in {
            "Struck by running powered equipment  during maintenance, cleaning, testing": "contact",
            "Fall through surface or existing opening, unspecified": "height",
            "Fall on same level due to slipping": "slip",
            "Injured by slipping or swinging object held by injured worker": "contact",
            "Pedestrian struck by vehicle in nonroadway area, unspecified": "vehicle",
            "Stings and venomous bites": "people", "Hitting, kicking, beating, shoving": "people",
            "Contact with hot objects or substances": "exposure", "Overexertion in lifting-single episode": "lifting",
        }.items():
            self.assertEqual(cause_from_title(title), cause, title)
        self.assertIsNone(cause_from_title("Nonclassifiable"))
        self.assertIsNone(cause_from_title(float("nan")))

    def test_clean_drops_names_for_people_and_redactions(self):
        self.assertEqual(clean("[REDACTED] EE's hand: employee slipped").split(), ["s", "hand", "slipped"])

    def test_adapting_recovers_a_shifted_mix(self):
        rng = np.random.default_rng(1)
        truth = np.array([0.8, 0.2])
        y = rng.choice(2, 20_000, p=truth)
        x = rng.normal(y * 2.0, 1.0)
        odds = np.exp(2 * x - 2)  # exact posterior under an even split
        prob = np.column_stack([1 / (1 + odds), odds / (1 + odds)])
        _, mix = adapt(prob, np.array([0.5, 0.5]))
        self.assertAlmostEqual(mix[0], 0.8, delta=0.02)

    def test_cause_list(self):
        self.assertEqual(len(set(CAUSES)), 7)


if __name__ == "__main__":
    unittest.main()
