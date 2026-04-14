-- ============================================================================
-- QUICK INDEX VERIFICATION - Run this first!
-- Copy results and send to me for analysis
-- ============================================================================

SET LINESIZE 200
SET PAGESIZE 1000
COL index_name FORMAT A30
COL table_name FORMAT A30
COL column_name FORMAT A40
COL status FORMAT A10
COL last_analyzed FORMAT A20

PROMPT ============================================================================
PROMPT QUICK CHECK: Do the 3 critical ORDERING indexes exist?
PROMPT ============================================================================

SELECT 
    'IDX_PEND_ORD_DATE' AS expected_index,
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_OVERALL_PEND_SVC_ORDERS'
        AND index_name = 'IDX_PEND_ORD_DATE'
    ) THEN 'EXISTS' ELSE 'MISSING' END AS status
FROM dual
UNION ALL
SELECT 
    'IDX_ORD_STATUS_DATE_MKT',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_ORDER_STATUS_BY_MKT'
        AND index_name = 'IDX_ORD_STATUS_DATE_MKT'
    ) THEN 'EXISTS' ELSE 'MISSING' END
FROM dual
UNION ALL
SELECT 
    'IDX_FALLOUT_START_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'DASH_ORDER_FALLOUT'
        AND index_name = 'IDX_FALLOUT_START_DATE'
    ) THEN 'EXISTS' ELSE 'MISSING' END
FROM dual;

PROMPT
PROMPT ============================================================================
PROMPT ALL INDEXES ON ORDERING TABLES (any name)
PROMPT ============================================================================

SELECT 
    i.table_name,
    i.index_name,
    i.status,
    i.index_type,
    LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position) AS columns,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner 
    AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
    AND i.table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    )
GROUP BY i.table_name, i.index_name, i.status, i.index_type, i.last_analyzed
ORDER BY i.table_name, i.index_name;

PROMPT
PROMPT ============================================================================
PROMPT TABLE STATISTICS (CRITICAL FOR QUERY OPTIMIZER)
PROMPT ============================================================================

SELECT 
    table_name,
    num_rows,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN 'NEVER'
        WHEN last_analyzed < SYSDATE - 7 THEN 'STALE'
        ELSE 'OK'
    END AS stats_status
FROM all_tables
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT'
    )
ORDER BY table_name;

PROMPT
PROMPT ============================================================================
PROMPT TEST: Will the query use the index?
PROMPT ============================================================================

EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    REPORT_DATE,
    TOTAL_PENDING_ORDERS
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;

PROMPT
PROMPT EXPLAIN PLAN OUTPUT:
PROMPT Look for "INDEX RANGE SCAN" - if you see "TABLE ACCESS FULL", index is NOT being used!
PROMPT

SELECT LPAD(' ', 2*level) || operation || ' ' || options || ' ' || object_name AS execution_plan
FROM plan_table
CONNECT BY PRIOR id = parent_id
START WITH id = 0;

DELETE FROM plan_table;

PROMPT
PROMPT ============================================================================
PROMPT END OF QUICK CHECK
PROMPT ============================================================================
PROMPT
PROMPT Please copy ALL output above and send to me for analysis!
PROMPT
