# BMF Payment Query Enhancements
**Enhanced by:** Sanjeev Babbar - Amdocs Digital COE Gen AI Team  
**Date:** March 3, 2026  
**Database:** DC-PROD-CUST (CBS_OWNER.BMF)

---

## 🚀 Query Enhancements Summary

### **Original Query (Basic)**
```sql
SELECT 
  TRANS_SUBMITTER,
  COUNT(*) as TRANSACTION_COUNT
FROM BMF
WHERE TRUNC(TRANS_DATE) BETWEEN ... 
  AND ACTION_CODE = 'APP'
  AND TRANS_SUBMITTER NOT LIKE '%bip%'
GROUP BY TRANS_SUBMITTER;
```

### **Enhanced Query (Comprehensive)**
```sql
SELECT 
  TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT,
  NVL(SUM(TO_NUMBER(NVL(TRANS_AMT, '0'))), 0) as TOTAL_AMOUNT,
  COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) as SUCCESS_COUNT,
  COUNT(CASE WHEN NVL(RESULT_CODE, -1) != 0 THEN 1 END) as FAILURE_COUNT,
  ROUND(
    COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 
    2
  ) as SUCCESS_RATE
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - :days
  AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)
  AND ACTION_CODE = 'APP'
  AND UPPER(TRANS_SUBMITTER) NOT LIKE '%BIP%'
  AND TRANS_SUBMITTER IS NOT NULL
GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, TRANSACTION_COUNT DESC;
```

---

## ✨ New Features Added

### **1. Transaction Amount Tracking**
```sql
NVL(SUM(TO_NUMBER(NVL(TRANS_AMT, '0'))), 0) as TOTAL_AMOUNT
```
- **Purpose**: Track monetary value of transactions
- **Use Case**: Financial analysis, revenue tracking
- **Data Type**: Numeric (handles NULL safely)

### **2. Success/Failure Metrics**
```sql
COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) as SUCCESS_COUNT
COUNT(CASE WHEN NVL(RESULT_CODE, -1) != 0 THEN 1 END) as FAILURE_COUNT
```
- **Purpose**: Track transaction success rates
- **Logic**: RESULT_CODE = 0 means success, any other value = failure
- **Benefits**: Quality monitoring, SLA compliance

### **3. Success Rate Calculation**
```sql
ROUND(
  COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 
  2
) as SUCCESS_RATE
```
- **Purpose**: Percentage of successful transactions
- **Format**: Rounded to 2 decimal places
- **Safety**: NULLIF prevents division by zero

### **4. Daily Breakdown**
```sql
TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE
GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)
```
- **Purpose**: Granular day-by-day analysis
- **Benefits**: Trend analysis, anomaly detection

### **5. Enhanced Filtering**
```sql
AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)  -- Don't fetch future dates
AND UPPER(TRANS_SUBMITTER) NOT LIKE '%BIP%'  -- Case-insensitive
AND TRANS_SUBMITTER IS NOT NULL  -- Exclude NULL submitters
```
- **Improvements**:
  - Upper bound date check
  - Case-insensitive BIP filtering
  - NULL handling

### **6. Improved Ordering**
```sql
ORDER BY TRUNC(TRANS_DATE) DESC, TRANSACTION_COUNT DESC
```
- **Purpose**: Latest dates first, highest volume within each date
- **Benefits**: Most relevant data appears first

---

## 📊 New Analytics Capabilities

### **Summary Statistics (Enhanced)**
```typescript
interface BMFSummary {
  totalTransactions: number;      // ✅ Original
  uniqueSubmitters: number;       // ✅ Original
  topSubmitter: string;           // ✅ Original
  topSubmitterCount: number;      // ✅ Original
  totalAmount: number;            // 🆕 NEW - Total transaction value
  successCount: number;           // 🆕 NEW - Total successful transactions
  failureCount: number;           // 🆕 NEW - Total failed transactions
  successRate: number;            // 🆕 NEW - Overall success percentage
  avgTransactionsPerDay: number;  // 🆕 NEW - Daily average volume
  dateRange: { start: string; end: string; };
}
```

