# Near Miss

**Pick an industry and see how people really get hurt in it, how your workplace compares, and get a ready-made training course to stop it.**

![Safety-card pictures change from the wrong way to the right way, then a course is built and played](docs/tour.webp)

**[Open the live version](https://michaelhoang8.github.io/nearmiss/)**

US employers reported **751,769 injuries** for 2024. Each one is a row in a government file with a sentence or two about what happened, and almost nobody reads them. Near Miss read all of them, sorted them by cause, and drew the results like the safety card in an aeroplane seat. Tap a picture and it shows you the safer way.

## What the reports say

- **Strains from lifting and pushing** cause a third of injuries and **42% of the days** people miss.
- **Needles** are the biggest single cause in hospitals, at 31% of reports, yet cost almost no lost days.
- Injuries peak in the **third hour** of a shift.
- Falls from height are under 1% of reports. They are rare, not mild: this file is about how often, not how badly.

![Eight causes of injury in warehousing, each drawn the wrong way and the right way](docs/card.jpg)

## What you can do with it

| Tool | What it gives you |
| --- | --- |
| **Safety card** | Causes ranked for 36 industries, with the hour of the shift when injuries happen |
| **Your rate** | Total recordable and days-away rates (TRIR and DART) from your own numbers, placed among real sites in your industry |
| **Write it up** | An incident report that keeps asking why, ranks fixes from strongest to weakest, and tells you when an answer only blames a person |
| **Make the course** | A five-minute illustrated course with a quiz, built from the industry's own top four causes. Downloads as a **SCORM 1.2** package that a learning platform can assign, track and score |

![The course with its live record of what the learning platform receives](docs/course.jpg)

![A workplace's injury rate among 3,600 hospitals](docs/rate.jpg)

## How the reports were sorted

The 2024 reports are free text with no cause attached. A second government file does have causes: officials coded every *severe* injury since 2015.

1. A text model learned from **78,127 severe injuries** up to 2022.
2. It was tested on **17,599 later ones** it had never seen, and matched the official cause **88%** of the time.
3. It then sorted the 2024 reports. Severe injuries are mostly falls and amputations while everyday ones are mostly strains, so the model's expectations were re-weighted to match (an established correction for a shifted mix of classes).
4. Reports it was unsure about, 8%, were left unsorted. Needle injuries have no official code, so they are found by keyword.

## Run it

The site is plain HTML and JavaScript, with nothing to install:

```sh
python3 -m http.server -d web 8000
npm test                                  # rates, SCORM session, packaging, drawings
```

To rebuild the numbers (about 150 MB of downloads, two minutes):

```sh
pip install -r requirements.txt
sh scripts/fetch_data.sh && python scripts/build.py
```

The packager writes its own ZIP file and course manifest. The preview on the page and the downloaded course run the same code. A downloaded package was unpacked and played inside a mock learning platform, which recorded progress, answers, score, time and a pass. It has not been certified or tried in a commercial platform.

## Limits

- The 88% was measured on severe injuries. Everyday ones are written differently and there is no answer key for them, so treat counts by cause as good estimates.
- Only larger workplaces in certain industries must file these reports, and only sites with at least one injury appear. Rates here therefore run higher than for all workplaces.
- Lost days are capped at 180 per injury, as the reporting rules do.
- Advice is general, in line with OSHA and NIOSH guidance. Your site rules and local law come first.

## Sources and privacy

[OSHA Injury Tracking Application](https://www.osha.gov/Establishment-Specific-Injury-and-Illness-Data) 2024 case detail, through a [public copy](https://github.com/Jafetsalo/OSHAInjuryData2024), and [OSHA Severe Injury Reports](https://www.osha.gov/severeinjury), January 2015 to November 2025, through [another](https://github.com/elliotherrera/osha-severe-injury-reports). Both are US government data. Only totals are published here: no employer, place or description of any person's injury is stored.

Typeface: Atkinson Hyperlegible Next, SIL Open Font License. Drawings are original. Code is [MIT licensed](LICENSE).
