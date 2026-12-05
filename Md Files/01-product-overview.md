# DELTA Business Performance Dashboard
## Product Overview

**Project:** DELTA Business Performance Dashboard  
**Product type:** Private, web-based business analytics dashboard  
**Primary data source:** Google Sheets — DELTA MASTER DATABASE  
**Primary users:** Business owner and authorized administrator

---

## 1. Product Summary

The DELTA Business Performance Dashboard is a centralized web application that helps the business owner monitor business performance from one place. It reads data from the existing **DELTA MASTER DATABASE** Google Sheets workbook and presents that information through KPI cards, charts, filters, tables and downloadable reports.

Google Sheets remains the **main database and single source of truth**. The website is a read-only analytics and reporting layer: users must not need to enter or maintain business records manually on the website, and the dashboard must not overwrite the original spreadsheet data.

The interface will provide both **Dark Mode and Light Mode**, with a clear theme switch available throughout the application.

## 2. Product Goals

- Bring advertising, acquisition, deposit and operating-expense data into one dashboard.
- Make daily, weekly and monthly performance easy to understand.
- Compare performance across Meta Ads, Google Ads, Telegram Ads and Other.
- Separate advertising expenditure from operating/business expenses.
- Calculate acquisition costs and business-level efficiency consistently.
- Keep dashboard data aligned with the Google Sheets master workbook.
- Protect sensitive business information behind secure administrator authentication.
- Make reports easy to filter, review and export.

## 3. Data Source

The existing Google Sheets workbook contains six tabs:

| Sheet | Role in the dashboard |
|---|---|
| Daily Summary | Consolidated daily business performance |
| Ad Account Spend | Daily advertising expenditure by platform |
| Settings | Master lists for platforms and expense categories |
| Monthly Summary | Monthly business performance and KPIs |
| Platform Performance | Platform-wise leads, registrations, depositors and deposits |
| Business Expenses | Fixed and variable business expenses |

The exact column names, data types and formula dependencies must be mapped during integration. Existing spreadsheet formulas must be preserved.

## 4. Main Product Areas

1. **Overview** — high-level business KPIs and key performance trends.
2. **Daily Performance** — date-wise business performance with sorting and pagination.
3. **Platform Performance** — comparison of advertising platforms and their acquisition outcomes.
4. **Monthly Reports** — monthly KPIs and month-to-month comparison.
5. **Business Expenses** — fixed, variable and category-wise operating expenses.
6. **Reports & Export** — downloadable filtered reports.
7. **Settings** — dashboard preferences and relevant integration/status information.

## 5. Core Business Metrics

The dashboard must support the following primary KPIs:

- Total Leads
- Total Registrations
- Verified Depositors
- Total Deposit Amount
- Total Ad Spend
- Total Business Expenses
- Total Business Cost
- Deposit ROAS
- All-in Cost Per Lead
- All-in Cost Per Registration
- All-in Cost Per Depositor
- Deposit to Total Cost Multiple

All monetary values must use Indian Rupees (₹).

### Business calculation rules

- **Total Business Cost = Total Ad Spend + Total Business Expenses**
- **Deposit ROAS = Total Deposit Amount ÷ Total Ad Spend**
- Deposit ROAS must use advertising expenditure only.
- All-in acquisition cost metrics must use Total Business Cost.
- Advertising expenditure and operating/business expenses must remain separate in the interface and reports.
- Division-by-zero and missing-data cases must be handled safely (for example, show “—” rather than Infinity or NaN).

Where the spreadsheet already provides a metric, the integration must confirm its definition and compare it against the dashboard calculation before deciding which value is authoritative.

## 6. Date Filtering

The dashboard must provide these date presets:

- Today
- Yesterday
- Last 7 Days
- Last 30 Days
- This Week
- Last Week
- This Month
- Last Month
- Custom Date Range

The selected date range must consistently update all applicable KPI cards, charts, platform comparisons and tables. The selected range should be visible so users understand the period being analyzed.

## 7. Synchronization and Data Freshness

- Automatically synchronize from Google Sheets on a scheduled basis; the required default is once daily.
- Provide a manual **Refresh** action.
- Display the last successful sync date and time.
- Display synchronization status and a useful error state if the source is unavailable.
- Update existing records rather than creating duplicates.
- Make new spreadsheet entries visible after the next successful synchronization.
- A more frequent schedule may be considered if technically and economically practical.

The dashboard must clearly communicate when displayed data was last updated.

## 8. Access and Privacy

This is a private business dashboard, not a public reporting website.

- Require administrator login.
- Protect all dashboard routes and report endpoints.
- Do not expose business data or Google credentials in frontend code.
- Use secure server-side Google Sheets integration.
- Grant the integration identity access only to the required spreadsheet.
- Do not request the spreadsheet owner's personal Google password.

## 9. Responsive Experience and Themes

The dashboard must work on desktop, tablet and mobile. Desktop is the primary analytics workspace, so dense tables and charts should make good use of available width while remaining usable on smaller screens.

### Theme requirements

- Provide a visible Dark/Light theme switch.
- Support a system-preference option if practical, while allowing the user to explicitly choose Light or Dark.
- Persist the user's selected theme between visits.
- Apply the selected theme consistently to navigation, cards, charts, tables, forms, dialogs, tooltips and empty/error states.
- Maintain readable contrast in both themes.
- Avoid changing data meaning or status colors when switching themes.

## 10. Product Success Criteria

The product is successful when the owner can securely sign in, understand the selected period's business performance at a glance, investigate platform and expense details, verify that figures match Google Sheets, refresh or view sync status, and export useful reports without entering data manually into the website.

## 11. Out of Scope / Constraints

- The website is not a replacement for Google Sheets as the master database.
- Manual business-data entry or editing in the website is not required.
- The website must not modify existing spreadsheet records or formulas.
- Public access to dashboard data is not permitted.
- Any additional write-back, forecasting or advanced permission system would require separate approval.
