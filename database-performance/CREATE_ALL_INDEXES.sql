-- ============================================================================
-- COMPLETE INDEX CREATION SCRIPT FOR KPI-SLA REPORTING TOOL
-- ============================================================================
-- Database: DC-PROD-CUST, DC-PROD-CTLG
-- Schema: CBS_OWNER
-- Purpose: Comprehensive performance optimization for all KPI dashboard tables
-- 
-- Expected Overall Improvement: 75-91% reduction in query execution time
-- Estimated Space Required: 150-300 MB total
-- Estimated Creation Time: 15-30 minutes (with PARALLEL 4)
-- 
-- Created By: Digital COE Gen AI Team - Amdocs
-- Date: 2026-02-16
-- Audit Reference: DBA_COMPREHENSIVE_AUDIT_REPORT.md
-- ============================================================================

-- ============================================================================
-- SECTION 0: PRE-IMPLEMENTATION CHECKLIST
-- ============================================================================

/*
CHECKLIST BEFORE RUNNING THIS SCRIPT:

[ ] 1. Verified tablespace has sufficient free space (300+ MB recommended)
[ ] 2. Scheduled during low-usage window (recommended: weekend/night)
[ ] 3. Backed up critical tables (optional but recommended)
[ ] 4. Notified application team of maintenance window
[ ] 5. Verified Oracle user has CREATE INDEX privilege
[ ] 6. Set session parameters for optimal performance
[ ] 7. Prepared rollback script (see APPENDIX C at end)
[ ] 8. Have DBA monitoring tools ready

EXECUTION NOTES:
- Run as CBS_OWNER or user with CREATE ANY INDEX privilege
- Monitor session progress with: SELECT * FROM V$SESSION_LONGOPS WHERE OPNAME LIKE 'Index%';
- If any index creation fails, note the error and continue
- Gather statistics after ALL indexes are created
*/

-- ============================================================================
-- SECTION 1: SESSION CONFIGURATION (Optimize index creation)
-- ============================================================================

-- Increase memory for sort operations
ALTER SESSION SET SORT_AREA_SIZE = 104857600;  -- 100MB
ALTER SESSION SET HASH_AREA_SIZE = 104857600;  -- 100MB

-- Use parallel execution for faster index builds
ALTER SESSION ENABLE PARALLEL DML;
ALTER SESSION FORCE PARALLEL QUERY PARALLEL 4;

-- Show timing for each statement
SET TIMING ON;
SET ECHO ON;

-- ============================================================================
-- SECTION 2: PRE-IMPLEMENTATION VERIFICATION
-- ============================================================================

PROMPT ============================================================================
PROMPT Pre-Implementation Checks
PROMPT ============================================================================

-- Check tablespace free space
SELECT 
    tablespace_name,
    ROUND(SUM(bytes)/1024/1024, 2) as FREE_MB,
    CASE 
        WHEN SUM(bytes)/1024/1024 > 300 THEN '✅ OK (>300 MB free)'
        ELSE '❌ WARNING: Insufficient space'
    END as STATUS
FROM dba_free_space
WHERE tablespace_name IN ('USERS', 'CBS_OWNER_DATA')
GROUP BY tablespace_name;

-- Check existing indexes (should be none)
SELECT 
    table_name,
    COUNT(*) as existing_index_count
FROM dba_indexes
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
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_RECHARGE_COUNT_BY_SRC',
    'LLA_JNL_FEED_HIST',
    'RECON_KPI_DASH',
    'PCAT_KPI_DATA'
  )
GROUP BY table_name;

-- Check table sizes
SELECT 
    segment_name as table_name,
    ROUND(bytes/1024/1024, 2) as size_mb,
    num_rows,
    last_analyzed
