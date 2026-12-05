# DELTA Business Performance Dashboard
## Technical Overview

This document describes the required technical architecture and implementation constraints. The exact source-sheet column mapping and hosting details must be confirmed during project setup.

---

## 1. Technical Objectives

- Build a responsive web dashboard.
- Use the existing Google Sheets workbook as the master data source.
- Fetch and process data securely on the server.
- Keep Google API credentials and private business data out of frontend bundles.
- Provide administrator authentication and protected APIs.
- Support scheduled and manual synchronization.
- Support filtering, analytics, exports and persistent Light/Dark themes.
- Preserve existing spreadsheet formulas and records.

## 2. Recommended Technology Stack

The original requirement allows the developer to recommend the stack. A suitable implementation is:

| Layer | Recommended technology | Responsibility |
|---|---|---|
| Frontend | React + Vite + TypeScript | Dashboard application |
| Styling | Tailwind CSS | Responsive styling and theme tokens |
| UI components | shadcn/ui | Accessible reusable interface components |
| Charts | Recharts | KPI trends and business visualizations |
| Tables | TanStack Table | Sorting, pagination and table behavior |
| Backend | Node.js + Express + TypeScript | Secure API and Google Sheets integration |
| Authentication | Secure server-side session or trusted auth provider | Admin login and route/API protection |
| Data source | Google Sheets API | Read the six existing workbook tabs |
| Validation | Zod or equivalent | Validate source rows and API inputs |
| Hosting | Client-owned compatible hosting | Frontend, backend and scheduled job |

**Important:** Google Sheets remains the database and single source of truth. Any server-side cache or temporary normalized data store is an implementation aid only; it must not become a competing master database or require manual data entry.

The final hosting and authentication choice should be confirmed before implementation.

## 3. High-Level Architecture

```text
Administrator
     |
     v
React + Vite Dashboard
     |
     | HTTPS requests (authenticated)
     v
Backend API (Node.js + Express)
     |
     +---- Authentication / Session Validation
     |
     +---- Date Filtering / KPI Calculations
     |
     +---- Validation / Normalization / Cache
     |
     v
Google Sheets API
     |
     v
DELTA MASTER DATABASE
     |
     +-- Daily Summary
     +-- Ad Account Spend
     +-- Settings
     +-- Monthly Summary
     +-- Platform Performance
     +-- Business Expenses
```

The browser must communicate with the backend API. It must never call Google Sheets using a private service-account key or other secret embedded in frontend code.

## 4. Google Sheets Integration

### Source workbook
**DELTA MASTER DATABASE**

### Tabs to connect
1. Daily Summary
2. Ad Account Spend
3. Settings
4. Monthly Summary
5. Platform Performance
6. Business Expenses

### Integration requirements
- Use Google Sheets API or an equivalent secure server-side integration.
- Authenticate using a dedicated service account or another least-privilege method.
- Share only the required workbook with the integration identity.
- Read only the ranges required by the dashboard.
- Preserve existing formulas and source values.
- Do not write back to the original workbook.
- Map each sheet's headers and columns explicitly.
- Handle blank cells, invalid dates, numeric strings and missing values safely.
- Validate records before using them in calculations.
- Record sync success/failure and last successful sync time.

### Column mapping discovery
Before implementation, inspect the actual workbook and document:
- Exact tab names.
- Header names and column positions.
- Date formats and timezone assumptions.
- Numeric/currency formats.
- Formula-driven columns.
- Unique row identifiers or a reliable composite key.
- Relationships between daily, platform, ad spend and expense records.

Do not assume column names or formulas that have not been verified against the workbook.

## 5. Synchronization Design

Required behavior:
- Scheduled synchronization, with once daily as the initial default.
- Manual refresh from the dashboard.
- Last successful sync timestamp.
- Current sync status.
- Error handling when Google Sheets is unavailable.
- Duplicate prevention.
- Update existing records rather than duplicating them.

Recommended flow:
1. Start a sync job.
2. Read the required tabs from Google Sheets.
3. Validate and normalize the rows.
4. Identify records using a verified unique key or composite key.
5. Update the server-side cache/working dataset idempotently.
6. Recompute or refresh derived analytics.
7. Record the sync result and timestamp.
8. Make the latest successful dataset available through authenticated APIs.

If synchronization fails, retain the last successful dataset when available and clearly mark it as stale. Never label stale data as freshly synchronized.

A more frequent schedule may be introduced after considering Google API quotas, hosting limits and business needs.

## 6. API Design

