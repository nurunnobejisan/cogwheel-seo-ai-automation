# Frontend Design Engineering Rules (Score 98/100 Pipeline)

## 1. DESIGN SYSTEM GROUNDING (Awesome DESIGN.md)
- Always read `./DESIGN.md` before creating or modifying any UI component.
- Strictly enforce the exact hex colors, typography scale, spacing tokens, border radius, and shadow tokens defined in `./DESIGN.md`.

## 2. ANTI-SLOP GOVERNANCE (Impeccable & Taste-Skill)
- Never use generic purple-to-blue gradient text headlines.
- Never place emoji icon tiles above feature headings; use clean SVG icons instead.
- Audit and polish across COMPONENTS, TYPOGRAPHY, and BACKGROUND layers.
- Respect calibrated Taste parameters:
  - `BOLD` (Design Variance): Low–Medium (restrained, tool-focused)
  - `MOTION` (Motion Intensity): Subtle (120–180ms ease transitions, respect `prefers-reduced-motion`)
  - `DENSITY` (Visual Density): Compact–Balanced (data-first dashboard)

## 3. UX & ACCESSIBILITY AUDIT (Vercel Web Design Guidelines)
- Every interactive button or close icon must have a minimum hit target of 24x24px (44x44px on mobile touch targets).
- Never disable browser zoom (`user-scalable=no` or `maximum-scale=1` is strictly forbidden).
- Every async form submission or action button must display an explicit spinner loading state while pending.

## 4. CLOSED-LOOP BROWSER QA (Microsoft Playwright MCP)
- After building or updating any page, open the live URL in a real browser, click interactive buttons, take a screenshot, verify no button/CTA overflows its card or overlaps text, and fix all visual bugs before completing the task.
