# 📚 KPI-SLA REPORTING TOOL - COMPLETE FEATURE DOCUMENTATION

**Application:** KPI-SLA Reporting Tool  
**Creator:** Sanjeev Babbar - Digital COE Gen AI Team, Amdocs  
**Last Updated:** February 20, 2026  
**Version:** 1.0

---

## 📋 TABLE OF CONTENTS

1. [Application Overview](#application-overview)
2. [Main Dashboard](#main-dashboard)
3. [Navigation & Sidebar](#navigation--sidebar)
4. [KPI Pages (15 KPIs)](#kpi-pages-15-kpis)
5. [Reports Module](#reports-module)
6. [Analytics Page](#analytics-page)
7. [Chart Features](#chart-features)
8. [Data Management](#data-management)
9. [User Interface Elements](#user-interface-elements)
10. [Technical Features](#technical-features)

---

## 🎯 APPLICATION OVERVIEW

### Purpose
Comprehensive platform for monitoring and reporting on Key Performance Indicators (KPIs) and Service Level Agreements (SLAs) for **Liberty Latin America Customer Operations**.

### Tech Stack
- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes
- **Database:** Oracle 19c (DC-PROD-CUST, DC-PROD-CTLG)
- **Charts:** Recharts library
- **Icons:** Lucide React
- **Export:** html2canvas (HD chart export)

### Key Metrics
- **15 KPIs** tracked across 5 categories
- **2 Oracle Databases** (CUST and CTLG)
- **12 Database Tables** with live data
- **5 JSON Files** for editable data
- **Auto-refresh** every 5 minutes
- **Real-time** status indicators

---

## 🏠 MAIN DASHBOARD

**Route:** `/`  
**API:** `/api/dashboard`

### Page Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Header                                                      │
│  [Logo] KPI/SLA Dashboard - Feb 2026           [Refresh]    │
├─────────────────────────────────────────────────────────────┤
│  Summary Cards                                               │
│  [Total KPIs: 15] [Excellent: X] [Good: Y] [Critical: Z]   │
├─────────────────────────────────────────────────────────────┤
│  View Mode Selector    Category Filter                      │
│  [Grid] [Category]     [All] [Infra] [Incident] [Billing]  │
├─────────────────────────────────────────────────────────────┤
│  KPI Cards Grid                                              │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐              │
│  │ KPI Card 1 │ │ KPI Card 2 │ │ KPI Card 3 │              │
│  │ Status: ✅  │ │ Status: ⚠️  │ │ Status: ❌  │              │
│  └────────────┘ └────────────┘ └────────────┘              │
├─────────────────────────────────────────────────────────────┤
│  Charts Section                                              │
│  [Overview Radar Chart]  [Trend Line Chart]                 │
└─────────────────────────────────────────────────────────────┘
```

### Features & Buttons

#### 1. **Page Header**
- **Title:** "KPI/SLA Dashboard - [Current Month]"
- **Subtitle:** "Liberty Latin America Customer Operations"
- **Refresh Button:** 🔄 Manual refresh of all KPI data
- **Settings Button:** ⚙️ Opens settings panel
- **Export Button:** 📥 Opens export modal

#### 2. **Summary Cards** (4 cards)

| Card | Display | Purpose |
|:-----|:--------|:--------|
| **Total KPIs** | `15 KPIs` | Shows total number of KPIs being monitored |
| **Excellent** | `X KPIs` + percentage | Count of KPIs in excellent status (Green) |
| **Good** | `X KPIs` + percentage | Count of KPIs in good status (Blue) |
| **Needs Attention** | `X KPIs` + percentage | Count of warning/critical KPIs (Yellow/Red) |

**Overall Score:** Weighted average of all KPIs (0-100)

#### 3. **View Mode Selector**

| Button | Icon | Function |
|:-------|:-----|:---------|
| **Grid View** | 📊 | Shows all KPIs in grid layout |
| **Category View** | 📁 | Groups KPIs by category |

**Default:** Grid View

#### 4. **Category Filter** (Pills/Tabs)

| Category | Color | KPI Count |
|:---------|:------|:----------|
| **All** | Gray | 15 KPIs |
| **Infrastructure** | Teal | 1 KPI |
| **Incident** | Purple | 3 KPIs |
| **Billing** | Blue | 6 KPIs |
| **Operations** | Orange | 3 KPIs |
| **Governance** | Green | 2 KPIs |

**Functionality:**
- Click to filter KPIs by category
- Active category highlighted
- Updates KPI grid and charts

#### 5. **KPI Cards** (15 cards displayed)

Each KPI card shows:

```
┌──────────────────────────────────────────┐
│ [Icon] KPI Name                    [↗]   │
│                                           │
│        98.5%                              │
│        Current Value                      │
│                                           │
│ Status: ✅ Excellent                      │
│ Target: 99.5%  |  Trend: ↑ +2.3%         │
│                                           │
│ Last Updated: 2 mins ago                  │
└──────────────────────────────────────────┘
```

**Card Elements:**
- **Icon:** Category-specific icon (top-left)
- **KPI Name:** Full name of the KPI
- **Details Button:** ↗ Click to open detailed KPI page
- **Current Value:** Large displayed value
- **Status Badge:** Color-coded status indicator
  - 🟢 **Excellent** (≥99.9%)
  - 🔵 **Good** (≥99.5%)
  - 🟡 **Warning** (≥99.0%)
  - 🔴 **Critical** (<99.0%)
- **SLA Target:** Target percentage
- **Trend:** Percentage change from previous period
- **Last Updated:** Timestamp of last data update

**Interactions:**
- **Click Card:** Opens detailed KPI page
- **Hover:** Shows additional details
- **Status Badge:** Color-coded visual indicator

#### 6. **Charts Section**

##### A. **Overview Radar Chart**

```
        System Availability
               /\
              /  \
    Ordering /    \ Incident
            /      \
           /  98.5% \
          /          \
    Billing -------- Governance
```

**Features:**
- Shows all KPIs on radar chart
- Color-coded by status
- Interactive tooltips
- Download button (📥 HD PNG export)

**Interactions:**
- **Hover:** Shows exact value
- **Click Download:** Export as HD PNG

##### B. **Trend Line Chart**

```
100% ┤        ╭─────────
 95% ┤    ╭───╯
 90% ┤───╯
     └─────────────────
     Jan  Feb  Mar  Apr
```

**Features:**
- Shows trend over last 6 months
- Multiple lines (one per KPI)
- Color-coded by KPI category
- Legend with KPI names
- Download button (📥 HD PNG export)

**Interactions:**
- **Hover:** Shows value at point
- **Click Legend:** Toggle KPI visibility
- **Click Download:** Export as HD PNG

#### 7. **Settings Panel** (Right sidebar)

**Open with:** ⚙️ Settings button

**Settings Available:**
- **Auto-refresh interval:** 1min / 5min / 10min / Off
- **Dashboard layout:** Compact / Comfortable / Spacious
- **Theme:** Light / Dark / Auto
- **Notifications:** Enable/Disable alerts
- **Chart style:** Line / Area / Bar
- **Data display:** Percentage / Decimal / Whole numbers

**Buttons:**
- **Save Settings:** Apply changes
- **Reset to Default:** Restore defaults
- **Close:** ✕ Close panel

#### 8. **Export Modal**

**Open with:** 📥 Export button

**Export Options:**

| Format | Description | Button |
|:-------|:------------|:-------|
| **PDF Report** | Full dashboard as PDF | [📄 Export PDF] |
| **Excel** | All KPI data as spreadsheet | [📊 Export Excel] |
| **PNG** | Dashboard screenshot | [🖼️ Export PNG] |
| **CSV** | Raw data export | [📋 Export CSV] |

**Additional Options:**
- **Date Range:** Last 7 days / Last 30 days / Last quarter / Custom
- **Include Charts:** Yes / No
- **Include Raw Data:** Yes / No

**Buttons:**
- **Export:** Download file
- **Cancel:** ✕ Close modal

---

## 🧭 NAVIGATION & SIDEBAR

**Location:** Left sidebar (collapsible)

### Main Navigation

| Item | Icon | Route | Description |
|:-----|:-----|:------|:------------|
| **Dashboard** | 🏠 | `/` | Main KPI dashboard |
| **SLA/KPI Definitions** | 📖 | `/definitions` | KPI reference guide |
| **Analytics** | 📊 | `/analytics` | Advanced analytics |
| **Reports** | 📄 | `/reports` | Pre-built reports |

### KPI Quick Links (Grouped by Category)

**Infrastructure** (1 KPI)
- System Availability

**Incident Management** (3 KPIs)
- Incident Escalation (NOC)
- Preliminary RCA (24-hour)
- Final RCA (7-day)

**Billing** (6 KPIs)
- Bill Cycle
- Correct Invoices
- Payment Processing
- CBOL Channel
- Recharges
- Journals Delivery

**Operations** (3 KPIs)
- Order Fallout
- App Config Management (PCAT)
- Monthly RCS

**Governance** (2 KPIs)
- Governance Reporting
- Collection (RECON)

### Sidebar Features

| Feature | Icon | Function |
|:--------|:-----|:---------|
| **Collapse/Expand** | ⬅️ / ➡️ | Toggle sidebar width |
| **Status Badges** | 🔴 🟡 🔵 🟢 | Show KPI status next to name |
| **Active Indicator** | ━ | Highlight current page |
| **Search KPIs** | 🔍 | Quick search box |

**Collapsed State:**
- Shows only icons
- Tooltips on hover
- Wider content area

---

## 📊 KPI PAGES (15 KPIs)

Each KPI has a dedicated detailed page with common structure:

### Page Layout Template

```
┌─────────────────────────────────────────────────────────────┐
│  [← Back] KPI NAME                        [Download] [↻]    │
├─────────────────────────────────────────────────────────────┤
│  Summary Cards (4 cards)                                     │
│  [Current Value] [SLA Target] [Trend] [Last Period]         │
├─────────────────────────────────────────────────────────────┤
│  Filters & Controls                                          │
│  [Daily] [Weekly] [Monthly] [Custom]  📅 Date Picker        │
├─────────────────────────────────────────────────────────────┤
│  Charts Section                                              │
│  ┌────────────────┐  ┌────────────────┐                     │
│  │ Trend Chart    │  │ Distribution   │                     │
│  └────────────────┘  └────────────────┘                     │
├─────────────────────────────────────────────────────────────┤
│  Data Table                                                  │
│  [Search] [Filter] [Columns] [Export]                       │
│  ┌──────┬──────┬──────┬──────┬──────┐                      │
│  │ Date │Value │Target│Status│Action│                      │
│  ├──────┼──────┼──────┼──────┼──────┤                      │
│  │ ...  │ ...  │ ...  │ ...  │ ...  │                      │
│  └──────┴──────┴──────┴──────┴──────┘                      │
└─────────────────────────────────────────────────────────────┘
```

### Common Features (All KPI Pages)

#### 1. **Page Header**
- **Back Button:** ← Navigate back to dashboard
- **KPI Title:** Full name of KPI
- **Subtitle:** Description
- **Download Button:** 📥 Export page as PDF/PNG
- **Refresh Button:** ↻ Reload data

#### 2. **Summary Cards** (4 cards standard)

| Card | Content |
|:-----|:--------|
| **Current Value** | Latest KPI value with status badge |
| **SLA Target** | Target percentage with met/breached indicator |
| **Trend** | Percentage change with up/down arrow |
| **Last Period** | Previous period value for comparison |

#### 3. **Time Range Filters**

| Button | Period | Data Shown |
|:-------|:-------|:-----------|
| **Daily** | Last 30 days | Daily data points |
| **Weekly** | Last 16 weeks | Weekly aggregations |
| **Monthly** | Last 12 months | Monthly aggregations |
| **Custom** | User-selected | Custom date range |

**Date Picker:**
- **Start Date:** Select start
- **End Date:** Select end
- **Apply Button:** Load data
- **Reset Button:** Clear selection

#### 4. **Charts** (2-4 charts per KPI)

**Common Chart Types:**
- **Trend Line Chart:** Shows value over time
- **Bar Chart:** Comparison by category/period
- **Pie Chart:** Distribution breakdown
- **Area Chart:** Cumulative trends
- **Stacked Bar:** Multi-metric comparison

**Chart Controls:**
- 📥 **Download:** Export chart as HD PNG (3x resolution)
- 🔍 **Zoom:** Click and drag to zoom
- 👆 **Hover:** Interactive tooltips
- 👁️ **Legend:** Click to show/hide series

#### 5. **Data Table**

**Table Features:**

| Feature | Icon/Button | Function |
|:--------|:------------|:---------|
| **Search** | 🔍 | Search across all columns |
| **Filter** | 🏷️ | Filter by column values |
| **Sort** | ↕️ | Click column header to sort |
| **Columns** | ⚙️ | Show/hide columns |
| **Export** | 📥 | Export table as CSV/Excel |
| **Pagination** | ← → | Navigate pages |
| **Page Size** | 10/25/50/100 | Rows per page |

**Table Actions:**
- **View Details:** 👁️ View full record
- **Edit:** ✏️ Edit record (editable KPIs only)
- **Delete:** 🗑️ Delete record (editable KPIs only)

---

### 1. SYSTEM AVAILABILITY
**Route:** `/kpi/system-availability`  
**Data Source:** JSON (`system-availability-history.json`)  
**Database:** None (JSON-based)

#### Unique Features:
- **Business Unit Tabs:** DC / ANU / JAM / BAR
- **Uptime Calculator:** Calculate availability %
- **Downtime Log:** List of downtime incidents

#### Charts:
1. **Availability Trend** (Line chart - last 30 days)
2. **By Business Unit** (Bar chart)
3. **Monthly Average** (Area chart - 12 months)
4. **Uptime Distribution** (Pie chart)

#### Data Table Columns:
- Date
- Business Unit
- Availability %
- Total Minutes
- Downtime Minutes
- Status

---

### 2. INCIDENT ESCALATION (NOC)
**Route:** `/kpi/noc-escalation`  
**Data Source:** Oracle DB `KPI_NOC_ESCALATION_DATA`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Add New Entry:** ➕ Add escalation record
- **Edit Entry:** ✏️ Modify existing record
- **Delete Entry:** 🗑️ Remove record
- **Business Unit Filter:** Jamaica / Barbados / DC
- **Responsibility Filter:** Amdocs / NAR (Non-Amdocs)
- **Caught By Filter:** Monitoring / Customer / LLA

#### Charts:
1. **SLA Compliance Trend** (Line chart - 60 min target)
2. **By Business Unit** (Bar chart)
3. **By Responsibility** (Pie chart - Amdocs vs NAR)
4. **Response Time Distribution** (Histogram)

#### Data Table Columns:
- Issue ID
- Entry Date
- Business Unit
- Responsibility
- Alert Time
- Reported Time
- Time to Escalate (minutes)
- Caught By
- SLA Status (Met/Breached)
- Actions (Edit/Delete)

#### Add/Edit Form Fields:
- Issue Description
- Entry Date
- Business Unit (dropdown: Jamaica/Barbados/DC)
- Responsibility (dropdown: Amdocs/NAR)
- Caught By (dropdown: Monitoring/Customer/LLA/Other)
- Alert Time (time picker)
- Reported Time (time picker)
- Reported By
- Comments
- Activity on LLA Side

---

### 3. APP CONFIG MANAGEMENT (PCAT)
**Route:** `/kpi/app-config`  
**Data Source:** Oracle DB `PCAT_KPI_DATA`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **JIRA Integration:** Links to JIRA tickets
- **Request Type Filter:** Configuration / Enhancement / Bugfix
- **Priority Filter:** High / Medium / Low
- **Status Filter:** Completed / Pending / Closed
- **SLA Calculator:** Calculates TAT compliance

#### Charts:
1. **Monthly Delivery Trend** (Bar chart)
2. **By Request Type** (Pie chart)
3. **By Priority** (Stacked bar chart)
4. **SLA Compliance** (Line chart)

#### Data Table Columns:
- JIRA Request ID
- Summary
- Received Date
- Request Type
- Priority
- Start Date
- Delivery Date
- Status
- SLA %
- TAT (days)
- Actions

---

### 4. BILL CYCLE
**Route:** `/kpi/bill-cycle`  
**Data Source:** Oracle DB `M20_DC_BILL_KPI`, `M01_ANU_BILL_KPI`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Bill Cycle Tabs:** M20-DC / M01-ANU
- **KPI Type Selector:**
  - Pre-Bill AMD (KPI 1119/1180)
  - Pre-Bill LLA (KPI 1141/1181)
  - AMD Billing Execution (KPI 1142/1182)
- **Cycle Comparison:** Compare current vs previous cycle

#### Charts:
1. **Bill Cycle Performance** (Line chart - by KPI type)
2. **M20-DC vs M01-ANU** (Comparison bar chart)
3. **Monthly Trend** (Area chart)
4. **KPI Breakdown** (Grouped bar chart)

#### Data Table Columns:
- Cycle Date
- KPI Type
- Value
- Start Date
- End Date
- Report Run Date
- Status

---

### 5. CORRECT INVOICES
**Route:** `/kpi/correct-invoices`  
**Data Source:** JSON (`correct-invoices-data.json`)  
**Database:** None (JSON-based, editable)

#### Unique Features:
- **Inline Editing:** ✏️ Edit values directly in table
- **Add Entry:** ➕ Add new month's data
- **Delete Entry:** 🗑️ Remove entry
- **Save Changes:** 💾 Save to JSON file
- **Undo Changes:** ↶ Revert unsaved changes

#### Charts:
1. **Monthly Trend** (Line chart)
2. **SLA Compliance** (Bar chart with target line)
3. **Year-over-Year** (Comparison line chart)

#### Data Table Columns:
- Month
- Total Invoices
- Correct Invoices
- Incorrect Invoices
- Accuracy %
- SLA Met/Breached
- Actions (Edit/Delete)

#### Editable Fields:
- Total Invoices
- Correct Invoices
- Incorrect Invoices
(Accuracy % calculated automatically)

---

### 6. ORDER FALLOUT
**Route:** `/kpi/ordering`  
**Data Source:** Oracle DB (3 tables)  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Three Sub-KPIs:**
  1. **Pending Orders** (Daily)
  2. **Order Status by Market** (DC vs ANU)
  3. **Order Fallout** (Monthly)
- **Market Tabs:** DC / ANU / Combined
- **Node Filter:** Amdocs / LLA
- **Order Type Filter:** WP1 / WP2

#### Charts:
1. **Daily Pending Orders** (Area chart)
2. **By Market** (Stacked bar - DC vs ANU)
3. **By Node** (Pie chart - Amdocs vs LLA)
4. **Monthly Fallout Rate** (Line chart with trend)
5. **Order Closure Rate** (Bar chart)

#### Data Tables:

**A. Pending Orders Table:**
- Report Date
- Total Pending
- Amdocs DC
- Amdocs ANU
- LLA DC
- LLA ANU

**B. Order Status Table:**
- Order Date
- Market (DC/ANU)
- Total Orders
- Closed Orders
- Pending Orders
- Closure Rate %

**C. Order Fallout Table:**
- Month
- Total Orders
- Pending WP1
- Pending WP2
- Total Pending
- Fallout Rate %
- Amdocs %
- LLA %

---

### 7. PAYMENT PROCESSING
**Route:** `/kpi/payment`  
**Data Source:** Oracle DB `PAY_KPI_DASH`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Weekly View:** Shows week start/end dates
- **Success/Failure Breakdown:** Detailed transaction counts
- **Week-over-Week Comparison:** Compare with previous week

#### Charts:
1. **Weekly Success Rate** (Line chart - last 20 weeks)
2. **Transaction Volume** (Bar chart)
3. **Success vs Failure** (Stacked area chart)
4. **Monthly Average** (Bar chart)

#### Data Table Columns:
- Week Start
- Week End
- Total Transactions
- Successful
- Failed
- Success Rate %
- Failure Rate %
- Report Run Date

---

### 8. CBOL CHANNEL
**Route:** `/kpi/payment/cbol`  
**Data Source:** Oracle DB `UTS_CBOL_FILES`, `UTS_CBOL_DATA`  
**Database:** DC-PROD-CTLG (Different database!)

#### Unique Features:
- **Bank-wise Analysis:** Breakdown by sending bank
- **Status Code Filter:** Filter by transaction status
- **Daily/Weekly/Monthly Views:** Multiple time granularities
- **Amount Tracking:** Total payment amounts

#### Charts:
1. **Daily Success Rate** (Line chart)
2. **By Bank** (Bar chart - sorted by volume)
3. **Status Distribution** (Pie chart)
4. **Weekly Trend** (Area chart)
5. **Amount vs Volume** (Dual-axis chart)

#### Data Table Columns:
- Process Date
- Bank Name
- Total Transactions
- Successful
- Failed
- Success Rate %
- Total Amount (ANG)
- Status

---

### 9. RECHARGES
**Route:** `/kpi/recharges`  
**Data Source:** Oracle DB `TMP_RECHARGE_COUNT_BY_SRC`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Channel Breakdown:** By recharge source/channel
- **Daily Volume Tracking:** Transaction counts per day
- **Top Channels:** Ranking by volume
- **Market Analysis:** DC / JAM / CAY / BAR

#### Charts:
1. **Daily Recharge Volume** (Area chart - last 30 days)
2. **By Channel** (Pie chart - top 10)
3. **Weekly Trend** (Bar chart - last 12 weeks)
4. **Market Distribution** (Stacked bar chart)

#### Data Table Columns:
- Recharge Date
- Channel ID
- Channel Name
- Recharge Count
- % Share
- Avg Daily

---

### 10. JOURNALS DELIVERY
**Route:** `/kpi/journals`  
**Data Source:** Oracle DB `LLA_JNL_FEED_HIST`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Feed File vs DB Reconciliation:** Compares file amount with DB amount
- **Match/Mismatch Status:** Shows reconciliation status
- **Daily vs Monthly Feeds:** Distinguishes feed types (>500K records = monthly)
- **Historical Comparisons:** -7d, -14d, -21d, -30d comparisons

#### Charts:
1. **Daily Feed Delivery** (Bar chart - last 7 days)
2. **Match Rate** (Line chart - reconciliation %)
3. **Monthly Feed Volume** (Bar chart - last 6 months)
4. **Revenue Tracking** (Area chart)

#### Data Table Columns:
- Subcycle Date
- Completion Date
- File Name
- Record Count (DB)
- Feed File Amount
- DB Amount
- Match Status (✓/✗)
- Feed Type (Daily/Monthly)

---

### 11. MONTHLY RCS (Rich Communication Services)
**Route:** `/kpi/rcs`  
**Data Source:** Oracle DB `MON_RCS_KPI_DASH`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **KPI Type Selector:**
  - RC Execution (KPI 1437)
  - Account Execution (KPI 1438)
  - Total Revenue (KPI 1439)
- **Monthly Aggregation:** Shows monthly trends
- **Always 100%:** Business rule - shown as always meeting SLA

#### Charts:
1. **Monthly Trend by KPI Type** (Multi-line chart)
2. **Revenue Tracking** (Bar chart)
3. **Execution Metrics** (Area chart)

#### Data Table Columns:
- Month
- KPI Type
- Value
- Start Date
- End Date
- Report Run Date

---

### 12. COLLECTION (RECON)
**Route:** `/kpi/recon`  
**Data Source:** Oracle DB `RECON_KPI_DASH`  
**Database:** DC-PROD-CUST

#### Unique Features:
- **Reconciliation Success Rate:** % of successful collections
- **Weekly/Monthly Views:** Multiple time granularities
- **Success/Failure Breakdown:** Detailed metrics

#### Charts:
1. **Weekly Success Rate** (Line chart - last 16 weeks)
2. **Monthly Trend** (Bar chart - last 12 months)
3. **Success vs Failure** (Stacked area chart)

#### Data Table Columns:
- From Date
- To Date
- Total Count
- Success Count
- Failure Count
- Success %
- Failure %
- Report Run Date

---

### 13. PRELIMINARY RCA (24-hour)
**Route:** `/kpi/rca`  
**Data Source:** JSON (`rca-entries.json`)  
**Database:** None (JSON-based, editable)

#### Unique Features:
- **Add New RCA:** ➕ Add RCA entry
- **Edit RCA:** ✏️ Modify existing entry
- **Delete RCA:** 🗑️ Remove entry
- **Link to Final RCA:** Link to 7-day RCA
- **SLA Calculator:** Auto-calculates 24-hour compliance
- **Severity Filter:** S1 (Critical) / S2 (High)
- **Business Unit Filter:** DC / JAM / CAY / BAR / ANU

#### Charts:
1. **SLA Compliance Trend** (Line chart - target 98%)
2. **By Severity** (Pie chart - S1 vs S2)
3. **By Business Unit** (Bar chart)
4. **Delivery Time Distribution** (Histogram)

#### Data Table Columns:
- Issue ID
- Summary
- Severity (S1/S2)
- Business Unit
- Issue Date/Time
- RCA Delivery Date/Time
- Hours to Deliver
- SLA Status (Met/Breached)
- Actions (Edit/Delete/Link)

#### Add/Edit Form Fields:
- Issue ID (e.g., IN15224290)
- Summary
- Severity (dropdown: S1/S2)
- Business Unit (dropdown: DC/JAM/CAY/BAR/ANU)
- Issue Date/Time (datetime picker)
- RCA Delivery Date/Time (datetime picker)
- Notes
(Hours to Deliver calculated automatically)

---

### 14. FINAL RCA (7 business days)
**Route:** `/kpi/final-rca`  
**Data Source:** JSON (`final-rca-entries.json`)  
**Database:** None (JSON-based, editable)

#### Unique Features:
- **Linked to Preliminary RCA:** Shows original issue link
- **Business Days Calculator:** Counts only business days (excludes weekends)
- **Same CRUD Operations:** Add / Edit / Delete
- **Same Filters:** Severity / Business Unit

#### Charts:
1. **SLA Compliance Trend** (Line chart - target 98%)
2. **Average Delivery Time** (Bar chart)
3. **By Severity** (Pie chart)
4. **Monthly Performance** (Area chart)

#### Data Table Columns:
- Issue ID
- Linked Preliminary RCA
- Summary
- Severity
- Business Unit
- RCA Delivery Date
- Business Days to Deliver
- SLA Status (Met/Breached)
- Actions

---

### 15. GOVERNANCE
**Route:** `/kpi/governance`  
**Data Source:** JSON (`governance-deliveries.json`)  
**Database:** None (JSON-based, editable)

#### Unique Features:
- **Report Delivery Tracking:** Reports executed on planned day
- **Add Delivery:** ➕ Add delivery record
- **Edit Delivery:** ✏️ Modify record
- **Delete Delivery:** 🗑️ Remove record
- **Report Type Filter:** Weekly / Monthly / Quarterly
- **Status Filter:** Delivered / Missed / Pending

#### Charts:
1. **Monthly Compliance** (Bar chart - % delivered on time)
2. **By Report Type** (Pie chart)
3. **Delivery Trend** (Line chart)

#### Data Table Columns:
- Report Name
- Report Type
- Planned Date
- Actual Delivery Date
- Status (On Time / Late / Missed)
- Days Delay
- Actions (Edit/Delete)

---

## 📄 REPORTS MODULE

**Route:** `/reports`  
**API:** `/api/reports`

### Page Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Reports Library                                             │
│  Generate comprehensive reports from KPI data                │
├─────────────────────────────────────────────────────────────┤
│  Report Type Selector                                        │
│  [Weekly Executive] [Monthly] [SLA] [Custom]                │
├─────────────────────────────────────────────────────────────┤
│  Report Cards Grid                                           │
│  ┌────────────────┐  ┌────────────────┐                     │
│  │ Report Card 1  │  │ Report Card 2  │                     │
│  │ [Generate] [↓] │  │ [Generate] [↓] │                     │
│  └────────────────┘  └────────────────┘                     │
└─────────────────────────────────────────────────────────────┘
```

### Reports UI
- **Compact tabs** for report selection (e.g. Weekly Exec, Exec Summary, Monthly Perf, Order Fallout, Pending Orders, Order by Market, Bill Cycle).
- **Date range** dropdown: This week, This month, Last 7/14/30/60/90 days.
- **Print / PDF** button at top of report content for slide or print export.

### Available Reports (7 Reports)

| # | Report Name | Description | Data Source | Frequency |
|:-:|:------------|:------------|:------------|:----------|
| 1 | **Weekly Executive Report** | Snapshot of all defined KPIs with traffic-light status (Excellent/Good/Warning/Critical). Total = all definitions + Pending Orders when available. | All KPIs + sample/live | Weekly |
| 2 | **Executive Summary** | KPI/SLA table with target, weekly values (Week 06/07/08), **editable** column names and cells, **Trending** (Up/Down/Stable) per row, Notes. **Presentation view** (slide-ready, high contrast). **Export CSV** for Excel/PowerPoint. **Download HD** / Print for slides. | KPI definitions + sample | Weekly |
| 3 | **Monthly Performance Report** | Month-over-month comparison; **last 6 months** order success rate trend only. | Ordering | Monthly |
| 4 | **Order Fallout Report** | Monthly fallout rate with AMD/LLA breakdown; **last 12 months** (most recent). | Ordering | Monthly |
| 5 | **Pending Orders Report** | Day-over-day pending order trends. | Ordering | Daily |
| 6 | **Order Status by Market** | DC vs ANU order closure rates; **last 14 days**; clear axes. | Ordering | Weekly |
| 7 | **Bill Cycle KPI Report** | M20-DC and M01-ANU billing metrics; clear axis labels and chart clarity. | Billing | Monthly |

### Report Card Features

Each report card shows:

```
┌──────────────────────────────────────────┐
│ 📄 Report Name                            │
│                                           │
│ Description: Brief description of report  │
│                                           │
│ Data Range: Last 30 days                 │
│ Format: PDF / Excel / CSV                │
│                                           │
│ [Generate Report]  [Schedule]  [History] │
└──────────────────────────────────────────┘
```

**Buttons:**
- **Generate Report:** Create report now
- **Schedule:** Set up recurring report
- **History:** View past reports

### Report Generation Modal

**Opens when clicking "Generate Report"**

```
┌────────────────────────────────────────┐
│ Generate Report: [Report Name]          │
├────────────────────────────────────────┤
│ Date Range:                             │
│ ○ Last 7 days   ○ Last 30 days         │
│ ○ Last quarter  ○ Custom range         │
│                                         │
│ Format:                                 │
│ ☑ PDF  ☐ Excel  ☐ CSV                  │
│                                         │
│ Include:                                │
│ ☑ Summary      ☐ Charts                │
│ ☑ Data Tables  ☐ Raw Data              │
│                                         │
│ [Generate]  [Cancel]                    │
└────────────────────────────────────────┘
```

### Schedule Report Modal

**Opens when clicking "Schedule"**

```
┌────────────────────────────────────────┐
│ Schedule Report: [Report Name]          │
├────────────────────────────────────────┤
│ Frequency:                              │
│ ○ Daily   ○ Weekly   ○ Monthly         │
│                                         │
│ Day/Time:                               │
│ [Monday] at [09:00]                     │
│                                         │
│ Email to:                               │
│ [email@domain.com]                      │
│ [+ Add recipient]                       │
│                                         │
│ Format: [PDF ▼]                         │
│                                         │
│ [Schedule]  [Cancel]                    │
└────────────────────────────────────────┘
```

---

## 📊 ANALYTICS PAGE

**Route:** `/analytics`

### Features

#### 1. **Advanced Filtering**
- Multiple KPI selection
- Custom date ranges
- Category grouping
- Business unit filtering

#### 2. **Comparison Charts**
- Side-by-side KPI comparison
- Historical comparison
- Benchmark against targets
- Trend analysis

#### 3. **Statistical Analysis**
- Mean, median, standard deviation
- Min/max values
- Percentiles
- Correlation matrix

#### 4. **Custom Dashboards**
- Create custom dashboard
- Save dashboard layouts
- Share dashboards
- Export dashboards

---

## 📥 CHART FEATURES

**Available on ALL charts throughout the application**

### Chart Download Feature

**Button:** 📥 Download (top-right of every chart)

**Process:**
1. Click download button
2. Chart rendered at 3x resolution (HD)
3. Adds timestamp watermark
4. Downloads as PNG file

**File naming:** `[KPI-Name]-[Chart-Type]-[Date].png`

**Example:** `Payment-Processing-Trend-2026-02-16.png`

### Chart Interactions

| Action | Function |
|:-------|:---------|
| **Hover** | Show tooltip with exact values |
| **Click Legend** | Toggle series visibility |
| **Zoom** | Click and drag to zoom (line charts) |
| **Reset Zoom** | Double-click chart |
| **Download** | Export as HD PNG (3x resolution) |

### Chart Types Used

| Chart Type | Used In | Purpose |
|:-----------|:--------|:--------|
| **Line Chart** | Trends over time | Show continuous data |
| **Bar Chart** | Comparisons | Compare categories |
| **Area Chart** | Cumulative trends | Show volume over time |
| **Pie Chart** | Distribution | Show percentage breakdown |
| **Radar Chart** | Multi-metric overview | Compare multiple KPIs |
| **Stacked Bar** | Multi-part comparison | Show composition |
| **Histogram** | Distribution | Show frequency |

---

## 💾 DATA MANAGEMENT

### Editable KPIs (5 KPIs)

These KPIs store data in JSON files and support CRUD operations:

| KPI | File | Operations |
|:----|:-----|:-----------|
| **System Availability** | `system-availability-history.json` | Add / Edit / Delete |
| **Correct Invoices** | `correct-invoices-data.json` | Add / Edit / Delete |
| **Preliminary RCA** | `rca-entries.json` | Add / Edit / Delete |
| **Final RCA** | `final-rca-entries.json` | Add / Edit / Delete |
| **Governance** | `governance-deliveries.json` | Add / Edit / Delete |

### CRUD Operations

#### Create (Add New Entry)

**Button:** ➕ Add New

**Process:**
1. Click "Add New" button
2. Fill out form fields
3. Validate data
4. Click "Save"
5. Data saved to JSON file
6. Table refreshes

#### Read (View Entry)

**Button:** 👁️ View

**Process:**
1. Click "View" icon in table row
2. Modal opens with full details
3. All fields displayed
4. Click "Close" to exit

#### Update (Edit Entry)

**Button:** ✏️ Edit

**Process:**
1. Click "Edit" icon in table row
2. Form opens with current values
3. Modify fields
4. Click "Save"
5. Data updated in JSON file
6. Table refreshes

#### Delete (Remove Entry)

**Button:** 🗑️ Delete

**Process:**
1. Click "Delete" icon in table row
2. Confirmation dialog appears
3. Click "Confirm Delete"
4. Data removed from JSON file
5. Table refreshes

### Data Validation

**All editable forms include validation:**

| Field Type | Validation Rules |
|:-----------|:----------------|
| **Text** | Required, Max length |
| **Number** | Required, Min/max value, Positive |
| **Percentage** | 0-100 range |
| **Date** | Valid date, Not future date |
| **DateTime** | Valid datetime, Logical order |
| **Dropdown** | Required, Valid option |
| **Email** | Valid email format |

**Error Messages:**
- Red border on invalid field
- Error message below field
- Tooltip on hover
- Prevent save until valid

---

## 🎨 USER INTERFACE ELEMENTS

### Status Badges

| Status | Color | Badge | Threshold |
|:-------|:------|:------|:----------|
| **Excellent** | Green | 🟢 | ≥99.9% |
| **Good** | Blue | 🔵 | ≥99.5% |
| **Warning** | Yellow | 🟡 | ≥99.0% |
| **Critical** | Red | 🔴 | <99.0% |
| **N/A** | Gray | ⚫ | No data |

### Trend Indicators

| Trend | Icon | Meaning |
|:------|:-----|:--------|
| **Positive** | ↑ +2.5% | Improved from previous |
| **Negative** | ↓ -1.2% | Decreased from previous |
| **No Change** | → 0.0% | Same as previous |

### Icons Used

| Icon | Usage | Context |
|:-----|:------|:--------|
| 🏠 | Home | Dashboard link |
| 📊 | Charts | Analytics |
| 📄 | Reports | Reports page |
| ⚙️ | Settings | Configuration |
| 🔍 | Search | Search function |
| 📥 | Download | Export data |
| ↻ | Refresh | Reload data |
| ✏️ | Edit | Modify record |
| 🗑️ | Delete | Remove record |
| ➕ | Add | Create new |
| 👁️ | View | View details |
| 🔔 | Alerts | Notifications |
| ✓ | Success | Completed |
| ✗ | Error | Failed |

### Color Scheme

**Category Colors:**

| Category | Primary Color | Usage |
|:---------|:-------------|:------|
| **Infrastructure** | Teal (#00A69C) | System Availability |
| **Incident** | Purple (#6B2D7B) | Incident, RCA |
| **Billing** | Blue (#3B82F6) | Payment, Invoices |
| **Operations** | Orange (#F5A623) | Orders, Config |
| **Governance** | Green (#10B981) | Governance, RECON |

### Typography

| Element | Font | Size | Weight |
|:--------|:-----|:-----|:-------|
| **Page Title** | Inter | 32px | Bold (700) |
| **Section Title** | Inter | 24px | Semibold (600) |
| **Card Title** | Inter | 18px | Medium (500) |
| **Body Text** | Inter | 14px | Regular (400) |
| **Small Text** | Inter | 12px | Regular (400) |
| **Numbers** | Roboto Mono | Varies | Medium (500) |

---

## ⚙️ TECHNICAL FEATURES

### 1. Auto-Refresh

**Default:** Every 5 minutes  
**Configurable:** 1min / 5min / 10min / Off

**Process:**
- Background fetch API call
- No page reload required
- Updates only changed data
- Shows "Updated X minutes ago"

### 2. Connection Pooling

**Oracle Connection Pool:**
- Min connections: 4
- Max connections: 15
- Pool increment: 2
- Pool timeout: 120 seconds
- Queue timeout: 10 seconds

**Benefits:**
- Faster query execution
- Efficient resource usage
- Handles concurrent requests
- Auto-reconnect on failure

### 3. Query Timeout

**Timeouts by Module:**
- RCS KPI: 10 seconds
- CBOL: 60 seconds (longest)
- Other KPIs: 10-20 seconds

**Timeout Behavior:**
- Query cancelled automatically
- Connection properly closed
- Error message displayed
- Fallback to cached data

### 4. Error Handling

**User-Friendly Errors:**
- Database connection failed
- Query timeout exceeded
- No data available
- Invalid input
- Permission denied

**Error Display:**
- Toast notification (top-right)
- Error banner (top of page)
- Inline error message (forms)
- Fallback to sample data

### 5. Caching

**Next.js ISR (Incremental Static Regeneration):**
- RCS KPI: 5-minute cache
- Dashboard: No cache (always fresh)
- Reports: 10-minute cache

**Benefits:**
- Faster page loads
- Reduced database load
- Better scalability

### 6. Performance Optimization

**Techniques:**
- Lazy loading components
- Code splitting
- Image optimization
- Minified assets
- Gzip compression
- CDN delivery (if deployed)

### 7. Responsive Design

**Breakpoints:**
- Mobile: <640px
- Tablet: 640-1024px
- Desktop: >1024px

**Adaptive Layout:**
- Collapsible sidebar on mobile
- Stacked cards on small screens
- Responsive charts
- Touch-friendly buttons

### 8. Accessibility

**Features:**
- Keyboard navigation
- Screen reader support
- ARIA labels
- Focus indicators
- High contrast mode
- Skip to content link

---

## 📱 MOBILE FEATURES

### Mobile-Specific

| Feature | Mobile Behavior |
|:--------|:---------------|
| **Sidebar** | Collapsible drawer (hamburger menu) |
| **Cards** | Single column layout |
| **Charts** | Scrollable horizontally |
| **Tables** | Horizontal scroll + sticky first column |
| **Forms** | Full-width inputs |
| **Modals** | Full-screen on mobile |

### Touch Gestures

| Gesture | Action |
|:--------|:-------|
| **Tap** | Click/select |
| **Long Press** | Context menu |
| **Swipe Left** | Delete item |
| **Swipe Right** | Edit item |
| **Pinch Zoom** | Zoom chart (where supported) |

---

## 🔐 SECURITY FEATURES

### Data Protection

- **Database Credentials:** Stored in environment variables
- **Connection Encryption:** SSL/TLS for Oracle connections
- **SQL Injection Prevention:** All queries use bind parameters
- **Input Validation:** All user inputs validated
- **XSS Prevention:** React automatic escaping

### Authentication

**Note:** Current version does not have authentication. For production:

**Planned Features:**
- SSO integration (SAML/OAuth)
- Role-based access control (RBAC)
- Audit logging
- Session management

---

## 📊 SUMMARY OF FEATURES

### Total Features

| Category | Count |
|:---------|:------|
| **KPI Pages** | 15 pages |
| **Charts** | 50+ charts |
| **Reports** | 9 pre-built reports |
| **Data Tables** | 20+ tables |
| **Editable KPIs** | 5 with CRUD |
| **API Endpoints** | 30+ endpoints |
| **Database Tables** | 12 tables |
| **JSON Files** | 5 files |

### Button & Action Summary

**Buttons Used:**
- Dashboard: 20+ buttons/controls
- KPI Pages: 15+ buttons per page
- Reports: 10+ buttons
- Forms: 5-10 buttons per form

**Total Interactive Elements:** 200+ buttons, links, and controls

---

## 🎯 USER WORKFLOWS

### Common User Journeys

#### 1. **Check KPI Status (Daily)**
```
Dashboard → View Summary Cards → Check Critical KPIs → Click Details → View Trend
```

#### 2. **Generate Weekly Report**
```
Reports → Select Weekly Executive → Choose Date Range → Generate PDF → Download
```

#### 3. **Add NOC Escalation Entry**
```
Sidebar → NOC Escalation → Add New → Fill Form → Save → View in Table
```

#### 4. **Analyze Payment Trends**
```
Dashboard → Payment KPI → Select Monthly View → Export Chart → Download PNG
```

#### 5. **Update Correct Invoices Data**
```
Sidebar → Correct Invoices → Click Edit → Update Values → Save Changes
```

---

## 📞 SUPPORT & HELP

### In-App Help

**Help Button:** ❓ (Bottom-right)

**Opens:**
- User Guide
- Video Tutorials
- FAQs
- Contact Support
- Keyboard Shortcuts

### Keyboard Shortcuts

| Shortcut | Action |
|:---------|:-------|
| `Ctrl + /` | Open search |
| `Ctrl + B` | Toggle sidebar |
| `Ctrl + R` | Refresh data |
| `Ctrl + E` | Export current page |
| `Ctrl + D` | Go to dashboard |
| `Ctrl + ,` | Open settings |
| `Esc` | Close modal/panel |

---

## 🚀 CONCLUSION

This KPI-SLA Reporting Tool provides a **comprehensive solution** for monitoring and reporting on 15 key performance indicators across 5 operational categories.

**Key Strengths:**
- ✅ Real-time data from Oracle databases
- ✅ Interactive visualizations with HD export
- ✅ Editable KPIs with full CRUD support
- ✅ Pre-built reports for all stakeholders
- ✅ Responsive design (desktop/tablet/mobile)
- ✅ Professional UI with intuitive navigation
- ✅ Robust error handling and graceful degradation

**Total Functionality:**
- 15 KPI monitoring pages
- 50+ interactive charts
- 9 pre-built reports
- 20+ data tables
- 5 editable KPI modules
- 30+ API endpoints
- Real-time auto-refresh
- HD chart export capability

---

**Created By:** Digital COE Gen AI Team - Amdocs  
**Primary Developer:** Sanjeev Babbar  
**Documentation Date:** February 16, 2026

**🎉 End of Feature Documentation**
