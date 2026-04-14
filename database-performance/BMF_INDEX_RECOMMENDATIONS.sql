-- =====================================================
-- BMF TABLE - DBA INDEX RECOMMENDATIONS
-- For optimal query performance on 30K+ rows
-- =====================================================
-- Database: DC-PROD-CUST
-- Table: CBS_OWNER.BMF
-- Current Rows: ~30,220
-- Query Pattern: Date range + Source filter + Group by

-- =====================================================
-- CRITICAL INDEX #1: Date + Source (Composite)
-- =====================================================
-- Purpose: Supports WHERE clause filtering and GROUP BY
-- Impact: HIGH - Primary query filter
-- Estimated improvement: 70-80% faster

CREATE INDEX BMF_DATE_SOURCE_IDX 
ON CBS_OWNER.BMF (TRANS_DATE, TRANS_SOURCE)
TABLESPACE USERS
PCTFREE 10
COMPUTE STATISTICS;

-- Verify index created
SELECT INDEX_NAME, STATUS, NUM_ROWS 
FROM USER_INDEXES 
WHERE INDEX_NAME = 'BMF_DATE_SOURCE_IDX';

-- =====================================================
-- OPTIONAL INDEX #2: Date Only (if needed)
-- =====================================================
-- Purpose: Fast date range scans
-- Impact: MEDIUM - Helps if date-only queries are common
-- Only create if memory allows and queries are still slow

-- CREATE INDEX BMF_DATE_IDX 
-- ON CBS_OWNER.BMF (TRANS_DATE)
-- TABLESPACE USERS;

-- =====================================================
-- GATHER TABLE STATISTICS (REQUIRED!)
-- =====================================================
-- Run this AFTER creating indexes

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'BMF',
    cascade => TRUE,          -- Include indexes
    estimate_percent => 100,  -- Full scan for accuracy
    method_opt => 'FOR ALL COLUMNS SIZE AUTO',
    degree => 4               -- Parallel degree
  );
END;
/

-- Verify stats updated
SELECT TABLE_NAME, NUM_ROWS, LAST_ANALYZED 
FROM USER_TABLES 
WHERE TABLE_NAME = 'BMF';

-- =====================================================
-- VERIFY INDEX USAGE
-- =====================================================
-- Run the actual query and check execution plan

EXPLAIN PLAN FOR
SELECT 
  NVL(TRANS_SOURCE, 'Unknown') as TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT,
  NVL(SUM(NVL(TRANS_AMOUNT, 0)), 0) as TOTAL_AMOUNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 7
  AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)
  AND TRANS_SOURCE IS NOT NULL
  AND UPPER(TRANS_SOURCE) NOT LIKE '%BIP%'
GROUP BY TRANS_SOURCE, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, COUNT(*) DESC;

-- View the execution plan
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY());

-- Look for:
-- ✅ INDEX RANGE SCAN on BMF_DATE_SOURCE_IDX
-- ❌ TABLE ACCESS FULL (means index not used)

-- =====================================================
-- ALTERNATIVE: Function-Based Index (if TRUNC is slow)
-- =====================================================
-- If you see "TABLE ACCESS FULL" even with index,
-- it's because TRUNC(TRANS_DATE) prevents index usage

-- DROP INDEX BMF_DATE_SOURCE_IDX;

CREATE INDEX BMF_DATE_TRUNC_SOURCE_IDX 
ON CBS_OWNER.BMF (TRUNC(TRANS_DATE), TRANS_SOURCE)
TABLESPACE USERS
COMPUTE STATISTICS;

-- =====================================================
-- PERFORMANCE BASELINE TEST
-- =====================================================
-- Run this to measure current performance

SET TIMING ON
SET AUTOTRACE ON

SELECT 
  NVL(TRANS_SOURCE, 'Unknown') as TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 7
  AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)
  AND TRANS_SOURCE IS NOT NULL
  AND UPPER(TRANS_SOURCE) NOT LIKE '%BIP%'
GROUP BY TRANS_SOURCE, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, COUNT(*) DESC
FETCH FIRST 100 ROWS ONLY;

SET TIMING OFF
SET AUTOTRACE OFF

-- Target: < 2 seconds
-- With 30K rows and proper index: should be < 1 second

-- =====================================================
-- MONITORING QUERY PERFORMANCE
-- =====================================================
-- Check if index is being used in real queries

SELECT 
  sql_text,
  executions,
  elapsed_time / 1000000 as elapsed_seconds,
  buffer_gets,
  disk_reads
FROM v$sql
WHERE UPPER(sql_text) LIKE '%BMF%'
  AND UPPER(sql_text) LIKE '%TRANS_SOURCE%'
  AND sql_text NOT LIKE '%v$sql%'
ORDER BY elapsed_time DESC
FETCH FIRST 10 ROWS ONLY;

-- =====================================================
-- CLEANUP (if needed)
-- =====================================================
-- Only if you need to remove indexes

-- DROP INDEX CBS_OWNER.BMF_DATE_SOURCE_IDX;
-- DROP INDEX CBS_OWNER.BMF_DATE_TRUNC_SOURCE_IDX;

-- =====================================================
-- SUMMARY
-- =====================================================
-- For 30K rows:
-- 
-- WITHOUT INDEX:
-- - Full table scan ~500-1500ms
-- - GROUP BY in memory
-- - No partition pruning
--
-- WITH INDEX:
-- - Index range scan ~100-300ms
-- - Fast date filter
-- - Efficient sort/group
--
-- Expected improvement: 3-5x faster
-- Query time: < 2 seconds (currently should be fine)
-- =====================================================
