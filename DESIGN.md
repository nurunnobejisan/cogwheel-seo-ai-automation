# DESIGN.md — SEO & AI Visibility Baseline Automation

A crisp, high-contrast engineering dashboard inspired by Linear's dark precision UI.

## Color Tokens
- `--bg-canvas`: `#09090B` (primary page background)
- `--bg-surface`: `#111114` (card surface)
- `--bg-input`: `#18181B` (input / terminal / code block surface)
- `--border-subtle`: `#27272A` (default hairline border)
- `--border-strong`: `#3F3F46` (hover / active border)
- `--text-primary`: `#F4F4F5` (headings, primary values)
- `--text-secondary`: `#A1A1AA` (labels, helper text)
- `--text-muted`: `#71717A` (footnotes, metadata)
- `--accent-primary`: `#E4E4E7` (primary CTA background)
- `--accent-primary-ink`: `#09090B` (primary CTA text)
- `--status-ok`: `#22C55E` (`VERIFIED` / `Meets >= 30%`)
- `--status-warn`: `#F59E0B` (`REVIEW REQUIRED` / `Below 30%`)
- `--status-err`: `#EF4444` (`CONFLICT` / `MISSING` / `CRITICAL`)

## Typography
- Sans: `-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif`
- Mono: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- Page Title: `24px`, weight `600`, tracking `-0.025em`
- Section Title: `14px`, weight `600`, tracking `-0.01em`
- Body / Inputs: `14px`, line-height `1.5`
- Labels / Badges: `12px`, weight `500`

## Spacing & Shape
- Container max-width: `1120px`, horizontal padding `24px`
- Card padding: `20px`
- Grid gap: `16px`
- Border radius: `10px` (cards), `6px` (inputs & buttons), `999px` (status pills)
- Min interactive height: `36px` desktop, `44px` mobile (`@media (max-width: 640px)`)

## Shadows
- Cards use hairline borders only (`1px solid #27272A`), zero heavy drop shadows.
- Focus ring: `0 0 0 2px #09090B, 0 0 0 4px #A1A1AA`
