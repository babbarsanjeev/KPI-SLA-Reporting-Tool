# KPI/SLA Reporting Tool

**Digital COE Gen AI Team - Amdocs**  
**Creator:** Sanjeev Babbar  
**Last Updated:** February 20, 2026

A comprehensive platform for monitoring and reporting on Key Performance Indicators (KPIs) and Service Level Agreements (SLAs) for Liberty Latin America Customer Operations.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [KPIs Tracked](#kpis-tracked)
- [KPI Details & Thresholds](#kpi-details--thresholds)
- [Database Schema](#database-schema)
- [Quick Start](#quick-start)
- [Database Configuration](#database-configuration)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Data Storage](#data-storage)
- [Query Optimization](#query-optimization)
- [Chart Download](#chart-download)
- [Reports](#reports)

## ✨ Features

### Dashboard & Visualization
- **Real-time KPI Monitoring** - Track 15+ key operational metrics from Oracle Database
- **Interactive Charts** - Area charts, bar charts, line charts, pie charts, radar charts
- **HD Chart Export** - Download any chart/visual as HD PNG for presentations
- **Category-based Filtering** - Filter by Infrastructure, Incident, Billing, Operations, Governance
- **Status Indicators** - Visual status badges (Excellent, Good, Warning, Critical)
- **Trend Analysis** - Historical trends with percentage changes
- **Analytics Page** - Deep dive with Overall Score (weighted by KPI status: Excellent=100, Good=85, Warning=65, Critical=40), Improving/Declining/At Risk counts, category performance (0–100 scale), trend and gap charts. Collapsible **How scores are calculated** section explains methodology.

### KPI Pages
| Page | Description |
|:-----|:------------|
| **System Availability** | Infrastructure and application availability per site |
| **Incident Escalation** | NOC monitoring alerts escalation within 60 min SLA |
| **App Config Management** | PCAT configuration delivery quality and TAT |
| **Bill Cycle** | M20-DC and M01-ANU billing cycle KPIs |
| **Correct Invoices** | Invoice accuracy tracking with inline editing |
| **Order Fallout** | Monthly order fallout rates and trends |
| **Payment** | Weekly payment processing success rates |
| **CBOL Channel** | Bank-wise payment analysis for DC CBOL |
| **Recharges** | Daily recharge transaction volumes |
| **Journals** | Journal feed file vs DB reconciliation |
| **Preliminary RCA** | 24-hour RCA turnaround tracking |
| **Final RCA** | 7-business-day RCA delivery tracking |
| **Governance** | Report delivery and meeting compliance |

### Reports Module
Reports use **compact tabs** (e.g. Weekly Exec, Exec Summary) and a **date range** selector (This week, This month, Last 7/14/30/60/90 days). Available reports:

- **Weekly Executive Report** - Snapshot of all defined KPIs with traffic-light status (Excellent/Good/Warning/Critical). Total KPIs = all definitions + Pending Orders when available.
- **Executive Summary** - KPI/SLA table with target, weekly values (Week 06/07/08), **editable** column names and cell values, **Trending** dropdown (Up / Down / Stable) per row, and Notes. **Presentation view** for a slide-ready layout (white background, high contrast). **Export CSV** for Excel/PowerPoint. **Download HD** and **Print / PDF** for copying into slides.
- **Monthly Performance Report** - Month-over-month comparison; **last 6 months** of order success rate trend only.
- **Order Fallout Report** - Monthly fallout rate with AMD/LLA breakdown; uses **last 12 months** (most recent data).
- **Pending Orders Report** - Day-over-day pending order trends.
- **Order Status by Market** - DC vs ANU order closure rates; **last 14 days** only; clear axis labels and closure %.
- **Bill Cycle KPI Report** - M20-DC and M01-ANU billing metrics; chart has clear axis labels (Period, Total) and readability improvements.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                   Frontend (Next.js 14 App Router)              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │Dashboard │  │KPI Pages │  │Analytics │  │ Reports  │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└────────────────────────────┬────────────────────────────────────┘
                             │ API Routes
┌────────────────────────────┴────────────────────────────────────┐
│                    Backend (Next.js API Routes)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │Dashboard │  │KPI APIs  │  │Reports   │  │Governance│        │
│  │   API    │  │ (15 KPIs)│  │   API    │  │   API    │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└───────┬─────────────────────────────┬───────────────────────────┘
        │                             │
┌───────┴───────┐           ┌─────────┴─────────┐
│ Oracle DB     │           │  JSON Files       │
│ DC-PROD-CUST  │           │  (Local Storage)  │
│ DC-PROD-CTLG  │           │                   │
└───────────────┘           └───────────────────┘
```

### Tech Stack
- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Charts:** Recharts
- **Icons:** Lucide React
- **Database:** Oracle 19c (oracledb driver with Instant Client)
- **Export:** html2canvas

---

## 📊 KPIs Tracked

| # | KPI Name | Category | SLA Target | Source |
|:-:|:---------|:---------|:-----------|:-------|
| 1 | System Availability | Infrastructure | 99.5% | JSON |
| 2 | Incident Escalation | Incident | 100% (≤60 min) | Oracle DB |
| 3 | App Config Management | Operations | 90% | Oracle DB |
| 4 | Bill Cycle | Billing | 100% | Oracle DB |
| 5 | Correct Invoices | Billing | 93% | JSON |
| 6 | Order Fallout | Operations | <1% | Oracle DB |
| 7 | Payment Success | Billing | 99.5% | Oracle DB |
| 8 | CBOL Channel | Billing | 99.5% | Oracle DB |
| 9 | Recharges | Billing | 99.5% | Oracle DB |
| 10 | Journals Delivery | Billing | 100% | Oracle DB |
| 11 | Monthly RCS | Billing | 100% | Oracle DB |
| 12 | Collection | Billing | 100% | Oracle DB |
| 13 | Preliminary RCA | Incident | 98% (24 hrs) | JSON |
| 14 | Final RCA | Incident | 98% (7 days) | JSON |
| 15 | Governance | Governance | 100% | JSON |

---

## 📈 KPI Details & Thresholds

### 1. System Availability - App & Infra

| Property | Value |
|:---------|:------|
| **SLA Target** | 99.5% |
| **Excellent** | ≥99.9% |
| **Good** | ≥99.5% |
| **Warning** | ≥99.0% |
| **Critical** | <99.0% |
| **Data Source** | JSON (system-availability-history.json) |
| **Business Units** | DC, ANU, JAM, BAR |
| **Description** | Systems Applications and Infrastructure Availability - uptime measurement |

---

### 2. Incident Escalation (NOC Monitoring Alerts)

| Property | Value |
|:---------|:------|
| **SLA Target** | 100% escalation within 60 minutes |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Business Units** | Jamaica, Barbados, DC |

#### Database Table: `KPI_NOC_ESCALATION_DATA`

| Column | Data Type | Description |
|:-------|:----------|:------------|
| ID | VARCHAR2(100) | Primary Key - Unique identifier |
| ISSUE | VARCHAR2(2000) | Issue/alert description |
| ENTRY_DATE | DATE | Date of the incident |
| ACCOUNT | VARCHAR2(50) | Business unit (Jamaica, Barbados, DC) |
| RESPONSIBILITY | VARCHAR2(50) | NAR (Non-Amdocs) or Amdocs |
| CAUGHT_BY | VARCHAR2(100) | Who identified (Monitoring, Customer, etc.) |
| ALERT_TIME | VARCHAR2(20) | Time alert was raised |
| REPORTED_TIME | VARCHAR2(20) | Time incident was reported/escalated |
| REPORTED_BY | VARCHAR2(100) | Person who reported |
| COMMENTS | VARCHAR2(2000) | Additional comments |
| ACTIVITY_ON_LLA_SIDE | VARCHAR2(2000) | Actions taken on LLA side |
| CREATED_AT | TIMESTAMP | Record creation timestamp |
| UPDATED_AT | TIMESTAMP | Last update timestamp |

#### Indexes
```sql
CREATE INDEX IDX_NOC_ESC_DATE ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE);
CREATE INDEX IDX_NOC_ESC_ACCOUNT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ACCOUNT);
CREATE INDEX IDX_NOC_ESC_DATE_ACCT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE, ACCOUNT);
```

---

### 3. App Config Management (PCAT)

| Property | Value |
|:---------|:------|
| **SLA Target** | 90% |
| **Excellent** | ≥95% |
| **Good** | ≥90% |
| **Warning** | ≥85% |
| **Critical** | <85% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |

#### Database Table: `PCAT_KPI_DATA`

| Column | Data Type | Description |
|:-------|:----------|:------------|
| JIRA_AM_REQUEST | VARCHAR2(50) | JIRA ticket number |
| SUMMARY | VARCHAR2(500) | Request summary |
| RECEIVED_DATE | DATE | Date request received |
| REQUEST_TYPE | VARCHAR2(50) | Type of configuration request |
| PRIORITY | VARCHAR2(20) | Priority level (High, Medium, Low) |
| START_DATE | DATE | Work start date |
| DELIVERY_DATE | DATE | Delivery completion date |
| STATUS | VARCHAR2(50) | Status (Completed, Pending, Closed) |
| PCAT_REMARK | VARCHAR2(500) | PCAT team remarks |
| SLA_PERCENT | NUMBER | SLA compliance percentage |
| CREATED_DATE | TIMESTAMP | Record creation timestamp |
| LAST_UPDATED | TIMESTAMP | Last update timestamp |

---

### 4. Bill Cycle

| Property | Value |
|:---------|:------|
| **SLA Target** | 100% |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Bill Cycles** | M20-DC, M01-ANU |

#### Database Tables

**Table: `M20_DC_BILL_KPI`** (Dutch Caribbean)

| Column | Data Type | Description |
|:-------|:----------|:------------|
| ACCOUNT_KPI_ID | NUMBER | KPI identifier (1119, 1141, 1142) |
| RESULT_TYPE | VARCHAR2(50) | Result type |
| VALUES_1 | NUMBER | KPI value |
| START_DATE | DATE | Billing cycle start |
| END_DATE | DATE | Billing cycle end |
| REPORT_RUN_DATE | DATE | Report generation date |

**Table: `M01_ANU_BILL_KPI`** (Antigua)

| Column | Data Type | Description |
|:-------|:----------|:------------|
| ACCOUNT_KPI_ID | NUMBER | KPI identifier (1180, 1181, 1182) |
| RESULT_TYPE | VARCHAR2(50) | Result type |
| VALUES_1 | NUMBER | KPI value |
| START_DATE | DATE | Billing cycle start |
| END_DATE | DATE | Billing cycle end |
| REPORT_RUN_DATE | DATE | Report generation date |

#### KPI ID Mappings
| Bill Cycle | Pre-Bill AMD | Pre-Bill LLA | AMD Billing Execution |
|:-----------|:-------------|:-------------|:---------------------|
| M20-DC | 1119 | 1141 | 1142 |
| M01-ANU | 1180 | 1181 | 1182 |

---

### 5. Correct Invoices

| Property | Value |
|:---------|:------|
| **SLA Target** | 93% |
| **Excellent** | ≥98% |
| **Good** | ≥93% |
| **Warning** | ≥90% |
| **Critical** | <90% |
| **Data Source** | JSON (correct-invoices-data.json) |
| **Description** | Percentage of correct invoices delivered on time |

---

### 6. Order Fallout Rate

| Property | Value |
|:---------|:------|
| **SLA Target** | <1% |
| **Excellent** | ≤0.5% |
| **Good** | ≤1.0% |
| **Warning** | ≤1.5% |
| **Critical** | >1.5% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Note** | Lower is better (inverted comparison) |

#### Database Tables

**Table: `DASH_ORDER_FALLOUT`**

| Column | Data Type | Description |
|:-------|:----------|:------------|
| MONTH_M | VARCHAR2(10) | Month (MM/YYYY) |
| TOT_ORDER_CNT | NUMBER | Total orders count |
| TOT_ORD_PEN_WP1 | NUMBER | Total pending WP1 |
| AMD_NODE_ORD_WP1 | NUMBER | Amdocs pending WP1 |
| LLA_NODE_ORD_WP1 | NUMBER | LLA pending WP1 |
| TOT_ORD_PEN_WP2 | NUMBER | Total pending WP2 |
| AMD_NODE_ORD_WP2 | NUMBER | Amdocs pending WP2 |
| LLA_NODE_ORD_WP2 | NUMBER | LLA pending WP2 |
| TOT_ORD_PEN | NUMBER | Total pending orders |
| TOT_AMD_NODE_ORD | NUMBER | Total Amdocs pending |
| TOT_LLA_NODE_ORD | NUMBER | Total LLA pending |
| TOT_PER_PEN_ORD | VARCHAR2(10) | Total % pending |
| TOT_AMD_NODE_ORD_PER | VARCHAR2(10) | Amdocs % pending |
| TOT_LLA_NODE_ORD_PER | VARCHAR2(10) | LLA % pending |
| RUN_DATE | DATE | Report run date |
| START_DATE | DATE | Period start |
| END_DATE | DATE | Period end |

**Table: `TMP_OVERALL_PEND_SVC_ORDERS`**

| Column | Data Type | Description |
|:-------|:----------|:------------|
| REPORT_DATE | DATE | Report date |
| TOTAL_PENDING_ORDERS | NUMBER | Total pending |
| AMD_NODE_ANU | NUMBER | Amdocs pending - ANU |
| AMD_NODE_DC | NUMBER | Amdocs pending - DC |
| LLA_NODE_ANU | NUMBER | LLA pending - ANU |
| LLA_NODE_DC | NUMBER | LLA pending - DC |

**Table: `TMP_ORDER_STATUS_BY_MKT`**

| Column | Data Type | Description |
|:-------|:----------|:------------|
| ORDER_DATE | DATE | Order date |
| MARKET | VARCHAR2(10) | Market (DC, ANU) |
| TOTAL_ORDERS | NUMBER | Total orders |
| CLOSED_ORDERS | NUMBER | Closed orders |
| PENDING_ORDERS | NUMBER | Pending orders |

---

### 7. Payment Processing Success Rate

| Property | Value |
|:---------|:------|
| **SLA Target** | 99.5% |
| **Excellent** | ≥99.9% |
| **Good** | ≥99.5% |
| **Warning** | ≥99.0% |
| **Critical** | <99.0% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Frequency** | Weekly |

#### Database Table: `PAY_KPI_DASH`

| Column | Data Type | Description |
|:-------|:----------|:------------|
| FROM_DATE | DATE | Week start date |
| TO_DATE1 | DATE | Week end date |
| TOT_COUNT | NUMBER | Total transactions |
| SUCCESS_CNT | NUMBER | Successful transactions |
| FAILURE_CNT | NUMBER | Failed transactions |
| SUCCESS_PER | VARCHAR2(10) | Success percentage |
| FAIL_PER | VARCHAR2(10) | Failure percentage |
| REPORT_RUN_DATE | DATE | Report generation date |

---

### 8. CBOL Channel Analysis

| Property | Value |
|:---------|:------|
| **SLA Target** | 99.5% |
| **Excellent** | ≥99.9% |
| **Good** | ≥99.5% |
| **Warning** | ≥99.0% |
| **Critical** | <99.0% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CTLG |
| **Schema** | CBS_OWNER |

#### Database Tables

**Table: `UTS_CBOL_FILES`**

| Column | Data Type | Description |
|:-------|:----------|:------------|
| FILE_ID | NUMBER | Primary key |
| CREATE_DT | DATE | File creation date |
| SENDER | VARCHAR2(50) | Bank/sender name |

**Table: `UTS_CBOL_DATA`**

| Column | Data Type | Description |
|:-------|:----------|:------------|
| FILE_ID | NUMBER | Foreign key to UTS_CBOL_FILES |
| STATUS | NUMBER | Transaction status (0=Success) |
| STATUS_MSG | VARCHAR2(200) | Status message |
| TRANS_AMT | VARCHAR2(20) | Transaction amount (cents) |

---

### 9. Recharges Processing

| Property | Value |
|:---------|:------|
| **SLA Target** | 99.5% |
| **Excellent** | ≥99.9% |
| **Good** | ≥99.5% |
| **Warning** | ≥99.0% |
| **Critical** | <99.0% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Frequency** | Daily |

#### Database Table: `TMP_RECHARGE_COUNT_BY_SRC`

| Column | Data Type | Description |
|:-------|:----------|:------------|
| RECHARGE_DATE | DATE | Recharge date |
| RECHARGE_SOURCE_ID | NUMBER | Source/channel ID |
| RECHARGE_SOURCE | VARCHAR2(100) | Source/channel name |
| RECHARGE_COUNT | NUMBER | Number of recharges |

---

### 10. Journals Delivery

| Property | Value |
|:---------|:------|
| **SLA Target** | 100% |
| **Excellent** | 100% |
| **Good** | ≥99% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | Oracle DB |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Description** | Journal feed file vs DB reconciliation |

#### Database Table: `LLA_JNL_FEED_HIST`

| Column | Data Type | Description |
|:-------|:----------|:------------|
| JNL_SUBCYCLE_END_DT | DATE | Journal subcycle end date |
| JNL_COMPLETION_DT | DATE | Completion date |
| FILE_NAME | VARCHAR2(200) | Feed file name |
| FILE_DETAIL | VARCHAR2(500) | File details |
| RECORD_COUNT_DB | NUMBER | Record count in DB |
| FEED_FILE_AMOUNT | NUMBER | Amount from feed file |
| DB_AMOUNT | NUMBER | Amount in database |

---

### 11. Monthly RCS (Rich Communication Services)

| Property | Value |
|:---------|:------|
| **SLA Target** | 100% (Always Met) |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | Oracle DB (MON_RCS_KPI_DASH) |
| **Database** | DC-PROD-CUST |

**Description:** Monitors RC Execution, Account Execution, and Total Revenue metrics. This KPI is always shown as 100% in the dashboard as per business requirement.

#### Database Schema (MON_RCS_KPI_DASH)

| Column | Type | Description |
|:-------|:-----|:------------|
| ACCOUNT_KPI_ID | NUMBER | KPI ID (1437=RC Execution, 1438=Account Execution, 1439=Total Revenue) |
| RESULT_TYPE | VARCHAR2 | Result type (Actuals) |
| VALUES_1 | NUMBER | KPI value |
| START_DATE | DATE | Period start date |
| END_DATE | DATE | Period end date |
| REPORT_RUN_DATE | DATE | Report run timestamp |

#### API Endpoints

- **GET** `/api/kpi/rcs?action=all` - Fetch all RCS data with summary and trends
- **GET** `/api/kpi/rcs?action=summary` - Get summary statistics
- **GET** `/api/kpi/rcs?action=trend&months=12` - Get monthly trend data
- **GET** `/api/kpi/rcs?action=kpiIds` - Get available KPI IDs
- **GET** `/api/kpi/rcs?action=byKpiId&kpiId=1437` - Get data for specific KPI ID

---

### 12. Collection (RECON - Reconciliation)

| Property | Value |
|:---------|:------|
| **SLA Target** | 99% Success Rate |
| **Excellent** | 100% |
| **Good** | ≥99% |
| **Warning** | ≥95% |
| **Critical** | <90% |
| **Data Source** | Oracle DB (RECON_KPI_DASH) |
| **Database** | DC-PROD-CUST |

**Description:** Monitors the collection reconciliation process success rate. Shows the percentage of accounts successfully reconciled against the total accounts processed.

#### Database Schema (RECON_KPI_DASH)

| Column | Type | Description |
|:-------|:-----|:------------|
| FROM_DATE | DATE | Period start date |
| TO_DATE1 | DATE | Period end date |
| TOT_COUNT | NUMBER | Total accounts processed |
| SUCCESS_CNT | NUMBER | Successfully reconciled accounts |
| FAILURE_CNT | NUMBER | Failed reconciliation count |
| SUCCESS_PER | NUMBER | Success percentage |
| FAIL_PER | NUMBER | Failure percentage |
| REPORT_RUN_DATE | DATE | Report run timestamp |

#### API Endpoints

- **GET** `/api/kpi/recon?action=all` - Fetch all RECON data with summary and trends
- **GET** `/api/kpi/recon?action=summary` - Get summary statistics
- **GET** `/api/kpi/recon?action=weekly&weeks=16` - Get weekly trend data
- **GET** `/api/kpi/recon?action=monthly&months=12` - Get monthly trend data
- **GET** `/api/kpi/recon?action=recent&limit=50` - Get recent records

---

### 13. Preliminary RCA

| Property | Value |
|:---------|:------|
| **SLA Target** | 98% delivery within 24 hours |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | JSON (rca-entries.json) |
| **Severity Scope** | S1 (Critical), S2 (High) |
| **Business Units** | DC, JAM, CAY, BAR, ANU |

#### JSON Schema
```json
{
  "id": "string",
  "issueId": "string (e.g., IN15224290)",
  "summary": "string",
  "severity": "S1 | S2",
  "businessUnit": "DC | JAM | CAY | BAR | ANU",
  "issueDateTime": "ISO8601",
  "rcaDeliveryDateTime": "ISO8601",
  "hoursToDeliver": "number",
  "slaStatus": "met | breached",
  "notes": "string"
}
```

---

### 14. Final RCA

| Property | Value |
|:---------|:------|
| **SLA Target** | 98% delivery within 7 business days |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | JSON (final-rca-entries.json) |
| **Linked To** | Preliminary RCA |

---

### 15. Governance (Reporting)

| Property | Value |
|:---------|:------|
| **SLA Target** | 100% |
| **Excellent** | 100% |
| **Good** | ≥98% |
| **Warning** | ≥95% |
| **Critical** | <95% |
| **Data Source** | JSON (governance-deliveries.json) |
| **Description** | Reports executed on planned day |

---

## 🗄️ Database Schema

### Production Databases

| Database ID | Name | Host | Port | Service | Schema |
|:------------|:-----|:-----|:-----|:--------|:-------|
| DC-PROD-CUST | DC Production CUST | 192.168.247.59 | 1521 | CUST1 | CBS_OWNER |
| DC-PROD-CTLG | DC Production CTLG | 192.168.247.57 | 1521 | ctlg_svc | CBS_OWNER |
| DC-TEST-CUST | DC Test CUST | 172.30.161.48 | 1521 | cust1_svc | CBS_OWNER |

### Complete Table Reference

| Table Name | KPI | Database |
|:-----------|:----|:---------|
| `KPI_NOC_ESCALATION_DATA` | Incident Escalation | DC-PROD-CUST |
| `PCAT_KPI_DATA` | App Config Management | DC-PROD-CUST |
| `M20_DC_BILL_KPI` | Bill Cycle (DC) | DC-PROD-CUST |
| `M01_ANU_BILL_KPI` | Bill Cycle (ANU) | DC-PROD-CUST |
| `DASH_ORDER_FALLOUT` | Order Fallout | DC-PROD-CUST |
| `TMP_OVERALL_PEND_SVC_ORDERS` | Pending Orders | DC-PROD-CUST |
| `TMP_ORDER_STATUS_BY_MKT` | Order Status by Market | DC-PROD-CUST |
| `PAY_KPI_DASH` | Payment Success | DC-PROD-CUST |
| `TMP_RECHARGE_COUNT_BY_SRC` | Recharges | DC-PROD-CUST |
| `LLA_JNL_FEED_HIST` | Journals Delivery | DC-PROD-CUST |
| `UTS_CBOL_FILES` | CBOL Channel | DC-PROD-CTLG |
| `UTS_CBOL_DATA` | CBOL Channel | DC-PROD-CTLG |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20.x
- Oracle Instant Client 19.x or higher (C:\oracle\instantclient_19_12)
- Access to DC-PROD-CUST Oracle database

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd kpi-sla-reporting-tool

# Install dependencies
npm install

# Run development server
npm run dev

# Access the application
# http://localhost:3000
```

### Build for Production

```bash
# Build
npm run build

# Start production server
npm start
```

## 🗄️ Database Configuration

### Oracle Connection
```typescript
// lib/db/oracle-config.ts
{
  host: '172.30.161.48',
  port: 1521,
  service: 'cust1_svc',
  user: 'cbs_owner',
  password: '****'
}
```

### Connection Pool Settings
```typescript
{
  poolMin: 2,          // Minimum connections
  poolMax: 10,         // Maximum connections
  poolIncrement: 1,    // Add one at a time
  poolTimeout: 60,     // Close idle after 60s
  queueTimeout: 30000  // Wait 30s for connection
}
```

---

## 🔧 Query Optimization

### Performance Best Practices Implemented

| Feature | Implementation |
|:--------|:---------------|
| **Connection Pooling** | Pool with min=2, max=10 connections |
| **Query Timeouts** | 15-60 second limits prevent runaway queries |
| **ROWNUM Limits** | All queries capped (max 2000 rows) |
| **Bind Variables** | Parameterized queries for cursor caching |
| **Parallel Execution** | Promise.all() for concurrent queries |
| **Connection Cleanup** | finally blocks ensure proper cleanup |
| **Slow Query Logging** | Queries >5 seconds are logged |
| **Index Usage** | Date and account columns indexed |

### Recommended DBA Indexes

```sql
-- NOC Escalation table indexes
CREATE INDEX IDX_NOC_ESC_DATE ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE);
CREATE INDEX IDX_NOC_ESC_ACCOUNT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ACCOUNT);
CREATE INDEX IDX_NOC_ESC_DATE_ACCT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE, ACCOUNT);
```

---

## 📚 API Documentation

### Dashboard API
```
GET /api/dashboard
```
Returns all KPI values with status, trend, and metadata.

### KPI APIs
| Endpoint | Description |
|:---------|:------------|
| `GET /api/kpi/ordering` | Pending orders and fallout data |
| `GET /api/kpi/payment` | Payment success rates |
| `GET /api/kpi/billing` | Bill cycle KPIs |
| `GET /api/kpi/recharges` | Recharge transactions |
| `GET /api/kpi/cbol` | CBOL channel analysis |
| `GET /api/kpi/journals` | Journals delivery |
| `GET /api/kpi/noc-escalation` | NOC escalation KPI |
| `GET /api/kpi/app-config` | PCAT configuration KPIs |
| `GET /api/kpi/correct-invoices` | Invoice accuracy (CRUD) |
| `GET /api/kpi/rca` | Preliminary RCA tracking |
| `GET /api/kpi/final-rca` | Final RCA tracking |
| `GET /api/governance` | Governance deliveries |

### Reports API
```
GET /api/reports?type={report-type}&range={date-range}
```

Report Types: `weekly-executive`, `executive-summary-table`, `monthly-performance`, `order-fallout`, `pending-orders`, `order-status-market`, `bill-cycle`.  
Query param `range`: `week`, `month`, `7d`, `14d`, `30d`, `60d`, `90d`.

---

## 📁 Project Structure

```
kpi-sla-reporting-tool/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── dashboard/            # Main dashboard API
│   │   ├── kpi/                  # Individual KPI APIs
│   │   │   ├── ordering/
│   │   │   ├── payment/
│   │   │   ├── billing/
│   │   │   ├── recharges/
│   │   │   ├── cbol/
│   │   │   ├── journals/
│   │   │   ├── noc-escalation/
│   │   │   ├── app-config/
│   │   │   ├── correct-invoices/
│   │   │   ├── rca/
│   │   │   └── final-rca/
│   │   ├── governance/           # Governance API
│   │   └── reports/              # Reports API
│   ├── kpi/                      # KPI Pages
│   │   ├── noc-escalation/
│   │   ├── app-config/
│   │   ├── bill-cycle/
│   │   ├── correct-invoices/
│   │   ├── ordering/
│   │   ├── payment/
│   │   ├── cbol/
│   │   ├── recharges/
│   │   ├── journals/
│   │   ├── rca/
│   │   ├── final-rca/
│   │   └── governance/
│   ├── analytics/                # Analytics page
│   ├── reports/                  # Reports page
│   ├── definitions/              # KPI definitions page
│   ├── page.tsx                  # Main dashboard
│   └── layout.tsx                # Root layout
├── components/                   # React Components
│   ├── ChartDownloadWrapper.tsx  # HD chart export wrapper
│   ├── ChartCard.tsx             # Chart container
│   ├── DashboardLayout.tsx       # Layout with sidebar
│   ├── Sidebar.tsx               # Navigation sidebar
│   ├── KPICard.tsx               # KPI display card
│   ├── OverviewChart.tsx         # Radar chart
│   ├── TrendChart.tsx            # Trend line chart
│   └── SummaryCards.tsx          # Summary statistics
├── data/                         # Data & Configuration
│   ├── kpi-definitions.ts        # KPI metadata & thresholds
│   ├── sample-data.ts            # Fallback sample data
│   ├── correct-invoices-data.json
│   ├── rca-entries.json
│   ├── final-rca-entries.json
│   ├── governance-deliveries.json
│   ├── governance-reports.json
│   └── system-availability-history.json
├── lib/                          # Utilities & Services
│   ├── db/                       # Database Layer
│   │   ├── oracle-client.ts      # Connection pool
│   │   ├── oracle-config.ts      # DB configuration
│   │   ├── ordering-queries.ts   # Order KPI queries
│   │   ├── payment-queries.ts    # Payment queries
│   │   ├── billing-queries.ts    # Billing queries
│   │   ├── recharges-queries.ts  # Recharge queries
│   │   ├── cbol-queries.ts       # CBOL queries
│   │   ├── journals-queries.ts   # Journals queries
│   │   └── app-config-queries.ts # App config queries
│   ├── noc-escalation/           # NOC Escalation module
│   │   ├── db-queries.ts
│   │   └── types.ts
│   ├── governance/               # Governance module
│   ├── rca/                      # RCA module
│   ├── final-rca/                # Final RCA module
│   ├── chart-download.ts         # HD export utility
│   ├── api.ts                    # API client
│   └── utils.ts                  # Helper functions
├── types/                        # TypeScript Types
│   └── kpi.ts                    # KPI type definitions
├── Reference data/               # Reference SQL & data files
│   ├── KPI_NOC_ESCALATION_DATA_DDL.sql
│   ├── 2025.csv
│   └── 2026.csv
└── docs/                         # Documentation
    └── KPI_DOCUMENTATION.md
```

---

## 💾 Data Storage

### Oracle Database (Live Data)
- Ordering KPIs (Pending Orders, Fallout, Status by Market)
- Payment KPIs (Weekly Success Rate)
- CBOL Channel Analysis
- Billing KPIs (M20-DC, M01-ANU)
- Recharges (Daily by Channel)
- Journals Delivery
- NOC Escalation
- App Config (PCAT)

### JSON Files (Editable Data)
| File | Purpose |
|:-----|:--------|
| `correct-invoices-data.json` | Invoice accuracy data (editable) |
| `rca-entries.json` | Preliminary RCA entries |
| `final-rca-entries.json` | Final RCA entries |
| `governance-deliveries.json` | Governance deliveries |
| `governance-reports.json` | Governance report schedule |
| `system-availability-history.json` | System availability logs |

---

## 📸 Chart Download

All charts support HD export with the following features:

- **3x Scale** - High resolution for presentations
- **PNG Format** - Universal compatibility
- **Watermark** - Includes timestamp and source
- **One-click** - Download button on every chart

### Usage
Click **Download HD** on any chart to export as HD PNG. For the **Executive Summary** report, switch to **Presentation view** first for a clear, slide-ready table, then use Download HD or **Print / PDF** to copy into presentation slides; or use **Export CSV** to open in Excel and paste into PowerPoint.

---

## 📄 License

Copyright © 2026 Amdocs - Digital COE Gen AI Team. All rights reserved.

---

**Built with ❤️ by Digital COE Gen AI Team - Amdocs**  
**Primary Developer:** Sanjeev Babbar
