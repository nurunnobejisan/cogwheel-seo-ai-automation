# Cogwheel Marketing — SEO & AI Visibility Baseline Report Automation

A **100% free, semi-automated** workflow to transform uploaded client PDF reports (SEMrush, AI Visibility Suite, GA4, GSC, Brand Revenue) into a validated Google Sheets dataset and a client-ready **14-slide Cogwheel Marketing Baseline Google Slides deck + PDF**.

## Architecture

```text
Google Drive (PDF Upload Folder)
        │
        ▼
Google Apps Script (Extract via Gemini Free API / Drive OCR)
        │
        ▼
Google Sheets (14-Tab Master Hub & Validation Engine)
        │  ← 1-minute human review of flagged items only
        ▼
Google Slides (Populated Copy of Master Template) + Final PDF Export
```

## Repository Structure

```text
cogwheel-seo-ai-automation/
├── README.md
├── docs/
│   └── MASTER_PROMPT.md        # Universal Master Prompt for PDF extraction, validation & reporting
├── apps-script/
│   ├── appsscript.json         # Google Apps Script manifest
│   └── Code.gs                 # Sheet builder, PDF extractor, validation & Slides generator
└── templates/
    └── PLACEHOLDER_MAPPING.md  # Exact 14-slide placeholder & rule mapping
```

## 14-Tab Master Google Sheets Structure

| Tab | Purpose |
| :--- | :--- |
| `Dashboard` | Overall report status & links |
| `Client_Info` | Client/Hotel details & folder/template IDs |
| `PDF_Inventory` | Uploaded PDF tracking & extraction status |
| `Organic_Data` | 24-month traffic & YoY trend |
| `Keyword_Data` | Raw keyword extraction |
| `Keyword_Summary` | Brand/Non-brand & ranking bucket checks |
| `Backlink_Data` | Backlinks, Referring Domains, AS ≤ 5 filter |
| `Competitor_Data` | Client vs 3 competitors benchmark |
| `AI_Visibility` | Platform-level AI visibility & 30% target check |
| `Prompt_Data` | Tested guest-style prompts & topic grouping |
| `Share_of_Voice` | Comp set SoV & Top 10 cited domains |
| `Validation` | Automatic errors, warnings & conflicts |
| `Slide_Content` | Final slide-ready placeholder values |
| `Generation_Log` | Automation run history |

## Quick Setup (100% Free)

1. Create a new **Google Sheet** and go to **Extensions → Apps Script**.
2. Copy `apps-script/Code.gs` into the Apps Script editor and save.
3. Reload the Google Sheet. A new menu **`Cogwheel Automation`** will appear.
4. Click **`Cogwheel Automation → 1. Setup 14-Tab Workbook`**.
5. In `Client_Info`, enter:
   - `MASTER_TEMPLATE_ID` (`19IvnNeoqFvyUl_hTrhfDJ9mYlhG1td8cYtS7caHa8sU` or your placeholder-enabled copy)
   - `INPUT_PDF_FOLDER_ID` (your Google Drive folder containing client PDFs)
   - `OUTPUT_FOLDER_ID` (where finished Slides & PDFs are saved)
   - Client/Hotel metadata (Name, URL, Site Type, Baseline Date, Competitors 1–3)
6. Optional (for AI PDF extraction): Go to **Project Settings → Script Properties** and add `GEMINI_API_KEY` (from Google AI Studio free tier).
7. Run **`2. Inventory & Extract PDFs`** → review flagged items in `Validation` → Run **`3. Generate Baseline Report`**.

## Validation Statuses

- `VERIFIED` — Source data extracted and validated
- `REVIEW REQUIRED` — Extracted, needs human confirmation
- `MISSING` — Required information unavailable
- `CONFLICT` — Multiple sources contain conflicting values
- `NOT APPLICABLE` — Metric or slide does not apply
- `EXTRACTION FAILED` — Source data could not be reliably extracted

> **Safety Rule:** Missing values are never replaced with zero or guessed. Critical validation errors must be resolved before client delivery.