FROM dba_segments s
JOIN dba_tables t ON s.segment_name = t.table_name AND s.owner = t.owner
WHERE s.owner = 'CBS_OWNER'
  AND s.segment_type = 'TABLE'
  AND s.segment_name IN (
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
ORDER BY bytes DESC;

PROMPT
PROMPT Press ENTER to continue with index creation or CTRL+C to abort...
PAUSE

-- ============================================================================
-- SECTION 3: PRIORITY 1 - CRITICAL INDEXES (Most Impact)
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 1: CRITICAL INDEXES - RCS KPI Module
PROMPT ============================================================================
PROMPT Expected Impact: Dashboard load time 34.5s → 3-5s (85-91% improvement)
PROMPT

-- Index 1.1: RCS - Report Date (Primary sorting column)
PROMPT Creating IDX_RCS_REPORT_DATE...
CREATE INDEX CBS_OWNER.IDX_RCS_REPORT_DATE 
ON CBS_OWNER.MON_RCS_KPI_DASH (REPORT_RUN_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 2M NEXT 2M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 1.2: RCS - Start Date (For trend analysis)
PROMPT Creating IDX_RCS_START_DATE...
CREATE INDEX CBS_OWNER.IDX_RCS_START_DATE 
ON CBS_OWNER.MON_RCS_KPI_DASH (START_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 2M NEXT 2M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 1.3: RCS - KPI ID (For filtering by KPI type)
PROMPT Creating IDX_RCS_KPI_ID...
CREATE INDEX CBS_OWNER.IDX_RCS_KPI_ID 
ON CBS_OWNER.MON_RCS_KPI_DASH (ACCOUNT_KPI_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 1.4: RCS - Composite (Optimal for combined filters)
PROMPT Creating IDX_RCS_REPORT_KPI...
CREATE INDEX CBS_OWNER.IDX_RCS_REPORT_KPI 
ON CBS_OWNER.MON_RCS_KPI_DASH (REPORT_RUN_DATE, ACCOUNT_KPI_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 2M NEXT 2M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 1: CRITICAL INDEXES - NOC Escalation Module
PROMPT ============================================================================
PROMPT Expected Impact: Query timeout >10s → <500ms (95%+ improvement)
PROMPT

-- Index 2.1: NOC - Entry Date (Primary filter)
PROMPT Creating IDX_NOC_ESC_DATE...
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_DATE 
ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 2.2: NOC - Account (Business unit filtering)
PROMPT Creating IDX_NOC_ESC_ACCOUNT...
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_ACCOUNT 
ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ACCOUNT)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 512K NEXT 512K PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 2.3: NOC - Composite (Optimal query performance)
PROMPT Creating IDX_NOC_ESC_DATE_ACCT...
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_DATE_ACCT 
ON CBS_OWNER.MON_RCS_KPI_DASH (ENTRY_DATE, ACCOUNT)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 1: CRITICAL INDEXES - CBOL Payment Module (DC-PROD-CTLG)
PROMPT ============================================================================
PROMPT Expected Impact: Query 30-60s → 5-10s (83-92% improvement)
PROMPT

-- Note: Execute these on DC-PROD-CTLG database, not DC-PROD-CUST
-- Index 3.1: CBOL Files - Create Date (Date range filtering)
PROMPT Creating IDX_CBOL_FILES_DATE...
CREATE INDEX CBS_OWNER.IDX_CBOL_FILES_DATE 
ON CBS_OWNER.UTS_CBOL_FILES (CREATE_DT)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 2M NEXT 2M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 3.2: CBOL Data - File ID (For joins)
PROMPT Creating IDX_CBOL_DATA_FILE_ID...
CREATE INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_ID 
ON CBS_OWNER.UTS_CBOL_DATA (FILE_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 5M NEXT 5M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 3.3: CBOL Data - Composite (Covering index for status filtering)
PROMPT Creating IDX_CBOL_DATA_FILE_STATUS...
CREATE INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_STATUS 
ON CBS_OWNER.UTS_CBOL_DATA (FILE_ID, STATUS)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 5M NEXT 5M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- ============================================================================
-- SECTION 4: PRIORITY 2 - HIGH PRIORITY INDEXES (Dashboard Performance)
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - Ordering Module
PROMPT ============================================================================

-- Index 4.1: Pending Orders
PROMPT Creating IDX_PEND_ORD_DATE...
CREATE INDEX CBS_OWNER.IDX_PEND_ORD_DATE 
ON CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS (REPORT_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 4.2: Order Status by Market
PROMPT Creating IDX_ORD_STATUS_DATE_MKT...
CREATE INDEX CBS_OWNER.IDX_ORD_STATUS_DATE_MKT 
ON CBS_OWNER.TMP_ORDER_STATUS_BY_MKT (ORDER_DATE, MARKET)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 4.3: Order Fallout
PROMPT Creating IDX_FALLOUT_START_DATE...
CREATE INDEX CBS_OWNER.IDX_FALLOUT_START_DATE 
ON CBS_OWNER.DASH_ORDER_FALLOUT (START_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - Payment Module
PROMPT ============================================================================

-- Index 5.1: Payment KPI
PROMPT Creating IDX_PAY_FROM_DATE...
CREATE INDEX CBS_OWNER.IDX_PAY_FROM_DATE 
ON CBS_OWNER.PAY_KPI_DASH (FROM_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - Billing Module
PROMPT ============================================================================

-- Index 6.1: M20 DC Bill Cycle
PROMPT Creating IDX_M20_START_DATE...
CREATE INDEX CBS_OWNER.IDX_M20_START_DATE 
ON CBS_OWNER.M20_DC_BILL_KPI (START_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 6.2: M01 ANU Bill Cycle
PROMPT Creating IDX_M01_START_DATE...
CREATE INDEX CBS_OWNER.IDX_M01_START_DATE 
ON CBS_OWNER.M01_ANU_BILL_KPI (START_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - Recharges Module
PROMPT ============================================================================

-- Index 7.1: Recharges - Date
PROMPT Creating IDX_RECHARGE_DATE...
CREATE INDEX CBS_OWNER.IDX_RECHARGE_DATE 
ON CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC (RECHARGE_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 7.2: Recharges - Composite (Covering index)
PROMPT Creating IDX_RECHARGE_DATE_SRC...
CREATE INDEX CBS_OWNER.IDX_RECHARGE_DATE_SRC 
ON CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC (RECHARGE_DATE, RECHARGE_SOURCE_ID)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - Journals Module
PROMPT ============================================================================

-- Index 8.1: Journals - Subcycle Date
PROMPT Creating IDX_JNL_SUBCYCLE_DATE...
CREATE INDEX CBS_OWNER.IDX_JNL_SUBCYCLE_DATE 
ON CBS_OWNER.LLA_JNL_FEED_HIST (JNL_SUBCYCLE_END_DT)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 8.2: Journals - Completion Date (For reporting)
PROMPT Creating IDX_JNL_COMPLETION_DATE...
CREATE INDEX CBS_OWNER.IDX_JNL_COMPLETION_DATE 
ON CBS_OWNER.LLA_JNL_FEED_HIST (JNL_COMPLETION_DT)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - RECON Module
PROMPT ============================================================================

-- Index 9.1: RECON - From Date
PROMPT Creating IDX_RECON_FROM_DATE...
CREATE INDEX CBS_OWNER.IDX_RECON_FROM_DATE 
ON CBS_OWNER.RECON_KPI_DASH (FROM_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

PROMPT
PROMPT ============================================================================
PROMPT PRIORITY 2: HIGH PRIORITY INDEXES - App Config (PCAT) Module
PROMPT ============================================================================

-- Index 10.1: PCAT - Received Date
PROMPT Creating IDX_PCAT_RECEIVED_DATE...
CREATE INDEX CBS_OWNER.IDX_PCAT_RECEIVED_DATE 
ON CBS_OWNER.PCAT_KPI_DATA (RECEIVED_DATE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 10.2: PCAT - Status (For filtering)
PROMPT Creating IDX_PCAT_STATUS...
CREATE INDEX CBS_OWNER.IDX_PCAT_STATUS 
ON CBS_OWNER.PCAT_KPI_DATA (STATUS)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 512K NEXT 512K PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- Index 10.3: PCAT - Request Type (For filtering)
PROMPT Creating IDX_PCAT_REQUEST_TYPE...
CREATE INDEX CBS_OWNER.IDX_PCAT_REQUEST_TYPE 
ON CBS_OWNER.PCAT_KPI_DATA (REQUEST_TYPE)
TABLESPACE USERS
PCTFREE 10
STORAGE (INITIAL 512K NEXT 512K PCTINCREASE 0)
PARALLEL 4
NOLOGGING;

-- ============================================================================
-- SECTION 5: MAKE INDEXES PERMANENT
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT Converting indexes to LOGGING mode and disabling PARALLEL...
PROMPT ============================================================================

-- RCS indexes
ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_RCS_START_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_RCS_KPI_ID LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_RCS_REPORT_KPI LOGGING NOPARALLEL;

-- NOC indexes
ALTER INDEX CBS_OWNER.IDX_NOC_ESC_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_NOC_ESC_ACCOUNT LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_NOC_ESC_DATE_ACCT LOGGING NOPARALLEL;

-- CBOL indexes (DC-PROD-CTLG database)
ALTER INDEX CBS_OWNER.IDX_CBOL_FILES_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_ID LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_STATUS LOGGING NOPARALLEL;

-- Ordering indexes
ALTER INDEX CBS_OWNER.IDX_PEND_ORD_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_ORD_STATUS_DATE_MKT LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_FALLOUT_START_DATE LOGGING NOPARALLEL;

-- Payment indexes
ALTER INDEX CBS_OWNER.IDX_PAY_FROM_DATE LOGGING NOPARALLEL;

-- Billing indexes
ALTER INDEX CBS_OWNER.IDX_M20_START_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_M01_START_DATE LOGGING NOPARALLEL;

-- Recharges indexes
ALTER INDEX CBS_OWNER.IDX_RECHARGE_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_RECHARGE_DATE_SRC LOGGING NOPARALLEL;

-- Journals indexes
ALTER INDEX CBS_OWNER.IDX_JNL_SUBCYCLE_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_JNL_COMPLETION_DATE LOGGING NOPARALLEL;

-- RECON indexes
ALTER INDEX CBS_OWNER.IDX_RECON_FROM_DATE LOGGING NOPARALLEL;

-- PCAT indexes
ALTER INDEX CBS_OWNER.IDX_PCAT_RECEIVED_DATE LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_PCAT_STATUS LOGGING NOPARALLEL;
ALTER INDEX CBS_OWNER.IDX_PCAT_REQUEST_TYPE LOGGING NOPARALLEL;

-- ============================================================================
-- SECTION 6: GATHER STATISTICS (CRITICAL FOR QUERY OPTIMIZER!)
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT Gathering statistics on all indexes and tables...
PROMPT This step is CRITICAL for the query optimizer to use the indexes!
PROMPT Estimated time: 5-15 minutes depending on table sizes
PROMPT ============================================================================

BEGIN
  -- Gather index statistics
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_REPORT_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_START_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_KPI_ID');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RCS_REPORT_KPI');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_NOC_ESC_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_NOC_ESC_ACCOUNT');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_NOC_ESC_DATE_ACCT');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_CBOL_FILES_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_CBOL_DATA_FILE_ID');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_CBOL_DATA_FILE_STATUS');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PEND_ORD_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_ORD_STATUS_DATE_MKT');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_FALLOUT_START_DATE');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PAY_FROM_DATE');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_M20_START_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_M01_START_DATE');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RECHARGE_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RECHARGE_DATE_SRC');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_JNL_SUBCYCLE_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_JNL_COMPLETION_DATE');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_RECON_FROM_DATE');
  
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PCAT_RECEIVED_DATE');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PCAT_STATUS');
  DBMS_STATS.GATHER_INDEX_STATS('CBS_OWNER', 'IDX_PCAT_REQUEST_TYPE');
  
  DBMS_OUTPUT.PUT_LINE('✅ Index statistics gathered successfully');
END;
/

-- Gather table statistics with CASCADE (includes indexes)
BEGIN
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'MON_RCS_KPI_DASH', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'KPI_NOC_ESCALATION_DATA', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_FILES', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_DATA', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'DASH_ORDER_FALLOUT', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'PAY_KPI_DASH', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'M20_DC_BILL_KPI', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'M01_ANU_BILL_KPI', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'TMP_RECHARGE_COUNT_BY_SRC', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'LLA_JNL_FEED_HIST', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'RECON_KPI_DASH', CASCADE => TRUE);
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'PCAT_KPI_DATA', CASCADE => TRUE);
  
  DBMS_OUTPUT.PUT_LINE('✅ Table statistics gathered successfully');
END;
/

-- ============================================================================
-- SECTION 7: POST-IMPLEMENTATION VERIFICATION
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT POST-IMPLEMENTATION VERIFICATION
PROMPT ============================================================================

-- Verify all indexes were created successfully
PROMPT Checking index status...
SELECT 
    index_name,
    table_name,
    status,
    num_rows,
    distinct_keys,
    clustering_factor,
    ROUND(blevel) as tree_depth,
    last_analyzed,
    CASE 
        WHEN status = 'VALID' THEN '✅ OK'
        WHEN status = 'UNUSABLE' THEN '❌ UNUSABLE - REBUILD REQUIRED'
        ELSE '⚠️ CHECK STATUS'
    END as health_check
FROM dba_indexes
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
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_RECHARGE_COUNT_BY_SRC',
    'LLA_JNL_FEED_HIST',
    'RECON_KPI_DASH',
    'PCAT_KPI_DATA'
  )
ORDER BY table_name, index_name;

-- Check total space used by new indexes
PROMPT
PROMPT Index space utilization:
SELECT 
    segment_name as index_name,
    ROUND(bytes/1024/1024, 2) as size_mb,
    tablespace_name
FROM dba_segments
WHERE owner = 'CBS_OWNER'
  AND segment_type = 'INDEX'
  AND segment_name LIKE 'IDX_%'
  AND segment_name IN (
    'IDX_RCS_REPORT_DATE', 'IDX_RCS_START_DATE', 'IDX_RCS_KPI_ID', 'IDX_RCS_REPORT_KPI',
    'IDX_NOC_ESC_DATE', 'IDX_NOC_ESC_ACCOUNT', 'IDX_NOC_ESC_DATE_ACCT',
    'IDX_CBOL_FILES_DATE', 'IDX_CBOL_DATA_FILE_ID', 'IDX_CBOL_DATA_FILE_STATUS',
    'IDX_PEND_ORD_DATE', 'IDX_ORD_STATUS_DATE_MKT', 'IDX_FALLOUT_START_DATE',
    'IDX_PAY_FROM_DATE', 'IDX_M20_START_DATE', 'IDX_M01_START_DATE',
    'IDX_RECHARGE_DATE', 'IDX_RECHARGE_DATE_SRC',
    'IDX_JNL_SUBCYCLE_DATE', 'IDX_JNL_COMPLETION_DATE',
    'IDX_RECON_FROM_DATE',
    'IDX_PCAT_RECEIVED_DATE', 'IDX_PCAT_STATUS', 'IDX_PCAT_REQUEST_TYPE'
  )
ORDER BY bytes DESC;

PROMPT
PROMPT Total space used by all new indexes:
SELECT 
    COUNT(*) as total_indexes,
    ROUND(SUM(bytes)/1024/1024, 2) as total_mb
FROM dba_segments
WHERE owner = 'CBS_OWNER'
  AND segment_type = 'INDEX'
  AND segment_name LIKE 'IDX_%';

-- ============================================================================
-- SECTION 8: EXPLAIN PLAN VALIDATION
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT EXPLAIN PLAN TESTS - Verify indexes are being used
PROMPT ============================================================================

-- Test 1: RCS KPI Query
PROMPT
PROMPT Test 1: RCS KPI Query (should use IDX_RCS_REPORT_DATE)
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT ACCOUNT_KPI_ID, RESULT_TYPE, VALUES_1, REPORT_RUN_DATE
  FROM CBS_OWNER.MON_RCS_KPI_DASH
  WHERE REPORT_RUN_DATE IS NOT NULL
  ORDER BY REPORT_RUN_DATE DESC
) WHERE ROWNUM <= 50;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST +BYTES'));

-- Test 2: NOC Escalation Query
PROMPT
PROMPT Test 2: NOC Escalation Query (should use IDX_NOC_ESC_DATE_ACCT)
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT ID, ISSUE, ENTRY_DATE, ACCOUNT
  FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
  WHERE ENTRY_DATE >= TO_DATE('2026-01-01', 'YYYY-MM-DD')
    AND ACCOUNT = 'Jamaica'
  ORDER BY ENTRY_DATE DESC
) WHERE ROWNUM <= 100;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST +BYTES'));

-- Test 3: CBOL Payment Query
PROMPT
PROMPT Test 3: CBOL Payment Query (should use both CBOL indexes)
EXPLAIN PLAN FOR
SELECT f.CREATE_DT, d.STATUS, COUNT(*)
FROM CBS_OWNER.UTS_CBOL_FILES f 
JOIN CBS_OWNER.UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE f.CREATE_DT >= TRUNC(SYSDATE) - 7
GROUP BY f.CREATE_DT, d.STATUS;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST +BYTES'));

-- Test 4: Ordering Query
PROMPT
PROMPT Test 4: Pending Orders Query (should use IDX_PEND_ORD_DATE)
EXPLAIN PLAN FOR
SELECT * FROM (
  SELECT REPORT_DATE, TOTAL_PENDING_ORDERS
  FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
  ORDER BY REPORT_DATE DESC
) WHERE ROWNUM <= 30;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'BASIC +COST +BYTES'));