### **Per-Submitter Metrics (Enhanced)**
```typescript
interface BMFTransaction {
  TRANS_SUBMITTER: string;        // ✅ Original
  TRANSACTION_COUNT: number;      // ✅ Original
  TOTAL_AMOUNT: number;           // 🆕 NEW - Total amount for this submitter
  SUCCESS_COUNT: number;          // 🆕 NEW - Successful transactions
  FAILURE_COUNT: number;          // 🆕 NEW - Failed transactions
  SUCCESS_RATE: number;           // 🆕 NEW - Success percentage
}
```

### **Daily Trend Metrics (Enhanced)**
```typescript
interface DailyTrend {
  date: string;                   // ✅ Original
  count: number;                  // ✅ Original
  submitters: number;             // ✅ Original
  amount: number;                 // 🆕 NEW - Daily transaction value
  success: number;                // 🆕 NEW - Daily success count
  failure: number;                // 🆕 NEW - Daily failure count
  successRate: number;            // 🆕 NEW - Daily success percentage
}
```

---

## 🎯 Business Insights Now Available

### **Financial Analytics**
1. **Total Transaction Value** - Revenue tracking across all submitters
2. **Revenue by Submitter** - Identify highest-value payment sources
3. **Daily Revenue Trends** - Track financial patterns over time
4. **Average Transaction Size** - Calculate per-transaction value

### **Quality Metrics**
1. **Overall Success Rate** - System-wide quality indicator
2. **Submitter Quality** - Compare success rates across sources
3. **Daily Quality Trends** - Identify problematic days
4. **Failure Analysis** - Track and investigate failure patterns

### **Performance Indicators**
1. **Volume Trends** - Daily transaction counts
2. **Submitter Activity** - Active sources per day
3. **Peak Days** - Identify high-volume periods
4. **Consistency** - Measure day-to-day variability

### **Operational Insights**
1. **Capacity Planning** - Based on average daily volume
2. **Resource Allocation** - Focus on high-volume submitters
3. **Quality Monitoring** - Alert on success rate drops
4. **Partner Management** - Track submitter performance

---

## 🔍 Query Optimization Features

### **1. Performance**
- **Timeout**: Increased to 15 seconds (from 10s) for complex aggregations
- **Database ID**: Explicitly set to 'DC-PROD-CUST'
- **Efficient Aggregation**: Single-pass calculations using CASE statements

### **2. Data Safety**
- **NULL Handling**: NVL() for all potentially NULL fields
- **Division Safety**: NULLIF() to prevent divide-by-zero
- **Type Conversion**: Explicit TO_NUMBER() for amount calculations

### **3. Date Handling**
- **Date Truncation**: TRUNC() for consistent daily grouping
- **Format Consistency**: TO_CHAR() for standardized date strings
- **Upper Bound**: Prevents fetching future dates

### **4. Data Quality**
- **Non-NULL Filter**: Excludes records with NULL submitter
- **Case Insensitive**: UPPER() for BIP exclusion
- **Action Code Filter**: Only 'APP' (Approved) transactions

---

## 📈 Example Enhanced Data Output

### **Summary Response**
```json
{
  "summary": {
    "totalTransactions": 15420,
    "uniqueSubmitters": 12,
    "topSubmitter": "PAYMENT_PORTAL_A",
    "topSubmitterCount": 8945,
    "totalAmount": 12450000.50,
    "successCount": 15234,
    "failureCount": 186,
    "successRate": 98.79,
    "avgTransactionsPerDay": 2203,
    "dateRange": {
      "start": "2026-02-24",
      "end": "2026-03-02"
    }
  }
}
```

### **Per-Submitter Data**
```json
{
  "bySubmitter": [
    {
      "TRANS_SUBMITTER": "PAYMENT_PORTAL_A",
      "TRANSACTION_COUNT": 8945,
      "TOTAL_AMOUNT": 7125000.25,
      "SUCCESS_COUNT": 8890,
      "FAILURE_COUNT": 55,
      "SUCCESS_RATE": 99.38
    },
    {
      "TRANS_SUBMITTER": "MOBILE_APP_PAY",
      "TRANSACTION_COUNT": 3210,
      "TOTAL_AMOUNT": 2150000.75,
      "SUCCESS_COUNT": 3156,
      "FAILURE_COUNT": 54,
      "SUCCESS_RATE": 98.32
    }
  ]
}
```

