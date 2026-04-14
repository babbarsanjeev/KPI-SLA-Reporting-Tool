# 🔍 INDEX VERIFICATION CHECKLIST

**Purpose:** Diagnose why queries are still timing out after DBA created indexes  
**Date:** February 17, 2026  
**Issue:** Ordering KPI page showing "Query cancelled - exceeded 10000ms limit"

---

## 📋 DIAGNOSTIC CHECKLIST

### Phase 1: Verify Index Existence ✅

Run this query on **DC-PROD-CUST**:

```sql
-- Quick check: Do the 3 Ordering indexes exist?
SELECT 
    index_name, 
    table_name, 
    status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    )
ORDER BY table_name, index_name;
```

**Expected Results:**
- ✅ `IDX_PEND_ORD_DATE` on `TMP_OVERALL_PEND_SVC_ORDERS`
- ✅ `IDX_ORD_STATUS_DATE_MKT` on `TMP_ORDER_STATUS_BY_MKT`
- ✅ `IDX_FALLOUT_START_DATE` on `DASH_ORDER_FALLOUT`

**If indexes DON'T exist:**
- ❌ **ISSUE:** Indexes were not created
- 🔧 **FIX:** Execute index creation script

**If indexes DO exist but have different names:**
- ⚠️ **ISSUE:** DBA used different naming
- ✅ **OK:** This is fine, as long as columns are correct

---

### Phase 2: Verify Index Columns ✅

Run this query:

```sql
-- Check which columns are indexed
SELECT 
    i.index_name,
    i.table_name,
    ic.column_position,
    ic.column_name
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner 
    AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
    AND i.table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    )
ORDER BY i.table_name, i.index_name, ic.column_position;
```

**Expected Results:**

| Table | Index | Columns |
|:------|:------|:--------|
| `TMP_OVERALL_PEND_SVC_ORDERS` | Any name | `REPORT_DATE` |
| `TMP_ORDER_STATUS_BY_MKT` | Any name | `ORDER_DATE, MARKET` (composite) |
| `DASH_ORDER_FALLOUT` | Any name | `START_DATE` |

**If columns are WRONG:**
- ❌ **ISSUE:** Wrong columns indexed
- 🔧 **FIX:** Drop and recreate with correct columns

---

### Phase 3: Check Index Status ✅

Run this query:

```sql
-- Check if indexes are VALID/USABLE
SELECT 
    index_name,
    table_name,
    status,
    CASE 
        WHEN status = 'VALID' THEN '✓ OK'
        WHEN status = 'UNUSABLE' THEN '✗ REBUILD NEEDED'
        ELSE '⚠️ ' || status
    END AS health
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    )
ORDER BY table_name, index_name;
```

**Expected:** All indexes should show `VALID`

**If any index is UNUSABLE:**
- ❌ **ISSUE:** Index is unusable (corrupted or needs rebuild)
- 🔧 **FIX:** Rebuild index:
  ```sql
  ALTER INDEX CBS_OWNER.index_name REBUILD ONLINE;
  ```

---

### Phase 4: Check Table Statistics ⚠️ **MOST COMMON ISSUE**

Run this query:

```sql
-- Check if table statistics are current
SELECT 
    table_name,
    num_rows,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️ STALE (>7 days old)'
        ELSE '✓ RECENT'
    END AS stats_status
FROM all_tables
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    );
```

**Expected:** All tables should show `✓ RECENT` (analyzed within last 7 days)

**If statistics are NULL or STALE:**
- ❌ **ISSUE:** Oracle optimizer doesn't know to use the index!
- 🔧 **FIX:** Gather statistics (CRITICAL!):
  ```sql
  EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS');
  EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT');
  EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'DASH_ORDER_FALLOUT');
  ```

**⚠️ THIS IS THE MOST COMMON REASON WHY INDEXES DON'T WORK!**

---

### Phase 5: Check Index Statistics ⚠️

Run this query:

```sql
-- Check if index statistics are current
SELECT 
    index_name,
    table_name,
    num_rows,
    distinct_keys,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️ STALE'
        ELSE '✓ RECENT'
    END AS stats_status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    );
```

**Expected:** All indexes should have statistics (not NULL)

**If index statistics are missing:**
- 🔧 **FIX:** Gather index statistics:
  ```sql
  EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PEND_ORD_DATE');
  EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_ORD_STATUS_DATE_MKT');
  EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_FALLOUT_START_DATE');
  ```

---

### Phase 6: Test Execution Plan 🔍 **THE DEFINITIVE TEST**

Run this query:

```sql
-- Test if Oracle will actually USE the index
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    REPORT_DATE,
    TOTAL_PENDING_ORDERS
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;

-- Display the plan
SELECT LPAD(' ', 2*level) || operation || ' ' || options || ' ' || object_name AS plan
FROM plan_table
CONNECT BY PRIOR id = parent_id
START WITH id = 0;
```

**What to look for:**

✅ **GOOD - Index is being used:**
```
COUNT STOPKEY
  VIEW
    INDEX RANGE SCAN DESCENDING IDX_PEND_ORD_DATE
```

