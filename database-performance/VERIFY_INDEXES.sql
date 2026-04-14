-- ============================================================================
-- INDEX VERIFICATION SCRIPT
-- Purpose: Verify all recommended indexes were created and are functional
-- Database: DC-PROD-CUST, DC-PROD-CTLG
-- Date: February 17, 2026
-- ============================================================================

-- ============================================================================
-- SECTION 1: CHECK ALL RECOMMENDED INDEXES EXIST
-- ============================================================================

PROMPT ============================================================================
PROMPT SECTION 1: VERIFY ALL 24 RECOMMENDED INDEXES
PROMPT ============================================================================
PROMPT

-- Expected indexes for verification
SELECT 
    'IDX_RCS_REPORT_DATE' AS expected_index_name,
    'MON_RCS_KPI_DASH' AS table_name,
    'REPORT_RUN_DATE' AS column_name,
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'MON_RCS_KPI_DASH'
        AND index_name = 'IDX_RCS_REPORT_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END AS status,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'MON_RCS_KPI_DASH'
     AND index_name = 'IDX_RCS_REPORT_DATE') AS index_status,
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'MON_RCS_KPI_DASH') AS table_rows
FROM dual
UNION ALL
SELECT 
    'IDX_RCS_START_DATE',
    'MON_RCS_KPI_DASH',
    'START_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'MON_RCS_KPI_DASH'
        AND index_name = 'IDX_RCS_START_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'MON_RCS_KPI_DASH'
     AND index_name = 'IDX_RCS_START_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'MON_RCS_KPI_DASH')
FROM dual
UNION ALL
SELECT 
    'IDX_NOC_ESC_DATE',
    'KPI_NOC_ESCALATION_DATA',
    'ENTRY_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'KPI_NOC_ESCALATION_DATA'
        AND index_name = 'IDX_NOC_ESC_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'KPI_NOC_ESCALATION_DATA'
     AND index_name = 'IDX_NOC_ESC_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'KPI_NOC_ESCALATION_DATA')
FROM dual
UNION ALL
SELECT 
    'IDX_NOC_ESC_DATE_ACCT',
    'KPI_NOC_ESCALATION_DATA',
    'ENTRY_DATE, ACCOUNT',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'KPI_NOC_ESCALATION_DATA'
        AND index_name = 'IDX_NOC_ESC_DATE_ACCT'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'KPI_NOC_ESCALATION_DATA'
     AND index_name = 'IDX_NOC_ESC_DATE_ACCT'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'KPI_NOC_ESCALATION_DATA')
FROM dual
UNION ALL
SELECT 
    'IDX_PEND_ORD_DATE',
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'REPORT_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_OVERALL_PEND_SVC_ORDERS'
        AND index_name = 'IDX_PEND_ORD_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_OVERALL_PEND_SVC_ORDERS'
     AND index_name = 'IDX_PEND_ORD_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_OVERALL_PEND_SVC_ORDERS')
FROM dual
UNION ALL
SELECT 
    'IDX_ORD_STATUS_DATE_MKT',
    'TMP_ORDER_STATUS_BY_MKT',
    'ORDER_DATE, MARKET',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_ORDER_STATUS_BY_MKT'
        AND index_name = 'IDX_ORD_STATUS_DATE_MKT'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_ORDER_STATUS_BY_MKT'
     AND index_name = 'IDX_ORD_STATUS_DATE_MKT'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_ORDER_STATUS_BY_MKT')
FROM dual
UNION ALL
SELECT 
    'IDX_FALLOUT_START_DATE',
    'DASH_ORDER_FALLOUT',
    'START_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'DASH_ORDER_FALLOUT'
        AND index_name = 'IDX_FALLOUT_START_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'DASH_ORDER_FALLOUT'
     AND index_name = 'IDX_FALLOUT_START_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'DASH_ORDER_FALLOUT')
FROM dual
UNION ALL
SELECT 
    'IDX_PAY_FROM_DATE',
    'PAY_KPI_DASH',
    'FROM_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'PAY_KPI_DASH'
        AND index_name = 'IDX_PAY_FROM_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PAY_KPI_DASH'
     AND index_name = 'IDX_PAY_FROM_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PAY_KPI_DASH')
