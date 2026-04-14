-- ============================================================================
-- INDEX VERIFICATION SCRIPT
-- ============================================================================
-- Purpose: Verify which recommended indexes have been created by DBA
-- Database: DC-PROD-CUST, DC-PROD-CTLG
-- Schema: CBS_OWNER
-- 
-- Created By: Digital COE Gen AI Team - Amdocs
-- Date: 2026-02-18
-- Reference: CREATE_ALL_INDEXES.sql, DBA_COMPREHENSIVE_AUDIT_REPORT.md
-- ============================================================================

SET LINESIZE 200
SET PAGESIZE 1000
SET SERVEROUTPUT ON

PROMPT ============================================================================
PROMPT COMPREHENSIVE INDEX VERIFICATION REPORT
PROMPT ============================================================================
PROMPT Database: DC-PROD-CUST
PROMPT Schema: CBS_OWNER
PROMPT ============================================================================

-- ============================================================================
-- SECTION 1: SUMMARY OF RECOMMENDED INDEXES
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT SECTION 1: RECOMMENDED INDEXES SUMMARY
PROMPT ============================================================================
PROMPT
PROMPT Total Recommended Indexes: 24
PROMPT   - Priority 1 (Critical): 11 indexes
PROMPT   - Priority 2 (High): 13 indexes
PROMPT
PROMPT Breakdown by Module:
PROMPT   1. RCS KPI Module         : 4 indexes
PROMPT   2. NOC Escalation Module  : 3 indexes
PROMPT   3. CBOL Payment Module    : 3 indexes (DC-PROD-CTLG)
PROMPT   4. Ordering Module        : 3 indexes
PROMPT   5. Payment Module         : 1 index
PROMPT   6. Billing Module         : 2 indexes
PROMPT   7. Recharges Module       : 2 indexes
PROMPT   8. Journals Module        : 2 indexes
PROMPT   9. RECON Module           : 1 index
PROMPT  10. App Config (PCAT)      : 3 indexes
PROMPT

-- ============================================================================
-- SECTION 2: CHECK EXISTING INDEXES BY TABLE
-- ============================================================================

PROMPT ============================================================================
PROMPT SECTION 2: EXISTING INDEXES ON KPI TABLES
PROMPT ============================================================================
PROMPT

