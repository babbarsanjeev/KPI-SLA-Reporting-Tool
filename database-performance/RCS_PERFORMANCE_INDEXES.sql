-- ============================================================================
-- RCS KPI PERFORMANCE OPTIMIZATION - INDEX CREATION SCRIPT
-- ============================================================================
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Table: MON_RCS_KPI_DASH
-- 
-- Purpose: Improve query performance for RCS KPI dashboard
-- Expected Performance Improvement: 70-90% reduction in query execution time
--   • First load: 34.5s → 3-5s (85% improvement)
--   • Cached load: 6.5s → 1-2s (70% improvement)
--
-- Created By: Digital COE Gen AI Team - Amdocs
-- Date: 2026-02-16
-- ============================================================================

-- ============================================================================
-- PRE-IMPLEMENTATION CHECKS
-- ============================================================================

-- Check current table size and statistics
SELECT 
    COUNT(*) as TOTAL_ROWS,
    COUNT(DISTINCT ACCOUNT_KPI_ID) as DISTINCT_KPI_IDS,
    COUNT(DISTINCT TO_CHAR(START_DATE, 'YYYY-MM')) as DISTINCT_MONTHS,
    MIN(REPORT_RUN_DATE) as EARLIEST_REPORT,
    MAX(REPORT_RUN_DATE) as LATEST_REPORT,
    ROUND(SUM(BYTES)/1024/1024, 2) as TABLE_SIZE_MB
FROM CBS_OWNER.MON_RCS_KPI_DASH, DBA_SEGMENTS
WHERE SEGMENT_NAME = 'MON_RCS_KPI_DASH'
  AND OWNER = 'CBS_OWNER';

-- Check existing indexes
SELECT 
    INDEX_NAME,
    INDEX_TYPE,
    UNIQUENESS,
    STATUS,
    NUM_ROWS,
    DISTINCT_KEYS,
    LAST_ANALYZED
FROM DBA_INDEXES
WHERE TABLE_NAME = 'MON_RCS_KPI_DASH'
  AND OWNER = 'CBS_OWNER';

-- ============================================================================
-- INDEX 1: Primary Query Performance (REPORT_RUN_DATE)
-- ============================================================================
-- Usage: Used in ALL queries for filtering and sorting
-- Cardinality: HIGH (timestamp column, very selective)
-- Impact: PRIMARY - Most critical index for performance
-- Query Pattern: WHERE REPORT_RUN_DATE IS NOT NULL ORDER BY REPORT_RUN_DATE DESC
-- ============================================================================

CREATE INDEX CBS_OWNER.IDX_RCS_REPORT_DATE 
ON CBS_OWNER.MON_RCS_KPI_DASH (REPORT_RUN_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Rebuild with logging after creation
ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_DATE LOGGING;
ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_DATE NOPARALLEL;

-- Gather statistics
EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_REPORT_DATE');

-- ============================================================================
-- INDEX 2: Date Range Filtering (START_DATE)
-- ============================================================================
-- Usage: Monthly trend queries, date range filtering
-- Cardinality: MEDIUM (date column, moderately selective)
-- Impact: SECONDARY - Important for trend analysis
-- Query Pattern: WHERE START_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -12)
-- ============================================================================

CREATE INDEX CBS_OWNER.IDX_RCS_START_DATE 
ON CBS_OWNER.MON_RCS_KPI_DASH (START_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

ALTER INDEX CBS_OWNER.IDX_RCS_START_DATE LOGGING;
ALTER INDEX CBS_OWNER.IDX_RCS_START_DATE NOPARALLEL;

EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_START_DATE');

-- ============================================================================
-- INDEX 3: KPI ID Grouping (ACCOUNT_KPI_ID)
-- ============================================================================
-- Usage: Grouping by KPI type, filtering specific KPI IDs
-- Cardinality: LOW (typically 3-5 distinct values: 1437, 1438, 1439)
-- Impact: TERTIARY - Useful for specific KPI queries
-- Query Pattern: WHERE ACCOUNT_KPI_ID = 1437 or GROUP BY ACCOUNT_KPI_ID
-- ============================================================================

CREATE INDEX CBS_OWNER.IDX_RCS_KPI_ID 
ON CBS_OWNER.MON_RCS_KPI_DASH (ACCOUNT_KPI_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 512K NEXT 512K PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

ALTER INDEX CBS_OWNER.IDX_RCS_KPI_ID LOGGING;
ALTER INDEX CBS_OWNER.IDX_RCS_KPI_ID NOPARALLEL;

EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_KPI_ID');

-- ============================================================================
-- INDEX 4: Composite Index for Optimal Query Performance (REPORT_RUN_DATE, ACCOUNT_KPI_ID)
-- ============================================================================
-- Usage: Combined filter/sort operations
-- Cardinality: VERY HIGH (composite key)
-- Impact: OPTIMAL - Best performance for combined queries
-- Query Pattern: WHERE REPORT_RUN_DATE IS NOT NULL AND ACCOUNT_KPI_ID = ? ORDER BY REPORT_RUN_DATE DESC
-- Note: This is a COMPOSITE index covering multiple query patterns
-- ============================================================================

CREATE INDEX CBS_OWNER.IDX_RCS_REPORT_KPI 
ON CBS_OWNER.MON_RCS_KPI_DASH (REPORT_RUN_DATE, ACCOUNT_KPI_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_KPI LOGGING;
ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_KPI NOPARALLEL;

EXEC DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_REPORT_KPI');

-- ============================================================================
-- POST-IMPLEMENTATION VERIFICATION
-- ============================================================================

-- Verify all indexes are VALID
SELECT 
    INDEX_NAME,
    STATUS,
    NUM_ROWS,
    DISTINCT_KEYS,
    CLUSTERING_FACTOR,
    LAST_ANALYZED,
    CASE 
        WHEN STATUS = 'VALID' THEN '✅ OK'
        ELSE '❌ REBUILD REQUIRED'
    END as HEALTH_STATUS
FROM DBA_INDEXES
WHERE TABLE_NAME = 'MON_RCS_KPI_DASH'
  AND OWNER = 'CBS_OWNER'
  AND INDEX_NAME LIKE 'IDX_RCS%'
ORDER BY INDEX_NAME;

-- Check index sizes
SELECT 
    SEGMENT_NAME,
    ROUND(BYTES/1024/1024, 2) as SIZE_MB,
    TABLESPACE_NAME
FROM DBA_SEGMENTS
WHERE SEGMENT_NAME LIKE 'IDX_RCS%'
  AND OWNER = 'CBS_OWNER'
ORDER BY SEGMENT_NAME;

-- ============================================================================
-- EXPLAIN PLAN TESTS - Verify indexes are being used
-- ============================================================================

-- Test 1: Latest records query (getRCSKPIData)
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    ACCOUNT_KPI_ID,
    RESULT_TYPE,
    NVL(VALUES_1, 0) AS VALUES_1,
    TO_CHAR(START_DATE, 'YYYY-MM-DD') as START_DATE,
    TO_CHAR(END_DATE, 'YYYY-MM-DD') as END_DATE,
    TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') as REPORT_RUN_DATE
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
  ORDER BY REPORT_RUN_DATE DESC
) WHERE ROWNUM <= 50;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));
-- Expected: INDEX RANGE SCAN on IDX_RCS_REPORT_DATE