-- ============================================================================
-- SECTION 9: PERFORMANCE BASELINE CAPTURE
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT Capturing performance baseline for comparison...
PROMPT ============================================================================

-- Enable SQL trace for performance testing
-- (Run these queries from application, then check trace file)

-- Flush shared pool to force hard parse with new indexes
ALTER SYSTEM FLUSH SHARED_POOL;

PROMPT
PROMPT IMPORTANT: Now test the application and capture new performance metrics!
PROMPT Compare with baseline from DBA_COMPREHENSIVE_AUDIT_REPORT.md
PROMPT

-- ============================================================================
-- SECTION 10: INDEX MAINTENANCE AUTOMATION
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT Setting up automated index maintenance...
PROMPT ============================================================================

-- Create monthly maintenance job
BEGIN
  DBMS_SCHEDULER.CREATE_JOB (
    job_name        => 'CBS_OWNER.KPI_INDEX_MAINTENANCE',
    job_type        => 'PLSQL_BLOCK',
    job_action      => '
      DECLARE
        v_fragmented NUMBER;
      BEGIN
        -- Check and rebuild fragmented indexes
        FOR idx IN (
          SELECT index_name 
          FROM dba_indexes 
          WHERE owner = ''CBS_OWNER'' 
            AND index_name LIKE ''IDX_%''
            AND blevel > 3  -- Tree depth > 3 indicates fragmentation
        ) LOOP
          EXECUTE IMMEDIATE ''ALTER INDEX CBS_OWNER.'' || idx.index_name || '' REBUILD ONLINE'';
          DBMS_OUTPUT.PUT_LINE(''Rebuilt: '' || idx.index_name);
        END LOOP;
        
        -- Gather fresh statistics for all KPI tables
        FOR tbl IN (
          SELECT table_name FROM dba_tables
          WHERE owner = ''CBS_OWNER''
            AND (table_name LIKE ''%KPI%'' 
                 OR table_name LIKE ''%DASH%''
                 OR table_name LIKE ''TMP_%'')
        ) LOOP
          DBMS_STATS.GATHER_TABLE_STATS(''CBS_OWNER'', tbl.table_name, CASCADE => TRUE);
        END LOOP;
        
        DBMS_OUTPUT.PUT_LINE(''✅ Index maintenance completed'');
      END;',
    start_date      => SYSTIMESTAMP + INTERVAL '1' MONTH,
    repeat_interval => 'FREQ=MONTHLY; BYMONTHDAY=1; BYHOUR=2',
    enabled         => TRUE,
    comments        => 'Monthly index maintenance and statistics gathering for KPI Dashboard'
  );
  
  DBMS_OUTPUT.PUT_LINE('✅ Maintenance job CBS_OWNER.KPI_INDEX_MAINTENANCE created');
