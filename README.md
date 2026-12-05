# DELTA Business Performance Dashboard

Private, web-based business analytics and executive reporting dashboard for the **DELTA MASTER DATABASE** Google Sheets workbook.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and set your `ADMIN_EMAIL`, `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`), and `JWT_SECRET`:
```bash
cp .env.example .env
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

## 📊 Google Sheets Access Setup (DELTA MASTER DATABASE)

The dashboard is designed as a **read-only analytics layer** that preserves your original spreadsheet records and formulas.

To connect your live Google Sheet:

### Step 1: Create a Google Cloud Service Account
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g., `Delta-Analytics`).
3. Go to **APIs & Services > Library**, search for **Google Sheets API**, and click **Enable**.
4. Go to **IAM & Admin > Service Accounts** and click **Create Service Account**.
5. Give it a name (e.g., `delta-sheet-reader`).
6. Once created, click on the service account > **Keys** tab > **Add Key > Create new key > JSON**.
7. Download the `.json` key file.

### Step 2: Share Your Google Sheet
1. Open your **DELTA MASTER DATABASE** in Google Sheets.
2. Click the **Share** button at the top right.
3. Paste the Service Account email address:
   `delta-sheet-reader@your-project.iam.gserviceaccount.com`
4. Set the role to **Viewer** (Read-Only).  
   *(No edit permissions are needed or used! Your personal Google account password is never required.)*

### Step 3: Add to `.env`
Open `.env` and fill:
```env
GOOGLE_SHEET_ID="your_google_sheet_id_here"
GOOGLE_SERVICE_ACCOUNT_EMAIL="delta-sheet-reader@your-project.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgk..."
```
*Note: Your `GOOGLE_SHEET_ID` is the long string between `/d/` and `/edit` in your Google Sheet URL:*
`https://docs.google.com/spreadsheets/d/1A2B3C4D5E6F.../edit`

---

## 🔒 Authentication & Supabase Setup

Delta Dashboard includes two secure authentication options:

### Option A: Built-in Secure Server JWT & Bcrypt (Active by default)
- Credentials configured securely via `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`).
- Issues signed JWT tokens and HttpOnly secure session cookies with CSRF & rate limit protection.

### Option B: Supabase Auth (Recommended for Multi-user SaaS)
1. Create a free project at [https://supabase.com](https://supabase.com).
2. Under **Authentication > Users**, invite or create your admin users.
3. In **Project Settings > API**, copy your **Project URL** and **anon public key**.
4. Add to `.env`:
   ```env
   SUPABASE_URL="https://your-project.supabase.co"
   SUPABASE_ANON_KEY="your-anon-key"
   SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
   ```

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
- **7. Settings:** System sync status, Google Sheets connection guide, Supabase instructions, and theme preference toggle.
- **Light & Dark Theme:** Full high-contrast theme support, switchable from the top navigation and persisted in localStorage.