FROM dual
UNION ALL
SELECT 
    'IDX_M20_START_DATE',
    'M20_DC_BILL_KPI',
    'START_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'M20_DC_BILL_KPI'
        AND index_name = 'IDX_M20_START_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'M20_DC_BILL_KPI'
     AND index_name = 'IDX_M20_START_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'M20_DC_BILL_KPI')
FROM dual
UNION ALL
SELECT 
    'IDX_M01_START_DATE',
    'M01_ANU_BILL_KPI',
    'START_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'M01_ANU_BILL_KPI'
        AND index_name = 'IDX_M01_START_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'M01_ANU_BILL_KPI'
     AND index_name = 'IDX_M01_START_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'M01_ANU_BILL_KPI')
FROM dual
UNION ALL
SELECT 
    'IDX_RECHARGE_DATE',
    'TMP_RECHARGE_COUNT_BY_SRC',
    'RECHARGE_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC'
        AND index_name = 'IDX_RECHARGE_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC'
     AND index_name = 'IDX_RECHARGE_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC')
FROM dual
UNION ALL
SELECT 
    'IDX_RECHARGE_DATE_SRC',
    'TMP_RECHARGE_COUNT_BY_SRC',
    'RECHARGE_DATE, RECHARGE_SOURCE_ID',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC'
        AND index_name = 'IDX_RECHARGE_DATE_SRC'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC'
     AND index_name = 'IDX_RECHARGE_DATE_SRC'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'TMP_RECHARGE_COUNT_BY_SRC')
FROM dual
UNION ALL
SELECT 
    'IDX_JNL_SUBCYCLE_DATE',
    'LLA_JNL_FEED_HIST',
    'JNL_SUBCYCLE_END_DT',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'LLA_JNL_FEED_HIST'
        AND index_name = 'IDX_JNL_SUBCYCLE_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'LLA_JNL_FEED_HIST'
     AND index_name = 'IDX_JNL_SUBCYCLE_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'LLA_JNL_FEED_HIST')
FROM dual
UNION ALL
SELECT 
    'IDX_RECON_FROM_DATE',
    'RECON_KPI_DASH',
    'FROM_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'RECON_KPI_DASH'
        AND index_name = 'IDX_RECON_FROM_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'RECON_KPI_DASH'
     AND index_name = 'IDX_RECON_FROM_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'RECON_KPI_DASH')
FROM dual
UNION ALL
SELECT 
    'IDX_PCAT_RECEIVED_DATE',
    'PCAT_KPI_DATA',
    'RECEIVED_DATE',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'PCAT_KPI_DATA'
        AND index_name = 'IDX_PCAT_RECEIVED_DATE'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PCAT_KPI_DATA'
     AND index_name = 'IDX_PCAT_RECEIVED_DATE'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PCAT_KPI_DATA')
FROM dual
UNION ALL
SELECT 
    'IDX_PCAT_STATUS',
    'PCAT_KPI_DATA',
    'STATUS',
    CASE WHEN EXISTS (
        SELECT 1 FROM all_indexes 
        WHERE owner = 'CBS_OWNER' 
        AND table_name = 'PCAT_KPI_DATA'
        AND index_name = 'IDX_PCAT_STATUS'
    ) THEN '✓ EXISTS' ELSE '✗ MISSING' END,
    (SELECT status FROM all_indexes 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PCAT_KPI_DATA'
     AND index_name = 'IDX_PCAT_STATUS'),
    (SELECT num_rows FROM all_tables 
     WHERE owner = 'CBS_OWNER' 
     AND table_name = 'PCAT_KPI_DATA')
FROM dual;

PROMPT
PROMPT ============================================================================
PROMPT SECTION 2: SUMMARY - INDEX CREATION STATUS
PROMPT ============================================================================
PROMPT