Suggested authenticated endpoints (names may be adjusted during implementation):

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Admin login |
| POST | `/api/auth/logout` | End admin session |
| GET | `/api/auth/session` | Check current session |
| GET | `/api/dashboard/overview` | Overview KPIs and trends |
| GET | `/api/performance/daily` | Daily performance rows |
| GET | `/api/performance/platforms` | Platform-wise metrics |
| GET | `/api/performance/monthly` | Monthly report data |
| GET | `/api/expenses` | Expense analytics and rows |
| GET | `/api/reports/export` | Export authorized filtered report |
| POST | `/api/sync/refresh` | Trigger manual synchronization |
| GET | `/api/sync/status` | Read sync status and last success |

All protected endpoints must validate the administrator session. Date ranges, pagination and filters must be validated on the server.

## 7. KPI Calculation Rules

The implementation must follow the business definitions in the product requirements.

- **Total Business Cost = Total Ad Spend + Total Business Expenses**
- **Deposit ROAS = Deposit Amount ÷ Ad Spend**
- Deposit ROAS uses advertising expenditure only.
- All-in Cost Per Lead = Total Business Cost ÷ Total Leads.
- All-in Cost Per Registration = Total Business Cost ÷ Total Registrations.
- All-in Cost Per Depositor = Total Business Cost ÷ Verified Depositors.
- Deposit to Total Cost Multiple = Deposit Amount ÷ Total Business Cost.

Other platform metrics:
- CPL = Ad Spend ÷ Leads.
- CPR = Ad Spend ÷ Registrations.
- CPD = Ad Spend ÷ Verified Depositors.
- Lead to Registration % = Registrations ÷ Leads × 100.
- Registration to Depositor % = Verified Depositors ÷ Registrations × 100.

For any denominator equal to zero or unavailable, return a safe null/empty display value rather than Infinity or NaN. Confirm whether the workbook uses these exact definitions and rounding rules before finalizing calculations. Avoid double-counting totals when combining data from multiple tabs.

## 8. Date and Time Handling

- Support all required date presets and custom date ranges.
- Define one consistent business timezone for date boundaries.
- Confirm the spreadsheet's date format and timezone during mapping.
- Use inclusive/exclusive date boundaries consistently to avoid missing or double-counting the end date.
- Apply the same selected date range to all relevant KPIs, charts and tables.
- Validate custom date ranges and reject invalid input.

## 9. Security Requirements

- Enforce HTTPS in production.
- Keep Google service-account credentials and API secrets on the server.
- Store secrets in environment variables or a managed secret store, never in source control.
- Use a dedicated least-privilege Google integration identity.
- Secure password handling through a trusted authentication implementation.
- Use secure, HttpOnly and appropriately configured SameSite cookies if cookie-based sessions are used.
- Protect against CSRF where applicable.
- Apply rate limiting to authentication and sensitive endpoints.
- Validate and sanitize request parameters.
- Avoid returning raw spreadsheet data beyond what the signed-in dashboard needs.
- Do not log passwords, tokens or sensitive business data.
- Restrict CORS to the deployed dashboard origin.
- Provide logout and session expiry.
- Ensure no dashboard page or API is publicly accessible.

The authentication provider and session strategy must be selected and configured before deployment.

## 10. Frontend Implementation

Recommended frontend responsibilities:
- Render pages and reusable dashboard components.
- Call authenticated backend endpoints.
- Manage date filters and page-level state.
- Display KPI cards, charts, tables and exports.
- Show loading, empty, error and stale-data states.
- Provide the global Light/Dark theme switch.
- Persist the selected theme using an appropriate client preference mechanism.
- Avoid storing secrets or privileged credentials in browser storage.

Suggested component groups:
- `AppShell`, `Sidebar`, `Topbar`
- `ThemeToggle`, `DateRangeFilter`, `SyncStatus`
- `KpiCard`, `ChartPanel`
- `DailyPerformanceTable`, `MonthlyReportTable`
- `PlatformComparison`
- `ExpenseBreakdown`
- `ExportControls`

## 11. Theme Implementation

- Use centralized theme tokens/CSS variables for background, surface, text, border, accent and status colors.
- Apply theme at the application root.
- Support Light and Dark modes across all pages and third-party visual components.
- Persist the selected preference.
- Initialize the theme early to minimize a flash of the default theme.
- Ensure charts use theme-aware gridlines, axes, legends and tooltips.
- Maintain sufficient contrast and visible focus indicators in both modes.
- Optional System mode may follow `prefers-color-scheme`.

