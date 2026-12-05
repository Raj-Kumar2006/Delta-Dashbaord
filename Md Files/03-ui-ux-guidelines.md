# DELTA Business Performance Dashboard
## UI/UX Guidelines

The interface should feel like a premium, modern SaaS business analytics product: clean, structured, minimal and easy to scan. The dashboard is used for business monitoring, so clarity and accuracy are more important than decorative effects.

---

## 1. Design Principles

- **Clarity first:** prioritize important KPIs and clear data hierarchy.
- **Minimal interface:** avoid unnecessary decoration, excessive gradients and crowded cards.
- **Consistent layout:** use repeatable spacing, card styles, typography and controls.
- **Fast scanning:** make labels, values, dates and chart legends easy to understand.
- **Responsive by design:** support desktop, tablet and mobile.
- **Accessible contrast:** maintain readable text and clear focus states in both themes.
- **Data integrity:** do not use color alone to communicate whether a metric is positive or negative.

## 2. Application Layout

### Desktop
Use a persistent left sidebar and a main content area.

**Sidebar navigation**
1. Overview
2. Daily Performance
3. Platform Performance
4. Monthly Reports
5. Business Expenses
6. Reports & Export
7. Settings

The sidebar should have a clear active-page state, compact icons and readable labels. It may collapse to an icon rail if the layout remains understandable.

**Top header**
- Current page title.
- Date range control where relevant.
- Last sync time/status.
- Manual Refresh action.
- Theme switch (Light/Dark; optional System).
- Admin account menu with logout.

**Main content**
- Page heading and short context.
- KPI cards or key summary.
- Charts and comparison panels.
- Detailed tables below the visual summary.

### Tablet and Mobile
- Convert the sidebar into a drawer or compact navigation.
- Keep primary actions easy to reach.
- Stack KPI cards and chart panels.
- Allow wide tables to scroll horizontally or use a carefully designed compact row view.
- Do not shrink table text until it becomes unreadable.
- Keep the theme switch and refresh status accessible.

## 3. Overview Page Hierarchy

Recommended order:

1. Page title and selected reporting period.
2. Sync status and Refresh action.
3. Primary KPI grid.
4. Main business trends.
5. Platform comparison charts.
6. Deposit amount vs Total Business Cost.
7. Additional summaries or recent daily data, if useful.

The most important KPIs must be visible immediately after login without requiring the user to scroll through decorative content.

### KPI Cards
- Use a consistent card height and padding.
- Show a short label above a prominent formatted value.
- Use ₹ for monetary metrics.
- Use suitable compact formatting for large values without hiding precision unnecessarily.
- Use a small trend/comparison only when the comparison period is valid.
- Use tooltips or helper text for metrics whose meaning may not be obvious, such as Deposit ROAS and All-in Cost metrics.
- Avoid giving every card a different bright color.

## 4. Charts and Data Visualization

Use chart types that suit the data:
- Time-series line or area charts for daily trends.
- Bar charts for platform comparisons.
- Stacked or grouped bars for fixed vs variable expenses where appropriate.
- Donut chart for expense category distribution, provided labels remain readable.
- Monthly grouped charts for business performance.

Chart UX:
- Consistent axes and units.
- INR formatting for monetary values.
- Clear percentage formatting.
- Tooltips with exact values and dates/categories.
- Legends that can be understood without relying only on color.
- Responsive chart sizing.
- Empty states when there is no data for the selected period.
- Avoid 3D charts, excessive animation and misleading truncated axes.

## 5. Tables

Daily, monthly, platform and expense data should use readable tables.

- Clear column headings.
- Right-align numeric and currency values.
- Keep dates and labels left-aligned.
- Use consistent number, currency and percentage formatting.
- Provide visible sorting state.
- Use pagination for long daily records.
- Keep the table header distinguishable while scrolling when practical.
- Provide horizontal scrolling on smaller screens.
- Avoid excessive borders; use subtle row separators and restrained hover states.
- Do not hide important metrics on mobile without providing a way to access them.

## 6. Color and Status Semantics

Use a restrained neutral foundation with a limited accent palette.

Suggested semantic treatment:
- Neutral text and surfaces for standard content.
- One primary accent for selected navigation and primary actions.
- Green for clearly positive performance/status.
- Red for errors or clearly negative status.
- Amber for warnings or attention required.
- Muted tones for secondary labels and metadata.

Do not assume that a higher value is always better. For example, increased spend or cost may not be positive. Use labels and metric context alongside color.

## 7. Light and Dark Theme

The dashboard must have a complete Light and Dark theme, not just a dark sidebar with light content.

### Light theme
- Light neutral page background.
- White or near-white cards and panels.
- Dark primary text.
- Muted secondary text.
- Subtle borders and restrained shadows.

### Dark theme
- Deep neutral page background.
- Slightly elevated card/panel surfaces.
- High-contrast primary text.
- Muted but readable secondary text.
- Subtle borders instead of heavy shadows.
- Chart gridlines and tooltip surfaces tuned for dark backgrounds.

### Theme switch behavior
- Use a clearly recognizable toggle or segmented control labelled Light / Dark.
- Place it in the top header or account/preferences area.
- Apply the theme to every component, including charts, tables, dropdowns, dialogs, form fields, tooltips, skeletons and empty/error states.
- Persist the user's selection between sessions.
- Avoid a flash of the wrong theme on initial load where possible.
- Optional System mode may follow the device setting; an explicit Light or Dark choice must override it.
- Maintain consistent semantic status colors across themes while checking contrast.

## 8. Typography and Spacing

- Use a clean, modern sans-serif typeface.
- Use a clear hierarchy for page titles, section titles, KPI values, table headings and helper text.
- Keep labels concise.
- Use tabular numerals for KPI values and financial figures where supported.
- Use a consistent spacing scale.
- Give charts and tables enough breathing room.
- Avoid oversized headings that push useful information below the fold.

## 9. Interaction and Feedback

- Buttons must have clear labels and visible hover, focus, disabled and loading states.
- Refresh should show a loading state and prevent duplicate requests.
- Date filters should show the active selection.
- Tooltips should explain non-obvious metrics.
- Forms and controls must be keyboard accessible.
- Use confirmation only for actions that could cause meaningful changes; this dashboard is intended to be read-only with respect to the source spreadsheet.
- Show concise error messages and a retry path where appropriate.

## 10. Accessibility

- Ensure sufficient text/background contrast in both themes.
- Do not use color as the only signal.
- Provide visible keyboard focus.
- Use meaningful labels for icon-only controls.
- Maintain readable text sizes.
- Ensure charts have accessible titles or summaries and that key information is also available in tables or text.
- Respect reduced-motion preferences.

## 11. Visual Quality Checklist

- [ ] Clean premium SaaS appearance.
- [ ] Sidebar navigation is clear and consistent.
- [ ] Most important KPIs are visible immediately.
- [ ] Date filter and sync status are easy to find.
- [ ] Light and Dark modes cover the complete interface.
- [ ] Theme preference persists after refresh/re-login.
- [ ] Charts remain readable in both themes.
- [ ] Tables remain usable on smaller screens.
- [ ] INR and percentage values are formatted consistently.
- [ ] Loading, empty, error and stale-data states are designed.
- [ ] No excessive gradients, shadows, animations or decorative clutter.