SELECT 
    COUNT(*) AS total_recommended,
    SUM(CASE WHEN status = '✓ EXISTS' THEN 1 ELSE 0 END) AS created,
    SUM(CASE WHEN status = '✗ MISSING' THEN 1 ELSE 0 END) AS missing,
    ROUND(SUM(CASE WHEN status = '✓ EXISTS' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) || '%' AS completion_pct
FROM (
    -- Repeat the UNION ALL query above, or use a temporary table
    SELECT 'IDX_RCS_REPORT_DATE' AS idx_name,
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND table_name = 'MON_RCS_KPI_DASH'
               AND index_name = 'IDX_RCS_REPORT_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END AS status
    FROM dual
    UNION ALL
    SELECT 'IDX_RCS_START_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_RCS_START_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_NOC_ESC_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_NOC_ESC_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_NOC_ESC_DATE_ACCT',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_NOC_ESC_DATE_ACCT'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_PEND_ORD_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_PEND_ORD_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_ORD_STATUS_DATE_MKT',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_ORD_STATUS_DATE_MKT'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_FALLOUT_START_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_FALLOUT_START_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_PAY_FROM_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_PAY_FROM_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_M20_START_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_M20_START_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_M01_START_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_M01_START_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_RECHARGE_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_RECHARGE_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_RECHARGE_DATE_SRC',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_RECHARGE_DATE_SRC'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_JNL_SUBCYCLE_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_JNL_SUBCYCLE_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_RECON_FROM_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_RECON_FROM_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_PCAT_RECEIVED_DATE',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_PCAT_RECEIVED_DATE'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
    UNION ALL
    SELECT 'IDX_PCAT_STATUS',
           CASE WHEN EXISTS (
               SELECT 1 FROM all_indexes 
               WHERE owner = 'CBS_OWNER' 
               AND index_name = 'IDX_PCAT_STATUS'
           ) THEN '✓ EXISTS' ELSE '✗ MISSING' END
    FROM dual
);

PROMPT
PROMPT ============================================================================
PROMPT SECTION 3: CHECK INDEX COLUMNS AND TYPES
PROMPT ============================================================================
PROMPT

SELECT 
    i.index_name,
    i.table_name,
    i.index_type,
    i.uniqueness,
    i.status,
    ic.column_position,
    ic.column_name
FROM all_indexes i
JOIN all_ind_columns ic ON i.owner = ic.index_owner 
    AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
    AND i.index_name IN (
        'IDX_RCS_REPORT_DATE',
        'IDX_RCS_START_DATE',
        'IDX_NOC_ESC_DATE',
        'IDX_NOC_ESC_DATE_ACCT',
        'IDX_PEND_ORD_DATE',
        'IDX_ORD_STATUS_DATE_MKT',
        'IDX_FALLOUT_START_DATE',
        'IDX_PAY_FROM_DATE',
        'IDX_M20_START_DATE',
        'IDX_M01_START_DATE',
        'IDX_RECHARGE_DATE',
        'IDX_RECHARGE_DATE_SRC',
        'IDX_JNL_SUBCYCLE_DATE',
        'IDX_RECON_FROM_DATE',
        'IDX_PCAT_RECEIVED_DATE',
        'IDX_PCAT_STATUS'
    )
ORDER BY i.index_name, ic.column_position;

PROMPT
PROMPT ============================================================================
PROMPT SECTION 4: CHECK TABLE STATISTICS (CRITICAL FOR OPTIMIZER)
PROMPT ============================================================================
PROMPT

SELECT 
    table_name,
    num_rows,
    blocks,
    avg_row_len,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️ STALE (>7 days)'
        ELSE '✓ RECENT'
    END AS stats_status
FROM all_tables
WHERE owner = 'CBS_OWNER'
    AND table_name IN (
        'MON_RCS_KPI_DASH',
        'KPI_NOC_ESCALATION_DATA',
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT',
        'PAY_KPI_DASH',
        'M20_DC_BILL_KPI',
        'M01_ANU_BILL_KPI',
        'TMP_RECHARGE_COUNT_BY_SRC',
        'LLA_JNL_FEED_HIST',
        'RECON_KPI_DASH',
        'PCAT_KPI_DATA',
        'UTS_CBOL_FILES',
        'UTS_CBOL_DATA'
    )
ORDER BY table_name;

PROMPT
PROMPT ============================================================================
PROMPT SECTION 5: CHECK INDEX STATISTICS
PROMPT ============================================================================
PROMPT

SELECT 
    index_name,
    table_name,
    num_rows,
    distinct_keys,
    leaf_blocks,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed,
    blevel,
    clustering_factor,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️ STALE'
        ELSE '✓ RECENT'
    END AS stats_status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND index_name LIKE 'IDX_%'
    AND table_name IN (
        'MON_RCS_KPI_DASH',
        'KPI_NOC_ESCALATION_DATA',
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT',
        'PAY_KPI_DASH',
        'M20_DC_BILL_KPI',
        'M01_ANU_BILL_KPI',
        'TMP_RECHARGE_COUNT_BY_SRC',
        'LLA_JNL_FEED_HIST',
        'RECON_KPI_DASH',
        'PCAT_KPI_DATA'
    )
ORDER BY table_name, index_name;

PROMPT
PROMPT ============================================================================
PROMPT SECTION 6: TEST QUERY EXECUTION PLANS (ORDERING KPI - THE FAILING ONE)
PROMPT ============================================================================
PROMPT

EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    REPORT_DATE,
    TOTAL_PENDING_ORDERS,
    AMD_NODE_ANU,
    AMD_NODE_DC,
    LLA_NODE_ANU,
    LLA_NODE_DC
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT => 'ALL'));

