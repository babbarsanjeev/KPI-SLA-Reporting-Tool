-- ============================================================================
-- CREATE MISSING INDEXES SCRIPT
-- ============================================================================
-- Purpose: Create the 6 missing indexes identified from verification
-- Database: DC-PROD-CUST (3 indexes), DC-PROD-CTLG (3 indexes)
-- Schema: CBS_OWNER
-- 
-- Created By: Digital COE Gen AI Team - Amdocs
-- Date: 2026-02-18
-- Reference: VERIFY_INDEXES_CREATED.sql results
-- ============================================================================

SET TIMING ON;
SET ECHO ON;
SET SERVEROUTPUT ON;

PROMPT ============================================================================
PROMPT CREATE MISSING INDEXES - DC-PROD-CUST DATABASE
PROMPT ============================================================================
PROMPT
PROMPT This script creates 3 missing indexes on DC-PROD-CUST:
PROMPT   1. IDX_PEND_ORD_DATE (Ordering - FIX TIMEOUT)
PROMPT   2. IDX_ORD_STATUS_DATE_MKT (Ordering - FIX TIMEOUT)
PROMPT   3. IDX_RECHARGE_DATE_SRC (Recharges - Composite)
PROMPT
PROMPT Expected Impact: Ordering KPI timeout (>10s) will be fixed → <3s
PROMPT Expected Time: 2-5 minutes
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- SECTION 1: PRE-CREATION CHECKS
-- ============================================================================

PROMPT
PROMPT Checking if indexes already exist...
PROMPT

SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '⚠️ ALREADY EXISTS - Will skip'
        ELSE '✅ Ready to create'
    END as STATUS
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_PEND_ORD_DATE';

SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '⚠️ ALREADY EXISTS - Will skip'
        ELSE '✅ Ready to create'
    END as STATUS
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_ORD_STATUS_DATE_MKT';

SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '⚠️ ALREADY EXISTS - Will skip'
        ELSE '✅ Ready to create'
    END as STATUS
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND index_name = 'IDX_RECHARGE_DATE_SRC';

PROMPT
PROMPT Press ENTER to continue or CTRL+C to abort...
PAUSE

-- ============================================================================
-- SECTION 2: CREATE MISSING INDEXES ON DC-PROD-CUST
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT Creating Missing Index 1/3: IDX_PEND_ORD_DATE
PROMPT ============================================================================
PROMPT Table: TMP_OVERALL_PEND_SVC_ORDERS
PROMPT Column: REPORT_DATE
PROMPT Purpose: Fix Ordering KPI timeout (>10s → <3s)
PROMPT

-- Check if index already exists
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_PEND_ORD_DATE';
  
  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Index IDX_PEND_ORD_DATE already exists. Skipping...');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_PEND_ORD_DATE 
      ON CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS (REPORT_DATE)
      TABLESPACE USERS
      PCTFREE 10
      STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
      PARALLEL 4
      NOLOGGING
    ';
    DBMS_OUTPUT.PUT_LINE('✅ Index IDX_PEND_ORD_DATE created successfully');
  END IF;
END;
/

PROMPT
PROMPT ============================================================================
PROMPT Creating Missing Index 2/3: IDX_ORD_STATUS_DATE_MKT
PROMPT ============================================================================
PROMPT Table: TMP_ORDER_STATUS_BY_MKT
PROMPT Columns: ORDER_DATE, MARKET (Composite)
PROMPT Purpose: Fix Ordering KPI timeout (>10s → <3s)
PROMPT

-- Check if index already exists
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_ORD_STATUS_DATE_MKT';
  
  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Index IDX_ORD_STATUS_DATE_MKT already exists. Skipping...');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_ORD_STATUS_DATE_MKT 
      ON CBS_OWNER.TMP_ORDER_STATUS_BY_MKT (ORDER_DATE, MARKET)
      TABLESPACE USERS
      PCTFREE 10
      STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
      PARALLEL 4
      NOLOGGING
    ';
    DBMS_OUTPUT.PUT_LINE('✅ Index IDX_ORD_STATUS_DATE_MKT created successfully');
  END IF;
