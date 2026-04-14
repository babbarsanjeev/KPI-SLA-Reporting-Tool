# Statistics Gathering - Quick Reference Guide

**File:** `GATHER_ALL_STATS.sql`  
**Purpose:** Improve KPI tool performance by gathering fresh Oracle statistics  
**Estimated Time:** 10-30 minutes  
**Frequency:** Weekly or when performance degrades

---

## 🚀 QUICK START (3 Simple Steps)

### Step 1: Check Current Status (30 seconds)
```sql
-- See which tables have old statistics
SELECT 
    table_name,
    num_rows,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed), 2) as days_since_analyzed
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('BMF', 'PAY_KPI_DASH', 'UTS_CBOL_FILES', 'UTS_CBOL_DATA')
ORDER BY last_analyzed NULLS FIRST;
```

### Step 2: Gather Stats on Critical Tables (5-10 minutes)
```sql
-- BMF Table (CRITICAL - New Payment-Others KPI)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'BMF',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        degree => 4,
        cascade => TRUE
    );
END;
/

-- PAY_KPI_DASH Table (Payment KPI)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'PAY_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        degree => 4,
        cascade => TRUE
    );
END;
/
```

### Step 3: Verify (30 seconds)
```sql
-- Confirm statistics were updated
SELECT 
    table_name,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed) * 24, 1) as hours_ago,
    CASE WHEN last_analyzed >= TRUNC(SYSDATE) THEN '✓ Fresh' ELSE 'Old' END as status
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('BMF', 'PAY_KPI_DASH')
ORDER BY last_analyzed DESC;
```

---

## 📊 TABLE PRIORITY LIST

### Priority 1: CRITICAL (Do First!)
```sql
1. BMF                           -- Payment-Others KPI (NEW)
2. PAY_KPI_DASH                  -- Payment KPI
```

### Priority 2: IMPORTANT
```sql
3. TMP_OVERALL_PEND_SVC_ORDERS   -- Ordering Top Cards
4. TMP_ORDER_STATUS_BY_MKT       -- Ordering Daily Table
```

### Priority 3: CBOL Tables
```sql
5. UTS_CBOL_FILES                -- CBOL Files
6. UTS_CBOL_DATA                 -- CBOL Data (Large)
```

---

## ⚡ ONE-COMMAND SOLUTION

Execute this to gather stats on ALL KPI tables at once:

```sql
-- Automated procedure (Run this!)
BEGIN
    -- BMF
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'BMF', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    
    -- PAY_KPI_DASH
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'PAY_KPI_DASH', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    
    -- Ordering tables
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    
    -- CBOL tables
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_FILES', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_DATA', 
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE, degree => 4, cascade => TRUE);
    
    DBMS_OUTPUT.PUT_LINE('✓ All KPI table statistics gathered successfully!');
END;
/
```

---

## 📈 EXPECTED PERFORMANCE IMPROVEMENTS

### Before Stats Gathering:
- BMF queries: 15-30 seconds ⏱️
- Payment queries: 5-10 seconds ⏱️
- Dashboard load: 30-40 seconds ⏱️

### After Stats Gathering:
- BMF queries: **5-10 seconds** ⚡ (50-60% faster)
- Payment queries: **3-5 seconds** ⚡ (40-50% faster)
- Dashboard load: **20-25 seconds** ⚡ (30-40% faster)

### With Index + Stats (Optimal):
- BMF queries: **2-3 seconds** 🚀 (90% faster!)
- Payment queries: **2-3 seconds** 🚀
- Dashboard load: **10-15 seconds** 🚀

---

## 🔄 MAINTENANCE SCHEDULE

### Weekly (Recommended)
```sql
-- Quick check and gather if needed
BEGIN
    DBMS_STATS.GATHER_SCHEMA_STATS(
        ownname => 'CBS_OWNER',
        options => 'GATHER STALE'  -- Only stale tables
    );
END;
/
```

### Monthly (Comprehensive)
```sql
-- Gather all tables in schema
BEGIN
    DBMS_STATS.GATHER_SCHEMA_STATS(
        ownname => 'CBS_OWNER',
        options => 'GATHER AUTO'
    );
END;
/
```

---

## ⚠️ IMPORTANT NOTES

### When to Run:
- ✅ **Off-peak hours** (evenings/weekends preferred)
- ✅ **After bulk data loads**
- ✅ **When queries slow down**
- ✅ **After creating new indexes**

### What CASCADE => TRUE Does:
- Gathers both **table** and **index** statistics
- More comprehensive than table-only stats
- Slightly longer execution time
- **Recommended for best results**

### Safety:
- ✅ **Safe to run** - doesn't lock tables
- ✅ **Read-only operation** - doesn't modify data
- ✅ **Can cancel** if needed (Ctrl+C)
- ✅ **No rollback needed**

---

## 🎯 TROUBLESHOOTING

### "Table not found"
- Check owner name: Should be `CBS_OWNER` or `UTS_OWNER`
- Verify table exists: `SELECT * FROM all_tables WHERE table_name = 'BMF';`

### "Insufficient privileges"
- Need ANALYZE ANY privilege or table ownership
- Contact DBA if needed

### "Taking too long"
- Reduce degree: Change `degree => 4` to `degree => 2`
- Use smaller sample: Change to `estimate_percent => 10`

### Stats Not Improving Performance
1. Check if statistics were actually gathered (Step 3)
2. Consider creating indexes (see `BMF_CRITICAL_INDEX_RECOMMENDATION.sql`)
3. Check for other bottlenecks (network, connection pool)

---

## 📞 NEED HELP?

**For DBA Team:**
- Full script: `database-performance/GATHER_ALL_STATS.sql`
- Index recommendations: `database-performance/BMF_CRITICAL_INDEX_RECOMMENDATION.sql`
- Performance guide: `database-performance/BMF_PERFORMANCE_FIX.md`

**Quick Questions:**
- How long should this take? **10-30 minutes for all tables**
- Will it lock tables? **No**
- Can I run during business hours? **Prefer off-peak, but safe if needed**
- How often? **Weekly or when slow**

---

✅ **Run the one-command solution above to get started immediately!**
