The dashboard looks solid. Now I want to add context that turns raw data into a
story. Add a "Historical Context" feature.
## Requirements — clarify these with me before building:
1. First, show me your proposed design approach for this feature. Describe the
 UX and which components you'll create or modify.
2. Then implement after I confirm.
## Feature: Timeline & Recession Deep-Dive
### Timeline Overlay (on all charts)
- Add toggleable vertical marker lines for major economic events:
 - 1971: Nixon ends gold standard
 - 1979-80: Volcker shock (Fed rate to 20%)
 - 1987: Black Monday crash
 - 2000: Dot-com bubble burst
 - 2001-09-11: September 11 attacks
 - 2008-09-15: Lehman Brothers collapse
 - 2020-03-11: WHO declares COVID pandemic
 - 2022-03: Fed begins post-COVID rate hikes
- Each marker should show a tooltip with: event name, date, and a one-sentence
 description of the economic impact
- Add a toggle switch in the top-right: "Show Historical Events" (on/off)
### Recession Comparison Panel
- Add a new section (or modal) called "Recession Comparison"
- Show a table comparing all recessions since 1970:
 - Duration (months)
 - Peak unemployment rate during the recession
 - GDP decline (peak to trough, %)
 - How long recovery took (months to return to pre-recession GDP)
 - Fed Funds Rate at start vs end of recession
- Below the table, show a "Recession Overlay Chart":
 - Normalize each recession to Month 0 = start of recession
 - Plot GDP indexed to 100 at Month 0 for each recession as separate colored lines
 - This shows which recessions were deeper and which recovered faster
### Design
- Keep the professional dark theme
- Timeline markers should be subtle dashed vertical lines, not overwhelming
- Recession comparison should use distinct colors per recession period
- Make sure this doesn't clutter the existing clean dashboard
## After building:
- Ask me if I want unit tests for the recession calculation logic