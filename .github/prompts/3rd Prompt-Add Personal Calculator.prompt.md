This is great for macro trends. Now make it personal. Add a "Personal Impact"
page that lets the user see how the economy has affected their life specifically.
## New Page: Personal Impact Calculator
### Input Section (top of page)
A clean form where the user enters:
- **Year they started working** (dropdown, 1970-2024)
- **Starting salary** (number input, in dollars)
- **Current salary** (number input)
- **Home purchase year** (optional — dropdown or "I don't own a home")
- **Home purchase price** (optional — number input)
### Output Section 1: "Your Purchasing Power Story"
- Using CPI data, calculate what their starting salary is worth in today's
 dollars and vice versa
- Show a line chart: "Value of your starting salary over time (inflation-adjusted)"
 — a declining line showing purchasing power erosion
- Show a stat card: "Your $X in [start year] has the purchasing power of $Y today.
 You needed a Z% raise just to break even with inflation."
- Compare their actual salary growth to inflation: "Your salary grew X% while
 inflation grew Y%. You're [ahead/behind] by Z%."
### Output Section 2: "Your Housing Story" (if home data entered)
- Show what their home would cost today based on median price growth
- Show what their mortgage rate would have been in their purchase year vs today
 (use FEDFUNDS as a proxy, add typical 2.5% spread for 30-year mortgage)
- Calculate monthly payment difference: "Your $X home at Y% rate = $Z/month.
 Today, the same home at A% rate = $B/month."
- Show a chart of their home's estimated value trajectory from purchase year to now,
 using the national median price growth rate as a proxy
### Output Section 3: "What Changed During Your Career"
- A "then vs now" comparison card grid for their start year vs today:
 - GDP: $X → $Y
 - Unemployment: X% → Y%
 - Inflation rate: X% → Y%
 - Median home price: $X → $Y
 - National debt: $X → $Y
 - Fed rate: X% → Y%
- Each card shows the percentage change and an arrow
### Design
- Keep the dark professional theme
- The input form should be clean and inviting — not a wall of fields
- Use large, bold numbers for the key "wow" statistics
- The charts should feel personal — label axes with "your" language
 ("Your first year", "Years into career", etc.)
- Store the inputs in localStorage so they persist across refreshes
### Technical
- All calculations happen client-side from the CSV data already loaded
- Interpolate between data points when exact dates don't match
12
 (e.g., quarterly GDP data for a specific year)
- Format all currency with proper commas and $ signs
- Handle edge cases: what if someone started working before the data begins?
 Show a message saying data isn't available before [year]
## Approach
- Walk me through your calculation logic before implementing
- Build it, then ask if I want tests for the financial calculations