### **Daily Trend Data**
```json
{
  "dailyTrend": [
    {
      "date": "2026-03-02",
      "count": 2345,
      "submitters": 11,
      "amount": 1875000.50,
      "success": 2320,
      "failure": 25,
      "successRate": 98.93
    },
    {
      "date": "2026-03-01",
      "count": 2150,
      "submitters": 10,
      "amount": 1720000.25,
      "success": 2120,
      "failure": 30,
      "successRate": 98.60
    }
  ]
}
```

---

## 🎨 Visualization Opportunities

### **New Chart Types Enabled**

1. **Financial Charts**
   - Daily revenue line chart
   - Revenue by submitter (pie/bar)
   - Amount vs. count correlation

2. **Quality Dashboards**
   - Success rate trend line
   - Success vs. failure stacked bars
   - Submitter quality comparison

3. **Dual-Axis Charts**
   - Volume + Amount (dual Y-axis)
   - Count + Success Rate overlay
   - Transactions + Revenue per day

4. **Heat Maps**
   - Success rate by submitter/date
   - Transaction volume intensity
   - Failure concentration analysis

---

## 🔧 Implementation Details

### **Database Connection**
- **Database**: DC-PROD-CUST
- **Schema**: CBS_OWNER
- **Table**: BMF
- **Timeout**: 15 seconds
- **Connection Pool**: Reused from oracle-client

### **Key Fields Used**
| Field | Type | Purpose |
|-------|------|---------|
| TRANS_DATE | DATE | Transaction date |
| TRANS_SUBMITTER | VARCHAR2 | Payment source identifier |
| ACTION_CODE | VARCHAR2 | Transaction action (APP = Approved) |
| RESULT_CODE | NUMBER | Success (0) or failure (non-0) |
| TRANS_AMT | NUMBER/VARCHAR2 | Transaction amount |

### **Aggregation Logic**
- **Group By**: Submitter + Date for granular analysis
- **Success**: RESULT_CODE = 0
- **Failure**: RESULT_CODE ≠ 0 or NULL (treated as failure)
- **Amount**: Sum of TRANS_AMT (converted to NUMBER, NULLs = 0)

---

## 📋 Comparison: Before vs. After

| Metric | Before | After |
|--------|--------|-------|
| **Data Points** | 2 (Submitter, Count) | 7 (Submitter, Count, Date, Amount, Success, Failure, Rate) |
| **Analytics** | Basic volume | Financial + Quality + Trends |
| **Aggregations** | 1 level | 3 levels (Overall, Submitter, Daily) |
| **Success Tracking** | ❌ None | ✅ Comprehensive |
| **Amount Tracking** | ❌ None | ✅ Full revenue |
| **Trend Analysis** | ❌ Limited | ✅ Daily breakdown |
| **Query Timeout** | 10s | 15s (for complex aggregations) |
| **NULL Safety** | Partial | Complete (NVL, NULLIF) |

---

## ✅ Benefits Summary

### **For Business Users**
- 📊 **Richer insights** - More dimensions to analyze
- 💰 **Financial tracking** - Revenue visibility
- 📈 **Quality metrics** - Success rate monitoring
- 🎯 **Better decisions** - Data-driven prioritization

### **For Technical Teams**
- 🔍 **Root cause analysis** - Identify failure patterns
- ⚡ **Performance tuning** - Optimize based on volume
- 🛡️ **Quality gates** - Monitor SLA compliance
- 📉 **Trend detection** - Early warning systems

### **For Management**
- 💡 **Strategic insights** - Revenue + quality overview
- 🎯 **KPI tracking** - Success rate as SLA metric
- 📊 **Reporting** - Comprehensive dashboard data
- 🚀 **Growth planning** - Capacity based on trends

---

## 🚀 Next Steps (Optional Enhancements)

1. **Add More Dimensions**
   - Transaction type breakdown
   - Payment method categories
   - Geographic/market segmentation

2. **Advanced Analytics**
   - Moving averages (7-day, 30-day)
   - Year-over-year comparisons
   - Forecasting models

3. **Real-time Alerts**
   - Success rate drops below threshold
   - Unusual volume spikes/drops
   - Submitter-specific alerts

4. **Data Export**
   - Enhanced CSV with all new fields
   - PDF reports with charts
   - Scheduled email reports

---

**End of Query Enhancement Documentation**
