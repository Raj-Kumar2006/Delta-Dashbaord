# DELTA Business Performance Dashboard
## Feature Overview

This document defines the user-facing features and expected behavior of the dashboard.

---

## 1. Authentication

### Admin Login
- Login using the configured administrator email/username and password.
- Validate credentials securely on the server.
- Keep dashboard routes and protected API endpoints inaccessible without a valid session.
- Provide logout functionality.
- Handle expired sessions and invalid login attempts safely.

No public dashboard access is allowed.

## 2. Global Dashboard Controls

### Date Filter
Provide the following date options:

- Today
- Yesterday
- Last 7 Days
- Last 30 Days
- This Week
- Last Week
- This Month
- Last Month
- Custom Date Range

**Expected behavior:** Changing the date range updates all date-sensitive KPIs, charts and tables on the current dashboard view. The active date range must be clearly shown.

### Theme Switch
- Provide Light and Dark modes.
- Place the switch in a consistent, easy-to-find location in the top navigation/header.
- Switch the entire application theme without reloading the page where possible.
- Remember the selected theme on future visits.
- Ensure charts, tables, tooltips, dropdowns and status indicators are readable in both themes.
- Optional: provide a System setting that follows the device preference.

### Data Refresh and Sync Status
- Manual Refresh button.
- Last successful synchronization timestamp.
- Status indicator such as Synced, Syncing or Sync Failed.
- Loading feedback while refreshing.
- Helpful error message if Google Sheets cannot be reached.
- Prevent accidental repeated refresh requests while a refresh is already running.

## 3. Overview Page

Show the most important business metrics immediately after login.

### KPI Cards

1. Total Leads
2. Total Registrations
3. Verified Depositors
4. Total Deposit Amount
5. Total Ad Spend
6. Total Business Expenses
7. Total Business Cost
8. Deposit ROAS
9. All-in Cost Per Lead
10. All-in Cost Per Registration
11. All-in Cost Per Depositor
12. Deposit to Total Cost Multiple

All currency values use INR (₹). Each card should have a clear label, formatted value and, where meaningful, a comparison or trend indicator. Do not invent comparisons when prior-period data is unavailable.

### Overview Charts

- Daily Leads Trend
- Daily Registrations Trend
- Verified Depositors Trend
- Deposit Amount Trend
- Ad Spend Trend
- Monthly Business Performance
- Deposit Amount vs Total Business Cost

Charts must respond to the active date range where applicable and include readable axes, labels, tooltips and empty states.

## 4. Platform Performance

Platforms:
- Meta Ads
- Google Ads
- Telegram Ads
- Other

For each platform, show:

| Metric | Meaning |
|---|---|
| Ad Spend | Advertising expenditure |
| Leads | Leads generated |
| Registrations | Registrations generated |
| Verified Depositors | Verified depositors |
| Deposit Amount | Total deposit amount |
| CPL | Cost Per Lead |
| CPR | Cost Per Registration |
| CPD | Cost Per Depositor |
| Lead to Registration | Conversion percentage |
| Registration to Depositor | Conversion percentage |
| Deposit ROAS | Deposit Amount divided by Ad Spend |

Features:
- Apply the selected date range.
- Compare platforms side by side.
- Show platform-wise Ad Spend comparison.
- Show platform-wise Leads comparison.
- Show platform-wise Deposit comparison.
- Keep the same metric definitions across platform cards, tables and charts.

## 5. Daily Performance

Use the **Daily Summary** sheet.

Display:
- Date
- Leads
- Registrations
- Verified Depositors
- Total Deposit Amount
- Total Ad Spend
- CPL
- Cost Per Registration
- Cost Per Depositor
- Lead to Registration %
- Registration to Depositor %
- Deposit ROAS

Features:
- Date filtering.
- Sorting by supported columns.
- Pagination.
- Formatted INR values and percentages.
- Clear empty, loading and error states.

## 6. Monthly Reports

Use the **Monthly Summary** sheet.

Display:
- Month
- Total Leads
- Total Registrations
- Verified Depositors
- Total Deposits
- Total Ad Spend
- CPL
- Cost Per Registration
- Cost Per Depositor
- Lead to Registration %
- Registration to Depositor %
- Deposit ROAS
- Total Business Expenses
- Total Business Cost
- All-in Cost Per Lead
- All-in Cost Per Registration
- All-in Cost Per Depositor
- Deposit to Total Cost Multiple

Features:
- Compare monthly business performance.
- Display a monthly performance visualization.
- Preserve the distinction between ad spend and business expenses.
- Export the displayed or filtered monthly report.

## 7. Business Expenses

Use the existing **Business Expenses** sheet.

### Expense Categories
1. Landing Pages
2. Graphics Designing
3. Google Verified Ad Accounts
4. Meta Agency Accounts
5. Domain Purchase
6. Software Subscription
7. Meta Ad Account Commission
8. Other Expenses

### Expense Types
- Fixed
- Variable

### Expense Analytics
- Total Business Expenses
- Fixed Expenses
- Variable Expenses
- Category-wise Expenses
- Monthly Expense Breakdown
- Daily Expense Breakdown
- Expense distribution by category chart
- Fixed vs Variable expenses chart

**Important:** Business expenses must not be combined with advertising expenditure in the individual spend figures. They are combined only when calculating Total Business Cost.

## 8. Reports and Export

Provide export options for:
- Daily Report — Excel/CSV
- Monthly Report — Excel/CSV
- Platform-wise Performance — Excel/CSV
- Business Expenses — Excel/CSV
- Custom filtered date-range reports

Export behavior:
- Export the currently selected date range and applicable filters.
- Use clear column headings.
- Keep currency and percentage values readable.
- Do not export data the signed-in user is not authorized to access.

## 9. Settings

The navigation includes a Settings page. Based on the supplied requirements, it should cover dashboard preferences and relevant integration/synchronization information. The existing Google Sheets **Settings** tab contains master lists for platforms and expense categories; it is a data source, not permission to expose credentials or modify the source workbook.

Do not add unrequested spreadsheet editing or credential-management features without confirmation.

## 10. Navigation

1. Overview
2. Daily Performance
3. Platform Performance
4. Monthly Reports
5. Business Expenses
6. Reports & Export
7. Settings

## 11. Feature-wide States and Behavior

Every data-driven page should account for:
- Initial loading.
- Successful data display.
- No records for the selected period.
- Google Sheets/API unavailable.
- Last sync failed but cached/previous data may still be available.
- Invalid or incomplete source values.
- Permission denied or expired session.

Show the last successful sync time when data freshness matters. Never silently present stale data as newly synchronized.

## 12. Acceptance Checklist

- [ ] Admin login and logout work.
- [ ] Protected routes and APIs reject unauthenticated requests.
- [ ] All six spreadsheet tabs are mapped as required.
- [ ] Date presets and custom date range work.
- [ ] KPI cards update with filters.
- [ ] Platform metrics and comparisons are accurate.
- [ ] Daily table supports sorting, filtering and pagination.
- [ ] Monthly comparison works.
- [ ] Expense categories and types are represented.
- [ ] Total Business Cost follows the specified formula.
- [ ] Deposit ROAS uses ad spend only.
- [ ] All-in costs use total business cost.
- [ ] Charts update with applicable filters.
- [ ] Manual and scheduled synchronization work.
- [ ] Sync status and last successful sync are visible.
- [ ] CSV/Excel exports work.
- [ ] Light and Dark themes work throughout the application.
- [ ] Desktop, tablet and mobile layouts are usable.
- [ ] Dashboard figures are verified against Google Sheets.
