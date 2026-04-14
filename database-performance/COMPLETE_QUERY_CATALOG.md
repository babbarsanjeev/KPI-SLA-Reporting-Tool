# 🗃️ COMPLETE QUERY CATALOG FOR DBA REVIEW

**Application:** KPI-SLA Reporting Tool  
**Purpose:** Every single SQL query executed by the application  
**Database:** DC-PROD-CUST (Primary), DC-PROD-CTLG (CBOL)  
**Schema:** CBS_OWNER  
**Created By:** Digital COE Gen AI Team - Amdocs  
**Date:** February 16, 2026

---

## 📋 OVERVIEW

This document contains **EVERY SQL query** executed by the KPI-SLA Reporting Tool, organized by:
- KPI Module
- Query purpose (latest/trend/summary/filtered)
- Filter criteria used
- Bind parameters
- Expected indexes
- Execution frequency

**Total Queries:** 60+ unique queries across 10 KPI modules

---

## 🎯 QUERY EXECUTION PATTERNS

### When Queries Are Executed

| User Action | Queries Triggered | Frequency |
|:------------|:-----------------|:----------|
| **Load Dashboard** | All KPI summary queries (24 queries in parallel) | Every page load + auto-refresh (5 min) |
| **Click KPI Page** | KPI-specific queries (3-6 queries) | Every KPI page visit |
| **Change Time Filter** | Filtered query (1 query) | On filter change |
| **Custom Date Range** | Date-filtered query (1 query) | On date selection |
| **Load Reports** | Report-specific queries (varies) | On report generation |

### Query Types Summary

| Type | Count | Purpose |
|:-----|:------|:--------|
| **Latest Record** | 15 queries | Get most recent data |
| **Limited List** | 20 queries | Get last N records |
| **Date Range** | 12 queries | Filter by date range |
| **Aggregation** | 8 queries | Calculate statistics |
| **Trend** | 10 queries | Get historical trends |
| **Filtered** | 5 queries | Apply multiple filters |

---

## 📊 MODULE 1: RCS KPI (Monthly RCS)

**File:** `lib/db/rcs-queries.ts`  
**Table:** `CBS_OWNER.MON_RCS_KPI_DASH`  
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 1.1: Get Latest RCS Records

**Function:** `getRCSKPIData(limit)`  
**Purpose:** Fetch most recent RCS KPI records  
**Default Limit:** 50  
**Execution:** Dashboard load, RCS page load

```sql
SELECT * FROM (
  SELECT 
    ACCOUNT_KPI_ID,
    RESULT_TYPE,
    VALUES_1,
    START_DATE,
    END_DATE,
    REPORT_RUN_DATE
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
  ORDER BY REPORT_RUN_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 50, max: 100)

**Filter Criteria:**
- `REPORT_RUN_DATE IS NOT NULL` - Only completed reports
- `ORDER BY REPORT_RUN_DATE DESC` - Most recent first
- `ROWNUM <= :limit` - Limit result set

**Required Index:** `IDX_RCS_REPORT_DATE` on `REPORT_RUN_DATE`

**Current Performance:** 8-34 seconds  
**Expected with Index:** 1-5 seconds

---

### QUERY 1.2: Get RCS Summary Statistics

**Function:** `getRCSKPISummary()`  
**Purpose:** Calculate aggregate statistics  
**Execution:** Dashboard load, RCS page summary

```sql
SELECT
  COUNT(*) as TOTAL_RECORDS,
  NVL(ROUND(AVG(VALUES_1), 2), 0) as AVG_VALUE,
  NVL(MIN(VALUES_1), 0) as MIN_VALUE,
  NVL(MAX(VALUES_1), 0) as MAX_VALUE,
  TO_CHAR(MIN(START_DATE), 'YYYY-MM-DD') as PERIOD_START,
  TO_CHAR(MAX(END_DATE), 'YYYY-MM-DD') as PERIOD_END,
  TO_CHAR(MAX(REPORT_RUN_DATE), 'YYYY-MM-DD HH24:MI:SS') as LAST_REPORT_DATE,
  NVL(
    MAX(VALUES_1) KEEP (DENSE_RANK FIRST ORDER BY REPORT_RUN_DATE DESC),
    0
  ) as LATEST_VALUE
FROM CBS_OWNER.MON_RCS_KPI_DASH
WHERE REPORT_RUN_DATE IS NOT NULL
```

**Bind Parameters:** None

**Filter Criteria:**
- `REPORT_RUN_DATE IS NOT NULL` - Only completed reports

**Required Index:** `IDX_RCS_REPORT_DATE`

**Current Performance:** 5-10 seconds  
**Expected with Index:** 500ms-1s

---

### QUERY 1.3: Get RCS Monthly Trend

**Function:** `getRCSKPIMonthlyTrend(months)`  
**Purpose:** Get monthly aggregated data for trends  
**Default Months:** 12  
**Execution:** RCS page monthly view

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(START_DATE, 'YYYY-MM') as MONTH,
    TO_CHAR(START_DATE, 'Mon YYYY') as MONTH_LABEL,
    NVL(ROUND(AVG(VALUES_1), 2), 0) as AVG_VALUE,
    NVL(MIN(VALUES_1), 0) as MIN_VALUE,
    NVL(MAX(VALUES_1), 0) as MAX_VALUE,
    COUNT(*) as RECORD_COUNT
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
    AND START_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -:months)
  GROUP BY TO_CHAR(START_DATE, 'YYYY-MM'), TO_CHAR(START_DATE, 'Mon YYYY')
  ORDER BY 1 DESC
) WHERE ROWNUM <= :months
```

**Bind Parameters:**
- `:months` - Number of months (default: 12, max: 24)

**Filter Criteria:**
- `REPORT_RUN_DATE IS NOT NULL` - Only completed reports
- `START_DATE >= ADD_MONTHS(...)` - Last N months
- `GROUP BY month` - Monthly aggregation

**Required Indexes:** 
- `IDX_RCS_START_DATE` on `START_DATE`
- `IDX_RCS_REPORT_DATE` on `REPORT_RUN_DATE`

---

### QUERY 1.4: Get RCS by Date Range

**Function:** `getRCSKPIByDateRange(startDate, endDate)`  
**Purpose:** Get data for custom date range  
**Execution:** RCS page custom date filter

```sql
SELECT 
  ACCOUNT_KPI_ID,
  RESULT_TYPE,
  VALUES_1,
  START_DATE,
  END_DATE,
  REPORT_RUN_DATE
FROM CBS_OWNER.MON_RCS_KPI_DASH
WHERE START_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')
  AND END_DATE <= TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY START_DATE DESC
```

**Bind Parameters:**
- `:startDate` - Start date (YYYY-MM-DD format)
- `:endDate` - End date (YYYY-MM-DD format)

**Filter Criteria:**
- Date range: `BETWEEN startDate AND endDate`

**Required Index:** `IDX_RCS_START_DATE`

---

### QUERY 1.5: Get Available KPI IDs

**Function:** `getRCSKPIIds()`  
**Purpose:** Get list of unique KPI IDs  
**Execution:** RCS page KPI filter dropdown

```sql
SELECT DISTINCT ACCOUNT_KPI_ID
FROM CBS_OWNER.MON_RCS_KPI_DASH
WHERE REPORT_RUN_DATE IS NOT NULL
ORDER BY ACCOUNT_KPI_ID
```

**Bind Parameters:** None

**Required Index:** `IDX_RCS_KPI_ID` on `ACCOUNT_KPI_ID`

---

### QUERY 1.6: Get RCS by KPI ID

**Function:** `getRCSKPIByKPIId(kpiId, limit)`  
**Purpose:** Filter by specific KPI type  
**Execution:** RCS page KPI type filter

