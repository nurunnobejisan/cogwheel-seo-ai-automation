# 14-Slide Template Placeholder Mapping

Use these standardized `{{PLACEHOLDER}}` tokens inside a **copy** of the Cogwheel Marketing Master Google Slides Template so the original deck remains untouched.

| Slide | Section | Key Placeholders | Automation Rule |
| :--- | :--- | :--- | :--- |
| **Slide 1** | Cover | `{{SITE_TYPE}}`, `{{HOTEL_NAME}}`, `{{WEBSITE_URL}}`, `{{BASELINE_DATE}}` | Site type from Client_Info |
| **Slide 2** | Baseline at a Glance | `{{ORG_REVENUE_12M}}`, `{{EST_TRAFFIC}}`, `{{TOTAL_KW}}`, `{{BRAND_KW}}`, `{{NON_BRAND_KW}}`, `{{TOP10_KW}}`, `{{INDEXED_PAGES}}`, `{{AI_VIS_PCT}}`, `{{STRONG_FACT}}`, `{{WEAK_FACT}}` | Must match Slides 3–10 |
| **Slide 3** | Organic Trend (24m) | `{{YOY_DIRECTION}}`, `{{TREND_SUMMARY}}`, `{{CHART_SOURCE}}` | `> +5%` up, `< -5%` down, else flat |
| **Slide 4** | Keyword Portfolio | `{{TOTAL_KW}}`, `{{BRAND_KW}}`, `{{NON_BRAND_KW}}`, `{{RANK_1_3}}`, `{{RANK_4_10}}`, `{{RANK_11_20}}`, `{{RANK_21_100}}` | Brand + Non-brand == Total |
| **Slide 5** | Valuable Keywords | Table populated from `Keyword_Data` | Non-brand, sorted by volume |
| **Slide 6** | Link Authority | `{{REF_DOMAINS}}`, `{{BACKLINKS}}`, `{{AUTH_SCORE}}`, `{{RELEVANT_PCT}}`, `{{NEUTRAL_PCT}}`, `{{SPAM_PCT}}` | AS ≤ 5 filtered |
| **Slide 7** | Comp Set Benchmark | Table populated from `Competitor_Data` | Bold highest per column |
| **Slide 8** | AI Visibility | `{{AI_VIS_PCT}}`, `{{TARGET_STATUS}}`, `{{SENTIMENT}}`, `{{BRAND_MENTIONS}}`, `{{PAGES_CITED}}` | `>=30%` green Meets, `<30%` orange Below |
| **Slide 9** | Prompts We Test | Table populated from `Prompt_Data` | >15 topic summary; ≤15 individual |
| **Slide 10** | Share of Voice & Sources | Table populated from `Share_of_Voice` | Optional slide (hide if no data) |
| **Slide 11** | Timeline | `{{TIMELINE_LABELS}}` | Based on package duration |
| **Appendix A1** | Definitions | Static | Unchanged |
| **Appendix A2** | Data Sources & Method | `{{DATA_SOURCES_TABLE}}` | From `PDF_Inventory` |
| **Appendix A3** | Brand.com vs Vanity | Table | Optional slide (hide if single site) |