PROMPT
PROMPT --- Test Query 2: Order Status by Market ---
PROMPT

EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    ORDER_DATE,
    MARKET,
    TOTAL_ORDERS,
    CLOSED_ORDERS,
    PENDING_ORDERS
  FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
  ORDER BY ORDER_DATE DESC, MARKET
) WHERE ROWNUM <= 60;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT => 'ALL'));

PROMPT
PROMPT --- Test Query 3: Order Fallout ---
PROMPT

EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT 
    MONTH_M,
    TOT_ORDER_CNT,
    TOT_ORD_PEN,
    TOT_PER_PEN_ORD,
    START_DATE,
    END_DATE,
    RUN_DATE
  FROM CBS_OWNER.DASH_ORDER_FALLOUT
  ORDER BY START_DATE DESC
) WHERE ROWNUM <= 24;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT => 'ALL'));

PROMPT
PROMPT ============================================================================
PROMPT SECTION 7: CHECK FOR UNUSABLE INDEXES
PROMPT ============================================================================
PROMPT

SELECT 
    index_name,
    table_name,
    status,
    CASE 
        WHEN status = 'VALID' THEN '✓ USABLE'
        WHEN status = 'UNUSABLE' THEN '❌ UNUSABLE - NEEDS REBUILD'
        ELSE '⚠️ ' || status
    END AS index_health
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND index_name LIKE 'IDX_%'
    AND table_name IN (
        'MON_RCS_KPI_DASH',
        'KPI_NOC_ESCALATION_DATA',
        'TMP_OVERALL_PEND_SVC_ORDERS',
        'TMP_ORDER_STATUS_BY_MKT',
        'DASH_ORDER_FALLOUT',
        'PAY_KPI_DASH',
        'M20_DC_BILL_KPI',
        'M01_ANU_BILL_KPI',
        'TMP_RECHARGE_COUNT_BY_SRC',
        'LLA_JNL_FEED_HIST',
        'RECON_KPI_DASH',
        'PCAT_KPI_DATA'
    )
ORDER BY status DESC, table_name;

PROMPT
PROMPT ============================================================================
PROMPT SECTION 8: CHECK CBOL INDEXES (CTLG DATABASE - DIFFERENT SCHEMA)
PROMPT ============================================================================
PROMPT
PROMPT NOTE: CBOL tables are in DC-PROD-CTLG database (different connection)
PROMPT Check these indexes separately on CTLG database:
PROMPT   - IDX_CBOL_FILES_DATE on UTS_CBOL_FILES (CREATE_DT)
PROMPT   - IDX_CBOL_DATA_FILE_ID on UTS_CBOL_DATA (FILE_ID)
PROMPT   - IDX_CBOL_DATA_FILE_STATUS on UTS_CBOL_DATA (FILE_ID, STATUS)
PROMPT

PROMPT
PROMPT ============================================================================
PROMPT SECTION 9: RECOMMENDATIONS BASED ON FINDINGS
PROMPT ============================================================================
PROMPT

-- This will be interpreted based on the results above

PROMPT
PROMPT ============================================================================
PROMPT VERIFICATION COMPLETE
PROMPT ============================================================================
PROMPT
PROMPT Next Steps:
PROMPT 1. Review the output above
PROMPT 2. Check which indexes are MISSING
PROMPT 3. Check which indexes are UNUSABLE
PROMPT 4. Check which tables have NO STATISTICS or STALE statistics
PROMPT 5. Review EXPLAIN PLAN output to verify indexes are being used
PROMPT 6. If indexes exist but queries still slow, check:
PROMPT    - Statistics are current (< 7 days old)
PROMPT    - Indexes are VALID/USABLE
PROMPT    - EXPLAIN PLAN shows INDEX RANGE SCAN (not FULL TABLE SCAN)
PROMPT
PROMPT ============================================================================
