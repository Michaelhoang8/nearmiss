"""Sort every 2024 case by cause and roll the results up by industry. No names, places or descriptions are kept."""

import csv
import io
import json
import re
import sys
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from causes import CAUSES, NEEDLES, adapt, cause_from_title, clean, train

KEEP = ["establishment_id", "naics_code", "annual_average_employees", "total_hours_worked", "incident_outcome", "dafw_num_away",
        "djtr_num_tr", "time_started_work", "time_of_incident", "time_unknown", "soc_description", "soc_probability",
        "new_nar_before_incident", "new_nar_what_happened", "new_nar_injury_illness", "new_nar_object_substance"]
# Three-digit NAICS groups with plain names.
INDUSTRY = {
    "622": "Hospitals", "623": "Nursing and care homes", "621": "Clinics and home health", "624": "Social assistance", "493": "Warehousing and storage", "492": "Couriers",
    "491": "Postal service", "484": "Trucking", "481": "Air transport", "485": "Transit and ground passenger", "488": "Transport support", "445": "Grocery stores", "444": "Building and garden stores",
    "455": "General merchandise stores", "452": "General merchandise stores", "441": "Vehicle dealers", "424": "Food and other wholesale", "423": "Equipment wholesale", "311": "Food manufacturing",
    "312": "Drinks manufacturing", "321": "Wood products", "326": "Plastics and rubber", "327": "Concrete, glass and stone", "331": "Primary metals", "332": "Metal products", "333": "Machinery manufacturing",
    "336": "Vehicle and aircraft manufacturing", "337": "Furniture manufacturing", "325": "Chemicals", "322": "Paper", "721": "Hotels", "722": "Restaurants and catering", "713": "Recreation", "922": "Police, fire and corrections",
    "921": "Government offices", "112": "Livestock", "111": "Crops", "238": "Specialty trades", "236": "Building construction", "237": "Civil construction", "561": "Business support services", "562": "Waste collection",
    "611": "Schools and colleges", "221": "Utilities", "811": "Repair services", "532": "Rental services",
}


def read_cases():
    """The file mixes encodings and has two broken rows, so it is read line by line."""
    csv.field_size_limit(10**9)
    path = ROOT / "data/cases/ITA_Case_Detail_Data_2024_through_04-30-2025.zip"
    with zipfile.ZipFile(path) as z, z.open(z.namelist()[0]) as raw:
        rows = csv.reader(line.replace("\x00", "") for line in io.TextIOWrapper(raw, "cp1252", errors="replace", newline=""))
        head = next(rows)
        at = [head.index(k) for k in KEEP]
        good = [[r[i] for i in at] for r in rows if len(r) == len(head)]
    return pd.DataFrame(good, columns=KEEP)


def minutes(s):
    parts = s.str.extract(r"^(\d{1,2}):(\d{2})").astype(float)
    return parts[0] * 60 + parts[1]


def main():
    severe = pd.read_csv(ROOT / "data/severe/January2015toNovember2025.csv", encoding="cp1252", encoding_errors="replace", low_memory=False,
                         usecols=["EventDate", "EventTitle", "Final Narrative"])
    severe["year"] = pd.to_datetime(severe.EventDate, errors="coerce").dt.year
    severe["cause"] = severe.EventTitle.map(cause_from_title)
    severe = severe.dropna(subset=["cause", "Final Narrative", "year"])
    past, later = severe[severe.year <= 2022], severe[severe.year >= 2024]
    model = train(past["Final Narrative"], past.cause)
    said = model.predict([clean(t) for t in later["Final Narrative"]])
    truth = later.cause.to_numpy()
    test = {"trained": len(past), "tested": len(later), "accuracy": float((said == truth).mean()),
            "by_cause": {c: {"recall": float((said[truth == c] == c).mean()), "precision": float((truth[said == c] == c).mean()), "n": int((truth == c).sum())} for c in CAUSES}}
    print(json.dumps(test, indent=1))

    d = read_cases()
    text = d[[c for c in KEEP if c.startswith("new_nar")]].agg(" ".join, axis=1)
    prob = np.concatenate([model.predict_proba([clean(t) for t in part]).astype(np.float32) for part in np.array_split(text, 40)])
    prob, mix = adapt(prob, np.full(len(CAUSES), 1 / len(CAUSES)))
    d["cause"], d["sure"] = model.classes_[prob.argmax(1)], prob.max(1)
    d.loc[(d.sure < 0.5) | (text.str.len() < 12), "cause"] = "unsorted"
    d.loc[text.str.contains(NEEDLES, case=False, regex=True) & d.cause.isin(["contact", "exposure", "unsorted"]), "cause"] = "needles"
    d["away"] = pd.to_numeric(d.dafw_num_away, errors="coerce").fillna(0).clip(0, 180)
    d["moved"] = pd.to_numeric(d.djtr_num_tr, errors="coerce").fillna(0).clip(0, 180)
    d["hours"] = pd.to_numeric(d.total_hours_worked, errors="coerce")
    begin, hit = minutes(d.time_started_work), minutes(d.time_of_incident)
    d["into"] = ((hit - begin) % 1440 // 60).where((d.time_unknown == "0") & begin.gt(0) & hit.gt(0))
    d["group"] = d.naics_code.str[:3]
    d["name"] = d.group.map(INDUSTRY)

    def profile(x):
        out = {"cases": len(x), "deaths": int((x.incident_outcome == "1").sum()), "away_cases": int((x.incident_outcome == "2").sum()), "days": int(x.away.sum() + x.moved.sum())}
        out["causes"] = {c: [int((x.cause == c).sum()), int(x.away[x.cause == c].sum())] for c in [*CAUSES, "needles", "unsorted"]}
        into = x.into[x.into < 12].value_counts()
        out["shift"] = [int(into.get(float(h), 0)) for h in range(12)]
        jobs = x[pd.to_numeric(x.soc_probability, errors="coerce") > 0.5].soc_description.value_counts().head(3)
        out["jobs"] = [[re.sub(r",? (All Other|Hand)$", "", k), int(v)] for k, v in jobs.items() if k not in ("Uncoded", "Insufficient info")]
        sites = x.groupby("establishment_id").agg(n=("cause", "size"), hours=("hours", "first"), serious=("incident_outcome", lambda s: int(s.isin(["1", "2", "3"]).sum())))
        # Below 20,000 hours one injury swings the rate wildly; above 6,000 hours per person the hours are a typing mistake.
        sites = sites[(sites.hours >= 20_000) & (sites.hours < 60_000_000)]
        rate, dart = sites.n * 200_000 / sites.hours, sites.serious * 200_000 / sites.hours
        ok = rate < 100
        out["sites"] = int(ok.sum())
        out["rate"] = [round(float(v), 2) for v in np.percentile(rate[ok], range(5, 100, 5))]
        out["dart"] = [round(float(v), 2) for v in np.percentile(dart[ok], range(5, 100, 5))]
        return out

    groups = {name: profile(x) for name, x in d.groupby("name") if len(x) >= 1500}
    out = {"total": profile(d), "industries": groups, "test": test, "sorted": float((d.cause != "unsorted").mean()), "sites": int(d.establishment_id.nunique())}
    (ROOT / "web").mkdir(exist_ok=True)
    (ROOT / "web/data.json").write_text(json.dumps(out, separators=(",", ":")))
    print(len(d), "cases,", len(groups), "industries, sorted", round(out["sorted"], 3), out["total"]["causes"], out["total"]["shift"])


if __name__ == "__main__":
    main()