-- Query to find all indexes on KPI tables
SELECT 
    RPAD(i.table_name, 35) as TABLE_NAME,
    RPAD(i.index_name, 35) as INDEX_NAME,
    i.uniqueness as TYPE,
    i.status as STATUS,
    RPAD(LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position), 60) as INDEXED_COLUMNS,
    TO_CHAR(i.last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED
FROM all_indexes i
LEFT JOIN all_ind_columns ic ON i.owner = ic.index_owner 
    AND i.index_name = ic.index_name
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name IN (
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
    'SYSTEM_AVAILABILITY_WEEKLY'
  )
GROUP BY i.table_name, i.index_name, i.uniqueness, i.status, i.last_analyzed
ORDER BY i.table_name, i.index_name;

-- ============================================================================
-- SECTION 3: CHECK SPECIFIC RECOMMENDED INDEXES (Priority 1 - Critical)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT SECTION 3: PRIORITY 1 (CRITICAL) INDEXES - VERIFICATION
PROMPT ============================================================================
PROMPT

-- RCS KPI Module (4 indexes)
PROMPT [PRIORITY 1] RCS KPI Module (4 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RCS_REPORT_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RCS_REPORT_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RCS_START_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RCS_START_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RCS_KPI_ID' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RCS_KPI_ID';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RCS_REPORT_KPI (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RCS_REPORT_KPI';

PROMPT

-- NOC Escalation Module (3 indexes)
PROMPT [PRIORITY 1] NOC Escalation Module (3 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_NOC_ESC_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_NOC_ESC_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_NOC_ESC_ACCOUNT' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_NOC_ESC_ACCOUNT';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_NOC_ESC_DATE_ACCT (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_NOC_ESC_DATE_ACCT';

PROMPT

-- CBOL Payment Module (3 indexes - DC-PROD-CTLG database)
PROMPT [PRIORITY 1] CBOL Payment Module (3 indexes expected on DC-PROD-CTLG)
PROMPT -----------------------------------------------------------------------------
PROMPT NOTE: These indexes should be on DC-PROD-CTLG database, not DC-PROD-CUST
PROMPT       If you see MISSING below, connect to DC-PROD-CTLG and run this check
PROMPT

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING (or on DC-PROD-CTLG)'
        ELSE '✅ EXISTS'
    END || ' - IDX_CBOL_FILES_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_CBOL_FILES_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING (or on DC-PROD-CTLG)'
        ELSE '✅ EXISTS'
    END || ' - IDX_CBOL_DATA_FILE_ID' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_CBOL_DATA_FILE_ID';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING (or on DC-PROD-CTLG)'
        ELSE '✅ EXISTS'
    END || ' - IDX_CBOL_DATA_FILE_STATUS (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_CBOL_DATA_FILE_STATUS';

PROMPT

-- ============================================================================
-- SECTION 4: CHECK SPECIFIC RECOMMENDED INDEXES (Priority 2 - High)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT SECTION 4: PRIORITY 2 (HIGH) INDEXES - VERIFICATION
PROMPT ============================================================================
PROMPT

-- Ordering Module (3 indexes)
PROMPT [PRIORITY 2] Ordering Module (3 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_PEND_ORD_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PEND_ORD_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_ORD_STATUS_DATE_MKT (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_ORD_STATUS_DATE_MKT';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_FALLOUT_START_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_FALLOUT_START_DATE';

PROMPT

-- Payment Module (1 index)
PROMPT [PRIORITY 2] Payment Module (1 index expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_PAY_FROM_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PAY_FROM_DATE';

PROMPT

-- Billing Module (2 indexes)
PROMPT [PRIORITY 2] Billing Module (2 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_M20_START_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_M20_START_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_M01_START_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_M01_START_DATE';

PROMPT

-- Recharges Module (2 indexes)
PROMPT [PRIORITY 2] Recharges Module (2 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RECHARGE_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RECHARGE_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RECHARGE_DATE_SRC (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RECHARGE_DATE_SRC';

PROMPT

-- Journals Module (2 indexes)
PROMPT [PRIORITY 2] Journals Module (2 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_JNL_SUBCYCLE_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_JNL_SUBCYCLE_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_JNL_COMPLETION_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_JNL_COMPLETION_DATE';

PROMPT

-- RECON Module (1 index)
PROMPT [PRIORITY 2] RECON Module (1 index expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_RECON_FROM_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RECON_FROM_DATE';

PROMPT

-- App Config (PCAT) Module (3 indexes)
PROMPT [PRIORITY 2] App Config (PCAT) Module (3 indexes expected)
PROMPT -----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_PCAT_RECEIVED_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PCAT_RECEIVED_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_PCAT_STATUS' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PCAT_STATUS';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_PCAT_REQUEST_TYPE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PCAT_REQUEST_TYPE';

PROMPT

-- ============================================================================
-- SECTION 5: SYSTEM AVAILABILITY INDEXES (Recently Added)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT SECTION 5: SYSTEM AVAILABILITY WEEKLY TABLE INDEXES
PROMPT ============================================================================
PROMPT Expected: 5 indexes from SYSTEM_AVAILABILITY_CREATE_TABLES.sql
PROMPT

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_SYSAVAIL_WEEK_DATE' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_SYSAVAIL_WEEK_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_SYSAVAIL_SITE_WEEK (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_SYSAVAIL_SITE_WEEK';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_SYSAVAIL_COMPONENT_WEEK (Composite)' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_SYSAVAIL_COMPONENT_WEEK';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_SYSAVAIL_MONTH' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_SYSAVAIL_MONTH';

SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ MISSING'
        ELSE '✅ EXISTS'
    END || ' - IDX_SYSAVAIL_SLA' as STATUS,
    MAX(status) as INDEX_STATUS,
    MAX(TO_CHAR(last_analyzed, 'YYYY-MM-DD')) as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_SYSAVAIL_SLA';

PROMPT

-- ============================================================================
-- SECTION 6: OVERALL SUMMARY
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT SECTION 6: OVERALL SUMMARY
PROMPT ============================================================================
PROMPT

-- Count total indexes matching recommended naming pattern
SELECT 
    '✅ TOTAL INDEXES FOUND: ' || COUNT(*) || ' / 29 expected (24 from audit + 5 from System Availability)' as SUMMARY
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name IN (
    -- RCS (4)
    'IDX_RCS_REPORT_DATE', 'IDX_RCS_START_DATE', 'IDX_RCS_KPI_ID', 'IDX_RCS_REPORT_KPI',
    -- NOC (3)
    'IDX_NOC_ESC_DATE', 'IDX_NOC_ESC_ACCOUNT', 'IDX_NOC_ESC_DATE_ACCT',
    -- CBOL (3)
    'IDX_CBOL_FILES_DATE', 'IDX_CBOL_DATA_FILE_ID', 'IDX_CBOL_DATA_FILE_STATUS',
    -- Ordering (3)
    'IDX_PEND_ORD_DATE', 'IDX_ORD_STATUS_DATE_MKT', 'IDX_FALLOUT_START_DATE',
    -- Payment (1)
    'IDX_PAY_FROM_DATE',
    -- Billing (2)
    'IDX_M20_START_DATE', 'IDX_M01_START_DATE',
    -- Recharges (2)
    'IDX_RECHARGE_DATE', 'IDX_RECHARGE_DATE_SRC',
    -- Journals (2)
    'IDX_JNL_SUBCYCLE_DATE', 'IDX_JNL_COMPLETION_DATE',
    -- RECON (1)
    'IDX_RECON_FROM_DATE',
    -- PCAT (3)
    'IDX_PCAT_RECEIVED_DATE', 'IDX_PCAT_STATUS', 'IDX_PCAT_REQUEST_TYPE',
    -- System Availability (5)
    'IDX_SYSAVAIL_WEEK_DATE', 'IDX_SYSAVAIL_SITE_WEEK', 'IDX_SYSAVAIL_COMPONENT_WEEK',
    'IDX_SYSAVAIL_MONTH', 'IDX_SYSAVAIL_SLA'
  );

PROMPT

-- Show breakdown by status
SELECT 
    status,
    COUNT(*) as count,
    ROUND(SUM(num_rows), 0) as total_rows_indexed
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name LIKE 'IDX_%'
GROUP BY status;

PROMPT

-- Show total space used by indexes
SELECT 
    'Total Index Space: ' || ROUND(SUM(bytes)/1024/1024, 2) || ' MB' as INDEX_SPACE_USAGE
FROM dba_segments
WHERE owner = 'CBS_OWNER'
  AND segment_type = 'INDEX'
  AND segment_name LIKE 'IDX_%';

PROMPT
PROMPT ============================================================================
PROMPT VERIFICATION COMPLETE
PROMPT ============================================================================
PROMPT
PROMPT Next Steps:
PROMPT   1. Review the ❌ MISSING indexes above
PROMPT   2. If missing, execute CREATE_ALL_INDEXES.sql to create them
PROMPT   3. If all ✅ EXISTS, verify index usage with EXPLAIN PLAN (Section 8 of CREATE_ALL_INDEXES.sql)
PROMPT   4. Monitor query performance improvement in application
PROMPT
PROMPT For DC-PROD-CTLG indexes (CBOL), re-run this script connected to that database
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- APPENDIX: DETAILED INDEX INFORMATION
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT APPENDIX: DETAILED INDEX INFORMATION (All KPI-related indexes)
PROMPT ============================================================================
PROMPT

SELECT 
    RPAD(table_name, 30) as TABLE_NAME,
    RPAD(index_name, 35) as INDEX_NAME,
    RPAD(index_type, 15) as INDEX_TYPE,
    RPAD(status, 10) as STATUS,
    LPAD(TO_CHAR(num_rows, '999,999,999'), 15) as NUM_ROWS,
    LPAD(TO_CHAR(distinct_keys, '999,999,999'), 15) as DISTINCT_KEYS,
    LPAD(blevel, 6) as DEPTH,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND (table_name LIKE '%KPI%' 
       OR table_name LIKE '%DASH%' 
       OR table_name LIKE 'TMP_%'
       OR table_name = 'SYSTEM_AVAILABILITY_WEEKLY')
ORDER BY table_name, index_name;

PROMPT
PROMPT ============================================================================
PROMPT END OF VERIFICATION REPORT
PROMPT ============================================================================