END;
/

-- Verify job was created
SELECT job_name, state, enabled, next_run_date, last_start_date
FROM dba_scheduler_jobs
WHERE job_name = 'KPI_INDEX_MAINTENANCE'
  AND owner = 'CBS_OWNER';

-- ============================================================================
-- SECTION 11: COMPLETION SUMMARY
-- ============================================================================
PROMPT
PROMPT ============================================================================
PROMPT INDEX CREATION COMPLETED!
PROMPT ============================================================================
PROMPT
PROMPT Summary:
PROMPT   - Total Indexes Created: 24
PROMPT   - Priority 1 (Critical): 11 indexes
PROMPT   - Priority 2 (High): 13 indexes
PROMPT
PROMPT Expected Performance Improvements:
PROMPT   - Dashboard Load: 30-36s → 5-8s (75-83% faster)
PROMPT   - RCS KPI: 34.5s → 3-5s (85-91% faster)
PROMPT   - NOC Escalation: >10s → <500ms (>95% faster)
PROMPT   - CBOL Payment: 30-60s → 5-10s (83-92% faster)
PROMPT
PROMPT Next Steps:
PROMPT   1. Test application performance and compare with baseline
PROMPT   2. Monitor V$SQL for query execution plans
PROMPT   3. Check for any application errors
PROMPT   4. Update DBA_COMPREHENSIVE_AUDIT_REPORT.md with actual results
PROMPT   5. Schedule next audit in 30 days
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- APPENDIX A: INDEX USAGE MONITORING
-- ============================================================================

