I want to build a US Economy Dashboard — a React app that visualizes real economic
data from the Federal Reserve (FRED). I haven't written code in a while, so handle
the full setup.
## Step 1: Project Setup
- Create a React app with Vite + TypeScript
- Install: recharts (charts), @mui/material @emotion/react @emotion/styled (UI),
 date-fns (date formatting), papaparse (CSV parsing), @types/papaparse
- Project structure: src/components/, src/hooks/, src/types/, src/data/, src/utils/
## Step 2: Download the Data
Download these 6 CSV files from FRED into a src/data/ folder. Each URL returns a
clean 2-column CSV (observation_date + value). Use curl or fetch during the build
setup — these are public, no auth required:
1. GDP: https://fred.stlouisfed.org/graph/fredgraph.csv?id=GDP
2. Unemployment: https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE
3. CPI (inflation): https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL
4. Median Home Price: https://fred.stlouisfed.org/graph/fredgraph.csv?id=MSPUS
5. Federal Funds Rate: https://fred.stlouisfed.org/graph/fredgraph.csv?id=FEDFUNDS
6. National Debt: https://fred.stlouisfed.org/graph/fredgraph.csv?id=GFDEBTN
If any download fails, create the CSV file with realistic data based on published
figures so the app still works.
## Step 3: Data Processing Layer
- Create a utility that loads and parses all 6 CSV files using PapaParse
- Normalize date formats to consistent JS Date objects
- Create TypeScript types for each dataset (date, value, series name)
- Calculate derived metrics:
 - Year-over-year inflation rate from CPI (percentage change)
 - GDP growth rate (quarter-over-quarter annualized)
 - Debt-to-GDP ratio (merge the two series by nearest quarter)
 - Real vs nominal home prices (adjust home prices by CPI)
## Step 4: Dashboard Home Page
Build a summary dashboard with:
1. **KPI Cards Row** (top of page): 4-6 cards showing the latest value for each
 indicator with a small sparkline and a colored arrow showing the trend direction
 (green up = good for GDP/employment, red up = concerning for debt/inflation).
 Format numbers properly ($31.1T for GDP, 3.8% for unemployment, etc.)
2. **GDP & Growth Chart**: An area chart of GDP over time. Use a gradient fill
 (blue to transparent). Overlay gray vertical bands for official NBER recession
 periods (hard-code the major ones: 1973-75, 1980, 1981-82, 1990-91, 2001,
 2007-09, 2020). Label each recession band.
3. **Inflation & Interest Rates Chart**: A dual-axis line chart with:
 - Left axis: Year-over-year CPI inflation rate (red line)
 - Right axis: Federal Funds Rate (blue line)
 - This shows how the Fed raises rates to combat inflation — a powerful visual
4. **Housing Market Chart**: A line chart of median home prices with annotations
 at key moments (2006 peak, 2012 trough, 2020 surge). Include a secondary
 line showing CPI-adjusted "real" home prices for comparison.
5. **National Debt Chart**: An area chart of total national debt. Add a secondary
 line showing debt-as-percentage-of-GDP. Mark key inflection points
 (2008 financial crisis spending, 2020 COVID stimulus).
## Step 5: Exploration Page
A second page ("Explore") with:
- A dropdown to select any two indicators
- A dual-axis chart overlaying them on the same timeline
- A correlation coefficient displayed between the two series
- Date range selector (slider or date pickers) to zoom into specific periods
- Predefined "interesting comparisons" buttons:
 - "Inflation vs Fed Rate" — see the Fed's response pattern
 - "Housing vs Interest Rates" — why were homes cheaper when rates were high?
 - "Debt vs GDP" — is the debt growing faster than the economy?
## Step 6: Navigation & Layout
- Clean top nav bar with two links: "Dashboard" and "Explore"
- Use React Router for navigation
- App title: "US Economy Dashboard" with a subtle chart icon
- Footer with data attribution: "Data: Federal Reserve Economic Data (FRED),
 Federal Reserve Bank of St. Louis"
## Design
- Professional, clean aesthetic — think Bloomberg Terminal meets modern SaaS
- Dark theme with a near-black background (#0a0a0f), card backgrounds (#13131a)
- Accent colors: blue (#3b82f6) for primary, green (#10b981) for positive trends,
 red (#ef4444) for negative trends, amber (#f59e0b) for neutral/warnings
- Cards with subtle borders, no heavy shadows
- Charts should have clean grid lines, readable axis labels, and smooth tooltips
- Fully responsive — works on laptop screens and wide monitors
- Use consistent number formatting: currency with $ and abbreviated suffixes
 (K, M, B, T), percentages to 1 decimal
## Technical Requirements
- All data processing should happen client-side (load CSVs at app startup)
- Show a loading skeleton while CSVs are being parsed
- TypeScript strict mode — proper types everywhere, no `any`
- Memoize expensive calculations (derived metrics, correlations)
- Handle missing data points gracefully (FRED sometimes has gaps)
Build the complete project. Walk me through any decisions you make along the way.
When done, tell me how to start it.