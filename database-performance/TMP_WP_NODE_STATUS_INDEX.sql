-- ============================================================================
-- TMP_WP_NODE_STATUS - Index for Service Orders Fallout view
-- ============================================================================
-- Purpose: Support Ordering KPI "Service Fallout" tab (query by MARKET, node)
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Table: TMP_WP_NODE_STATUS
--
-- If the table does not exist yet, create it with at least:
--   REPORT_DATE (or RUN_DATE) DATE,
--   MARKET VARCHAR2(10),   -- 'DC' | 'ANU'
--   NODE_NAME VARCHAR2(100)  -- or WP_NODE (e.g. 'Fix CancelOrder', 'Fix Extract', ...)
--
-- Created By: Digital COE Gen AI Team - Amdocs
-- ============================================================================

SET ECHO ON;
SET SERVEROUTPUT ON;

PROMPT ============================================================================
PROMPT Index for CBS_OWNER.TMP_WP_NODE_STATUS (Service Orders Fallout)
PROMPT ============================================================================
PROMPT Query pattern: ORDER BY MARKET, NODE_NAME (or WP_NODE)
PROMPT If your table uses WP_NODE instead of NODE_NAME, use Option B below.
PROMPT ============================================================================

-- Option A: Table has column NODE_NAME
PROMPT
PROMPT Option A: Creating IDX_WP_NODE_STATUS_MKT_NODE (MARKET, NODE_NAME)...
PROMPT

DECLARE
  v_count NUMBER;
  v_col_count NUMBER;
BEGIN
  -- Check if table exists and has NODE_NAME
  SELECT COUNT(*) INTO v_col_count
  FROM all_tab_columns
  WHERE owner = 'CBS_OWNER' AND table_name = 'TMP_WP_NODE_STATUS' AND column_name = 'NODE_NAME';

  IF v_col_count = 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Table TMP_WP_NODE_STATUS has no NODE_NAME column. Run Option B if you have WP_NODE.');
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_WP_NODE_STATUS_MKT_NODE';

  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Index IDX_WP_NODE_STATUS_MKT_NODE already exists. Skipping.');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_WP_NODE_STATUS_MKT_NODE
      ON CBS_OWNER.TMP_WP_NODE_STATUS (MARKET, NODE_NAME)
      TABLESPACE USERS
      PCTFREE 10
    ';
    DBMS_OUTPUT.PUT_LINE('✅ IDX_WP_NODE_STATUS_MKT_NODE created.');
  END IF;
END;
/

-- Option B: Table has column WP_NODE instead of NODE_NAME
PROMPT
PROMPT Option B: Creating IDX_WP_NODE_STATUS_MKT_WP (MARKET, WP_NODE)...
PROMPT

DECLARE
  v_count NUMBER;
  v_col_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_col_count
  FROM all_tab_columns
  WHERE owner = 'CBS_OWNER' AND table_name = 'TMP_WP_NODE_STATUS' AND column_name = 'WP_NODE';

  IF v_col_count = 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Table has no WP_NODE column. Option A was used or table structure differs.');
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_WP_NODE_STATUS_MKT_WP';

  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ Index IDX_WP_NODE_STATUS_MKT_WP already exists. Skipping.');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_WP_NODE_STATUS_MKT_WP
      ON CBS_OWNER.TMP_WP_NODE_STATUS (MARKET, WP_NODE)
      TABLESPACE USERS
      PCTFREE 10
    ';
    DBMS_OUTPUT.PUT_LINE('✅ IDX_WP_NODE_STATUS_MKT_WP created.');
  END IF;
END;
/

-- Optional: index on report date for date-range filters
PROMPT
PROMPT Optional: Index on REPORT_DATE (or RUN_DATE) for date filtering...
PROMPT

DECLARE
  v_count NUMBER;
  v_has_report_date NUMBER;
  v_has_run_date NUMBER;
  v_date_col VARCHAR2(32);
BEGIN
  SELECT COUNT(*) INTO v_has_report_date FROM all_tab_columns
  WHERE owner = 'CBS_OWNER' AND table_name = 'TMP_WP_NODE_STATUS' AND column_name = 'REPORT_DATE';
  SELECT COUNT(*) INTO v_has_run_date FROM all_tab_columns
  WHERE owner = 'CBS_OWNER' AND table_name = 'TMP_WP_NODE_STATUS' AND column_name = 'RUN_DATE';

  IF v_has_report_date > 0 THEN
    v_date_col := 'REPORT_DATE';
  ELSIF v_has_run_date > 0 THEN
    v_date_col := 'RUN_DATE';
  ELSE
    DBMS_OUTPUT.PUT_LINE('⚠️ No REPORT_DATE or RUN_DATE column. Skip date index.');
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_count FROM all_indexes
  WHERE owner = 'CBS_OWNER' AND index_name = 'IDX_WP_NODE_STATUS_DATE';

  IF v_count > 0 THEN
    DBMS_OUTPUT.PUT_LINE('⚠️ IDX_WP_NODE_STATUS_DATE already exists.');
  ELSE
    EXECUTE IMMEDIATE '
      CREATE INDEX CBS_OWNER.IDX_WP_NODE_STATUS_DATE
      ON CBS_OWNER.TMP_WP_NODE_STATUS (' || v_date_col || ')
      TABLESPACE USERS
      PCTFREE 10
    ';
    DBMS_OUTPUT.PUT_LINE('✅ IDX_WP_NODE_STATUS_DATE created on ' || v_date_col);
  END IF;
END;
/

PROMPT
PROMPT Done. Verify with: SELECT index_name, column_name FROM all_ind_columns WHERE index_name LIKE 'IDX_WP_NODE%' AND table_owner='CBS_OWNER';
PROMPT ============================================================================
