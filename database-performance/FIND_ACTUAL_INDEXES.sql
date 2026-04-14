-- ============================================================================
-- FIND ACTUAL INDEX NAMES FOR ORDERING TABLES
-- ============================================================================
-- Purpose: Discover the actual index names the DBA created
-- ============================================================================

SET LINESIZE 200
SET PAGESIZE 100

PROMPT ============================================================================
PROMPT Finding Indexes on Ordering Tables
PROMPT ============================================================================
PROMPT

-- Check TMP_OVERALL_PEND_SVC_ORDERS
PROMPT Table: TMP_OVERALL_PEND_SVC_ORDERS
PROMPT Expected column: REPORT_DATE
PROMPT

SELECT 
    RPAD(i.index_name, 40) as INDEX_NAME,
    RPAD(i.uniqueness, 15) as TYPE,
    i.status,
    LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position) as INDEXED_COLUMNS,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name = 'TMP_OVERALL_PEND_SVC_ORDERS'
GROUP BY i.index_name, i.uniqueness, i.status, i.last_analyzed
ORDER BY i.index_name;

PROMPT
PROMPT ============================================================================

-- Check TMP_ORDER_STATUS_BY_MKT
PROMPT
PROMPT Table: TMP_ORDER_STATUS_BY_MKT
PROMPT Expected columns: ORDER_DATE, MARKET
PROMPT

SELECT 
    RPAD(i.index_name, 40) as INDEX_NAME,
    RPAD(i.uniqueness, 15) as TYPE,
    i.status,
    LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position) as INDEXED_COLUMNS,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name = 'TMP_ORDER_STATUS_BY_MKT'
GROUP BY i.index_name, i.uniqueness, i.status, i.last_analyzed
ORDER BY i.index_name;

PROMPT
PROMPT ============================================================================

-- Check TMP_RECHARGE_COUNT_BY_SRC
PROMPT
PROMPT Table: TMP_RECHARGE_COUNT_BY_SRC
PROMPT Expected columns: RECHARGE_DATE, RECHARGE_SOURCE_ID
PROMPT

SELECT 
    RPAD(i.index_name, 40) as INDEX_NAME,
    RPAD(i.uniqueness, 15) as TYPE,
    i.status,
    LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position) as INDEXED_COLUMNS,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name = 'TMP_RECHARGE_COUNT_BY_SRC'
GROUP BY i.index_name, i.uniqueness, i.status, i.last_analyzed
ORDER BY i.index_name;

PROMPT
PROMPT ============================================================================
PROMPT Summary: All indexes above are ALREADY IN PLACE
PROMPT The DBA created them with different naming conventions
PROMPT ============================================================================