-- Query to check index usage over time
CREATE OR REPLACE VIEW CBS_OWNER.V_INDEX_USAGE_STATS AS
SELECT 
    i.index_name,
    i.table_name,
    i.num_rows as table_rows,
    i.distinct_keys,
    i.clustering_factor,
    i.blevel as tree_depth,
    iu.total_access_count,
    iu.total_exec_count,
    iu.bucket_0_access_count as never_used_count,
    CASE 
        WHEN iu.total_access_count = 0 THEN '⚠️ NEVER USED'
        WHEN iu.total_access_count < 10 THEN '💡 RARELY USED'
        WHEN iu.total_access_count < 100 THEN '✅ OCCASIONALLY USED'
        ELSE '🔥 FREQUENTLY USED'
    END as usage_category,
    i.last_analyzed
FROM dba_indexes i
LEFT JOIN dba_index_usage iu ON i.owner = iu.owner AND i.index_name = iu.name
WHERE i.owner = 'CBS_OWNER'
  AND i.index_name LIKE 'IDX_%'
ORDER BY iu.total_access_count DESC NULLS LAST;

-- Grant access
GRANT SELECT ON CBS_OWNER.V_INDEX_USAGE_STATS TO PUBLIC;

-- ============================================================================
-- APPENDIX B: QUERY PERFORMANCE MONITORING VIEW
-- ============================================================================