```sql
SELECT * FROM (
  SELECT 
    ACCOUNT_KPI_ID,
    RESULT_TYPE,
    VALUES_1,
    START_DATE,
    END_DATE,
    REPORT_RUN_DATE
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE ACCOUNT_KPI_ID = :kpiId
    AND REPORT_RUN_DATE IS NOT NULL
  ORDER BY REPORT_RUN_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:kpiId` - KPI ID (1437=RC Execution, 1438=Account Execution, 1439=Total Revenue)
- `:limit` - Number of records (default: 50)

**Filter Criteria:**
- `ACCOUNT_KPI_ID = :kpiId` - Specific KPI type

**Required Index:** `IDX_RCS_REPORT_KPI` (composite: REPORT_RUN_DATE, ACCOUNT_KPI_ID)

---

## 📊 MODULE 2: NOC ESCALATION (Incident Management)

**File:** `lib/noc-escalation/db-queries.ts`  
**Table:** `CBS_OWNER.KPI_NOC_ESCALATION_DATA`  
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 2.1: Check Table Exists

**Function:** `checkTableExists()`  
**Purpose:** Verify table exists before querying  
**Execution:** Initial page load

```sql
SELECT COUNT(*) as CNT 
FROM all_tables 
WHERE OWNER = 'CBS_OWNER' 
  AND TABLE_NAME = 'KPI_NOC_ESCALATION_DATA'
```

**Bind Parameters:** None

---

### QUERY 2.2: Fetch All NOC Entries (with Filters)

**Function:** `fetchAllFromDB(filters?)`  
**Purpose:** Get escalation entries with optional filters  
**Execution:** NOC Escalation page load

```sql
SELECT * FROM (
  SELECT 
    ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
    ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, 
    ACTIVITY_ON_LLA_SIDE, CREATED_AT, UPDATED_AT
  FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
  WHERE 1=1
    [AND ENTRY_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')]
    [AND ENTRY_DATE <= TO_DATE(:endDate, 'YYYY-MM-DD')]
    [AND ACCOUNT = :account]
    [AND RESPONSIBILITY = :responsibility]
  ORDER BY ENTRY_DATE DESC, ALERT_TIME DESC
) WHERE ROWNUM <= 2000
```

**Bind Parameters (Optional):**
- `:startDate` - Start date filter
- `:endDate` - End date filter
- `:account` - Business unit (Jamaica, Barbados, DC)
- `:responsibility` - Responsibility (Amdocs, NAR)

**Filter Criteria:**
- **Date Range:** Optional date filtering
- **Business Unit:** Optional account filtering
- **Responsibility:** Optional team filtering
- **Max Records:** 2000 (safety limit)

**Required Indexes:** 
- `IDX_NOC_ESC_DATE_ACCT` (composite: ENTRY_DATE, ACCOUNT)
- `IDX_NOC_ESC_DATE` on `ENTRY_DATE`

**Current Performance:** >10 seconds (TIMEOUT)  
**Expected with Index:** <500ms

---

### QUERY 2.3: Get Escalation KPI Summary

**Function:** `getEscalationKPI(days, account?)`  
**Purpose:** Calculate SLA compliance % (escalated within 60 min)  
**Execution:** Dashboard summary

```sql
SELECT 
  ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, 
  ALERT_TIME, REPORTED_TIME
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
WHERE ENTRY_DATE >= TRUNC(SYSDATE) - :days
  [AND ACCOUNT = :account]
ORDER BY ENTRY_DATE DESC
```

**Bind Parameters:**
- `:days` - Number of days to analyze (default: 30)
- `:account` - Optional business unit filter

**Filter Criteria:**
- Recent N days only
- Optional account filter

**Post-Processing:** JavaScript calculates % escalated within 60 minutes

**Required Index:** `IDX_NOC_ESC_DATE` or `IDX_NOC_ESC_DATE_ACCT`

---

### QUERY 2.4: Get Monthly Escalation Aggregates

**Function:** `getMonthlyEscalationData(months)`  
**Purpose:** Monthly aggregated escalation counts  
**Execution:** NOC page monthly trend view

```sql
SELECT 
  TO_CHAR(ENTRY_DATE, 'YYYY-MM') as MONTH,
  COUNT(*) as TOTAL_ESCALATIONS,
  SUM(CASE WHEN RESPONSIBILITY = 'Amdocs' THEN 1 ELSE 0 END) as AMDOCS_COUNT,
  SUM(CASE WHEN RESPONSIBILITY = 'NAR' THEN 1 ELSE 0 END) as NAR_COUNT
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
WHERE ENTRY_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -:months)
GROUP BY TO_CHAR(ENTRY_DATE, 'YYYY-MM')
ORDER BY 1 DESC
```

**Bind Parameters:**
- `:months` - Number of months (default: 12)

**Filter Criteria:**
- Last N months
- Group by month

**Required Index:** `IDX_NOC_ESC_DATE`

---

### QUERY 2.5: Insert New Escalation Entry (WRITE)

**Function:** `insertToDB(entry)`  
**Purpose:** Add new escalation record  
**Execution:** Click "Add New" button

```sql
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (
  ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
  ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, 
  ACTIVITY_ON_LLA_SIDE, CREATED_AT, UPDATED_AT
) VALUES (
  :id, :issue, TO_DATE(:entryDate, 'YYYY-MM-DD'), :account, 
  :responsibility, :caughtBy, :alertTime, :reportedTime, 
  :reportedBy, :comments, :activityOnLLASide,
  SYSTIMESTAMP, SYSTIMESTAMP
)
```

**Bind Parameters:**
- `:id` - Generated unique ID
- `:issue` - Issue description (max 2000 chars)
- `:entryDate` - Entry date (YYYY-MM-DD)
- `:account` - Business unit (max 50 chars)
- `:responsibility` - Amdocs or NAR (max 50 chars)
- `:caughtBy` - Who caught it (max 100 chars)
- `:alertTime` - Alert time (max 20 chars)
- `:reportedTime` - Reported time (max 20 chars)
- `:reportedBy` - Reporter name (max 100 chars)
- `:comments` - Comments (max 2000 chars)
- `:activityOnLLASide` - LLA activity (max 2000 chars)

**Transaction:** `autoCommit: true` (immediate commit)

**Required Index:** Primary key on `ID` (automatic)

---

### QUERY 2.6: Update Escalation Entry (WRITE)

**Function:** `updateInDB(entry)`  
**Purpose:** Update existing escalation record  
**Execution:** Click "Save" in edit form

```sql
UPDATE CBS_OWNER.KPI_NOC_ESCALATION_DATA
SET ISSUE = :issue,
    ENTRY_DATE = TO_DATE(:entryDate, 'YYYY-MM-DD'),
    ACCOUNT = :account,
    RESPONSIBILITY = :responsibility,
    CAUGHT_BY = :caughtBy,
    ALERT_TIME = :alertTime,
    REPORTED_TIME = :reportedTime,
    REPORTED_BY = :reportedBy,
    COMMENTS = :comments,
    ACTIVITY_ON_LLA_SIDE = :activityOnLLASide,
    UPDATED_AT = SYSTIMESTAMP
WHERE ID = :id
```

**Bind Parameters:** Same as INSERT + `:id` for WHERE clause

**Transaction:** `autoCommit: true`

---

### QUERY 2.7: Delete Escalation Entry (WRITE)

**Function:** `deleteFromDB(id)`  
**Purpose:** Remove escalation record  
**Execution:** Click "Delete" button + confirm

```sql
DELETE FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA 
WHERE ID = :id
```

**Bind Parameters:**
- `:id` - Record ID to delete

**Transaction:** `autoCommit: true`

---

## 📊 MODULE 3: ORDERING KPIs

**File:** `lib/db/ordering-queries.ts`  
**Tables:** 
- `CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS`
- `CBS_OWNER.TMP_ORDER_STATUS_BY_MKT`
- `CBS_OWNER.DASH_ORDER_FALLOUT`
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 3.1: Get Pending Orders

