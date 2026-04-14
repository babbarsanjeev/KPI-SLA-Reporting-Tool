-- ============================================================================
-- GATHER OPTIMIZER STATISTICS FOR PAYMENT & ORDER FALLOUT KPIS
-- ============================================================================
-- Purpose: Resolve "Query cancelled - exceeded 10000ms" errors for:
--   - Payment KPI (PAY_KPI_DASH table)
--   - Order Fallout KPI (DASH_ORDER_FALLOUT table)
--
-- Root Cause: Missing or stale optimizer statistics prevent Oracle from
--             using existing indexes efficiently
--
-- Impact: These tables have indexes on date columns but optimizer doesn't
--         know about them, causing full table scans instead of index scans
--
-- Expected Result: Query times should drop from 10s+ timeout to 1-3 seconds
--
-- Creator: Digital COE Gen AI Team - Amdocs
-- Database: DC-PROD-CUST
-- Date: February 16, 2026
-- ============================================================================

SET SERVEROUTPUT ON SIZE 1000000;
SET TIMING ON;

-- ============================================================================
-- SECTION 1: PRE-GATHERING DIAGNOSTICS
-- ============================================================================

PROMPT ==========================================
PROMPT BEFORE: Current Statistics Status
PROMPT ==========================================

-- Check current statistics for both tables
SELECT 
    table_name,
    num_rows,
    blocks,
    avg_row_len,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 30 THEN '⚠️  STALE (>30 days)'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️  OLD (>7 days)'
        ELSE '✅ RECENT'
    END AS statistics_status
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('PAY_KPI_DASH', 'DASH_ORDER_FALLOUT')
ORDER BY table_name;

-- Check existing indexes
PROMPT 
PROMPT Existing Indexes:
PROMPT ==========================================
SELECT 
    table_name,
    index_name,
    uniqueness,
    status,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        ELSE '✅ HAS STATISTICS'
    END AS index_stats_status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('PAY_KPI_DASH', 'DASH_ORDER_FALLOUT')
ORDER BY table_name, index_name;

-- Show indexed columns
SELECT 
    ic.table_name,
    ic.index_name,
    ic.column_name,
    ic.column_position
FROM all_ind_columns ic
WHERE ic.index_owner = 'CBS_OWNER'
  AND ic.table_name IN ('PAY_KPI_DASH', 'DASH_ORDER_FALLOUT')
ORDER BY ic.table_name, ic.index_name, ic.column_position;

-- ============================================================================
-- SECTION 2: GATHER COMPREHENSIVE STATISTICS
-- ============================================================================

PROMPT 
PROMPT ==========================================
PROMPT GATHERING STATISTICS...
PROMPT ==========================================

BEGIN
    -- Payment KPI Dashboard
    DBMS_OUTPUT.PUT_LINE('🔄 Gathering statistics for PAY_KPI_DASH...');
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname          => 'CBS_OWNER',
        tabname          => 'PAY_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
        cascade          => TRUE,  -- Includes all indexes
        degree           => 4      -- Parallel execution
    );
    DBMS_OUTPUT.PUT_LINE('  ✅ PAY_KPI_DASH statistics gathered successfully');
    
    -- Order Fallout Dashboard
    DBMS_OUTPUT.PUT_LINE('🔄 Gathering statistics for DASH_ORDER_FALLOUT...');
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname          => 'CBS_OWNER',
        tabname          => 'DASH_ORDER_FALLOUT',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
        cascade          => TRUE,
        degree           => 4
    );
    DBMS_OUTPUT.PUT_LINE('  ✅ DASH_ORDER_FALLOUT statistics gathered successfully');
    
    DBMS_OUTPUT.PUT_LINE(' ');
    DBMS_OUTPUT.PUT_LINE('✅ STATISTICS GATHERING COMPLETE!');
    COMMIT;
END;
/

-- ============================================================================
-- SECTION 3: POST-GATHERING VERIFICATION
-- ============================================================================

PROMPT 
PROMPT ==========================================
PROMPT AFTER: Updated Statistics Status
PROMPT ==========================================

-- Verify statistics were gathered
SELECT 
    table_name,
    num_rows,
    blocks,
    avg_row_len,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed >= SYSDATE - INTERVAL '5' MINUTE THEN '✅ JUST NOW'
        WHEN last_analyzed >= SYSDATE - 1 THEN '✅ TODAY'
        ELSE '⚠️  NOT UPDATED'
    END AS update_status
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('PAY_KPI_DASH', 'DASH_ORDER_FALLOUT')
ORDER BY table_name;

-- Verify index statistics
SELECT 
    table_name,
    index_name,
    blevel AS tree_depth,
    leaf_blocks,
    distinct_keys,
    num_rows,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed >= SYSDATE - INTERVAL '5' MINUTE THEN '✅ UPDATED'
        ELSE '⚠️  STALE'
    END AS status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND table_name IN ('PAY_KPI_DASH', 'DASH_ORDER_FALLOUT')
ORDER BY table_name, index_name;

-- ============================================================================
-- SECTION 4: FLUSH SHARED POOL (Clear cached execution plans)
-- ============================================================================

PROMPT 
PROMPT Flushing shared pool to clear old execution plans...
ALTER SYSTEM FLUSH SHARED_POOL;

PROMPT 
PROMPT ==========================================
PROMPT ✅ STATISTICS GATHERING COMPLETE!
PROMPT ==========================================
PROMPT 
PROMPT Expected Performance Improvements:
PROMPT   - Payment KPI: 10s timeout → 1-3 seconds ⚡
PROMPT   - Order Fallout KPI: 10s timeout → 1-3 seconds ⚡
PROMPT 
PROMPT Next Steps:
PROMPT   1. Test Payment KPI page - should load in ~2s
PROMPT   2. Test Dashboard Order Fallout card - should load in ~2s
PROMPT   3. Monitor backend logs for query execution times
PROMPT 
PROMPT If queries still timeout, check for:
PROMPT   - Network latency issues
PROMPT   - Lock contention (run: SELECT * FROM v$lock)
PROMPT   - Invalid indexes (run: SELECT * FROM all_indexes WHERE status != 'VALID')
PROMPT ==========================================