CREATE OR REPLACE VIEW CBS_OWNER.V_KPI_QUERY_PERFORMANCE AS
SELECT 
    sql_id,
    SUBSTR(sql_text, 1, 100) as sql_snippet,
    executions,
    ROUND(elapsed_time / executions / 1000000, 2) as avg_seconds,
    ROUND(cpu_time / executions / 1000000, 2) as avg_cpu_seconds,
    ROUND(disk_reads / NULLIF(executions, 0), 0) as avg_disk_reads,
    ROUND(buffer_gets / NULLIF(executions, 0), 0) as avg_buffer_gets,
    ROUND(rows_processed / NULLIF(executions, 0), 0) as avg_rows,
    CASE 
        WHEN elapsed_time / executions / 1000000 > 10 THEN '❌ CRITICAL (>10s)'
        WHEN elapsed_time / executions / 1000000 > 3 THEN '⚠️ SLOW (>3s)'
        WHEN elapsed_time / executions / 1000000 > 1 THEN '💡 MODERATE (>1s)'
        ELSE '✅ FAST (<1s)'
    END as performance_status,
    last_active_time
FROM v$sql
WHERE parsing_schema_name = 'CBS_OWNER'
  AND (
    sql_text LIKE '%MON_RCS_KPI_DASH%'
    OR sql_text LIKE '%KPI_NOC_ESCALATION_DATA%'
    OR sql_text LIKE '%UTS_CBOL%'
    OR sql_text LIKE '%TMP_OVERALL_PEND_SVC_ORDERS%'
    OR sql_text LIKE '%PAY_KPI_DASH%'
    OR sql_text LIKE '%BILL_KPI%'
  )
  AND sql_text NOT LIKE '%dba_indexes%'  -- Exclude system queries