**Function:** `getPendingOrders(limit)`  
**Purpose:** Get daily pending service orders  
**Execution:** Dashboard, Ordering page

```sql
SELECT * FROM (
  SELECT 
    REPORT_DATE,
    TOTAL_PENDING_ORDERS,
    AMD_NODE_ANU,
    AMD_NODE_DC,
    LLA_NODE_ANU,
    LLA_NODE_DC
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of days (default: 30)

**Filter Criteria:**
- `ORDER BY REPORT_DATE DESC` - Most recent first
- `ROWNUM <= :limit` - Limit to N days

**Required Index:** `IDX_PEND_ORD_DATE` on `REPORT_DATE`

---

### QUERY 3.2: Get Latest Pending Orders

**Function:** `getLatestPendingOrders()`  
**Purpose:** Get most recent pending orders snapshot  
**Execution:** Dashboard summary card

```sql
SELECT 
  REPORT_DATE,
  TOTAL_PENDING_ORDERS,
  AMD_NODE_ANU,
  AMD_NODE_DC,
  LLA_NODE_ANU,
  LLA_NODE_DC
FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
WHERE REPORT_DATE = (
  SELECT MAX(REPORT_DATE) 
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
)
```

**Bind Parameters:** None

**Filter Criteria:**
- `REPORT_DATE = MAX(REPORT_DATE)` - Latest date only

**Required Index:** `IDX_PEND_ORD_DATE`

**Issue:** ⚠️ Correlated subquery (can be optimized)

---

### QUERY 3.3: Get Pending Orders by Date Range

**Function:** `getPendingOrdersByDateRange(startDate, endDate)`  
**Purpose:** Filter by custom date range  
**Execution:** Ordering page custom date filter

```sql
SELECT 
  REPORT_DATE,
  TOTAL_PENDING_ORDERS,
  AMD_NODE_ANU,
  AMD_NODE_DC,
  LLA_NODE_ANU,
  LLA_NODE_DC
FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
WHERE REPORT_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') 
                     AND TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY REPORT_DATE DESC
```

**Bind Parameters:**
- `:startDate` - Start date
- `:endDate` - End date

**Filter Criteria:**
- `BETWEEN` date range

**Required Index:** `IDX_PEND_ORD_DATE`

---

### QUERY 3.4: Get Order Status by Market

**Function:** `getOrderStatusByMarket(limit)`  
**Purpose:** Get order status for DC and ANU markets  
**Execution:** Ordering page market view

```sql
SELECT * FROM (
  SELECT 
    ORDER_DATE,
    MARKET,
    TOTAL_ORDERS,
    CLOSED_ORDERS,
    PENDING_ORDERS
  FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
  ORDER BY ORDER_DATE DESC, MARKET
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 60 = 30 days × 2 markets)

**Filter Criteria:**
- `ORDER BY ORDER_DATE DESC, MARKET` - Latest first, grouped by market

**Required Index:** `IDX_ORD_STATUS_DATE_MKT` (composite: ORDER_DATE, MARKET)

---

### QUERY 3.5: Get Latest Order Status by Market

**Function:** `getLatestOrderStatusByMarket()`  
**Purpose:** Get today's order status for both markets  
**Execution:** Dashboard summary

```sql
SELECT 
  ORDER_DATE,
  MARKET,
  TOTAL_ORDERS,
  CLOSED_ORDERS,
  PENDING_ORDERS
FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
WHERE ORDER_DATE = (
  SELECT MAX(ORDER_DATE) 
  FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
)
ORDER BY MARKET
```

**Bind Parameters:** None

**Filter Criteria:**
- Latest date only
- Both markets (DC, ANU)

**Required Index:** `IDX_ORD_STATUS_DATE_MKT`

---

### QUERY 3.6: Get Order Fallout Data

**Function:** `getOrderFallout(limit)`  
**Purpose:** Get monthly order fallout percentages  
**Execution:** Ordering page fallout view

```sql
SELECT * FROM (
  SELECT 
    MONTH_M,
    TOT_ORDER_CNT,
    TOT_ORD_PEN_WP1,
    AMD_NODE_ORD_WP1,
    LLA_NODE_ORD_WP1,
    TOT_ORD_PEN_WP2,
    AMD_NODE_ORD_WP2,
    LLA_NODE_ORD_WP2,
    TOT_ORD_PEN,
    TOT_AMD_NODE_ORD,
    TOT_LLA_NODE_ORD,
    TOT_PER_PEN_ORD,
    TOT_AMD_NODE_ORD_PER,
    TOT_LLA_NODE_ORD_PER,
    RUN_DATE,
    START_DATE,
    END_DATE
  FROM CBS_OWNER.DASH_ORDER_FALLOUT
  ORDER BY START_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of months (default: 24)

**Filter Criteria:**
- `ORDER BY START_DATE DESC` - Most recent months first
- `ROWNUM <= :limit` - Last N months

**Required Index:** `IDX_FALLOUT_START_DATE` on `START_DATE`

---

### QUERY 3.7: Get Latest Order Fallout

**Function:** `getLatestOrderFallout()`  
**Purpose:** Get most recent month's fallout data  
**Execution:** Dashboard summary

```sql
SELECT 
  MONTH_M, TOT_ORDER_CNT, TOT_ORD_PEN, TOT_PER_PEN_ORD,
  START_DATE, END_DATE, RUN_DATE
