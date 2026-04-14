# KPI/SLA Reporting Tool - Technical Documentation

**Author:** Sanjeev Babbar - Amdocs  
**Version:** 1.1  
**Last Updated:** February 9, 2026  
**System:** DC-3.7.7 (Dutch Caribbean & Antigua) + Liberty Latin America

---

## Table of Contents

1. [Overview](#overview)
2. [Database Configuration](#database-configuration)
3. [Ordering KPI](#ordering-kpi)
4. [Payment KPI - CBOL Channel](#payment-kpi---cbol-channel)
5. [Payment KPI - Detailed CBOL Analysis](#payment-kpi---detailed-cbol-analysis)
6. [Recharges KPI](#recharges-kpi)
7. [Preliminary RCA KPI](#preliminary-rca-kpi)
8. [Final RCA KPI](#final-rca-kpi)
9. [App Config Management KPI](#app-config-management-kpi)
10. [NOC Escalation KPI](#noc-escalation-kpi-incident-escalation)
11. [DBA Optimizations](#dba-optimizations)
12. [API Endpoints](#api-endpoints)

---

## Overview

This document provides comprehensive technical documentation for all KPIs implemented in the KPI/SLA Reporting Tool. Each section includes:

- **Business Logic**: What the KPI measures and why
- **Data Source**: Database, schema, and table information
- **SQL Queries**: Exact queries used with explanations
- **Data Transformations**: How raw data is transformed for visualization
- **Thresholds**: Performance thresholds and SLA targets

---

## Database Configuration

### Production Databases

| Database ID | Name | Host | Port | Service | Schema |
|-------------|------|------|------|---------|--------|
| DC-PROD-CUST | DC Production CUST | 192.168.247.59 | 1521 | CUST1 | CBS_OWNER |
| DC-PROD-CTLG | DC Production CTLG | 192.168.247.57 | 1521 | ctlg_svc | CBS_OWNER |
| DC-TEST-CUST | DC Test CUST (DIOT2) | 172.30.161.48 | 1521 | cust1_svc | CBS_OWNER |

### Connection Details

```typescript
// Connection String Format
connectString: `${host}:${port}/${serviceName}`

// Example
connectString: "192.168.247.59:1521/CUST1"
user: "cbs_owner"
password: "comverse"
```

---

## Ordering KPI

### Business Logic

The Ordering KPI tracks **pending service orders** across two dimensions:

1. **Responsibility**: Orders pending on Amdocs vs LLA (customer)
2. **Business Unit**: DC (Dutch Caribbean) vs ANU (Antigua)

**Purpose**: Monitor order backlog, identify bottlenecks, and track order processing efficiency.

### Data Source

| Property | Value |
|----------|-------|
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Primary Table** | TMP_OVERALL_PEND_SVC_ORDERS |
| **Secondary Table** | TMP_ORDER_STATUS_BY_MKT |

### Table 1: TMP_OVERALL_PEND_SVC_ORDERS

#### Schema Definition

| Column | Type | Description |
|--------|------|-------------|
| REPORT_DATE | DATE | Date of the report |
| TOTAL_PENDING_ORDERS | NUMBER | Total pending orders across all |
| AMD_NODE_ANU | NUMBER | Orders pending on Amdocs for Antigua |
| AMD_NODE_DC | NUMBER | Orders pending on Amdocs for DC |
| LLA_NODE_ANU | NUMBER | Orders pending on LLA for Antigua |
| LLA_NODE_DC | NUMBER | Orders pending on LLA for DC |

#### SQL Queries

**1. Get Pending Orders (Last N Days)**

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

**Parameters:**
- `:limit` - Number of days to fetch (default: 30)

**2. Get Latest Pending Orders**

```sql
SELECT 
  REPORT_DATE,
  TOTAL_PENDING_ORDERS,
  AMD_NODE_ANU,
  AMD_NODE_DC,
  LLA_NODE_ANU,
  LLA_NODE_DC
FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
WHERE REPORT_DATE = (SELECT MAX(REPORT_DATE) FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS)
```

**3. Get Pending Orders by Date Range**

```sql
SELECT 
  REPORT_DATE,
  TOTAL_PENDING_ORDERS,
  AMD_NODE_ANU,
  AMD_NODE_DC,
  LLA_NODE_ANU,
  LLA_NODE_DC
FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
WHERE REPORT_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY REPORT_DATE DESC
```

### Table 2: TMP_ORDER_STATUS_BY_MKT

#### Schema Definition

| Column | Type | Description |
|--------|------|-------------|
| ORDER_DATE | DATE | Date of the order status |
| MARKET | VARCHAR2 | Business unit: 'DC' or 'ANU' |
| TOTAL_ORDERS | NUMBER | Total orders for the day |
| CLOSED_ORDERS | NUMBER | Orders closed/completed |
| PENDING_ORDERS | NUMBER | Orders still pending |

#### SQL Queries

**1. Get Order Status by Market**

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

**Parameters:**
- `:limit` - Number of records (default: 60 for 30 days × 2 markets)

**2. Get Latest Order Status**

```sql
SELECT 
  ORDER_DATE,
  MARKET,
  TOTAL_ORDERS,
  CLOSED_ORDERS,
  PENDING_ORDERS
FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
WHERE ORDER_DATE = (SELECT MAX(ORDER_DATE) FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT)
ORDER BY MARKET
```

### Data Transformations

#### Summary Transformation

```typescript
function transformToSummary(record: PendingOrdersRecord): PendingOrdersSummary {
  const amdocsTotal = record.AMD_NODE_ANU + record.AMD_NODE_DC;
  const llaTotal = record.LLA_NODE_ANU + record.LLA_NODE_DC;

  return {
    reportDate: record.REPORT_DATE,
    totalPending: record.TOTAL_PENDING_ORDERS,
    amdocs: {
      anu: record.AMD_NODE_ANU,
      dc: record.AMD_NODE_DC,
      total: amdocsTotal,
    },
    lla: {
      anu: record.LLA_NODE_ANU,
      dc: record.LLA_NODE_DC,
      total: llaTotal,
    },
    byBusinessUnit: {
      anu: record.AMD_NODE_ANU + record.LLA_NODE_ANU,
      dc: record.AMD_NODE_DC + record.LLA_NODE_DC,
    },
  };
}
```

#### Daily Change Calculation

```typescript
function calculateDailyChange(current, previous) {
  const totalChange = current.TOTAL_PENDING_ORDERS - previous.TOTAL_PENDING_ORDERS;
  const totalChangePercent = (totalChange / previous.TOTAL_PENDING_ORDERS) * 100;
  
  return {
    totalChange,
    totalChangePercent: Math.round(totalChangePercent * 100) / 100,
    amdocsChange: (current.AMD_NODE_ANU + current.AMD_NODE_DC) - 
                  (previous.AMD_NODE_ANU + previous.AMD_NODE_DC),
    llaChange: (current.LLA_NODE_ANU + current.LLA_NODE_DC) - 
               (previous.LLA_NODE_ANU + previous.LLA_NODE_DC),
  };
}
```

#### Closure Rate Calculation

```typescript
closureRate = (CLOSED_ORDERS / TOTAL_ORDERS) * 100
```

### Thresholds

| Status | Total Pending | Direction |
|--------|--------------|-----------|
| Excellent | ≤ 500 | Lower is better |
| Good | ≤ 1,000 | |
| Warning | ≤ 1,500 | |
| Critical | > 1,500 | |

**SLA Target:** ≤ 1,000 pending orders

---

## Payment KPI - CBOL Channel

### Business Logic

The Payment KPI tracks **CBOL (Central Bank Online) payment transactions** for the DC channel:

- **Success Rate**: Percentage of successful payment transactions
- **Failure Rate**: Percentage of failed transactions
- **Volume**: Total weekly transaction count

**Purpose**: Monitor payment processing health, identify failure patterns, ensure SLA compliance.

### Data Source

| Property | Value |
|----------|-------|
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Table** | PAY_KPI_DASH |

### Schema Definition

| Column | Type | Description |
|--------|------|-------------|
| FROM_DATE | DATE | Start of reporting period |
| TO_DATE1 | DATE | End of reporting period |
| TOT_COUNT | NUMBER | Total transactions in period |
| SUCCESS_CNT | NUMBER | Successful transactions |
| FAILURE_CNT | NUMBER | Failed transactions |
| SUCCESS_PER | VARCHAR2 | Success percentage (stored as string) |
| FAIL_PER | VARCHAR2 | Failure percentage (stored as string) |
| REPORT_RUN_DATE | DATE | When the report was generated |

### SQL Queries

**1. Get Payment KPI Data (Last N Weeks)**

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

**Parameters:**
- `:limit` - Number of weeks to fetch (default: 20)

**2. Get Latest Payment KPI**

```sql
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
WHERE FROM_DATE = (SELECT MAX(FROM_DATE) FROM CBS_OWNER.PAY_KPI_DASH)
```

**3. Get Payment KPI by Date Range**

```sql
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
WHERE FROM_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
ORDER BY FROM_DATE DESC
```

### Data Transformations

#### Summary Transformation

```typescript
function transformToSummary(record: PaymentKPIRecord): PaymentKPISummary {
  return {
    periodStart: record.FROM_DATE,
    periodEnd: record.TO_DATE1,
    totalTransactions: record.TOT_COUNT,
    successCount: record.SUCCESS_CNT,
    failureCount: record.FAILURE_CNT,
    successRate: parseFloat(record.SUCCESS_PER) || 0,
    failureRate: parseFloat(record.FAIL_PER) || 0,
    reportDate: record.REPORT_RUN_DATE,
  };
}
```

#### Statistics Calculation

```typescript
function calculateStatistics(records: PaymentKPIRecord[]): PaymentStatistics {
  const successRates = records.map(r => parseFloat(r.SUCCESS_PER) || 0);
  
  return {
    avgSuccessRate: average(successRates),
    avgFailureRate: average(failureRates),
    avgTotalTransactions: average(totals),
    minSuccessRate: Math.min(...successRates),
    maxSuccessRate: Math.max(...successRates),
    totalTransactionsAllTime: sum(totals),
    totalSuccessAllTime: sum(successCounts),
    totalFailureAllTime: sum(failureCounts),
    periodCount: records.length,
  };
}
```

#### Week-over-Week Change

```typescript
function calculateWeeklyChange(current, previous) {
  return {
    transactionChange: current.TOT_COUNT - previous.TOT_COUNT,
    transactionChangePercent: ((current.TOT_COUNT - previous.TOT_COUNT) / previous.TOT_COUNT) * 100,
    successRateChange: parseFloat(current.SUCCESS_PER) - parseFloat(previous.SUCCESS_PER),
    failureChange: current.FAILURE_CNT - previous.FAILURE_CNT,
  };
}
```

### Thresholds

| Status | Success Rate | Direction |
|--------|-------------|-----------|
| Excellent | ≥ 99.9% | Higher is better |
| Good | ≥ 99.5% | |
| Fair | ≥ 99.0% | |
| Needs Attention | < 99.0% | |

**SLA Target:** ≥ 99.5% success rate

---

## Payment KPI - Detailed CBOL Analysis

### Business Logic

Detailed transaction-level analysis of CBOL payments from the Catalog (CTLG) database:

- **Bank-wise Performance**: Success rates by originating bank
- **Failure Analysis**: Top failure reasons and status codes
- **Weekly/Daily Trends**: Transaction volume and success rate trends
- **Amount Analysis**: Total transaction amounts processed

**Purpose**: Deep-dive analysis for troubleshooting, bank performance monitoring, and failure pattern identification.

### Data Source

| Property | Value |
|----------|-------|
| **Database** | DC-PROD-CTLG |
| **Schema** | (default schema) |
| **Primary Table** | UTS_CBOL_DATA |
| **Secondary Table** | UTS_CBOL_FILES |

### Table Relationships

```
UTS_CBOL_FILES (1) -----> (*) UTS_CBOL_DATA
     FILE_ID              FILE_ID (FK)
```

### UTS_CBOL_FILES Schema

| Column | Type | Description |
|--------|------|-------------|
| FILE_ID | NUMBER | Primary key |
| SENDER | VARCHAR2 | Bank/sender identifier |
| CREATE_DT | DATE | File creation timestamp (indexed) |
| FILE_NAME | VARCHAR2 | Original file name |
| STATUS | NUMBER | File processing status |

### UTS_CBOL_DATA Schema

| Column | Type | Description |
|--------|------|-------------|
| TRANS_ID | NUMBER | Transaction identifier |
| FILE_ID | NUMBER | Foreign key to UTS_CBOL_FILES |
| STATUS | NUMBER | 0 = Success, Non-zero = Failure |
| STATUS_MSG | VARCHAR2 | Status description/error message |
| TRANS_AMT | VARCHAR2 | Transaction amount (in cents) |
| CREATE_DT | DATE | Transaction timestamp |

### Status Codes

| Status | Meaning |
|--------|---------|
| 0 | Success |
| 2 | Warning/Partial |
| 4 | Error/Failed |
| Other | Various failures |

### SQL Queries

**1. Overall Summary**

```sql
SELECT 
  COUNT(*) as TOTAL_CNT,
  SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) as SUCCESS_CNT,
  SUM(CASE WHEN d.STATUS != 0 THEN 1 ELSE 0 END) as FAILURE_CNT,
  ROUND(SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as SUCCESS_RATE,
  ROUND(SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0')))/100, 2) as TOTAL_AMT_ANG,
  TO_CHAR(MIN(f.CREATE_DT), 'YYYY-MM-DD') as PERIOD_START,
  TO_CHAR(MAX(f.CREATE_DT), 'YYYY-MM-DD') as PERIOD_END
FROM UTS_CBOL_FILES f 
JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
  AND f.CREATE_DT < TRUNC(SYSDATE) + 1
```

**2. Weekly Summary**

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(TRUNC(f.CREATE_DT, 'IW'), 'YYYY-MM-DD') as WEEK_START,
    SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) as SUCCESS_CNT,
    SUM(CASE WHEN d.STATUS != 0 THEN 1 ELSE 0 END) as FAILURE_CNT,
    COUNT(*) as TOTAL_CNT,
    ROUND(SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as SUCCESS_RATE
  FROM UTS_CBOL_FILES f 
  JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
  WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
    AND f.CREATE_DT < TRUNC(SYSDATE) + 1
  GROUP BY TRUNC(f.CREATE_DT, 'IW') 
  ORDER BY WEEK_START DESC
) WHERE ROWNUM <= 15
```

**Key Oracle Functions:**
- `TRUNC(date, 'IW')` - Truncates to ISO week start (Monday)

**3. Bank-wise Performance**

```sql
SELECT * FROM (
  SELECT 
    NVL(f.SENDER, 'Unknown') as BANK,
    SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) as SUCCESS_CNT,
    SUM(CASE WHEN d.STATUS != 0 THEN 1 ELSE 0 END) as FAILURE_CNT,
    COUNT(*) as TOTAL_CNT,
    ROUND(SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as SUCCESS_RATE,
    ROUND(SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0')))/100, 2) as TOTAL_AMT_ANG
  FROM UTS_CBOL_FILES f 
  JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
  WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
    AND f.CREATE_DT < TRUNC(SYSDATE) + 1
  GROUP BY f.SENDER 
  ORDER BY TOTAL_CNT DESC
) WHERE ROWNUM <= 20
```

**4. Failure Reasons**

```sql
SELECT * FROM (
  SELECT 
    d.STATUS,
    NVL(d.STATUS_MSG, 'Unknown Error') as STATUS_MSG,
    COUNT(*) as CNT
  FROM UTS_CBOL_FILES f 
  JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
  WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
    AND f.CREATE_DT < TRUNC(SYSDATE) + 1
    AND d.STATUS != 0 
  GROUP BY d.STATUS, d.STATUS_MSG 
  ORDER BY CNT DESC
) WHERE ROWNUM <= 10
```

**5. Daily Summary**

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
    SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) as SUCCESS_CNT,
    SUM(CASE WHEN d.STATUS != 0 THEN 1 ELSE 0 END) as FAILURE_CNT,
    COUNT(*) as TOTAL_CNT,
    ROUND(SUM(CASE WHEN d.STATUS = 0 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as SUCCESS_RATE,
    ROUND(SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0')))/100, 2) as TOTAL_AMT_ANG
  FROM UTS_CBOL_FILES f 
  JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
  WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
    AND f.CREATE_DT < TRUNC(SYSDATE) + 1
  GROUP BY TRUNC(f.CREATE_DT) 
  ORDER BY PROCESS_DATE DESC
) WHERE ROWNUM <= :days
```

### Period Options

| Period | Days | Use Case |
|--------|------|----------|
| 7d | 7 | Last week analysis |
| 14d | 14 | Bi-weekly (default) |
| 21d | 21 | Three weeks |
| 30d | 30 | Monthly |
| 1m | 30 | 1 month |
| 2m | 60 | 2 months |
| 3m | 90 | Quarterly |

---

## Recharges KPI

### Business Logic

The Recharges KPI tracks **daily prepaid recharge transactions** across different channels:

- **Total Volume**: Daily and period-wise recharge counts
- **Channel Distribution**: Breakdown by recharge source/channel
- **Trend Analysis**: Daily, weekly patterns and WoW changes
- **Top Performers**: Identify highest volume channels

**Purpose**: Monitor prepaid recharge activity, identify channel performance, spot anomalies.

**Sites Covered**: DC (Dutch Caribbean), JAM/CAY (Jamaica/Cayman), BAR (Barbados)

### Data Source

| Property | Value |
|----------|-------|
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Table** | TMP_RECHARGE_COUNT_BY_SRC |

### Schema Definition

| Column | Type | Description |
|--------|------|-------------|
| RECHARGE_DATE | DATE | Date of recharge (NOT NULL) |
| RECHARGE_SOURCE_ID | NUMBER | Channel/source identifier (NOT NULL) |
| RECHARGE_SOURCE | VARCHAR2(100) | Channel name (e.g., USSD_Voucher) |
| RECHARGE_COUNT | NUMBER | Count of recharges for date/channel |

### Recharge Channels

| Source ID | Channel Name | Description |
|-----------|--------------|-------------|
| 1 | IVR_Vouchers | IVR voucher recharges |
| 3 | USSD_Voucher | USSD-based voucher (highest volume) |
| 7 | External_non_voucher | External non-voucher recharges |
| 8 | BOL | Business online recharges |
| 9 | CSM_Non_Voucher | CSM non-voucher |
| 10 | CSM_Voucher | CSM voucher recharges |
| 20 | VAS (internal LIME) | Value Added Services |
| 27 | MMS | MMS-based recharges |
| 34 | eaPlatformInMarket | EA Platform in-market |
| 35 | eaRetailDiaspora | EA Retail diaspora |
| 59 | UTS | UTS channel |
| 63 | GOV | Government recharges |
| 70 | Telefasil_Invoice_Paid | Telefasil invoice paid |
| 85 | rdOnlineInMarket | RD Online in-market |
| 86 | rdOnlineIntraCarib | RD Online intra-Caribbean |
| 87 | rdOnlineDiaspora | RD Online diaspora |
| 89 | sentooInMarket | Sentoo in-market |

### SQL Queries

**1. Overall Summary**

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

**2. Top Channel Query**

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

**3. Daily Totals**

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

**4. Channel Breakdown**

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

**Key SQL Function:**
- `SUM(SUM(x)) OVER()` - Analytic function to get grand total for percentage calculation

**5. Weekly Trend**

```sql
SELECT * FROM (
  SELECT 
    TO_CHAR(TRUNC(RECHARGE_DATE, 'IW'), 'YYYY-MM-DD') as WEEK_START,
    SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
    ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY
  FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
  WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - :days
    AND RECHARGE_DATE < TRUNC(SYSDATE) + 1
  GROUP BY TRUNC(RECHARGE_DATE, 'IW')
  ORDER BY WEEK_START DESC
) WHERE ROWNUM <= 12
```

**6. Latest Day by Channel**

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

### Data Transformations

#### Week-over-Week Change Calculation

```typescript
function calculateWoWChange(dailyTotals: DailyRechargeTotal[]) {
  if (dailyTotals.length < 14) return null;
  
  const lastWeek = dailyTotals.slice(0, 7)
    .reduce((sum, d) => sum + d.totalRecharges, 0);
  const prevWeek = dailyTotals.slice(7, 14)
    .reduce((sum, d) => sum + d.totalRecharges, 0);
  
  const changePercent = ((lastWeek - prevWeek) / prevWeek) * 100;
  
  return {
    change: changePercent.toFixed(1),
    isPositive: changePercent >= 0,
    lastWeek,
    prevWeek
  };
}
```

### Thresholds

Since this is a volume metric (not SLA-based), thresholds are based on variance from average:

| Status | vs Average | Meaning |
|--------|-----------|---------|
| High | > +20% | Above normal volume |
| Normal | ±10% | Expected range |
| Low | < -10% | Below normal volume |
| Alert | < -20% | Significant drop |

### Period Options

| Period | Days | Description |
|--------|------|-------------|
| 7d | 7 | Last week |
| 14d | 14 | Last 2 weeks |
| 30d | 30 | Last month (default) |
| 60d | 60 | Last 2 months |
| 90d | 90 | Last quarter (max) |

---

## Preliminary RCA KPI

### Business Logic

The Preliminary RCA (Root Cause Analysis) KPI tracks the **turnaround time for delivering preliminary RCA** for S1 (Critical) and S2 (High) severity incidents:

- **SLA Target**: Deliver Preliminary RCA within **24 hours** of issue occurrence
- **Severity Levels**: S1 (Critical - Production down) and S2 (High - Significant degradation)
- **Business Units**: DC, JAM, CAY, BAR, ANU
- **Compliance Metric**: Percentage of RCAs delivered within SLA

**Purpose**: Track incident management responsiveness, ensure compliance with SLA commitments, identify patterns in RCA delivery performance.

### Data Source

| Property | Value |
|----------|-------|
| **Storage Type** | JSON File (Application-level) |
| **File Location** | `data/rca-entries.json` |
| **Data Entry** | Manual (User input via UI) |

### Data Schema

#### RCA Entry Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Auto | Unique identifier (auto-generated) |
| issueId | string | Yes | Ticket/Incident number (e.g., IN15224290) |
| summary | string | Yes | Brief description of the issue |
| severity | 'S1' \| 'S2' | Yes | S1 = Critical, S2 = High |
| businessUnit | 'DC' \| 'JAM' \| 'CAY' \| 'BAR' \| 'ANU' | Yes | Business unit affected |
| issueDateTime | ISO datetime | Yes | When the issue occurred |
| rcaDeliveryDateTime | ISO datetime | Yes | When RCA was delivered |
| hoursToDeliver | number | Auto | Auto-calculated from dates |
| slaStatus | 'met' \| 'breached' | Auto | Auto-calculated (≤24h = met) |
| notes | string | No | Additional comments |
| createdAt | ISO datetime | Auto | Entry creation timestamp |
| updatedAt | ISO datetime | Auto | Last modification timestamp |

### Auto-Calculations

#### Hours to Deliver

```typescript
function calculateHours(issueDateTime: string, rcaDeliveryDateTime: string): number {
  const issue = new Date(issueDateTime);
  const delivery = new Date(rcaDeliveryDateTime);
  const diffMs = delivery.getTime() - issue.getTime();
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 10) / 10; // Round to 1 decimal
}
```

#### SLA Status

```typescript
function determineSLAStatus(hoursToDeliver: number): 'met' | 'breached' {
  return hoursToDeliver <= 24 ? 'met' : 'breached';
}
```

#### Summary Calculations

```typescript
function calculateRCASummary(entries: RCAEntry[]): RCASummary {
  const totalRCAs = entries.length;
  const withinSLA = entries.filter(e => e.slaStatus === 'met').length;
  const breachedSLA = entries.filter(e => e.slaStatus === 'breached').length;
  const compliancePercent = totalRCAs > 0 
    ? Math.round((withinSLA / totalRCAs) * 1000) / 10 
    : 100;
  const avgHoursToDeliver = totalRCAs > 0 
    ? entries.reduce((sum, e) => sum + e.hoursToDeliver, 0) / totalRCAs
    : 0;

  return {
    totalRCAs,
    withinSLA,
    breachedSLA,
    compliancePercent,
    avgHoursToDeliver,
    periodStart,
    periodEnd,
  };
}
```

### View Modes

| Mode | Description | Data Shown |
|------|-------------|------------|
| This Week | Current week (Sun-Sat) | RCAs with issue date this week |
| This Month | Current calendar month | RCAs with issue date this month |
| All Time | Complete history | All RCA entries |

### Thresholds

#### Compliance Threshold

| Status | Compliance % | Color |
|--------|-------------|-------|
| Excellent | ≥ 95% | Green |
| Good | ≥ 90% | Light Green |
| Warning | ≥ 70% | Yellow |
| Critical | < 70% | Red |

#### Average Delivery Time

| Status | Hours | Color |
|--------|-------|-------|
| Good | ≤ 18h | Green |
| Warning | ≤ 24h | Yellow |
| Critical | > 24h | Red |

**SLA Target:** 
- Preliminary RCA within **24 hours**
- Compliance Target: **≥ 90%**

### UI Features

1. **Summary Cards**: Total RCAs, Within SLA, Breached, Compliance %, Avg. Delivery Time
2. **Charts**: 
   - SLA Status Distribution (Pie)
   - Severity Distribution (Pie)
   - Business Unit Distribution (Bar)
3. **Data Table**: All entries with edit/delete actions
4. **Add/Edit Form**: Modal with date pickers, dropdowns, SLA preview
5. **CSV Export**: Download all entries as CSV file

### Sample JSON Data

```json
[
  {
    "id": "RCA-1707321600000-abc123def",
    "issueId": "IN15224290",
    "summary": "Database connectivity failure in DC production",
    "severity": "S1",
    "businessUnit": "DC",
    "issueDateTime": "2026-02-07T08:00:00.000Z",
    "rcaDeliveryDateTime": "2026-02-07T20:30:00.000Z",
    "hoursToDeliver": 12.5,
    "slaStatus": "met",
    "notes": "Root cause: Network switch failure",
    "createdAt": "2026-02-07T21:00:00.000Z",
    "updatedAt": "2026-02-07T21:00:00.000Z"
  }
]
```

---

## App Config Management KPI

### Business Logic

The App Config Management KPI tracks **Product Catalog (PCAT) Configuration Requests** received through JIRA AM (Amdocs JIRA). This includes:

- Application configuration changes
- Product catalog updates
- System configuration requests
- Integration setup requests

**Key Metrics:**
- **Total Requests**: Number of configuration requests received
- **Completion Rate**: Percentage of requests completed/closed
- **SLA Compliance**: Average SLA percentage across all requests
- **Turnaround Time**: Time from request receipt to delivery

### Data Source

| Property | Value |
|----------|-------|
| Database | DC-PROD-CUST |
| Table | CBS_OWNER.PCAT_KPI_DATA |
| Primary Key | JIRA_AM_REQUEST |
| Record Type | Configuration request tracking |

### Table Schema

```sql
CREATE TABLE CBS_OWNER.PCAT_KPI_DATA (
  JIRA_AM_REQUEST VARCHAR2(20) NOT NULL PRIMARY KEY,
  SUMMARY VARCHAR2(1000),
  RECEIVED_DATE DATE,
  REQUEST_TYPE VARCHAR2(50),       -- Category 1, 2, 3, 4
  PRIORITY VARCHAR2(20),           -- Emergency, Urgent, High, Medium, Low
  START_DATE DATE,
  DELIVERY_DATE DATE,
  STATUS VARCHAR2(100),            -- Completed, Closed, UAT Testing, In Progress
  PCAT_REMARK VARCHAR2(2000),
  SLA_PERCENT NUMBER,
  CREATED_DATE DATE,
  LAST_UPDATED DATE
);
```

### Request Categories

| Category | Description | Priority Level |
|----------|-------------|----------------|
| Category 1 | Critical system configuration | Highest |
| Category 2 | Product catalog updates | High |
| Category 3 | Integration configurations | Medium |
| Category 4 | Minor configuration changes | Low |

### Priority Definitions

| Priority | Response Time | Resolution Target |
|----------|--------------|-------------------|
| Emergency | Immediate | Same day |
| Urgent | < 4 hours | 1-2 days |
| High | < 8 hours | 3 days |
| Medium | < 24 hours | 5 days |
| Low | < 48 hours | 10 days |

### SQL Queries

#### Summary Statistics
```sql
SELECT 
  COUNT(*) AS TOTAL_REQUESTS,
  SUM(CASE WHEN STATUS = 'Completed' THEN 1 ELSE 0 END) AS COMPLETED,
  SUM(CASE WHEN STATUS NOT IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS PENDING,
  SUM(CASE WHEN STATUS = 'Closed' THEN 1 ELSE 0 END) AS CLOSED,
  AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
```

#### Distribution by Request Type
```sql
SELECT REQUEST_TYPE AS TYPE, COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE REQUEST_TYPE IS NOT NULL
GROUP BY REQUEST_TYPE
ORDER BY CNT DESC
```

#### Distribution by Priority
```sql
SELECT PRIORITY, COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE PRIORITY IS NOT NULL
GROUP BY PRIORITY
ORDER BY CNT DESC
```

#### Distribution by Status
```sql
SELECT STATUS, COUNT(*) AS CNT
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE STATUS IS NOT NULL
GROUP BY STATUS
ORDER BY CNT DESC
```

#### Monthly Trends (Last 6 Months)
```sql
SELECT 
  TO_CHAR(RECEIVED_DATE, 'YYYY-MM') AS MONTH,
  COUNT(*) AS TOTAL_REQUESTS,
  SUM(CASE WHEN STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS COMPLETED,
  AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
WHERE RECEIVED_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -6)
GROUP BY TO_CHAR(RECEIVED_DATE, 'YYYY-MM')
ORDER BY MONTH DESC
```

#### Month-over-Month Comparison
```sql
SELECT 
  SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
           AND STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS CURRENT_DELIVERED,
  AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
           THEN NVL(SLA_PERCENT, 100) ELSE NULL END) AS CURRENT_SLA,
  SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
           AND STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS LAST_DELIVERED,
  AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
           THEN NVL(SLA_PERCENT, 100) ELSE NULL END) AS LAST_SLA
FROM CBS_OWNER.PCAT_KPI_DATA
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/kpi/app-config?view=all` | Full KPI data with summary, trends, and recent requests |
| GET | `/api/kpi/app-config?view=summary` | Summary statistics only |
| GET | `/api/kpi/app-config?view=requests` | List of requests with optional filters |
| GET | `/api/kpi/app-config?view=trends&months=6` | Monthly trend data |

#### Query Parameters for Requests View

| Parameter | Description | Example |
|-----------|-------------|---------|
| limit | Max requests to return | `?limit=50` |
| status | Filter by status | `?status=Completed` |
| requestType | Filter by type | `?requestType=Category%201` |
| priority | Filter by priority | `?priority=Medium` |
| fromDate | Filter from date | `?fromDate=2026-01-01` |
| toDate | Filter to date | `?toDate=2026-02-07` |

### View Modes

1. **Summary View**
   - Overview cards (Total, Completed, Closed, Pending, Avg SLA, This Month)
   - Status distribution pie chart
   - Request type bar chart
   - Priority distribution pie chart
   - Recent requests table (top 10)

2. **Trends View**
   - Monthly request volume (area + bar chart)
   - Average SLA % trend (line chart)
   - Key observations (This Month vs Last Month, Completion Rate)

3. **Requests View**
   - Filterable list of all requests
   - Status and Request Type filters
   - Full details table with all columns
   - Export to CSV functionality

### Thresholds

| Metric | Excellent | Good | Warning | Critical |
|--------|-----------|------|---------|----------|
| SLA % | ≥ 95% | ≥ 90% | ≥ 85% | < 85% |
| Completion Rate | ≥ 95% | ≥ 90% | ≥ 80% | < 80% |

### Data Response Example

```json
{
  "success": true,
  "data": {
    "summary": {
      "totalRequests": 59,
      "completedRequests": 42,
      "pendingRequests": 3,
      "closedRequests": 14,
      "avgSlaPercent": 100,
      "byRequestType": [
        { "type": "Category 2", "count": 35 },
        { "type": "Category 1", "count": 20 },
        { "type": "Category 3", "count": 4 }
      ],
      "byPriority": [
        { "priority": "Medium", "count": 52 },
        { "priority": "Emergency", "count": 4 },
        { "priority": "Urgent", "count": 3 }
      ],
      "byStatus": [
        { "status": "Completed", "count": 42 },
        { "status": "Closed", "count": 14 },
        { "status": "UAT Testing", "count": 3 }
      ]
    },
    "trends": [
      { "month": "2026-02", "totalRequests": 5, "completed": 5, "avgSla": 100 },
      { "month": "2026-01", "totalRequests": 12, "completed": 11, "avgSla": 100 }
    ],
    "recentRequests": [
      {
        "jiraAmRequest": "AM-1843",
        "summary": "Create new application source codes...",
        "requestType": "Category 1",
        "priority": "Medium",
        "status": "Closed",
        "slaPercent": 100
      }
    ],
    "deliveredThisMonth": 8,
    "deliveredLastMonth": 15,
    "currentMonthSLA": 100
  }
}
```

---

## DBA Optimizations

### Query Timeout Management

```typescript
const QUERY_TIMEOUT = 15000; // 15 seconds max per query

// Queries exceeding timeout are automatically cancelled
async function executeQueryWithTimeout(dbId, sql, params, timeoutMs) {
  // Set Oracle call timeout
  connection.callTimeout = timeoutMs;
  
  // Log slow queries (>5s)
  if (executionTime > 5000) {
    console.warn(`⚠️ Slow query detected (${executionTime}ms)`);
  }
  
  // Handle timeout errors gracefully
  if (error.message?.includes('ORA-01013')) {
    throw new Error('Query timeout - automatically cancelled');
  }
}
```

### Index Recommendations

| Table | Column | Index Type | Priority |
|-------|--------|------------|----------|
| UTS_CBOL_FILES | CREATE_DT | B-Tree | High |
| UTS_CBOL_FILES | FILE_ID | Primary Key | Required |
| UTS_CBOL_DATA | FILE_ID | Foreign Key | High |
| UTS_CBOL_DATA | STATUS | B-Tree | Medium |
| TMP_OVERALL_PEND_SVC_ORDERS | REPORT_DATE | B-Tree | High |
| TMP_ORDER_STATUS_BY_MKT | ORDER_DATE | B-Tree | High |
| PAY_KPI_DASH | FROM_DATE | B-Tree | High |

### Query Optimization Techniques Applied

1. **Subquery for ROWNUM**: Oracle applies ROWNUM before ORDER BY, so we wrap in subquery:
   ```sql
   SELECT * FROM (
     SELECT ... ORDER BY date DESC
   ) WHERE ROWNUM <= :limit
   ```

2. **Date Range Predicates**: Always use bounded date ranges to enable index usage:
   ```sql
   WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
     AND f.CREATE_DT < TRUNC(SYSDATE) + 1
   ```

3. **NULLIF for Division**: Prevent division by zero:
   ```sql
   ROUND(COUNT_A * 100.0 / NULLIF(COUNT_B, 0), 2)
   ```

4. **NVL for NULL Handling**: Handle NULL values gracefully:
   ```sql
   NVL(d.TRANS_AMT, '0')
   NVL(f.SENDER, 'Unknown')
   ```

5. **Parallel Query Execution**: Run independent queries in parallel:
   ```typescript
   const results = await Promise.allSettled([
     query1(), query2(), query3(), query4(), query5()
   ]);
   ```

6. **Fault Tolerance**: Use Promise.allSettled to continue even if one query fails.

---

## API Endpoints

### Ordering KPI

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/ordering` | GET | Get all ordering KPI data |
| `/api/kpi/ordering?startDate=X&endDate=Y` | GET | Get data for date range |

**Response Structure:**
```json
{
  "success": true,
  "latest": { /* PendingOrdersSummary */ },
  "previous": { /* PendingOrdersSummary */ },
  "dailyChange": { /* DailyChange */ },
  "trend": [ /* OrdersTrendData[] */ ],
  "recordCount": 30
}
```

### Payment KPI

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/payment` | GET | Get weekly payment KPI data |

**Response Structure:**
```json
{
  "success": true,
  "latest": { /* PaymentKPISummary */ },
  "previous": { /* PaymentKPISummary */ },
  "weeklyChange": { /* WeeklyChange */ },
  "trend": [ /* PaymentTrendData[] */ ],
  "statistics": { /* PaymentStatistics */ },
  "recordCount": 20
}
```

### CBOL Detailed Analysis

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/payment/cbol` | GET | Get CBOL analysis (default 30d) |
| `/api/kpi/payment/cbol?period=14d` | GET | Get for specific period |
| `/api/kpi/payment/cbol?days=60` | GET | Get for specific days |

**Response Structure:**
```json
{
  "success": true,
  "period": "14d",
  "days": 14,
  "overall": { /* CBOLOverallSummary */ },
  "weekly": [ /* CBOLWeeklySummary[] */ ],
  "banks": [ /* CBOLBankSummary[] */ ],
  "failures": [ /* CBOLFailureReason[] */ ],
  "daily": [ /* CBOLDailySummary[] */ ],
  "queryStats": {
    "totalTime": 1234,
    "queriesRun": 5
  },
  "fetchedAt": "2026-02-06T12:00:00.000Z"
}
```

### Recharges KPI

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/recharges` | GET | Get recharges KPI data (default 30d) |
| `/api/kpi/recharges?period=7d` | GET | Get for specific period |
| `/api/kpi/recharges?period=60d` | GET | Get for longer period |

**Response Structure:**
```json
{
  "success": true,
  "period": "30d",
  "days": 30,
  "timestamp": "2026-02-06T12:00:00.000Z",
  "data": {
    "overall": {
      "totalRecharges": 179051,
      "avgDailyRecharges": 6174.17,
      "totalDays": 29,
      "activeChannels": 17,
      "topChannel": "USSD_Voucher",
      "topChannelCount": 83740,
      "periodStart": "2026-01-07",
      "periodEnd": "2026-02-04"
    },
    "dailyTotals": [ /* DailyRechargeTotal[] */ ],
    "channelBreakdown": [ /* ChannelSummary[] */ ],
    "weeklyTrend": [ /* WeeklyRechargeData[] */ ],
    "latestByChannel": [ /* RechargeRecord[] */ ],
    "queryStats": {
      "totalTime": 1234,
      "queriesRun": 5
    }
  }
}
```

### Preliminary RCA KPI

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/rca` | GET | Get RCA entries (default: all) |
| `/api/kpi/rca?view=week` | GET | Get this week's entries |
| `/api/kpi/rca?view=month` | GET | Get this month's entries |
| `/api/kpi/rca?view=range&startDate=X&endDate=Y` | GET | Get entries in date range |
| `/api/kpi/rca` | POST | Create new RCA entry |
| `/api/kpi/rca` | PUT | Update existing RCA entry |
| `/api/kpi/rca?id=X` | DELETE | Delete RCA entry |

**GET Response Structure:**
```json
{
  "success": true,
  "data": {
    "entries": [ /* RCAEntry[] */ ],
    "summary": {
      "totalRCAs": 5,
      "withinSLA": 4,
      "breachedSLA": 1,
      "compliancePercent": 80.0,
      "avgHoursToDeliver": 18.5,
      "periodStart": "2026-02-01T00:00:00.000Z",
      "periodEnd": "2026-02-07T23:59:59.999Z"
    }
  },
  "timestamp": "2026-02-07T12:00:00.000Z"
}
```

**POST Request Body:**
```json
{
  "issueId": "IN15224290",
  "summary": "Database connectivity failure",
  "severity": "S1",
  "businessUnit": "DC",
  "issueDateTime": "2026-02-07T08:00:00.000Z",
  "rcaDeliveryDateTime": "2026-02-07T20:30:00.000Z",
  "notes": "Optional notes"
}
```

### Dashboard Aggregation

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/dashboard` | GET | Get aggregated KPI data for dashboard |

**Response Structure:**
```json
{
  "success": true,
  "kpiValues": [ /* KPICurrentValue[] */ ],
  "fetchedAt": "2026-02-06T12:00:00.000Z",
  "sources": {
    "ordering": "real",
    "payment": "real"
  }
}
```

---

## Final RCA KPI

### Business Logic

The Final RCA KPI tracks the **delivery of Final Root Cause Analysis** documents within **7 business days** of **Preliminary RCA delivery** for S1 (Critical) and S2 (High) severity incidents.

**Key Features:**
- **Linked to Preliminary RCA**: Each Final RCA is automatically created when a Preliminary RCA is added
- **7 Business Days SLA**: Counted from Preliminary RCA delivery date, excludes weekends (Saturday/Sunday)
- **Status Tracking**: Pending → Delivered
- **Auto-Calculation**: Business days and SLA status calculated automatically

**Purpose**: Ensure thorough root cause investigation and permanent fix documentation within SLA.

### Data Source

| Property | Value |
|----------|-------|
| **Primary Storage** | Local JSON File (`data/final-rca-entries.json`) |
| **Backup Storage** | Oracle DB (`CBS_OWNER.KPI_FINAL_RCA_ENTRIES`) |
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |

### Data Schema

| Field | Type | Description |
|-------|------|-------------|
| id | STRING | Unique identifier (auto-generated) |
| preliminaryRCAId | STRING | Link to Preliminary RCA entry |
| issueId | STRING | Incident/Issue number (e.g., IN15224290) |
| summary | STRING | Brief issue description |
| severity | ENUM | S1 (Critical) or S2 (High) |
| businessUnit | ENUM | DC, JAM, CAY, BAR, or ANU |
| issueDateTime | TIMESTAMP | When the issue occurred |
| preliminaryRCADateTime | TIMESTAMP | When Preliminary RCA was delivered |
| finalRCADateTime | TIMESTAMP | When Final RCA was delivered (null if pending) |
| businessDaysToDeliver | NUMBER | Auto-calculated (null if pending) |
| slaStatus | ENUM | met (≤7 days), breached (>7 days), null (pending) |
| status | ENUM | pending, delivered |
| notes | STRING | Optional comments |
| createdAt | TIMESTAMP | Entry creation time |
| updatedAt | TIMESTAMP | Last update time |

### Business Days Calculation

```typescript
// Calculate business days between two dates (excludes weekends)
function calculateBusinessDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  let businessDays = 0;
  const current = new Date(start);
  
  while (current <= end) {
    const dayOfWeek = current.getDay();
    // 0 = Sunday, 6 = Saturday - excluded
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return businessDays;
}
```

### SLA Status Determination

```typescript
// 7 business days target
function determineFinalRCASLAStatus(businessDays: number | null): 'met' | 'breached' | null {
  if (businessDays === null) return null;
  return businessDays <= 7 ? 'met' : 'breached';
}
```

### Oracle Table Definition

```sql
CREATE TABLE CBS_OWNER.KPI_FINAL_RCA_ENTRIES (
    ID VARCHAR2(100) PRIMARY KEY,
    PRELIMINARY_RCA_ID VARCHAR2(100) NOT NULL,
    ISSUE_ID VARCHAR2(50) NOT NULL,
    SUMMARY VARCHAR2(500) NOT NULL,
    SEVERITY VARCHAR2(5) NOT NULL,
    BUSINESS_UNIT VARCHAR2(10) NOT NULL,
    ISSUE_DATETIME TIMESTAMP NOT NULL,
    PRELIMINARY_RCA_DATETIME TIMESTAMP NOT NULL,
    FINAL_RCA_DATETIME TIMESTAMP,
    BUSINESS_DAYS_TO_DELIVER NUMBER,
    SLA_STATUS VARCHAR2(20),
    STATUS VARCHAR2(20) DEFAULT 'pending' NOT NULL,
    NOTES VARCHAR2(2000),
    CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL
);

-- Create index for faster lookups
CREATE INDEX IDX_FINAL_RCA_PRELIM_ID ON CBS_OWNER.KPI_FINAL_RCA_ENTRIES(PRELIMINARY_RCA_ID);
CREATE INDEX IDX_FINAL_RCA_ISSUE_DT ON CBS_OWNER.KPI_FINAL_RCA_ENTRIES(ISSUE_DATETIME);
CREATE INDEX IDX_FINAL_RCA_STATUS ON CBS_OWNER.KPI_FINAL_RCA_ENTRIES(STATUS);
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/final-rca` | GET | Fetch Final RCA entries |
| `/api/kpi/final-rca` | POST | Create (from Preliminary RCA) |
| `/api/kpi/final-rca` | PUT | Update/Deliver entry |
| `/api/kpi/final-rca` | DELETE | Delete entry |
| `/api/kpi/final-rca/sync` | GET | Get storage status |
| `/api/kpi/final-rca/sync` | POST | Sync JSON ↔ DB |

**GET Query Parameters:**

| Parameter | Values | Description |
|-----------|--------|-------------|
| view | week, month, all, pending | Filter by period |
| preliminaryId | RCA-xxx-xxx | Get by Preliminary RCA ID |

**PUT Request Body (Mark Delivered):**
```json
{
  "id": "FRCA-xxx-xxx",
  "finalRCADateTime": "2026-02-10T14:00:00.000Z",
  "notes": "Final RCA completed",
  "deliver": true
}
```

### Thresholds

| Status | Business Days | Color |
|--------|---------------|-------|
| Met (Within SLA) | ≤ 7 days | Green |
| Breached | > 7 days | Red |
| Pending | Not delivered | Amber |

### Automatic Entry Creation

When a Preliminary RCA entry is added:
1. A corresponding Final RCA entry is automatically created
2. Status is set to `pending`
3. `preliminaryRCAId` links to the original Preliminary RCA
4. User later marks as "Delivered" with the actual delivery date

```typescript
// Automatically called when Preliminary RCA is added
await createFinalRCAEntry({
  id: preliminaryRCA.id,           // Used as link
  issueId: preliminaryRCA.issueId,
  summary: preliminaryRCA.summary,
  severity: preliminaryRCA.severity,
  businessUnit: preliminaryRCA.businessUnit,
  issueDateTime: preliminaryRCA.issueDateTime,
  rcaDeliveryDateTime: preliminaryRCA.rcaDeliveryDateTime,
});
```

---

## NOC Escalation KPI (Incident Escalation)

### Business Logic

The NOC Escalation KPI tracks **monitoring alert escalation time** - measuring how quickly the NOC team escalates detected alerts to the appropriate teams. The SLA target is **100% escalation within 60 minutes** of alert detection.

**Key Metrics:**
- **On-Time Escalations**: Alerts escalated within 60 minutes
- **Late Escalations**: Alerts escalated after 60 minutes
- **Escalation Time**: Difference between Alert Time and Reported Time
- **Responsibility Type**: NAR (Non-Amdocs) vs Amdocs issues

**Purpose**: Ensure rapid incident response and SLA compliance for NOC monitoring operations.

### Data Source

| Property | Value |
|----------|-------|
| **Database** | DC-PROD-CUST |
| **Schema** | CBS_OWNER |
| **Table** | KPI_NOC_ESCALATION_DATA |
| **Business Units** | Jamaica, Barbados, DC |

### Table Schema: KPI_NOC_ESCALATION_DATA

```sql
CREATE TABLE CBS_OWNER.KPI_NOC_ESCALATION_DATA (
  ID                    VARCHAR2(100) PRIMARY KEY,
  ISSUE                 VARCHAR2(2000) NOT NULL,
  ENTRY_DATE            DATE NOT NULL,
  ACCOUNT               VARCHAR2(50) NOT NULL,
  RESPONSIBILITY        VARCHAR2(50) NOT NULL,
  CAUGHT_BY             VARCHAR2(100) NOT NULL,
  ALERT_TIME            VARCHAR2(20),
  REPORTED_TIME         VARCHAR2(20),
  REPORTED_BY           VARCHAR2(100),
  COMMENTS              VARCHAR2(2000),
  ACTIVITY_ON_LLA_SIDE  VARCHAR2(2000),
  CREATED_AT            TIMESTAMP DEFAULT SYSTIMESTAMP,
  UPDATED_AT            TIMESTAMP DEFAULT SYSTIMESTAMP
);
```

### Column Definitions

| Column | Type | Description |
|--------|------|-------------|
| ID | VARCHAR2(100) | Primary Key - Unique identifier (e.g., ESC2025-001) |
| ISSUE | VARCHAR2(2000) | Issue/alert description |
| ENTRY_DATE | DATE | Date of the incident |
| ACCOUNT | VARCHAR2(50) | Business unit (Jamaica, Barbados, DC, LLA 5.0, etc.) |
| RESPONSIBILITY | VARCHAR2(50) | NAR (Non-Amdocs) or Amdocs |
| CAUGHT_BY | VARCHAR2(100) | Who identified (Monitoring, Customer, etc.) |
| ALERT_TIME | VARCHAR2(20) | Time alert was raised (e.g., "8:20 PM", "11:30 AM") |
| REPORTED_TIME | VARCHAR2(20) | Time incident was reported/escalated |
| REPORTED_BY | VARCHAR2(100) | Person who reported |
| COMMENTS | VARCHAR2(2000) | Additional comments |
| ACTIVITY_ON_LLA_SIDE | VARCHAR2(2000) | Actions taken on LLA side |
| CREATED_AT | TIMESTAMP | Record creation timestamp |
| UPDATED_AT | TIMESTAMP | Last update timestamp |

### Recommended Indexes

```sql
-- Primary index for date-based queries
CREATE INDEX IDX_NOC_ESC_DATE ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE);

-- Index for account-based filtering
CREATE INDEX IDX_NOC_ESC_ACCOUNT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ACCOUNT);

-- Composite index for common date+account queries
CREATE INDEX IDX_NOC_ESC_DATE_ACCT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE, ACCOUNT);
```

### Account Name Mappings

| Database Value | Display Name |
|----------------|--------------|
| LLA 5.0 | Jamaica |
| LLA5.0 | Jamaica |
| Jamaica | Jamaica |
| JAM/CAY | Jamaica |
| UTS/Jamaica | Jamaica |
| Barbados | Barbados |
| BARBADOS | Barbados |
| BAR | Barbados |
| DC | DC |

### SLA Thresholds

| Status | Threshold |
|--------|-----------|
| **Excellent** | 100% on-time |
| **Good** | ≥98% on-time |
| **Warning** | ≥95% on-time |
| **Critical** | <95% on-time |
| **SLA Target** | 100% within 60 minutes |

### Escalation Time Calculation

```typescript
// Parse time string (supports multiple formats)
function parseTimeToMinutes(timeStr: string): number | null {
  // Supports: "8:20 PM", "11:30 AM", "21:02", "15:05"
  // Returns minutes from midnight
}

// Calculate escalation time in minutes
function calculateEscalationMinutes(alertTime: string, reportedTime: string): number | null {
  const alertMinutes = parseTimeToMinutes(alertTime);
  const reportedMinutes = parseTimeToMinutes(reportedTime);
  
  let diff = reportedMinutes - alertMinutes;
  
  // Handle midnight crossing (e.g., alert at 11:50 PM, reported at 12:05 AM)
  if (diff < 0) {
    diff += 24 * 60; // Add 24 hours
  }
  
  return diff;
}

// SLA check (60 minutes threshold)
const SLA_THRESHOLD_MINUTES = 60;
const isOnTime = escalationMinutes <= SLA_THRESHOLD_MINUTES;
```

### SQL Queries

**1. Fetch All Entries with Date Filter**

```sql
SELECT * FROM (
  SELECT 
    ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
    ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE,
    CREATED_AT, UPDATED_AT
  FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
  WHERE ENTRY_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')
    AND ENTRY_DATE <= TO_DATE(:endDate, 'YYYY-MM-DD')
  ORDER BY ENTRY_DATE DESC, ALERT_TIME DESC
) WHERE ROWNUM <= 2000
```

**2. Insert New Entry**

```sql
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (
  ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
  ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE,
  CREATED_AT, UPDATED_AT
) VALUES (
  :id, :issue, TO_DATE(:entryDate, 'YYYY-MM-DD'), :account, :responsibility, :caughtBy,
  :alertTime, :reportedTime, :reportedBy, :comments, :activityOnLLASide,
  SYSTIMESTAMP, SYSTIMESTAMP
)
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kpi/noc-escalation` | GET | Get raw escalation entries |
| `/api/kpi/noc-escalation?kpi=true` | GET | Get calculated KPI data |
| `/api/kpi/noc-escalation?startDate=X&endDate=Y` | GET | Filter by date range |

### Response Structure

```json
{
  "success": true,
  "escalationKPI": {
    "totalIncidents": 515,
    "onTimeEscalations": 515,
    "lateEscalations": 0,
    "onTimePercentage": 100,
    "avgEscalationTimeMinutes": 8.5,
    "slaThresholdMinutes": 60,
    "byMonth": [
      { "month": "2025-01", "total": 45, "onTime": 45, "late": 0, "percentage": 100 }
    ],
    "byAccount": {
      "Jamaica": { "total": 300, "onTime": 300, "percentage": 100 },
      "Barbados": { "total": 150, "onTime": 150, "percentage": 100 },
      "DC": { "total": 65, "onTime": 65, "percentage": 100 }
    },
    "byResponsibility": {
      "NAR": { "total": 515, "onTime": 515, "percentage": 100 }
    },
    "byIdentifiedBy": {
      "Monitoring": { "total": 515, "onTime": 515, "percentage": 100 }
    },
    "byType": { "nonAmdocs": 515, "amdocs": 0 },
    "periodStart": "2025-01-01",
    "periodEnd": "2026-02-09"
  }
}
```

---

## Appendix: File Structure

```
lib/
├── db/
│   ├── oracle-config.ts      # Database configurations
│   ├── oracle-client.ts      # Oracle connection & query execution
│   ├── ordering-queries.ts   # Ordering KPI queries
│   ├── payment-queries.ts    # Payment KPI queries
│   ├── billing-queries.ts    # Billing KPI queries
│   ├── cbol-queries.ts       # CBOL detailed analysis queries
│   ├── recharges-queries.ts  # Recharges KPI queries
│   ├── journals-queries.ts   # Journals delivery queries
│   └── app-config-queries.ts # App Config (PCAT) queries
├── noc-escalation/
│   ├── types.ts              # NOC Escalation types
│   └── db-queries.ts         # NOC Escalation DB queries
├── rca/
│   ├── types.ts              # Preliminary RCA types & utilities
│   ├── storage.ts            # Preliminary RCA storage (JSON + DB)
│   └── db-queries.ts         # Preliminary RCA DB queries
├── final-rca/
│   ├── types.ts              # Final RCA types & utilities
│   ├── storage.ts            # Final RCA storage (JSON + DB)
│   └── db-queries.ts         # Final RCA DB queries
└── governance/
    ├── types.ts              # Governance types
    └── storage.ts            # Governance storage

data/
├── kpi-definitions.ts        # KPI thresholds & metadata
├── sample-data.ts            # Fallback sample data
├── rca-entries.json          # Preliminary RCA entries (JSON)
├── final-rca-entries.json    # Final RCA entries (JSON)
├── correct-invoices-data.json# Invoice accuracy data
├── governance-deliveries.json# Governance delivery data
└── system-availability-history.json

app/api/
├── dashboard/route.ts        # Dashboard aggregation API
├── reports/route.ts          # Reports generation API
├── governance/route.ts       # Governance API
└── kpi/
    ├── ordering/route.ts     # Ordering KPI API
    ├── payment/route.ts      # Payment KPI API
    ├── billing/route.ts      # Billing KPI API
    ├── recharges/route.ts    # Recharges KPI API
    ├── cbol/route.ts         # CBOL Analysis API
    ├── journals/route.ts     # Journals Delivery API
    ├── noc-escalation/route.ts # NOC Escalation KPI API
    ├── app-config/route.ts   # App Config KPI API
    ├── correct-invoices/route.ts # Invoice Accuracy API
    ├── rca/route.ts          # Preliminary RCA API
    └── final-rca/route.ts    # Final RCA API

app/kpi/
├── noc-escalation/page.tsx   # NOC Escalation KPI UI
├── ordering/page.tsx         # Ordering KPI UI
├── payment/page.tsx          # Payment KPI UI
├── cbol/page.tsx             # CBOL Analysis UI
├── recharges/page.tsx        # Recharges KPI UI
├── journals/page.tsx         # Journals Delivery UI
├── app-config/page.tsx       # App Config KPI UI
├── bill-cycle/page.tsx       # Bill Cycle KPI UI
├── correct-invoices/page.tsx # Invoice Accuracy UI
├── rca/page.tsx              # Preliminary RCA UI
├── final-rca/page.tsx        # Final RCA UI
└── governance/page.tsx       # Governance UI
```

---

**Document End**

*Sanjeev Babbar - Amdocs © 2026 | Digital COE Gen AI Team*