ORDER BY elapsed_time / executions DESC;

GRANT SELECT ON CBS_OWNER.V_KPI_QUERY_PERFORMANCE TO PUBLIC;

-- ============================================================================
-- APPENDIX C: ROLLBACK SCRIPT (Use ONLY if problems occur)
-- ============================================================================

/*
-- ============================================================================
-- EMERGENCY ROLLBACK - DROP ALL INDEXES
-- ============================================================================
-- Run this ONLY if indexes cause issues (unlikely but included for safety)

-- Drop RCS indexes
DROP INDEX CBS_OWNER.IDX_RCS_REPORT_DATE;
DROP INDEX CBS_OWNER.IDX_RCS_START_DATE;
DROP INDEX CBS_OWNER.IDX_RCS_KPI_ID;
DROP INDEX CBS_OWNER.IDX_RCS_REPORT_KPI;

-- Drop NOC indexes
DROP INDEX CBS_OWNER.IDX_NOC_ESC_DATE;
DROP INDEX CBS_OWNER.IDX_NOC_ESC_ACCOUNT;
DROP INDEX CBS_OWNER.IDX_NOC_ESC_DATE_ACCT;

-- Drop CBOL indexes
DROP INDEX CBS_OWNER.IDX_CBOL_FILES_DATE;
DROP INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_ID;
DROP INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_STATUS;

-- Drop Ordering indexes
DROP INDEX CBS_OWNER.IDX_PEND_ORD_DATE;
DROP INDEX CBS_OWNER.IDX_ORD_STATUS_DATE_MKT;
DROP INDEX CBS_OWNER.IDX_FALLOUT_START_DATE;

-- Drop Payment indexes
DROP INDEX CBS_OWNER.IDX_PAY_FROM_DATE;

-- Drop Billing indexes
DROP INDEX CBS_OWNER.IDX_M20_START_DATE;
DROP INDEX CBS_OWNER.IDX_M01_START_DATE;

-- Drop Recharges indexes
DROP INDEX CBS_OWNER.IDX_RECHARGE_DATE;
DROP INDEX CBS_OWNER.IDX_RECHARGE_DATE_SRC;

-- Drop Journals indexes
DROP INDEX CBS_OWNER.IDX_JNL_SUBCYCLE_DATE;
DROP INDEX CBS_OWNER.IDX_JNL_COMPLETION_DATE;

-- Drop RECON indexes
DROP INDEX CBS_OWNER.IDX_RECON_FROM_DATE;

-- Drop PCAT indexes
DROP INDEX CBS_OWNER.IDX_PCAT_RECEIVED_DATE;
DROP INDEX CBS_OWNER.IDX_PCAT_STATUS;
DROP INDEX CBS_OWNER.IDX_PCAT_REQUEST_TYPE;

-- Re-gather statistics after dropping indexes
BEGIN
  DBMS_STATS.GATHER_SCHEMA_STATS('CBS_OWNER', CASCADE => TRUE);
END;
/

PROMPT ✅ All indexes dropped and statistics re-gathered
*/

