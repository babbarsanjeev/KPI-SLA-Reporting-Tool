-- ============================================================================
-- QUICK STATS GATHERING FOR ORDERING KPI TABLES
-- ============================================================================
-- Purpose: Refresh optimizer statistics for 3 ordering tables
-- Execution Time: ~2-3 minutes
-- Run As: CBS_OWNER
-- Database: DC-PROD-CUST
-- ============================================================================

SET SERVEROUTPUT ON SIZE UNLIMITED
SET TIMING ON
SET ECHO ON

PROMPT ============================================================================
PROMPT GATHERING STATISTICS - ORDERING KPI TABLES
PROMPT ============================================================================
PROMPT Table 1: TMP_OVERALL_PEND_SVC_ORDERS (Pending Orders by Responsibility)
PROMPT Table 2: TMP_ORDER_STATUS_BY_MKT (Order Status by Market DC/ANU)
PROMPT Table 3: DASH_ORDER_FALLOUT (Monthly Order Fallout Distribution)
PROMPT ============================================================================

-- Table 1: Pending Orders
PROMPT
PROMPT [1/3] TMP_OVERALL_PEND_SVC_ORDERS...
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS', CASCADE => TRUE, ESTIMATE_PERCENT => DBMS_STATS.AUTO_SAMPLE_SIZE);
PROMPT ✅ Done

-- Table 2: Order Status by Market
PROMPT
PROMPT [2/3] TMP_ORDER_STATUS_BY_MKT...
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT', CASCADE => TRUE, ESTIMATE_PERCENT => DBMS_STATS.AUTO_SAMPLE_SIZE);
PROMPT ✅ Done

-- Table 3: Order Fallout
PROMPT
PROMPT [3/3] DASH_ORDER_FALLOUT...
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'DASH_ORDER_FALLOUT', CASCADE => TRUE, ESTIMATE_PERCENT => DBMS_STATS.AUTO_SAMPLE_SIZE);
PROMPT ✅ Done

PROMPT
PROMPT ============================================================================
PROMPT ✅ ALL STATISTICS GATHERED SUCCESSFULLY
PROMPT ============================================================================

-- Verify results
PROMPT
PROMPT Verification: Check when statistics were last analyzed
PROMPT

SELECT 
  table_name,
  num_rows,
  TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') as last_analyzed,
  ROUND((SYSDATE - last_analyzed) * 24, 2) as hours_ago
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN (
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT',
    'DASH_ORDER_FALLOUT'
  )
ORDER BY table_name;

PROMPT
PROMPT Expected: last_analyzed should show today's date and hours_ago should be < 1
PROMPT ============================================================================
