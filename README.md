# DELTA Business Performance Dashboard

Private, web-based business analytics and executive reporting dashboard for the **DELTA MASTER DATABASE** Google Sheets workbook.

🌐 **Live Dashboard:** [https://delta-dashbaord.onrender.com](https://delta-dashbaord.onrender.com)

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root with your admin credentials, session secret, and Google Apps Script details:
```env
PORT=5000
NODE_ENV=development
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=your-strong-password
JWT_SECRET=replace-with-random-64-char-hex-secret
SESSION_IDLE_TIMEOUT_MINUTES=15

GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
GOOGLE_APPS_SCRIPT_TOKEN=your_secret_token_here
LIVE_SYNC_INTERVAL_SECONDS=10
```

### 3. Run the Development Server
```bash
npm run dev
```
- **Frontend App:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:5000](http://localhost:5000)

Or to run production mode:
```bash
npm run build
npm start
```
- **Unified App:** [http://localhost:5000](http://localhost:5000)

### 4. Admin Login
Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in your `.env` file.

---

## 📊 Google Sheets Access Setup (Google Apps Script)

The dashboard acts as a **read-only analytics layer** that preserves your original spreadsheet records and formulas.

To connect your live **DELTA MASTER DATABASE** Google Sheet using **Google Apps Script**:

### Step 1: Open Apps Script in Your Sheet
1. Open your **DELTA MASTER DATABASE** workbook in Google Sheets.
2. From the top menu, click **Extensions > Apps Script**.

### Step 2: Paste the Read-Only Web App Script (`Code.gs`)
Replace the default code in `Code.gs` with the following script (and set your own `SECRET_TOKEN`):
```javascript
const SECRET_TOKEN = 'your_secret_token_here';

function doGet(e) {
  const token = (e && e.parameter && e.parameter.token) ? String(e.parameter.token) : '';
  if (SECRET_TOKEN && token !== SECRET_TOKEN) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const readTab = (name) => {
    const sheet = ss.getSheetByName(name);
    return sheet ? sheet.getDataRange().getValues() : [];
  };

  const payload = {
    dailySummary: readTab('Daily Summary'),
    adAccountSpend: readTab('Ad Account Spend'),
    platformPerformance: readTab('Platform Performance'),
    businessExpenses: readTab('Business Expenses'),
    monthlySummary: readTab('Monthly Summary'),
    settings: readTab('Settings'),
  };

  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
```

### Step 3: Deploy as a Web App
1. Click **Deploy > New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
4. Click **Deploy**, authorize read access when prompted, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

### Step 4: Add to `.env`
Open `.env` and set:
```env
GOOGLE_APPS_SCRIPT_URL="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
GOOGLE_APPS_SCRIPT_TOKEN="your_secret_token_here"
LIVE_SYNC_INTERVAL_SECONDS=10
```
*(The server automatically syncs live sheet updates in the background and streams them to the dashboard over SSE.)*

---

## 🔒 Authentication & Session Security

- **Server-Side JWT & Bcrypt**: Credentials are configured via `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH`, `JWT_SECRET`) and live-reloaded on `.env` updates.
- **Per-Tab Session Isolation**: Every browser tab requires its own login (`HttpOnly` session cookie + per-tab `X-Tab-Token`), so copying a URL into a new tab always prompts for login.
- **Inactivity Auto-Logout**: Automatically logs out inactive sessions on both client and server after `SESSION_IDLE_TIMEOUT_MINUTES` (default `15` minutes).
- **CSRF, Rate Limiting & Route Protection**: All `/api/*` data and export endpoints validate session tokens, CSRF headers, and allowed origins.

---

## 📑 Core Business Metrics & Calculations

1. **Total Business Cost** = `Total Ad Spend + Total Business Expenses`
2. **Deposit ROAS** = `Total Deposit Amount ÷ Total Ad Spend` *(Uses advertising expenditure only)*
3. **All-in Cost Per Lead (CPL)** = `Total Business Cost ÷ Total Leads`
4. **All-in Cost Per Registration (CPR)** = `Total Business Cost ÷ Total Registrations`
5. **All-in Cost Per Depositor (CPD)** = `Total Business Cost ÷ Verified Depositors`
6. **Deposit to Total Cost Multiple** = `Total Deposit Amount ÷ Total Business Cost`
7. **Direct Platform Metrics**:
   - `CPL = Ad Spend ÷ Leads`
   - `CPR = Ad Spend ÷ Registrations`
   - `CPD = Ad Spend ÷ Verified Depositors`
   - `Lead → Reg % = (Registrations ÷ Leads) × 100`
   - `Reg → Depositor % = (Verified Depositors ÷ Registrations) × 100`

---

## 🖥️ Application Features & Navigation

- **1. Overview:** 12 Primary Business KPI cards, Daily Funnel Trends chart, Deposit Amount vs Total Business Cost chart, Platform Output comparison chart.
- **2. Daily Performance:** Paginated, searchable, and sortable daily records with full acquisition metrics.
- **3. Platform Performance:** Side-by-side comparison across Meta Ads, Google Ads, Telegram Ads, and Other.
- **4. Monthly Reports:** Month-to-month performance, all-in acquisition costs, and financial multiples.
- **5. Business Expenses:** Fixed vs Variable expenses breakdown across the 8 standard categories with donut distribution.
- **6. Reports & Export:** 1-click download of filtered reports in CSV and Microsoft Excel (.xlsx) formats.
- **7. Settings:** Theme preference toggle (`Light`, `Dark`, `System`) and startup defaults.
- **Light & Dark Theme:** Full high-contrast theme support, switchable from the top navigation and persisted in localStorage.