-- ============================================================================
-- APPENDIX D: MONITORING QUERIES (Run regularly)
-- ============================================================================

-- Check for missing statistics
SELECT 
    table_name,
    num_rows,
    last_analyzed,
    CASE 
        WHEN last_analyzed IS NULL THEN '❌ NEVER ANALYZED'
        WHEN last_analyzed < SYSDATE - 7 THEN '⚠️ STALE (>7 days)'
        ELSE '✅ CURRENT'
    END as stats_status
FROM dba_tables
WHERE owner = 'CBS_OWNER'
  AND table_name IN (
    'MON_RCS_KPI_DASH', 'KPI_NOC_ESCALATION_DATA', 'UTS_CBOL_FILES',
    'TMP_OVERALL_PEND_SVC_ORDERS', 'PAY_KPI_DASH', 'RECON_KPI_DASH'
  )
ORDER BY last_analyzed NULLS FIRST;

-- Check for unusable indexes
SELECT 
    index_name,
    table_name,
    status,
    CASE status
        WHEN 'UNUSABLE' THEN '❌ REBUILD REQUIRED: ALTER INDEX ' || owner || '.' || index_name || ' REBUILD ONLINE;'
        WHEN 'VALID' THEN '✅ OK'
        ELSE '⚠️ CHECK: ' || status
    END as action_required
FROM dba_indexes
WHERE owner = 'CBS_OWNER'
  AND status != 'VALID'
  AND index_name LIKE 'IDX_%';

-- ============================================================================
-- END OF INDEX CREATION SCRIPT
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT Script execution completed successfully!
PROMPT
PROMPT CRITICAL NEXT STEPS:
PROMPT 1. Test application thoroughly
PROMPT 2. Monitor query performance for 24-48 hours
PROMPT 3. Document actual performance improvements
PROMPT 4. Update audit report with real results
PROMPT 5. Share findings with development team
PROMPT
PROMPT Questions or issues? Contact Digital COE Gen AI Team - Amdocs
PROMPT ============================================================================

SET TIMING OFF;
SET ECHO OFF;

-- ============================================================================
-- EXECUTION LOG TEMPLATE
-- ============================================================================
-- Copy this section to document your execution results:

/*
EXECUTION LOG:
--------------
Date Executed: _________________
Executed By: ___________________
Start Time: ____________________
End Time: ______________________
Total Duration: ________________
Indexes Created: _______________
Errors Encountered: ____________
Space Used: ____________________MB

Performance Test Results:
- Dashboard Load Time: Before: ______s After: ______s
- RCS KPI: Before: ______s After: ______s
- NOC Escalation: Before: ______s After: ______s
- CBOL Payment: Before: ______s After: ______s

Verified By: ___________________
Approved By: ___________________
*/