END;
/

PROMPT
PROMPT ============================================================================
PROMPT Creating Missing Index 3/3: IDX_RECHARGE_DATE_SRC
PROMPT ============================================================================
PROMPT Table: TMP_RECHARGE_COUNT_BY_SRC
PROMPT Columns: RECHARGE_DATE, RECHARGE_SOURCE_ID (Composite)
PROMPT Purpose: Optimize Recharges KPI query performance
PROMPT

-- Check if index already exists
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_RECHARGE_DATE_SRC';
  
  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Index IDX_RECHARGE_DATE_SRC already exists. Skipping...');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_RECHARGE_DATE_SRC 
      ON CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC (RECHARGE_DATE, RECHARGE_SOURCE_ID)
      TABLESPACE USERS
      PCTFREE 10
      STORAGE (INITIAL 1M NEXT 1M PCTINCREASE 0)
      PARALLEL 4
      NOLOGGING
    ';
    DBMS_OUTPUT.PUT_LINE('✅ Index IDX_RECHARGE_DATE_SRC created successfully');
  END IF;
END;
/

-- ============================================================================
-- SECTION 3: CONVERT TO PERMANENT (LOGGING, NOPARALLEL)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT Converting indexes to permanent mode (LOGGING, NOPARALLEL)...
PROMPT ============================================================================

BEGIN
  -- Only alter if index exists
  FOR idx IN (
    SELECT index_name 
    FROM all_indexes 
    WHERE owner = 'CBS_OWNER' 
      AND index_name IN ('IDX_PEND_ORD_DATE', 'IDX_ORD_STATUS_DATE_MKT', 'IDX_RECHARGE_DATE_SRC')
  ) LOOP
    EXECUTE IMMEDIATE 'ALTER INDEX CBS_OWNER.' || idx.index_name || ' LOGGING NOPARALLEL';
    DBMS_OUTPUT.PUT_LINE('✅ ' || idx.index_name || ' converted to LOGGING NOPARALLEL');
  END LOOP;
END;
/

-- ============================================================================
-- SECTION 4: GATHER STATISTICS
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT Gathering statistics on affected tables and indexes...
PROMPT ============================================================================

BEGIN
  -- Gather stats on tables
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'TMP_OVERALL_PEND_SVC_ORDERS',
    cascade => TRUE,
    method_opt => 'FOR ALL COLUMNS SIZE AUTO'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_OVERALL_PEND_SVC_ORDERS');
  
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'TMP_ORDER_STATUS_BY_MKT',
    cascade => TRUE,
    method_opt => 'FOR ALL COLUMNS SIZE AUTO'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_ORDER_STATUS_BY_MKT');
  
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'TMP_RECHARGE_COUNT_BY_SRC',
    cascade => TRUE,
    method_opt => 'FOR ALL COLUMNS SIZE AUTO'
  );
  DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered: TMP_RECHARGE_COUNT_BY_SRC');
END;
/

-- ============================================================================
-- SECTION 5: VERIFICATION
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT VERIFICATION - Checking newly created indexes
PROMPT ============================================================================

SELECT 
    RPAD(table_name, 35) as TABLE_NAME,
    RPAD(index_name, 35) as INDEX_NAME,
    RPAD(status, 10) as STATUS,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI') as LAST_ANALYZED,
    RPAD(
        (SELECT LISTAGG(column_name, ', ') WITHIN GROUP (ORDER BY column_position)
         FROM all_ind_columns ic
         WHERE ic.index_owner = ai.owner
           AND ic.index_name = ai.index_name), 
        50
    ) as INDEXED_COLUMNS
FROM all_indexes ai
WHERE owner = 'CBS_OWNER'
  AND index_name IN (
    'IDX_PEND_ORD_DATE',
    'IDX_ORD_STATUS_DATE_MKT',
    'IDX_RECHARGE_DATE_SRC'
  )