❌ **BAD - Index is NOT being used:**
```
COUNT STOPKEY
  VIEW
    SORT ORDER BY
      TABLE ACCESS FULL TMP_OVERALL_PEND_SVC_ORDERS
```

**If you see TABLE ACCESS FULL:**
- ❌ **ISSUE:** Oracle optimizer is not using the index
- **Possible causes:**
  1. Statistics not gathered (most common)
  2. Wrong columns indexed
  3. Too many rows selected (optimizer thinks full scan is faster)
  4. Index is invisible or unusable

---

### Phase 7: Check Query Execution Time

After verifying indexes are being used, test actual query:

```sql
-- Set timing on
SET TIMING ON

SELECT * FROM (
  SELECT 
    REPORT_DATE,
    TOTAL_PENDING_ORDERS
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;
```

**Expected Time:** < 1 second

**If still slow (>2 seconds):**
- Check table size: `SELECT COUNT(*) FROM TMP_OVERALL_PEND_SVC_ORDERS;`
- If > 10 million rows, consider partitioning
- Check disk I/O performance
- Check database server resources

---

## 🎯 QUICK DIAGNOSIS FLOWCHART

```
Query timing out?
    ↓
Do indexes exist? → NO → Create indexes → Gather stats
    ↓ YES
Are columns correct? → NO → Recreate indexes
    ↓ YES
Are indexes VALID? → NO → Rebuild indexes
    ↓ YES
Are stats current? → NO → Gather stats (MOST LIKELY ISSUE!)
    ↓ YES
Does EXPLAIN PLAN show INDEX SCAN? → NO → Check why optimizer ignores index
    ↓ YES
Still slow? → Check table size, disk I/O, server resources
```

---

## 📊 MOST LIKELY ISSUES (IN ORDER)

### Issue #1: Statistics Not Gathered (90% of cases)
**Symptom:** Indexes exist, columns correct, but EXPLAIN PLAN shows FULL TABLE SCAN  
**Fix:**
```sql
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS');
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT');
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'DASH_ORDER_FALLOUT');
```

### Issue #2: Indexes Don't Exist (5% of cases)
**Symptom:** Query returns no indexes  
**Fix:** Execute `DBA_EXECUTION_GUIDE.sql`

### Issue #3: Wrong Columns Indexed (3% of cases)
**Symptom:** Index exists but on wrong columns  
**Fix:** Drop and recreate with correct columns

### Issue #4: Index Unusable (1% of cases)
**Symptom:** Index status is UNUSABLE  
**Fix:** `ALTER INDEX idx_name REBUILD ONLINE;`

### Issue #5: Application Connection Issues (1% of cases)
**Symptom:** Indexes work in SQL*Plus but not in app  
**Fix:** Restart app server, clear connection pool

---

## 🚀 IMMEDIATE ACTION PLAN

**Step 1:** Run `QUICK_INDEX_CHECK.sql` on DC-PROD-CUST

**Step 2:** Copy ALL output and send to me

**Step 3:** Based on results, I will tell you exactly what's wrong

**Step 4:** Execute the fix (usually just gathering statistics)

**Step 5:** Test the app - it should load instantly

---

## 📞 WHAT TO SEND ME

Please run this and send me the output:

```sql
-- File: QUICK_INDEX_CHECK.sql (already created)
@database-performance/QUICK_INDEX_CHECK.sql
```

Or manually run these 3 queries and send results:

1. **Check if indexes exist:**
   ```sql
   SELECT index_name, table_name, status
   FROM all_indexes
   WHERE owner = 'CBS_OWNER'
     AND table_name IN ('TMP_OVERALL_PEND_SVC_ORDERS', 
                        'TMP_ORDER_STATUS_BY_MKT', 
                        'DASH_ORDER_FALLOUT')
   ORDER BY table_name;
   ```

2. **Check statistics:**
   ```sql
   SELECT table_name, num_rows, last_analyzed
   FROM all_tables
   WHERE owner = 'CBS_OWNER'
     AND table_name IN ('TMP_OVERALL_PEND_SVC_ORDERS', 
                        'TMP_ORDER_STATUS_BY_MKT', 
                        'DASH_ORDER_FALLOUT');
   ```

3. **Test execution plan:**
   ```sql
   EXPLAIN PLAN FOR
   SELECT * FROM (
     SELECT REPORT_DATE, TOTAL_PENDING_ORDERS
     FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
     ORDER BY REPORT_DATE DESC
   ) WHERE ROWNUM <= 30;
   
   SELECT LPAD(' ', 2*level) || operation || ' ' || options || ' ' || object_name
   FROM plan_table
   CONNECT BY PRIOR id = parent_id
   START WITH id = 0;
   ```

---

## ✅ SUCCESS CRITERIA

After fixes, you should see:

1. ✅ All 3 indexes exist and are VALID
2. ✅ All 3 tables have statistics analyzed in last 7 days
3. ✅ EXPLAIN PLAN shows `INDEX RANGE SCAN` (not `TABLE ACCESS FULL`)
4. ✅ Query completes in < 1 second
5. ✅ Application page loads without timeout

---

**Created By:** Digital COE Gen AI Team - Amdocs  
**Date:** February 17, 2026