FROM CBS_OWNER.DASH_ORDER_FALLOUT
WHERE START_DATE = (
  SELECT MAX(START_DATE) 
  FROM CBS_OWNER.DASH_ORDER_FALLOUT
)
```

**Bind Parameters:** None

**Filter Criteria:**
- Latest month only

**Required Index:** `IDX_FALLOUT_START_DATE`

---

## 📊 MODULE 4: PAYMENT KPI

**File:** `lib/db/payment-queries.ts`  
**Table:** `CBS_OWNER.PAY_KPI_DASH`  
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 4.1: Get Payment KPI Data

**Function:** `getPaymentKPIData(limit)`  
**Purpose:** Get weekly payment success/failure metrics  
**Execution:** Dashboard, Payment page

```sql
SELECT * FROM (
  SELECT
    FROM_DATE,
    TO_DATE1,
    TOT_COUNT,
    SUCCESS_CNT,
    FAILURE_CNT,
    SUCCESS_PER,
    FAIL_PER,
    REPORT_RUN_DATE
  FROM CBS_OWNER.PAY_KPI_DASH
  ORDER BY FROM_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of weeks (default: 20)

**Filter Criteria:**
- `ORDER BY FROM_DATE DESC` - Most recent weeks first
- `ROWNUM <= :limit` - Last N weeks

**Required Index:** `IDX_PAY_FROM_DATE` on `FROM_DATE`

---

### QUERY 4.2: Get Latest Payment KPI

**Function:** `getLatestPaymentKPI()`  
**Purpose:** Get most recent week's payment data  
**Execution:** Dashboard summary

```sql
SELECT
  FROM_DATE, TO_DATE1, TOT_COUNT, SUCCESS_CNT, FAILURE_CNT,
  SUCCESS_PER, FAIL_PER, REPORT_RUN_DATE
FROM CBS_OWNER.PAY_KPI_DASH
WHERE FROM_DATE = (
  SELECT MAX(FROM_DATE) 
  FROM CBS_OWNER.PAY_KPI_DASH
)
```

**Bind Parameters:** None

**Required Index:** `IDX_PAY_FROM_DATE`

---

### QUERY 4.3: Get Payment KPI by Date Range

**Function:** `getPaymentKPIByDateRange(startDate, endDate)`  
**Purpose:** Filter by custom date range  
**Execution:** Payment page custom date filter

```sql
SELECT
  FROM_DATE, TO_DATE1, TOT_COUNT, SUCCESS_CNT, FAILURE_CNT,
  SUCCESS_PER, FAIL_PER, REPORT_RUN_DATE
FROM CBS_OWNER.PAY_KPI_DASH
WHERE FROM_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') 
                   AND TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY FROM_DATE DESC
```

**Bind Parameters:**
- `:startDate` - Start date
- `:endDate` - End date

**Required Index:** `IDX_PAY_FROM_DATE`

---

### QUERY 4.4: Get All Payment History (Limited)

**Function:** `getAllPaymentKPIHistory(limit)`  
**Purpose:** Get extended history for reports  
**Execution:** Payment reports

```sql
SELECT * FROM (
  SELECT
    FROM_DATE, TO_DATE1, TOT_COUNT, SUCCESS_CNT, FAILURE_CNT,
    SUCCESS_PER, FAIL_PER, REPORT_RUN_DATE
  FROM CBS_OWNER.PAY_KPI_DASH
  ORDER BY FROM_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Max records (default: 200 weeks ≈ 4 years)

**Safety:** Always limited to prevent full table scan

**Required Index:** `IDX_PAY_FROM_DATE`

---

## 📊 MODULE 5: BILLING KPIs (Bill Cycle)

**File:** `lib/db/billing-queries.ts`  
**Tables:** `CBS_OWNER.M20_DC_BILL_KPI`, `CBS_OWNER.M01_ANU_BILL_KPI`  
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 5.1: Get M20 DC Bill Cycle Data

**Function:** `getM20DCBillingKPI(limit)`  
**Purpose:** Get DC billing cycle KPIs  
**Execution:** Bill Cycle page M20-DC tab

```sql
SELECT * FROM (
  SELECT 
    ACCOUNT_KPI_ID,
    RESULT_TYPE,
    VALUES_1,
    START_DATE,
    END_DATE,
    REPORT_RUN_DATE
  FROM CBS_OWNER.M20_DC_BILL_KPI
  ORDER BY START_DATE DESC, ACCOUNT_KPI_ID
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 50)

**Filter Criteria:**
- `ORDER BY START_DATE DESC` - Latest cycles first
- Multiple KPI IDs per cycle (1119, 1141, 1142)

**Required Index:** `IDX_M20_START_DATE` on `START_DATE`

---

### QUERY 5.2: Get M01 ANU Bill Cycle Data

**Function:** `getM01ANUBillingKPI(limit)`  
**Purpose:** Get ANU billing cycle KPIs  
**Execution:** Bill Cycle page M01-ANU tab

```sql
SELECT * FROM (
  SELECT 
    ACCOUNT_KPI_ID,
    RESULT_TYPE,
    VALUES_1,
    START_DATE,
    END_DATE,
    REPORT_RUN_DATE
  FROM CBS_OWNER.M01_ANU_BILL_KPI
  ORDER BY START_DATE DESC, ACCOUNT_KPI_ID
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 50)

**Required Index:** `IDX_M01_START_DATE` on `START_DATE`

---

### QUERY 5.3: Get Latest Billing KPI

**Function:** `getLatestBillingKPI(tableName)`  
**Purpose:** Get most recent bill cycle data  
**Execution:** Dashboard summary

```sql
SELECT 
  ACCOUNT_KPI_ID,
  RESULT_TYPE,
  VALUES_1,
  START_DATE,
  END_DATE,
  REPORT_RUN_DATE
FROM [M20_DC_BILL_KPI or M01_ANU_BILL_KPI]
WHERE START_DATE = (
  SELECT MAX(START_DATE) FROM [same_table]
)
ORDER BY ACCOUNT_KPI_ID
```

**Bind Parameters:** None

**Filter Criteria:**
- Latest billing cycle only
- Returns 3 KPIs per cycle

**Required Index:** `IDX_M20_START_DATE` or `IDX_M01_START_DATE`

**Issue:** ⚠️ Correlated subquery (can be optimized with CTE)

---

## 📊 MODULE 6: CBOL PAYMENT ANALYSIS

**File:** `lib/db/cbol-queries.ts`  
**Tables:** `CBS_OWNER.UTS_CBOL_FILES`, `CBS_OWNER.UTS_CBOL_DATA`  
**Database:** DC-PROD-CTLG (DIFFERENT DATABASE!)  
**Timeout:** 60 seconds (highest timeout)

---

### QUERY 6.1: Get All CBOL Analytics (SINGLE QUERY - OPTIMIZED)

**Function:** `getAllCBOLAnalytics(days)`  
**Purpose:** Get all CBOL data in single query, aggregate in JS  
**Execution:** CBOL page load

```sql
SELECT 
  TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
  TO_CHAR(TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
  NVL(f.SENDER, 'Unknown') as BANK,
  d.STATUS,
  NVL(d.STATUS_MSG, 'Unknown') as STATUS_MSG,
  COUNT(*) as CNT,
  SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0'))) as TOTAL_AMT
FROM CBS_OWNER.UTS_CBOL_FILES f 
JOIN CBS_OWNER.UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
GROUP BY TRUNC(f.CREATE_DT), 
         TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 
         f.SENDER, 
         d.STATUS, 
         d.STATUS_MSG
```

**Bind Parameters:**
- `:days` - Number of days (default: 7, max: 90)

**Filter Criteria:**
- `f.CREATE_DT >= TRUNC(SYSDATE) - :days` - Recent N days
- `JOIN` - Combines files with data

**Post-Processing:**
- Groups by: Daily, Weekly, Bank, Status
- Calculates: Overall, Weekly, Bank summaries, Failure reasons
- Single query replaces 5 separate queries

**Required Indexes:** 
- `IDX_CBOL_FILES_DATE` on `UTS_CBOL_FILES.CREATE_DT`
- `IDX_CBOL_DATA_FILE_ID` on `UTS_CBOL_DATA.FILE_ID`
- `IDX_CBOL_DATA_FILE_STATUS` (composite: FILE_ID, STATUS) - covering index

**Current Performance:** 30-60 seconds  
**Expected with Indexes:** 5-10 seconds

---

### QUERY 6.2: Get CBOL Analytics by Date Range

**Function:** `getCBOLAnalyticsByDateRange(startDate, endDate)`  
**Purpose:** Custom date range for CBOL analysis  
**Execution:** CBOL page custom date filter

```sql
SELECT 
  TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
  TO_CHAR(TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
  NVL(f.SENDER, 'Unknown') as BANK,
  d.STATUS,
  NVL(d.STATUS_MSG, 'Unknown') as STATUS_MSG,
  COUNT(*) as CNT,
  SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0'))) as TOTAL_AMT
FROM CBS_OWNER.UTS_CBOL_FILES f 
JOIN CBS_OWNER.UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE TRUNC(f.CREATE_DT) >= TO_DATE(:startDate, 'YYYY-MM-DD')
  AND TRUNC(f.CREATE_DT) <= TO_DATE(:endDate, 'YYYY-MM-DD')
GROUP BY TRUNC(f.CREATE_DT), 
         TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1,
         f.SENDER, 
         d.STATUS, 
         d.STATUS_MSG
```

**Bind Parameters:**
- `:startDate` - Start date (YYYY-MM-DD)
- `:endDate` - End date (YYYY-MM-DD)

**Filter Criteria:**
- Custom date range
- All banks included

**Required Indexes:** Same as 6.1

---

## 📊 MODULE 7: RECHARGES KPI

**File:** `lib/db/recharges-queries.ts`  
**Table:** `CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC`  
**Database:** DC-PROD-CUST  
**Timeout:** 15 seconds

---

### QUERY 7.1: Get Recharge Overall Summary

**Function:** `getRechargeOverallSummary(days)`  
**Purpose:** Calculate aggregate recharge statistics  
**Execution:** Dashboard, Recharges page summary

```sql
SELECT 
  SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
  ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY,
  COUNT(DISTINCT RECHARGE_DATE) as TOTAL_DAYS,
  COUNT(DISTINCT RECHARGE_SOURCE_ID) as ACTIVE_CHANNELS,
  TO_CHAR(MIN(RECHARGE_DATE), 'YYYY-MM-DD') as PERIOD_START,
  TO_CHAR(MAX(RECHARGE_DATE), 'YYYY-MM-DD') as PERIOD_END
FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
  AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
```

**Bind Parameters:**
- `:days` - Number of days (default: 30)

**Filter Criteria:**
- Last N days
- Excludes future dates

**Required Index:** `IDX_RECHARGE_DATE` on `RECHARGE_DATE`

---

### QUERY 7.2: Get Top Recharge Channel

**Function:** Called within `getRechargeOverallSummary()`  
**Purpose:** Find channel with highest volume  
**Execution:** Dashboard, Recharges summary

```sql
SELECT * FROM (
  SELECT 
    RECHARGE_SOURCE as SOURCE_NAME,
    SUM(RECHARGE_COUNT) as TOTAL_COUNT
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
  WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
    AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
  GROUP BY RECHARGE_SOURCE
  ORDER BY TOTAL_COUNT DESC
) WHERE ROWNUM = 1
```

**Bind Parameters:**
- `:days` - Number of days (default: 30)

**Filter Criteria:**
- Last N days
- Grouped by channel
- Top 1 only

**Required Index:** `IDX_RECHARGE_DATE`

---

### QUERY 7.3: Get Daily Recharge Totals

**Function:** `getDailyRechargeTotals(days)`  
**Purpose:** Daily aggregated totals for trend chart  
**Execution:** Recharges page daily view

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(RECHARGE_DATE, 'YYYY-MM-DD') as RECHARGE_DATE,
    SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
    COUNT(DISTINCT RECHARGE_SOURCE_ID) as CHANNEL_COUNT
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
  WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
    AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
  GROUP BY RECHARGE_DATE
  ORDER BY RECHARGE_DATE DESC
) WHERE ROWNUM <= :days
```

**Bind Parameters:**
- `:days` - Number of days (default: 30)

**Filter Criteria:**
- Last N days
- Grouped by date

**Required Index:** `IDX_RECHARGE_DATE`

---

### QUERY 7.4: Get Channel Breakdown

**Function:** `getChannelBreakdown(days)`  
**Purpose:** Recharge volume by channel with % share  
**Execution:** Recharges page channel breakdown

```sql
SELECT * FROM (
  SELECT 
    RECHARGE_SOURCE_ID as SOURCE_ID,
    RECHARGE_SOURCE as SOURCE_NAME,
    SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
    ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY,
    ROUND(
      SUM(RECHARGE_COUNT) * 100.0 / 
      SUM(SUM(RECHARGE_COUNT)) OVER(), 
      2
    ) as PERCENTAGE_SHARE
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
  WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
    AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
  GROUP BY RECHARGE_SOURCE_ID, RECHARGE_SOURCE
  ORDER BY TOTAL_RECHARGES DESC
) WHERE ROWNUM <= 20
```

**Bind Parameters:**
- `:days` - Number of days (default: 30)

**Filter Criteria:**
- Last N days
- Grouped by channel
- Top 20 channels
- Window function for % share

**Required Index:** `IDX_RECHARGE_DATE_SRC` (composite: RECHARGE_DATE, RECHARGE_SOURCE_ID)

---

### QUERY 7.5: Get Weekly Recharges

**Function:** `getWeeklyRecharges(days)`  
**Purpose:** Weekly aggregated recharge volumes  
**Execution:** Recharges page weekly view

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(TRUNC(RECHARGE_DATE) - TO_CHAR(RECHARGE_DATE, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
    SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
    ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
  WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
    AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
  GROUP BY TRUNC(RECHARGE_DATE) - TO_CHAR(RECHARGE_DATE, 'D') + 1
  ORDER BY WEEK_START DESC
) WHERE ROWNUM <= 12
```

**Bind Parameters:**
- `:days` - Number of days (default: 60 for ~8 weeks)

**Filter Criteria:**
- Last N days
- Grouped by week (Sunday-Saturday)
- Last 12 weeks only

**Required Index:** `IDX_RECHARGE_DATE`

---

### QUERY 7.6: Get Latest by Channel

**Function:** `getLatestByChannel()`  
**Purpose:** Today's recharge breakdown by channel  
**Execution:** Recharges page latest snapshot

```sql
SELECT 
  TO_CHAR(RECHARGE_DATE, 'YYYY-MM-DD') as RECHARGE_DATE,
  RECHARGE_SOURCE_ID,
  RECHARGE_SOURCE,
  RECHARGE_COUNT
FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
WHERE RECHARGE_DATE = (
  SELECT MAX(RECHARGE_DATE) 
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
)
ORDER BY RECHARGE_COUNT DESC
```

**Bind Parameters:** None

**Filter Criteria:**
- Latest date only
- All channels
- Sorted by volume

**Required Index:** `IDX_RECHARGE_DATE`

---

## 📊 MODULE 8: JOURNALS DELIVERY

**File:** `lib/db/journals-queries.ts`  
**Table:** `CBS_OWNER.LLA_JNL_FEED_HIST`  
**Database:** DC-PROD-CUST  
**Timeout:** 20 seconds

---

### QUERY 8.1: Get Journal Summary

**Function:** `getJournalSummary(days)`  
**Purpose:** Overall feed delivery statistics  
**Execution:** Dashboard, Journals page summary

**Query A - Check Yesterday's Feed:**
```sql
SELECT COUNT(*) AS CNT
FROM CBS_OWNER.LLA_JNL_FEED_HIST
WHERE JNL_SUBCYCLE_END_DT = TRUNC(SYSDATE) - 1
  AND FILE_NAME IS NOT NULL
```

**Query B - Summary Statistics:**
```sql
SELECT 
  COUNT(*) AS TOTAL_RECORDS,
  SUM(CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 
       THEN 1 ELSE 0 END) AS TOTAL_MATCHED,
  SUM(CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) >= 1 
       THEN 1 ELSE 0 END) AS TOTAL_MISMATCHED,
  ROUND(SUM(ABS(NVL(DB_AMOUNT, 0))), 2) AS TOTAL_REVENUE,
  ROUND(SUM(ABS(NVL(DB_AMOUNT, 0))) / NULLIF(COUNT(DISTINCT JNL_SUBCYCLE_END_DT), 0), 2) AS AVG_DAILY_REVENUE,
  TO_CHAR(MIN(JNL_SUBCYCLE_END_DT), 'YYYY-MM-DD') AS PERIOD_START,
  TO_CHAR(MAX(JNL_SUBCYCLE_END_DT), 'YYYY-MM-DD') AS PERIOD_END
FROM CBS_OWNER.LLA_JNL_FEED_HIST
WHERE JNL_SUBCYCLE_END_DT >= TRUNC(SYSDATE) - :days
  AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
```

**Bind Parameters:**
- `:days` - Number of days (default: 7)

**Filter Criteria:**
- Last N days only
- Excludes future dates
- Calculates match/mismatch between file and DB amounts

**Required Index:** `IDX_JNL_SUBCYCLE_DATE` on `JNL_SUBCYCLE_END_DT`

---

### QUERY 8.2: Get Latest Journal Records

**Function:** `getLatestRecords(limit)`  
**Purpose:** Get most recent feed records  
**Execution:** Journals page table view

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS SUBCYCLE_DATE,
    TO_CHAR(JNL_COMPLETION_DT, 'YYYY-MM-DD') AS COMPLETION_DATE,
    FILE_NAME,
    FILE_DETAIL,
    RECORD_COUNT_DB,
    FEED_FILE_AMOUNT,
    DB_AMOUNT,
    ABS(NVL(DB_AMOUNT, 0)) AS ABS_DB_AMOUNT,
    CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 
         THEN 'MATCH' 
         ELSE 'MISMATCH' 
    END AS MATCH_STATUS
  FROM CBS_OWNER.LLA_JNL_FEED_HIST
  ORDER BY JNL_SUBCYCLE_END_DT DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 20)

**Filter Criteria:**
- Latest records first
- Calculates match status

**Required Index:** `IDX_JNL_SUBCYCLE_DATE`

---

### QUERY 8.3: Get Daily Comparisons (-7d, -14d, -21d, -30d)

**Function:** `getDailyComparisons()`  
**Purpose:** Historical comparison for specific days  
**Execution:** Journals page comparison view

```sql
SELECT 
  TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS SUBCYCLE_DATE,
  TRUNC(SYSDATE) - JNL_SUBCYCLE_END_DT AS DAYS_AGO,
  RECORD_COUNT_DB,
  ABS(NVL(DB_AMOUNT, 0)) AS REVENUE,
  FILE_NAME,
  CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 
       THEN 'MATCH' 
       ELSE 'MISMATCH' 
  END AS MATCH_STATUS
FROM CBS_OWNER.LLA_JNL_FEED_HIST
WHERE JNL_SUBCYCLE_END_DT IN (
  TRUNC(SYSDATE) - 7,
  TRUNC(SYSDATE) - 14,
  TRUNC(SYSDATE) - 21,
  TRUNC(SYSDATE) - 30
)
AND RECORD_COUNT_DB < 500000
ORDER BY JNL_SUBCYCLE_END_DT DESC
```

**Bind Parameters:** None (dates calculated)

**Filter Criteria:**
- Specific dates: -7, -14, -21, -30 days
- Daily feeds only (< 500K records)

**Required Index:** `IDX_JNL_SUBCYCLE_DATE`

---

### QUERY 8.4: Get Monthly Comparisons

**Function:** `getMonthlyComparisons()`  
**Purpose:** Last 6 months aggregated  
**Execution:** Journals page monthly view

```sql
SELECT 
  TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM') AS MONTH_LABEL,
  SUM(RECORD_COUNT_DB) AS TOTAL_RECORDS,
  SUM(ABS(NVL(DB_AMOUNT, 0))) AS TOTAL_REVENUE,
  COUNT(*) AS FILE_COUNT
FROM CBS_OWNER.LLA_JNL_FEED_HIST
WHERE JNL_SUBCYCLE_END_DT >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -6)
  AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE, 'MM')
GROUP BY TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM')
ORDER BY MONTH_LABEL DESC
```

**Bind Parameters:** None

**Filter Criteria:**
- Last 6 months
- Excludes current month
- Grouped by month

**Required Index:** `IDX_JNL_SUBCYCLE_DATE`

---

### QUERY 8.5: Get Daily Trend

**Function:** `getDailyTrend(days)`  
**Purpose:** Daily feed volume for chart  
**Execution:** Journals page daily trend chart

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS FEED_DATE,
    RECORD_COUNT_DB AS RECORDS,
    ABS(NVL(DB_AMOUNT, 0)) AS REVENUE
  FROM CBS_OWNER.LLA_JNL_FEED_HIST
  WHERE JNL_SUBCYCLE_END_DT >= TRUNC(SYSDATE) - :days
    AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
    AND RECORD_COUNT_DB < 500000
  ORDER BY JNL_SUBCYCLE_END_DT DESC
) WHERE ROWNUM <= :days
```

**Bind Parameters:**
- `:days` - Number of days (default: 7)

**Filter Criteria:**
- Last N days
- Daily feeds only (< 500K records)

**Required Index:** `IDX_JNL_SUBCYCLE_DATE`

---

### QUERY 8.6: Get Monthly Trend

**Function:** `getMonthlyTrend()`  
**Purpose:** Monthly feed aggregation for chart  
**Execution:** Journals page monthly trend chart

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM') AS FEED_MONTH,
    SUM(RECORD_COUNT_DB) AS TOTAL_RECORDS,
    SUM(ABS(NVL(DB_AMOUNT, 0))) AS TOTAL_REVENUE
  FROM CBS_OWNER.LLA_JNL_FEED_HIST
  WHERE JNL_SUBCYCLE_END_DT >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -12)
    AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
  GROUP BY TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM')
  ORDER BY FEED_MONTH DESC
) WHERE ROWNUM <= 12
```

**Bind Parameters:** None

**Filter Criteria:**
- Last 12 months
- All feeds (daily + monthly)
- Grouped by month

**Required Index:** `IDX_JNL_SUBCYCLE_DATE`

---

## 📊 MODULE 9: RECON KPI (Collection)

**File:** `lib/db/recon-queries.ts`  
**Table:** `CBS_OWNER.RECON_KPI_DASH`  
**Database:** DC-PROD-CUST  
**Timeout:** 10 seconds

---

### QUERY 9.1: Get RECON KPI Data (with Cache)

**Function:** `getRECONKPIData(limit)`  
**Purpose:** Get all RECON records  
**Execution:** Dashboard, RECON page

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
    TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
    NVL(TOT_COUNT, 0) AS TOT_COUNT,
    NVL(FAILURE_CNT, 0) AS FAILURE_CNT,
    NVL(SUCCESS_CNT, 0) AS SUCCESS_CNT,
    NVL(SUCCESS_PER, 0) AS SUCCESS_PER,
    NVL(FAIL_PER, 0) AS FAIL_PER,
    TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') AS REPORT_RUN_DATE
  FROM CBS_OWNER.RECON_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
  ORDER BY FROM_DATE DESC
) WHERE ROWNUM <= :limit
```