ORDER BY index_name;

PROMPT
PROMPT ============================================================================
PROMPT DC-PROD-CUST INDEXES COMPLETED!
PROMPT ============================================================================
PROMPT
PROMPT Summary:
PROMPT   ✅ IDX_PEND_ORD_DATE created and analyzed
PROMPT   ✅ IDX_ORD_STATUS_DATE_MKT created and analyzed
PROMPT   ✅ IDX_RECHARGE_DATE_SRC created and analyzed
PROMPT
PROMPT Expected Performance Improvements:
PROMPT   - Ordering KPI: Timeout (>10s) → <3 seconds (>70% faster)
PROMPT   - Recharges KPI: 5-10s → <2 seconds (>60% faster)
PROMPT
PROMPT Next Steps:
PROMPT   1. Test Ordering KPI in application (http://localhost:3001/kpi/ordering)
PROMPT   2. Verify no more "Query cancelled - exceeded 10000ms" errors
PROMPT   3. If using DC-PROD-CTLG, create CBOL indexes (see below)
PROMPT
PROMPT ============================================================================

-- ============================================================================
-- SECTION 6: CBOL INDEXES (DC-PROD-CTLG DATABASE ONLY)
-- ============================================================================

PROMPT
PROMPT ============================================================================
PROMPT NOTE: CBOL PAYMENT INDEXES (DC-PROD-CTLG DATABASE)
PROMPT ============================================================================
PROMPT
PROMPT The following 3 indexes should be created on DC-PROD-CTLG database:
PROMPT   1. IDX_CBOL_FILES_DATE on UTS_CBOL_FILES (CREATE_DT)
PROMPT   2. IDX_CBOL_DATA_FILE_ID on UTS_CBOL_DATA (FILE_ID)
PROMPT   3. IDX_CBOL_DATA_FILE_STATUS on UTS_CBOL_DATA (FILE_ID, STATUS)
PROMPT
PROMPT If you need to create these, connect to DC-PROD-CTLG and run the commands below:
PROMPT
PROMPT -- Connect to DC-PROD-CTLG first, then execute:
PROMPT /*
PROMPT CREATE INDEX CBS_OWNER.IDX_CBOL_FILES_DATE 
PROMPT ON CBS_OWNER.UTS_CBOL_FILES (CREATE_DT)
PROMPT TABLESPACE USERS PCTFREE 10
PROMPT STORAGE (INITIAL 2M NEXT 2M PCTINCREASE 0)
PROMPT PARALLEL 4 NOLOGGING;
PROMPT 
PROMPT CREATE INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_ID 
PROMPT ON CBS_OWNER.UTS_CBOL_DATA (FILE_ID)
PROMPT TABLESPACE USERS PCTFREE 10
PROMPT STORAGE (INITIAL 5M NEXT 5M PCTINCREASE 0)
PROMPT PARALLEL 4 NOLOGGING;
PROMPT 
PROMPT CREATE INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_STATUS 
PROMPT ON CBS_OWNER.UTS_CBOL_DATA (FILE_ID, STATUS)
PROMPT TABLESPACE USERS PCTFREE 10
PROMPT STORAGE (INITIAL 5M NEXT 5M PCTINCREASE 0)
PROMPT PARALLEL 4 NOLOGGING;
PROMPT 
PROMPT ALTER INDEX CBS_OWNER.IDX_CBOL_FILES_DATE LOGGING NOPARALLEL;
PROMPT ALTER INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_ID LOGGING NOPARALLEL;
PROMPT ALTER INDEX CBS_OWNER.IDX_CBOL_DATA_FILE_STATUS LOGGING NOPARALLEL;
PROMPT 
PROMPT EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_FILES', cascade => TRUE);
PROMPT EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_DATA', cascade => TRUE);
PROMPT */
PROMPT
PROMPT ============================================================================
PROMPT END OF SCRIPT
PROMPT ============================================================================
