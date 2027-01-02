# ATS_RULES.md

## Why ATS Optimization Matters

Applicant Tracking Systems parse CVs as raw text. Any visual complexity can cause data loss.

---

## Forbidden Elements

- Tables
- Columns
- Icons, except the small vector ones next to direct contacts (they add no text); links never carry one
- Images
- Fonts that are not embedded with a Unicode mapping
- Background colors

---

## Required Formatting

- Clear section headers
- Consistent date formats
- Simple bullet points
- Left-aligned text
- One embedded font: Liberation Sans Regular and Bold, served from
  `public/fonts/`. It covers Latin (including Extended and Romanian), Cyrillic
  and Greek. CJK characters are not covered: they look blank in the PDF, and
  text extraction returns unrelated characters in their place.

---

# The lint engine (`lib/ats-rules.ts`)

Everything above is authoring guidance for `components/pdf/cv-document.tsx`.
This section documents the engine that *checks* an uploaded PDF, used by
`/ats-score` via `POST /api/ai/analyze-ats`.

## The 16 checks

Weight `0` means informational: the check is reported but never lowers the
score, because its own message tells the user the item is optional.

| ID | Check | W | Notes |
|----|-------|---|-------|
| D01 | Email address | 1 | Placeholder domains (`example.*`) warn instead of passing |
| D02 | Phone number | 1 | Passes only with an international prefix. Year ranges and VAT numbers are excluded |
| D03 | LinkedIn URL | 1 | Full URL or abbreviated `/in/username` |
| D04 | GitHub URL | 0 | Optional — informational only |
| D05 | Personal website | 0 | Optional. A bare domain passes; email domains are not counted |
| D08 | Location / timezone | 1 | Passes on city+country (when the country or the city is in a known list), city+US state, or an uppercase timezone. `Remote`/`Hybrid` alone is a warning |
| B01 | Action verbs | 1 | ≥70% of bullets starting with an action verb passes, ≥40% warns |
| B02 | Bullet length | 1 | Flags bullets under 10 or over 40 words |
| B03 | Measurable metrics | 1 | ≥50% of bullets with a quantity passes, ≥25% warns |
| S01 | Standard sections | 1 | ≥4 canonical section groups passes. Aliases of one group count once |
| S02 | Dates & timeline | 1 | ≥2 date references |
| S03 | Employment gaps | 1 | Parses date ranges, merges overlaps, flags gaps > 6 months |
| S04 | Roles without end date | 1 | Flags a range whose end is missing (a dangling dash) |
| A01 | Special characters | 1 | Emoji, private-use icon glyphs, box drawing, `U+FFFD`. Non-Latin scripts are fine |
| A02 | Skills parsability | 1 | A dedicated skills section in a separable format |
| A03 | File name | 1 | Flags generic names, draft markers (`final`, `v3`, `copy`, `(1)`), and spaces or special characters (`# % & { }`) some ATS struggle with |

### Bullet extraction

`B01`–`B03` all measure the same list, produced by `extractBullets`:

1. If the text has explicit bullet glyphs, **only** those lines are used. The
   space after the glyph is optional — PDF extraction often glues it to the
   first word.
2. Otherwise it falls back to prose lines of 8+ words, excluding headings,
   contact lines and bare date ranges.

Never widen this to "any short line": the contact and date lines end up in the
denominator and every bullet check reports nonsense.

### Italian

English and Italian vocabularies are merged; there is no language detection.

- **Action verbs:** past participles (every gender and number) and first-person
  present, with or without a leading `ho`. Forms that are also nouns
  (`sviluppo`, `supporto`, `progetto`...) are weak when followed by
  `di`/`del`/`dell'`/`d'`..., also after a coordinated noun (`Sviluppo e
  manutenzione di`) or by a singular modifier (`Supporto tecnico`,
  `Controllo qualità`). One of `anche`, `inoltre`, `poi`, `successivamente` may
  follow `ho`. Forms spelled like an English verb or word (`create`,
  `integrate`, `porto`...) are not counted.