**Bind Parameters:**
- `:limit` - Number of records (default: 100)

**Filter Criteria:**
- `REPORT_RUN_DATE IS NOT NULL`
- Latest first

**Application-Level Cache:**
- TTL: 5 seconds
- Reduces duplicate queries within request cycle

**Required Index:** `IDX_RECON_FROM_DATE` on `FROM_DATE`

---

### QUERY 9.2: Get RECON Weekly Trend

**Function:** `getRECONKPIWeeklyTrend(weeks)`  
**Purpose:** Weekly success rate trend  
**Execution:** RECON page weekly view

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(FROM_DATE, 'DD-Mon') || ' to ' || TO_CHAR(TO_DATE1, 'DD-Mon') AS MONTH_LABEL,
    TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
    TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
    SUCCESS_PER,
    FAIL_PER,
    TOT_COUNT,
    SUCCESS_CNT,
    FAILURE_CNT
  FROM CBS_OWNER.RECON_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
  ORDER BY FROM_DATE DESC
) WHERE ROWNUM <= :weeks
```

**Bind Parameters:**
- `:weeks` - Number of weeks (default: 16)

**Filter Criteria:**
- Last N weeks

**Required Index:** `IDX_RECON_FROM_DATE`

---

### QUERY 9.3: Get RECON by Date Range

**Function:** `getRECONKPIByDateRange(startDate, endDate)`  
**Purpose:** Custom date range filtering  
**Execution:** RECON page custom date filter

```sql
SELECT 
  TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
  TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
  NVL(TOT_COUNT, 0) AS TOT_COUNT,
  NVL(FAILURE_CNT, 0) AS FAILURE_CNT,
  NVL(SUCCESS_CNT, 0) AS SUCCESS_CNT,
  NVL(SUCCESS_PER, 0) AS SUCCESS_PER,
  NVL(FAIL_PER, 0) AS FAIL_PER,
  TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') AS REPORT_RUN_DATE
