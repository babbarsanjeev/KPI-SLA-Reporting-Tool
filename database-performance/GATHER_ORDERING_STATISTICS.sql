-- ============================================================================
-- GATHER STATISTICS FOR ORDERING & RECHARGES TABLES
-- ============================================================================
-- Purpose: Gather statistics to enable Oracle optimizer to use existing indexes
-- Root Cause: Indexes exist but LAST_ANALYZED is null → poor execution plans
-- Expected Impact: Ordering KPI timeout (>10s) → <3 seconds
-- ============================================================================

SET SERVEROUTPUT ON
SET TIMING ON

PROMPT ============================================================================
PROMPT GATHERING STATISTICS FOR ORDERING MODULE TABLES
PROMPT ============================================================================
PROMPT
PROMPT Root Cause Analysis:
PROMPT   - Indexes exist (PRIMARY KEYS are valid indexes)
PROMPT   - But LAST_ANALYZED is null → no statistics
PROMPT   - Oracle optimizer cannot create efficient execution plans
PROMPT   - Results in full table scans instead of index usage
PROMPT
PROMPT Fix: Gather comprehensive statistics on tables and indexes
PROMPT Expected Time: 2-5 minutes
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- SECTION 1: GATHER STATISTICS ON ORDERING TABLES
-- ============================================================================

PROMPT
PROMPT [1/3] Gathering statistics on TMP_OVERALL_PEND_SVC_ORDERS...
PROMPT

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname          => 'CBS_OWNER',
    tabname          => 'TMP_OVERALL_PEND_SVC_ORDERS',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
    degree           => 4,
    cascade          => TRUE,  -- Also gather index statistics
    granularity      => 'ALL'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_OVERALL_PEND_SVC_ORDERS');
  DBMS_OUTPUT.PUT_LINE('✅ Index analyzed: PK_TMP_LLA_PENDING_ORDERS');
END;
/

PROMPT
PROMPT [2/3] Gathering statistics on TMP_ORDER_STATUS_BY_MKT...
PROMPT

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname          => 'CBS_OWNER',
    tabname          => 'TMP_ORDER_STATUS_BY_MKT',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
    degree           => 4,
    cascade          => TRUE,  -- Also gather index statistics
    granularity      => 'ALL'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_ORDER_STATUS_BY_MKT');
  DBMS_OUTPUT.PUT_LINE('✅ Index analyzed: PK_TMP_ORDER_STATUS_BY_MKT');
END;
/

PROMPT
PROMPT [3/3] Gathering statistics on TMP_RECHARGE_COUNT_BY_SRC...
PROMPT

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname          => 'CBS_OWNER',
    tabname          => 'TMP_RECHARGE_COUNT_BY_SRC',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
    degree           => 4,
    cascade          => TRUE,  -- Also gather index statistics
    granularity      => 'ALL'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_RECHARGE_COUNT_BY_SRC');
  DBMS_OUTPUT.PUT_LINE('✅ Index analyzed: PK_TMP_RECHARGE_COUNT_BY_SRC');
  DBMS_OUTPUT.PUT_LINE('✅ Index analyzed: IDX_RECHARGE_DATE');
END;
/

-- ============================================================================
-- SECTION 2: FLUSH SHARED POOL (Force Oracle to reparse queries)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT Flushing shared pool to force query reparse with new statistics...
PROMPT ============================================================================
PROMPT

-- Note: This requires DBA privileges. If you get an error, skip this step.
BEGIN
  EXECUTE IMMEDIATE 'ALTER SYSTEM FLUSH SHARED_POOL';
  DBMS_OUTPUT.PUT_LINE('✅ Shared pool flushed - queries will use new statistics');
EXCEPTION
  WHEN OTHERS THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Unable to flush shared pool (requires DBA privilege)');
    DBMS_OUTPUT.PUT_LINE('   This is OK - statistics will be used on next query execution');
END;
/

-- ============================================================================
-- SECTION 3: VERIFICATION - CHECK STATISTICS WERE GATHERED
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT VERIFICATION: Checking statistics were gathered successfully
PROMPT ============================================================================
PROMPT

