# 72 Hours

After hail or flooding, a farmer insured under PMFBY (India's national crop insurance scheme) has 72 hours to report the loss, plot by plot. This page turns one spoken or typed note, in Hindi, Hinglish or English, into that report. Then it watches the insurer's deadlines too.

Try it: https://anishmanchanda.github.io/hack-72-hours/

## What it does

- Fills in only what the note says and shows the words behind each box. It is built to leave anything unclear as an empty dashed box.
- Takes the earliest time the words allow. "Last night" counts from 18:00 yesterday, so the clock never shows extra time.
- Writes what to read out on the official helpline, 14447. The farmer always makes the report.
- After that, tracks the full form, the assessor, the survey and the payment. When a date passes or someone says no, it writes the letter.
- Keeps a village list for a helper, with the least time first.
- Works with no signal after the first visit. Photos keep their time and, if allowed, their location.

## Run and test

`./run.sh` serves it on port 8080. `./test.sh` runs the tests (Node 20 or newer). Nothing to install.

## Results

The mark was set before building: at least 36 of 40 notes with every field right or left empty.

A different AI model wrote 118 notes with an answer key. It never saw the code. Each set was scored once before any fix it led to:

| First run | Fully right | Nothing filled in wrongly |
|---|---|---|
| Set 1 | 22 of 38 | 35 of 38 |
| Set 2 | 25 of 40 | 34 of 40 (missed the mark) |
| Set 3 | 31 of 40 | 38 of 40 (passed) |

`node tests/notes.js` gives today's scores, which are higher because the code was fixed using these notes. One "wrong" date there is a mistake in the answer key.

A second mark was that no box is ever filled with something the farmer didn't say. It was **not met**: 2 of 40 notes in the last blind set still had a crop on the wrong plot. That rule is stricter now, but it hasn't had a new blind test.

The first mark was meant for recorded voice notes. These are typed, so speech in a windy field is **not tested**. Every deadline matches 50 timelines worked out separately in Python.

## The rules it uses

[PMFBY Revised Operational Guidelines](https://pmfby.gov.in/pdf/Revised_Operational_Guidelines.pdf), section 21.5. Two things to know:

- Paragraph 21.5.7 gives 10 days for the survey. Table 11 in 21.5.9.1 gives 72 hours. The page shows both and calls it late only after the later one.
- On flooded paddy, the ministry's statements of [18 November 2025](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2191224) and [22 December 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2353221) don't agree. The page says so and suggests reporting anyway.

## Limits

No farmer has tried it yet. It can't prove a loss or predict a payment. State rules can differ. It is not a government app. Reading is by fixed word lists, so unusual spellings and dialects are left empty. Voice typing uses the browser's own service, which in Chrome sends the sound to Google.

## AI use

Claude (Anthropic) helped choose the idea, read the sources, and wrote the code, tests and this text. Another Claude model wrote the test notes. No AI runs inside the page. No earlier code was reused and there are no libraries.