FROM CBS_OWNER.RECON_KPI_DASH
WHERE REPORT_RUN_DATE IS NOT NULL
  AND TRUNC(FROM_DATE) >= TO_DATE(:startDate, 'YYYY-MM-DD')
  AND TRUNC(TO_DATE1) <= TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY FROM_DATE DESC
```

**Bind Parameters:**
- `:startDate` - Start date
- `:endDate` - End date

**Filter Criteria:**
- Custom date range
- Uses `TRUNC()` on dates

**Issue:** ⚠️ `TRUNC()` prevents index usage

**Better Query:**
```sql
WHERE FROM_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')
  AND TO_DATE1 <= TO_DATE(:endDate, 'YYYY-MM-DD')
```

**Required Index:** `IDX_RECON_FROM_DATE`

---

## 📊 MODULE 10: APP CONFIG (PCAT)

**File:** `lib/db/app-config-queries.ts`  
**Table:** `CBS_OWNER.PCAT_KPI_DATA`  
**Database:** DC-PROD-CUST  
**Timeout:** 15 seconds

---

### QUERY 10.1: Get PCAT Requests (with Filters)

**Function:** `getPCATRequests(options)`  
**Purpose:** Get PCAT requests with multiple optional filters  
**Execution:** App Config page with filters

```sql
SELECT * FROM (
  SELECT 
    JIRA_AM_REQUEST,
    SUMMARY,
    RECEIVED_DATE,
    REQUEST_TYPE,
    PRIORITY,
    START_DATE,
    DELIVERY_DATE,
    STATUS,
    PCAT_REMARK,
    SLA_PERCENT,
    CREATED_DATE,
    LAST_UPDATED
  FROM CBS_OWNER.PCAT_KPI_DATA
  WHERE 1=1
    [AND STATUS = :status]
    [AND REQUEST_TYPE = :requestType]
    [AND PRIORITY = :priority]
    [AND RECEIVED_DATE >= TO_DATE(:fromDate, 'YYYY-MM-DD')]
    [AND RECEIVED_DATE <= TO_DATE(:toDate, 'YYYY-MM-DD')]
  ORDER BY RECEIVED_DATE DESC NULLS LAST
) WHERE ROWNUM <= :limit
```

**Bind Parameters (All Optional):**
- `:limit` - Number of records (default: 100)
- `:status` - Status filter (Completed, Pending, Closed)
- `:requestType` - Request type filter
- `:priority` - Priority filter (High, Medium, Low)
- `:fromDate` - Start date
- `:toDate` - End date

**Filter Criteria:**
- Dynamic WHERE clause based on provided filters
- Date range optional
- Multiple dimension filters

**Required Indexes:** 
- `IDX_PCAT_RECEIVED_DATE` on `RECEIVED_DATE`
- `IDX_PCAT_STATUS` on `STATUS`
- `IDX_PCAT_REQUEST_TYPE` on `REQUEST_TYPE`

---

### QUERY 10.2: Get PCAT Summary Statistics

**Function:** `getPCATSummary()`  
**Purpose:** Overall PCAT statistics  
**Execution:** Dashboard, App Config summary

```sql
SELECT 
  COUNT(*) AS TOTAL_REQUESTS,
  SUM(CASE WHEN STATUS = 'Completed' THEN 1 ELSE 0 END) AS COMPLETED,
  SUM(CASE WHEN STATUS NOT IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS PENDING,
  SUM(CASE WHEN STATUS = 'Closed' THEN 1 ELSE 0 END) AS CLOSED,
  AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
```

**Bind Parameters:** None

**Filter Criteria:** None (all records)

---

### QUERY 10.3: Get By Request Type

**Function:** Called within `getPCATSummary()`  
**Purpose:** Count by request type  
**Execution:** Dashboard, App Config breakdown

```sql
SELECT 
  REQUEST_TYPE AS TYPE, 
  COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE REQUEST_TYPE IS NOT NULL
GROUP BY REQUEST_TYPE
ORDER BY CNT DESC
```

**Bind Parameters:** None

**Required Index:** `IDX_PCAT_REQUEST_TYPE`

---

### QUERY 10.4: Get By Priority

**Function:** Called within `getPCATSummary()`  
**Purpose:** Count by priority level

```sql
SELECT 
  PRIORITY, 
  COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE PRIORITY IS NOT NULL
GROUP BY PRIORITY
ORDER BY CNT DESC
```

**Bind Parameters:** None

---

### QUERY 10.5: Get By Status

**Function:** Called within `getPCATSummary()`  
**Purpose:** Count by status

```sql
SELECT 
  STATUS, 
  COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE STATUS IS NOT NULL
GROUP BY STATUS
ORDER BY CNT DESC
```

**Bind Parameters:** None

**Required Index:** `IDX_PCAT_STATUS`

---

### QUERY 10.6: Get Monthly Trends

**Function:** `getPCATMonthlyTrends(months)`  
**Purpose:** Monthly delivery trend  
**Execution:** App Config page monthly view

```sql
SELECT 
  TO_CHAR(RECEIVED_DATE, 'YYYY-MM') AS MONTH,
  COUNT(*) AS TOTAL_REQUESTS,
  SUM(CASE WHEN STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS COMPLETED,
  AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE RECEIVED_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -:months)
GROUP BY TO_CHAR(RECEIVED_DATE, 'YYYY-MM')
ORDER BY MONTH DESC
```

**Bind Parameters:**
- `:months` - Number of months (default: 6)

**Filter Criteria:**
- Last N months
- Grouped by month

**Required Index:** `IDX_PCAT_RECEIVED_DATE`

---

### QUERY 10.7: Get Month Comparison (Current vs Last)

**Function:** `getPCATMonthComparison()`  
**Purpose:** Compare current month with last month  
**Execution:** Dashboard month-over-month comparison

```sql
SELECT 
  SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
           AND STATUS IN ('Completed', 'Closed') 
       THEN 1 ELSE 0 END) AS CURRENT_DELIVERED,
  AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
       THEN NVL(SLA_PERCENT, 100) 
       ELSE NULL END) AS CURRENT_SLA,
  SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
           AND STATUS IN ('Completed', 'Closed') 
       THEN 1 ELSE 0 END) AS LAST_DELIVERED,
  AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
       THEN NVL(SLA_PERCENT, 100) 
       ELSE NULL END) AS LAST_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