## 12. Export Implementation

Support Excel/CSV exports for:
- Daily report.
- Monthly report.
- Platform-wise performance.
- Business expenses.
- Filtered date-range reports.

Exports must:
- Respect the active filters and authorized data scope.
- Use readable headings.
- Format INR and percentages consistently.
- Avoid formula injection in CSV output by safely handling untrusted text fields.
- Be generated server-side or through a controlled export layer where appropriate.

## 13. Performance and Reliability

- Fetch only the data needed for the requested view.
- Use pagination for large tables.
- Cache the last successful synchronized dataset where appropriate.
- Avoid repeatedly calling Google Sheets for every chart or component request.
- Use a shared backend data layer so all pages use consistent calculations.
- Provide sensible loading feedback and request timeouts.
- Log sync failures and API errors without exposing secrets.
- Make synchronization idempotent.
- Consider API quotas and hosting constraints when selecting sync frequency.

## 14. Testing

### Data validation
- Compare dashboard totals with the Google Sheets workbook.
- Test each of the six tabs.
- Verify formulas and derived metrics.
- Check missing, blank, malformed and duplicate records.
- Test zero denominators and unusual values.

### Functional testing
- Test every date preset and custom range.
- Test platform comparisons.
- Test daily sorting and pagination.
- Test monthly comparisons.
- Test expense categories and fixed/variable breakdown.
- Test all export types.
- Test manual and scheduled sync.

### Security testing
- Verify unauthenticated users cannot access pages or APIs.
- Verify session expiry and logout.
- Verify secrets are absent from frontend bundles and browser responses.
- Verify spreadsheet data is not publicly accessible.

### UI testing
- Test desktop, tablet and mobile.
- Test Light and Dark modes on every page.
- Test loading, empty, error and stale-data states.
- Check keyboard access and contrast.

## 15. Deployment and Ownership

The client must receive:
1. Complete source code.
2. Website deployment access.
3. Admin login credentials.
4. Google Sheets integration setup.
5. API and service-account configuration documentation.
6. Database/sheet mapping documentation.
7. Installation and deployment instructions.
8. Backup and recovery instructions.
9. Basic user guide.
10. Bug-fix support during the agreed warranty period.

All code, hosting, domain and credentials must remain under client ownership/control. The system must not depend on the developer's personal Google account or personal hosting account.

## 16. Development Phases

**Phase 1 — Google Sheets Integration**
- Connect all six tabs.
- Inspect and map columns.
- Validate and normalize source data.
- Implement and test synchronization.

**Phase 2 — Dashboard Development**
- Overview and KPI cards.
- Daily performance.
- Platform performance.
- Monthly performance.

**Phase 3 — Expense Analytics**
- Fixed and variable expenses.
- Category-wise reports.
- All-in cost calculations.

**Phase 4 — Authentication and Reports**
- Admin login and protected APIs.
- Date filters.
- Export functionality.
- Security implementation.
- Light/Dark theme.

**Phase 5 — Testing and Deployment**
- Verify KPIs against Google Sheets.
- Test filters and synchronization.
- Test security and responsive layouts.
- Deploy and complete source-code/credential handover.

## 17. Acceptance Criteria

The implementation is accepted when:
- All six Google Sheets tabs are connected correctly.
- Dashboard values match the source workbook and agreed calculation definitions.
- Daily, weekly, monthly and custom filters work correctly.
- Platform metrics are accurate.
- Business expenses are included in Total Business Cost.
- Deposit ROAS uses advertising spend only.
- All-in cost metrics use Total Business Cost.
- Scheduled and manual synchronization work.
- Sync status and last successful sync are displayed.
- Admin authentication and protected APIs are secure.
- Reports can be exported.
- Light and Dark themes work throughout the dashboard.
- Desktop and mobile layouts are usable.
- Source code, setup documentation and ownership are handed over.

## 18. Items to Confirm Before Development

The supplied requirements do not specify the following implementation details. Confirm them before coding:
- Actual Google Sheets workbook ID and access arrangement.
- Exact header/column mapping in each tab.
- Spreadsheet date format and business timezone.
- Existing formulas and authoritative definitions for each KPI.
- Unique key strategy for identifying/updating records.
- Admin account count and authentication preference.
- Hosting provider, domain and deployment environment.
- Whether daily sync is sufficient or a shorter interval is needed.
- Expected report formats and any maximum export size.
- Timeline, development cost, recurring costs, maintenance and warranty terms.