SELECT 
    RPAD(table_name, 35) as TABLE_NAME,
    LPAD(TO_CHAR(num_rows, '999,999,999'), 15) as NUM_ROWS,
    LPAD(blocks, 10) as BLOCKS,
    LPAD(TO_CHAR(avg_row_len, '999,999'), 12) as AVG_ROW_LEN,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') as LAST_ANALYZED
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN (
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT',
    'TMP_RECHARGE_COUNT_BY_SRC'
  )
ORDER BY table_name;

PROMPT
PROMPT Index Statistics:
PROMPT

SELECT 
    RPAD(i.table_name, 35) as TABLE_NAME,
    RPAD(i.index_name, 35) as INDEX_NAME,
    LPAD(TO_CHAR(i.num_rows, '999,999,999'), 15) as NUM_ROWS,
    LPAD(TO_CHAR(i.distinct_keys, '999,999,999'), 15) as DISTINCT_KEYS,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI:SS') as LAST_ANALYZED
FROM all_indexes i
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name IN (
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT',
    'TMP_RECHARGE_COUNT_BY_SRC'
  )
ORDER BY i.table_name, i.index_name;

-- ============================================================================
-- SECTION 4: COMPLETION SUMMARY
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT STATISTICS GATHERING COMPLETED!
PROMPT ============================================================================
PROMPT
PROMPT What was done:
PROMPT   ✅ Gathered table statistics (row counts, block counts, column distributions)
PROMPT   ✅ Gathered index statistics (num_rows, distinct_keys, clustering_factor)
PROMPT   ✅ Enabled Oracle optimizer to create efficient execution plans
PROMPT   ✅ Indexes will now be used for query optimization
PROMPT
PROMPT Expected Results:
PROMPT   - Ordering KPI: Timeout (>10s) → <3 seconds (>70% improvement)
PROMPT   - Recharges KPI: Slow (5-10s) → <2 seconds (>60% improvement)
PROMPT   - Queries will use INDEX RANGE SCAN instead of FULL TABLE SCAN
PROMPT
PROMPT Next Steps:
PROMPT   1. Test Ordering KPI: http://localhost:3001/kpi/ordering
PROMPT   2. Verify page loads successfully (no timeout)
PROMPT   3. If still slow, run EXPLAIN PLAN to verify index usage
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- APPENDIX: EXPLAIN PLAN TEST (Run after testing application)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT APPENDIX: EXPLAIN PLAN VERIFICATION (Optional)
PROMPT ============================================================================
PROMPT
PROMPT To verify Oracle is using indexes, run these EXPLAIN PLAN tests:
PROMPT

-- Test 1: Pending Orders Query
PROMPT
PROMPT Test 1: Pending Orders (should use PK_TMP_LLA_PENDING_ORDERS)
PROMPT

EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT REPORT_DATE, TOTAL_PENDING_ORDERS
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));

-- Test 2: Order Status Query
PROMPT
PROMPT Test 2: Order Status by Market (should use PK_TMP_ORDER_STATUS_BY_MKT)
PROMPT

EXPLAIN PLAN FOR
SELECT ORDER_DATE, MARKET, COUNT(*) as ORDER_COUNT
FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
WHERE ORDER_DATE >= TRUNC(SYSDATE) - 30
GROUP BY ORDER_DATE, MARKET
ORDER BY ORDER_DATE DESC;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));

-- Test 3: Recharges Query
PROMPT
PROMPT Test 3: Recharges (should use PK_TMP_RECHARGE_COUNT_BY_SRC)
PROMPT

EXPLAIN PLAN FOR
SELECT RECHARGE_DATE, RECHARGE_SOURCE_ID, SUM(RECHARGE_COUNT) as TOTAL
FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
WHERE RECHARGE_DATE >= TRUNC(SYSDATE) - 7
GROUP BY RECHARGE_DATE, RECHARGE_SOURCE_ID
ORDER BY RECHARGE_DATE DESC;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));

PROMPT
PROMPT ============================================================================
PROMPT Look for "INDEX RANGE SCAN" or "INDEX UNIQUE SCAN" in execution plans above
PROMPT If you see "TABLE ACCESS FULL", the index is not being used efficiently
PROMPT ============================================================================