```

**Bind Parameters:** None

**Filter Criteria:**
- Current month
- Last month
- Conditional aggregation

**Note:** Scans entire table (consider adding month filter with index)

---

## 📊 SUMMARY: ALL QUERIES BY EXECUTION CONTEXT

### Dashboard Load (24 Queries in Parallel)

| # | Module | Query | Table | Timeout |
|:-:|:-------|:------|:------|:--------|
| 1 | RCS | `getRCSKPIData(50)` | MON_RCS_KPI_DASH | 10s |
| 2 | RCS | `getRCSKPISummary()` | MON_RCS_KPI_DASH | 10s |
| 3 | NOC | `getEscalationKPI(30)` | KPI_NOC_ESCALATION_DATA | 10s |
| 4 | Ordering | `getPendingOrders(30)` | TMP_OVERALL_PEND_SVC_ORDERS | 10s |
| 5 | Ordering | `getOrderStatusByMarket(60)` | TMP_ORDER_STATUS_BY_MKT | 10s |
| 6 | Ordering | `getOrderFallout(24)` | DASH_ORDER_FALLOUT | 10s |
| 7 | Ordering | `getLatestOrderFallout()` | DASH_ORDER_FALLOUT | 10s |
| 8 | Payment | `getPaymentKPIData(20)` | PAY_KPI_DASH | 10s |
| 9 | Billing | `getM20DCBillingKPI(50)` | M20_DC_BILL_KPI | 10s |
| 10 | Billing | `getM01ANUBillingKPI(50)` | M01_ANU_BILL_KPI | 10s |
| 11 | Billing | `getLatestBillingKPI('M20')` | M20_DC_BILL_KPI | 10s |
| 12 | Billing | `getLatestBillingKPI('M01')` | M01_ANU_BILL_KPI | 10s |
| 13 | CBOL | `getAllCBOLAnalytics(7)` | UTS_CBOL_FILES + DATA | 60s |
| 14 | Recharges | `getRechargeOverallSummary(30)` | TMP_RECHARGE_COUNT_BY_SRC | 15s |
| 15 | Recharges | `getDailyRechargeTotals(30)` | TMP_RECHARGE_COUNT_BY_SRC | 15s |
| 16 | Recharges | `getChannelBreakdown(30)` | TMP_RECHARGE_COUNT_BY_SRC | 15s |
| 17 | Recharges | `getWeeklyRecharges(60)` | TMP_RECHARGE_COUNT_BY_SRC | 15s |
| 18 | Recharges | `getLatestByChannel()` | TMP_RECHARGE_COUNT_BY_SRC | 15s |
| 19 | Journals | `getJournalSummary(7)` - 2 queries | LLA_JNL_FEED_HIST | 20s |
| 20 | Journals | `getLatestRecords(30)` | LLA_JNL_FEED_HIST | 20s |
| 21 | Journals | `getDailyComparisons()` | LLA_JNL_FEED_HIST | 20s |
| 22 | Journals | `getMonthlyComparisons()` | LLA_JNL_FEED_HIST | 20s |
| 23 | RECON | `getRECONKPIData(100)` | RECON_KPI_DASH | 10s |
| 24 | PCAT | `getPCATSummary()` - 4 queries | PCAT_KPI_DATA | 15s |

**Total Queries:** 28 actual SQL executions (some functions run multiple queries)

**Current Dashboard Load Time:** 30-36 seconds  
**Expected After Indexes:** 5-8 seconds

---

## 🎯 FILTER CRITERIA SUMMARY

### By Filter Type

| Filter Type | Used In Modules | Bind Parameter | Query Pattern |
|:------------|:---------------|:---------------|:--------------|
| **Date Range** | All 10 modules | `:startDate`, `:endDate` | `BETWEEN` or `>= AND <=` |
| **Limit/Offset** | All modules | `:limit` | `ROWNUM <= :limit` |
| **Business Unit** | NOC, Ordering | `:account` | `WHERE ACCOUNT = :account` |
| **KPI Type** | RCS, Billing | `:kpiId` | `WHERE ACCOUNT_KPI_ID = :kpiId` |
| **Status** | PCAT | `:status` | `WHERE STATUS = :status` |
| **Priority** | PCAT | `:priority` | `WHERE PRIORITY = :priority` |
| **Market** | Ordering | Hardcoded | `WHERE MARKET IN ('DC', 'ANU')` |
| **Days Back** | Most modules | `:days` | `WHERE date >= SYSDATE - :days` |
| **Months Back** | Trend queries | `:months` | `WHERE date >= ADD_MONTHS(...)` |
| **Latest Only** | Summary queries | None | `WHERE date = MAX(date)` |

### Common WHERE Patterns

| Pattern | Purpose | Used In |
|:--------|:--------|:--------|
| `WHERE date >= SYSDATE - :days` | Recent N days | 8 modules |
| `WHERE date BETWEEN :start AND :end` | Custom range | 6 modules |
| `WHERE date = MAX(date)` | Latest only | 10 modules |
| `WHERE column IS NOT NULL` | Exclude nulls | 5 modules |
| `ORDER BY date DESC` | Latest first | All modules |
| `ROWNUM <= :limit` | Limit results | All queries |

### Common JOIN Patterns

| Pattern | Tables | Used In |
|:--------|:-------|:--------|
| `JOIN d ON f.FILE_ID = d.FILE_ID` | CBOL files + data | CBOL module |
| No joins | Single table queries | Most modules |

---

## 📈 EXPECTED INDEX USAGE

### Index Usage Prediction After Implementation

| Query Type | Index Used | Access Method | Rows Read | Performance |
|:-----------|:----------|:--------------|:----------|:-----------|
| **Latest Record** | Date index | INDEX RANGE SCAN DESC | 1-50 | ✅ Excellent |
| **Date Range** | Date index | INDEX RANGE SCAN | 10-1000 | ✅ Good |
| **By KPI ID** | KPI ID index | INDEX RANGE SCAN | 10-100 | ✅ Excellent |
| **Composite Filter** | Composite index | INDEX RANGE SCAN | 1-50 | ✅ Excellent |
| **Aggregation** | Date index | INDEX FAST FULL SCAN | All | ✅ Good |
| **Join** | Both indexes | NESTED LOOP JOIN | 100-10K | ✅ Good |

---

## 🔍 QUERY OPTIMIZATION OPPORTUNITIES

### Already Optimized

1. ✅ **CBOL Module** - Single query replaces 5 queries
2. ✅ **Parallel Execution** - `Promise.all()` for concurrent queries
3. ✅ **Bind Parameters** - All queries use bind variables
4. ✅ **ROWNUM Limits** - All queries capped to prevent full scans
5. ✅ **Connection Pooling** - Efficient connection reuse

### Needs Improvement

1. ⚠️ **Correlated Subqueries** - 5 queries use `WHERE col = (SELECT MAX(col))`
2. ⚠️ **TRUNC() in WHERE** - 2 queries use TRUNC preventing index usage
3. ⚠️ **SELECT *** - 8 queries fetch unnecessary columns
4. ⚠️ **Duplicate Queries** - Some modules query same table multiple times
5. ⚠️ **In-Memory Cache** - RECON module uses problematic module-level cache

---

## 📞 QUESTIONS FOR USER/DBA

Before finalizing index strategy, please clarify:

### Question 1: Data Volume
**Q:** What are the approximate row counts for each table?

| Table | Estimated Rows | Growth Rate |
|:------|:---------------|:------------|
| MON_RCS_KPI_DASH | ? | ? per month |
| KPI_NOC_ESCALATION_DATA | ? | ? per day |
| UTS_CBOL_FILES | ? | ? per day |
| UTS_CBOL_DATA | ? | ? per day |
| TMP_RECHARGE_COUNT_BY_SRC | ? | ? per day |
| LLA_JNL_FEED_HIST | ? | ? per day |
| PAY_KPI_DASH | ? | ? per week |
| DASH_ORDER_FALLOUT | ? | ? per month |

**Why needed:** Helps determine if partitioning is needed

### Question 2: Data Retention
**Q:** How long is historical data kept?

- **Option A:** Keep all data forever
- **Option B:** Archive after 2 years
- **Option C:** Delete after X years

**Why needed:** Affects index size and maintenance strategy

### Question 3: Peak Usage
**Q:** What are peak usage times and concurrent user count?

- **Peak hours:** ?
- **Concurrent users:** ?
- **Dashboard refreshes/hour:** ?

**Why needed:** Determines connection pool sizing

### Question 4: Table Ownership
**Q:** Can CBS_OWNER create indexes on all these tables?

- **Access level:** Owner / DBA / Read-only?
- **Index creation:** Allowed?
- **Statistics gathering:** Allowed?

**Why needed:** Determines who executes index creation script

---

## 📋 EXECUTION CHECKLIST FOR DBA

### Before Index Creation

- [ ] Answer questions above
- [ ] Verify table row counts
- [ ] Check tablespace free space (need 300+ MB)
- [ ] Schedule maintenance window
- [ ] Test on DEV/QA first
- [ ] Backup critical tables (optional)
- [ ] Notify application team

### During Index Creation

- [ ] Execute `DBA_EXECUTION_GUIDE.sql`
- [ ] Monitor `V$SESSION_LONGOPS`
- [ ] Check for errors
- [ ] Verify index creation
- [ ] Gather statistics (CRITICAL!)

### After Index Creation

- [ ] Run EXPLAIN PLAN tests
- [ ] Test application
- [ ] Monitor query performance
- [ ] Check for errors
- [ ] Document actual improvements
- [ ] Update audit report

---

**END OF COMPLETE QUERY CATALOG**

**Total Unique Queries:** 60+  
**Write Operations:** 3 (NOC Escalation CRUD only)  
**Read Operations:** 57+ (all other queries)

**Created By:** Digital COE Gen AI Team - Amdocs  
**Date:** February 16, 2026
