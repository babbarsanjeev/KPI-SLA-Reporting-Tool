# Order-Preview KPI - Performance Issue & Resolution

**Created by:** Digital COE Gen AI Team - Amdocs  
**Date:** February 16, 2026  
**Priority:** 🔴 **CRITICAL**

---

## 🚨 Current Problem

### Symptoms
- **Order-Preview KPI page fails to load** (shows "Internal Server Error")
- Query **times out after 60+ seconds** even for just 1 day of data
- Mobile-Prepaid tab cannot display data
- Users cannot access this critical KPI

### Root Cause
The `CBS_OWNER.ORD_SERVICE_ORDER` table is **missing critical indexes**, causing:
- **Full table scans** on a very large table
- Slow filtering on `SERVICE_ORDER_TYPE_ID`, `CREATE_DT`, `PRIMARY_OFFER_ID`
- Query timeout even with proper GROUP BY optimization

### Technical Details
```sql
-- Current query (already optimized with GROUP BY)
SELECT 
  ORDER_STATUS_ID,
  COUNT(*) as ORDER_COUNT
FROM CBS_OWNER.ORD_SERVICE_ORDER
WHERE SERVICE_ORDER_TYPE_ID = 10                    -- No index!
  AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - 1)       -- No index!
  AND IS_SERVICE_LEVEL = 1
  AND WP_PROCESS_ID IN ('MobileFX2TP', 'UTS_MobConnect')
  AND PRIMARY_OFFER_ID IN (83 offer IDs...)        -- No index!
GROUP BY ORDER_STATUS_ID
ORDER BY ORDER_STATUS_ID;

-- Result: 61+ seconds (TIMEOUT!)
```

---

## ✅ Solution: Database Index Creation

### What Needs to be Done
The **DBA must create 3 critical indexes** on the `ORD_SERVICE_ORDER` table.

### Expected Impact
- **Query time:** 60+ seconds → **under 10 seconds** ⚡
- **Success rate:** 0% → **100%** ✅
- **User experience:** Broken → **Fast & Reliable** 🎯

---

## 📋 DBA Action Items

### Step 1: Execute Performance Script
Run this file: **`ORDER_PREVIEW_PERFORMANCE.sql`**

```bash
sqlplus CBS_OWNER@DC-PROD-CUST
@ORDER_PREVIEW_PERFORMANCE.sql
```

### Step 2: Critical Indexes to Create

#### Index 1: Composite Index (MOST IMPORTANT!)
```sql
CREATE INDEX CBS_OWNER.IDX_OSO_MOBILE_PREPAID
ON CBS_OWNER.ORD_SERVICE_ORDER (
  SERVICE_ORDER_TYPE_ID,  -- Primary filter
  CREATE_DT,              -- Date range filter
  IS_SERVICE_LEVEL,       -- Boolean filter
  WP_PROCESS_ID           -- Process type filter
);
```

#### Index 2: Function-Based Index on Date
```sql
CREATE INDEX CBS_OWNER.IDX_OSO_CREATE_DT_TRUNC
ON CBS_OWNER.ORD_SERVICE_ORDER (TRUNC(CREATE_DT));
```

#### Index 3: Primary Offer ID Index
```sql
CREATE INDEX CBS_OWNER.IDX_OSO_PRIMARY_OFFER_ID
ON CBS_OWNER.ORD_SERVICE_ORDER (PRIMARY_OFFER_ID);
```

### Step 3: Gather Statistics
```sql
BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'ORD_SERVICE_ORDER',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    cascade => TRUE
  );
END;
/
```

### Step 4: Verify Performance
Run the test query from Section 5 of `ORDER_PREVIEW_PERFORMANCE.sql` and confirm query time is under 10 seconds.

---

## 🔧 Temporary Workaround (Until Indexes Created)

### Application Side
- ✅ Increased query timeout to **120 seconds** (2 minutes)
- ✅ Query already optimized with GROUP BY
- ✅ UI simplified to reduce data processing

### User Side
- Start with **Today** or **Yesterday** view only
- Avoid longer periods (1 week, 1 month) until indexes are in place
- Use **Retry** button if query times out

---

## 📊 Query Analysis

### Current Query Characteristics
| Aspect | Status | Notes |
|--------|--------|-------|
| **GROUP BY** | ✅ Already optimized | Groups by ORDER_STATUS_ID |
| **Result Set** | ✅ Small (5-10 rows) | Only status counts |
| **Filtering** | ❌ Very slow | No indexes on filter columns |
| **Table Size** | ❌ Very large | Millions of rows |
| **Indexes** | ❌ Missing | Causes full table scan |

### Why It's Already Optimized
The query **IS already using GROUP BY** to reduce results:
- Returns only 5-10 rows (one per order status)
- Aggregates counts at database level
- Minimal data transfer

**The problem is the FILTERING, not the aggregation!**

---

## 🎯 Expected Timeline

| Step | Duration | Status |
|------|----------|--------|
| DBA receives script | - | ⏳ Pending |
| Index creation | 15-20 minutes | ⏳ Pending |
| Statistics gathering | 5 minutes | ⏳ Pending |
| Performance verification | 5 minutes | ⏳ Pending |
| **Total** | **~30 minutes** | ⏳ Pending |

---

## 📞 Escalation

### If DBA Cannot Execute Immediately
1. **Alternative:** Use materialized view (see Section 7 in performance script)
2. **Temporary:** Limit to "Today" only, disable other periods
3. **Last Resort:** Create separate scheduled batch job for data aggregation

### Contact
- **Script Location:** `database-performance/ORDER_PREVIEW_PERFORMANCE.sql`
- **Support Team:** Digital COE Gen AI Team
- **Priority:** CRITICAL - Blocking production KPI

---

## 📝 Notes

### Why This Happened
- Table was created without considering query patterns
- No performance testing before production deployment
- Index design overlooked during schema creation

### Prevention for Future
- Always create indexes on columns used in WHERE clauses
- Run EXPLAIN PLAN before deploying queries
- Gather statistics after data loads
- Performance test with production-like data volumes

---

## ✅ Verification Checklist

After DBA completes the work:

- [ ] All 3 indexes created successfully
- [ ] Table statistics gathered
- [ ] Index statistics gathered
- [ ] Test query runs in under 10 seconds
- [ ] Order-Preview page loads successfully
- [ ] Mobile-Prepaid tab shows data
- [ ] Time period selector works (Today, Yesterday, 3 Days)
- [ ] No timeout errors

---

**Last Updated:** February 16, 2026  
**Status:** 🔴 Awaiting DBA Action  
**Priority:** CRITICAL
