# SEO & AI Visibility Baseline Report Automation

A semi-automated workflow for turning client source files (SEMrush, AI Visibility Suite, GA4, GSC, Brand Revenue) into a validated 14-tab Google Sheets dataset and a populated **copy** of a 14-slide Baseline Google Slides template + PDF export.

> **Important:** Missing or uncertain values are never invented or converted to zero. This workflow separates **extraction**, **validation**, **analyst review**, and **report generation**.

## Architecture

```text
Google Drive (PDF Upload Folder)
        │
        ▼
Google Apps Script (Gemini API extraction via x-goog-api-key header)
        │
        ▼
Google Sheets (14-Tab Master Hub & Validation Engine)
        │  ← Analyst review of flagged items
        ▼
Fresh Validation Gate → Copy of Master Google Slides Template → PDF Export

Optional Vercel Dashboard (public/index.html + /api/crawl + /api/validate)
```

## Repository Structure

```text
seo-ai-visibility-automation/
├── api/
│   ├── crawl.js                 # SSRF-protected SEO & AI-readiness URL crawler
│   └── validate.js              # Strict metric validation endpoint
├── apps-script/
│   ├── appsscript.json          # Google Apps Script manifest
│   └── Code.gs                  # 14-tab Sheet builder, Gemini extractor, validator & Slides generator
├── docs/
│   └── MASTER_PROMPT.md         # Universal Master Prompt reference
├── public/
│   └── index.html               # Static web dashboard (Vercel-ready)
├── templates/
│   └── PLACEHOLDER_MAPPING.md   # 14-slide placeholder & rule mapping
├── tests/
│   └── api.test.js              # Node unit tests (SSRF guard + validation engine)
├── CLAUDE.md                    # Frontend design engineering rules
├── DESIGN.md                    # Design system tokens
├── package.json
└── vercel.json
```

## Implemented Apps Script Menu (`Report Automation`)

1. **Setup 14-Tab Workbook** — creates missing tabs and starter `Client_Info` keys without overwriting existing user data.
2. **Inventory PDFs from Drive** — lists PDFs in `INPUT_PDF_FOLDER_ID` and skips duplicate `File ID`s.
3. **Extract PDFs with Gemini** — sends pending PDFs with `x-goog-api-key` header (never in the URL) to `gemini-2.0-flash`, preserving `null` for missing values and marking extracted rows `REVIEW REQUIRED`.
4. **Run Strict Validation Checks** — checks required `Client_Info`, `Brand + Non-brand == Total`, rank-bucket reconciliation, and AI `30%` interim target.
5. **Sync Slide_Content Placeholders** — syncs `Client_Info` and `Keyword_Summary` tokens to `Slide_Content`.
6. **Generate Baseline Report (Slides + PDF)** — runs a **fresh** validation check first, blocks final output on `CRITICAL` issues (allows an explicit `[DRAFT]` copy only after user confirmation), verifies `slides.length === 14` before hiding optional slides (`Slide 10` / `Appendix A3`), removes `[TEAM: ...]` instruction boxes when enabled, and exports PDF.

## Local Tests

```bash
npm test
```

Runs `node --test tests/*.test.js` covering:
- SSRF / private IP / loopback / metadata / non-HTTP scheme blocking in `api/crawl.js`
- Keyword total & rank-bucket reconciliation, AI 30% target, YoY ±5% trend, competitor completeness, and missing-value handling in `api/validate.js`

## Security Notes

- **`/api/crawl`**: blocks loopback, RFC1918 private, link-local (`169.254.0.0/16`), CGNAT, multicast, and IPv6 local addresses both initially and **after every redirect** (`redirect: 'manual'`, max 5 redirects). Enforces `text/html` / `application/xhtml+xml`, 2 MB body cap, and 9 s timeout.
- **CORS**: restricted to same-origin / `localhost` by default. Set `ALLOWED_ORIGIN` in Vercel Environment Variables for cross-origin production access.
- **Secrets**: `GEMINI_API_KEY` is stored in Apps Script **Script Properties** and sent via the `x-goog-api-key` HTTP header.

## Cost & Quota Notes

This project uses free-tier-eligible services, **not unlimited free infrastructure**:
- **Google Drive / Sheets / Slides / Apps Script**: subject to Google account storage and Apps Script execution/daily quotas.
- **Gemini API**: requires a Google AI Studio API key; free-tier rate limits and model availability can change, and higher volume may require paid billing.
- **Vercel**: Hobby plan limits apply for static hosting and serverless function invocations.

## Known Limitations

- `apps-script/Code.gs` has **not** been executed live against Google Drive, Sheets, Slides, or Gemini in this repository's CI environment.
- PDF table extraction via LLM is probabilistic; always review rows marked `REVIEW REQUIRED` before generating final client reports. Prefer CSV/XLSX exports when available.
- Optional slide hiding relies on the template having exactly 14 slides in the documented order.
