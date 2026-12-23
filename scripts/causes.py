"""Learn what caused an injury from its written description.

Trained on OSHA severe-injury reports, where officials coded the cause of each event, and tested on later
years the model never saw. The same model then sorts the 2024 case reports, which come without codes.
"""

import re

import numpy as np

# "Caught in a machine" and "struck by an object" are often written up the same way, so they are one cause here.
CAUSES = ["contact", "height", "slip", "vehicle", "exposure", "people", "lifting"]
# First match wins. Titles come from the Occupational Injury and Illness Classification System; its wording
# changed between versions, so matching on words holds up better than matching on code numbers.
TITLES = [
    ("vehicle", r"vehicle in|vehicle.*(roadway|incident)|between vehicle|transport|roadway|forklift|aircraft|train|animal being ridden|plane|collision|derail|jack-?knif"),
    ("people", r"hitting, kicking|shooting|stabbing|injury by (other )?person|injured by (other )?person|assault|animal bite|animal|insect|\bstings?\b|venomous|threat|violence|medical or custodial"),
    ("height", r"fall.*lower level|fall through|fall from|jump.*lower level|personal fall arrest|collapsing structure"),
    ("slip", r"same level|slip|trip|fall"),
    ("exposure", r"hot objects|exposure|electric|fire|explosion|ignition|heat|cold|inhal|chemical|oxygen|temperature|noise|burn|hot objects|harmful"),
    ("lifting", r"overexertion|bodily reaction|bending|repetitive|bodily condition|lifting|stepping up"),
    ("contact", r"caught|compressed|running (powered )?(equipment|machinery)|moving part"),
    ("contact", r"cave-in|entangled|contact incidents|struck|swinging|slipping object|falling object|flying|contact with objects|rubbed|discharged|injured by|crushed|engulf"),
]
STRUCK_FIRST = re.compile(r"slipping or swinging object|struck by (falling|dropped|discharged|flying|slipping|swinging|rolling|thrown)", re.I)


def cause_from_title(title):
    if not isinstance(title, str) or not title:
        return None
    t = title.lower()
    if STRUCK_FIRST.search(t):
        return "contact"
    for cause, pattern in TITLES:
        if re.search(pattern, t):
            return cause
    return None


NEEDLES = r"needle|syringe|\bsharps\b|lancet|scalpel"  # no official code exists for these, so they are found by word


def clean(text):
    text = re.sub(r"\[?redacted\]?|review nar_\w+|\bee\b|\bemployees?\b|\bteam members?\b|\bworkers?\b", " ", str(text).lower())
    return re.sub(r"[^a-z ]+", " ", text)


def train(texts, labels):
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline

    model = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=4, max_features=120_000, sublinear_tf=True, stop_words=["the", "a", "an", "was", "and", "to", "of", "his", "her", "their", "on", "at"]),
        LogisticRegression(C=4, class_weight="balanced", max_iter=400),
    )
    return model.fit([clean(t) for t in texts], labels)


def adapt(prob, prior, rounds=200):
    """Re-weight for a workplace mix that differs from the training reports.

    Severe injuries are mostly amputations and falls; everyday cases are mostly strains. This is the
    expectation-maximisation correction for shifted class proportions (Saerens and others, 2002).
    """
    new = prior.copy()
    for _ in range(rounds):
        p = prob * (new / prior)
        p /= p.sum(1, keepdims=True)
        step = p.mean(0)
        if np.abs(step - new).max() < 1e-6:
            break
        new = step
    return p, new