-- Test 2: Monthly trend query (getRCSKPIMonthlyTrend)
EXPLAIN PLAN FOR
SELECT 
  TO_CHAR(START_DATE, 'YYYY-MM') as MONTH,
  NVL(ROUND(AVG(VALUES_1), 2), 0) as AVG_VALUE,
  COUNT(*) as RECORD_COUNT
FROM CBS_OWNER.MON_RCS_KPI_DASH
WHERE REPORT_RUN_DATE IS NOT NULL
  AND START_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -12)
GROUP BY TO_CHAR(START_DATE, 'YYYY-MM');

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));
-- Expected: INDEX RANGE SCAN on IDX_RCS_START_DATE

-- Test 3: Specific KPI ID query (getRCSKPIByKPIId)
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT VALUES_1, REPORT_RUN_DATE
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
    AND ACCOUNT_KPI_ID = 1437
  ORDER BY REPORT_RUN_DATE DESC
) WHERE ROWNUM <= 50;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST'));
-- Expected: INDEX RANGE SCAN on IDX_RCS_REPORT_KPI (composite)

-- ============================================================================
-- TABLE STATISTICS UPDATE (CRITICAL!)
-- ============================================================================
-- After creating indexes, MUST gather table statistics for optimal performance

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname          => 'CBS_OWNER',
    tabname          => 'MON_RCS_KPI_DASH',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
    cascade          => TRUE,
    degree           => 4
  );
END;
/

-- ============================================================================
-- MAINTENANCE SCHEDULE
-- ============================================================================
-- Recommended: Rebuild indexes monthly or when table grows by 20%
-- Automated job can be created with DBMS_SCHEDULER

BEGIN
  DBMS_SCHEDULER.CREATE_JOB (
    job_name        => 'RCS_INDEX_MAINTENANCE',
    job_type        => 'PLSQL_BLOCK',
    job_action      => '
      BEGIN
        DBMS_STATS.GATHER_TABLE_STATS(''CBS_OWNER'', ''MON_RCS_KPI_DASH'', CASCADE => TRUE);
      END;',
    start_date      => SYSTIMESTAMP,
    repeat_interval => 'FREQ=MONTHLY; BYMONTHDAY=1; BYHOUR=2',
    enabled         => TRUE,
    comments        => 'Monthly statistics gathering for RCS KPI table'
  );
END;
/

-- ============================================================================
-- ROLLBACK SCRIPT (Use only if indexes cause issues)
-- ============================================================================
/*
DROP INDEX CBS_OWNER.IDX_RCS_REPORT_DATE;
DROP INDEX CBS_OWNER.IDX_RCS_START_DATE;
DROP INDEX CBS_OWNER.IDX_RCS_KPI_ID;
DROP INDEX CBS_OWNER.IDX_RCS_REPORT_KPI;

-- Re-gather table stats after dropping indexes
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'MON_RCS_KPI_DASH');
*/

-- ============================================================================
-- ESTIMATED SPACE REQUIREMENTS
-- ============================================================================
-- IDX_RCS_REPORT_DATE:  ~5-10 MB (depending on row count)
-- IDX_RCS_START_DATE:   ~5-10 MB
-- IDX_RCS_KPI_ID:       ~1-2 MB (low cardinality)
-- IDX_RCS_REPORT_KPI:   ~8-15 MB (composite)
-- TOTAL:                ~19-37 MB (negligible for most systems)
-- ============================================================================

-- ============================================================================
-- END OF SCRIPT
-- ============================================================================
-- Implementation Checklist:
-- [ ] Reviewed current table statistics
-- [ ] Verified tablespace has sufficient space (~50MB recommended)
-- [ ] Created indexes during low-usage window
-- [ ] Verified all indexes are VALID
-- [ ] Ran EXPLAIN PLAN tests to confirm index usage
-- [ ] Gathered table statistics
-- [ ] Tested application performance
-- [ ] Documented baseline vs. improved timings
-- [ ] Set up monthly maintenance job
-- ============================================================================