- **Metrics:** Italian units (`utenti`, `anni`...; `ore` only before words such
  as `di` or `settimanali`, because of the English "iron ore"), `team|gruppo|squadra di N`,
  amounts followed by `€`/`euro`/`EUR`, `per cento`, `mila`/`milioni`/`miliardi`, `N volte`, `raddoppiato` and similar.
- **Dates:** full and abbreviated months, `a`/`ad`/`al` as range separators,
  `presente`/`attuale`/`attualmente`/`oggi`/`in corso` as open ends. An
  `a`/`ad`/`al` range needs `dal`/`da`, a month on both sides or an Italian open
  end, all on one line.
- **Sections and skills:** the headings written by `cv-document.tsx` in `it`.
  `Interessi`, like `Interests`, ends the skills section but is not scored.

The Italian vocabulary is meant to leave English results unchanged;
`lib/ats-rules.english.test.ts` holds sample CVs to their earlier results. Two
deliberate exceptions: an `Interests` heading now ends the skills section, and
an amount followed by `€` counts as a metric.

## Scoring

```
lintScore = round(100 * Σ(weight × statusScore) / Σ(weight))
statusScore: passed = 1, warning = 0.5, failed = 0
```

Warnings are half credit because they mark something to improve, not a broken
document. Weight-0 checks are excluded from both sums.

The lint score is deliberately **not** merged with the AI score: the two answer
different questions and are shown side by side. The one input the rules read
from outside the document is today's date, used to close a range marked
`Present`.

## API contract

`POST /api/ai/analyze-ats` (multipart: `pdf`, optional `jobDescription`, optional `mode`)

- 5 MB max, PDF only; 10 requests / 10 minutes per client (`lib/rate-limit.ts`,
  per-process — move to a shared store if the deployment ever scales out).
  Rule-based and full requests share this quota, checked before the body is read.
- `mode` accepts only `rules`. Any other value, a file or a repeated field is a
  400 with no provider call and no counter, so a mistyped value never sends data to the AI.
- With `mode=rules` the PDF is uploaded and parsed as usual, but nothing is sent
  to the AI provider, even if `jobDescription` is posted. The response is only
  `{ aiRequested: false, deterministicChecks, lintScore }`; responses without
  `mode` carry no `aiRequested` field.
- Counters: `ats_lint_checks` counts every parsed request, `ats_tests` only
  completed full analyses, `jd_analyze` only successful keyword scans.
- Deterministic checks run on the **full** extracted text; only the LLM prompt
  is truncated (15k chars for the CV, 8k for the job description).
- The AI layer is best effort. On failure the route still returns
  `deterministicChecks` + `lintScore` with `aiUnavailable: true`, and the UI
  drops the AI sections instead of erroring. Validation lives in
  `lib/ats-ai-response.ts`.
- The AI evaluation lets the model reason within an 8000-token budget. If the
  answer is unusable or the call fails, one more attempt runs with reasoning off.
- With a job description, the deterministic keyword scan runs first and is
  injected into the prompt as ground truth, so the two keyword numbers on
  screen cannot disagree. `gapReport.keywordScore` is `null` when the posting
  lists no must-have skills.

## Testing

- `lib/ats-rules.test.ts` — per-rule unit tests, including regressions for
  every false positive fixed so far.
- `lib/ats-rules.pdf-export.test.ts` — runs against
  `lib/__fixtures__/craftcv-export.txt`, the verbatim `pdf-parse` output of a
  PDF rendered by `cv-document.tsx`. Hand-written strings do not reproduce how
  extraction splits lines, so a rule change is not verified until this suite
  passes. Refresh the fixture by re-rendering and pasting the output unchanged.
- `lib/ats-rules.italian.test.ts` — Italian rules, IT/EN parity on two rendered
  CVs (`lib/__fixtures__/cv-parity.ts`) and the verbatim Italian export
  `lib/__fixtures__/craftcv-export-it.txt`, refreshed the same way.
