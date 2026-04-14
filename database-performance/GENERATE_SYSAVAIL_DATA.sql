-- ============================================================================
-- SMART SYSTEM AVAILABILITY DATA GENERATOR
-- ============================================================================
-- Purpose: Generate all weeks from Jan 4, 2026 to current week
-- Week 1: Jan 4-10, Week 2: Jan 11-17, ... Week 7: Feb 15-21
-- All components default to 100% availability
-- ============================================================================

-- Clear existing data
TRUNCATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY;
ALTER SEQUENCE CBS_OWNER.SEQ_SYSAVAIL_WEEKLY RESTART START WITH 1;

SET SERVEROUTPUT ON;

DECLARE
  -- Week definitions
  TYPE week_record IS RECORD (
    week_num NUMBER,
    start_date DATE,
    end_date DATE,
    week_label VARCHAR2(20),
    report_month VARCHAR2(7)
  );
  TYPE week_table IS TABLE OF week_record INDEX BY PLS_INTEGER;
  v_weeks week_table;
  
  -- Component definition
  TYPE component_record IS RECORD (
    comp_id VARCHAR2(50),
    comp_name VARCHAR2(100),
    comp_category VARCHAR2(50),
    comp_type VARCHAR2(50)
  );
  TYPE component_table IS TABLE OF component_record INDEX BY PLS_INTEGER;
  v_dc_infra component_table;
  v_dc_apps component_table;
  v_jam_infra component_table;
  v_jam_apps component_table;
  v_bar_infra component_table;
  v_bar_apps component_table;
  
  v_row_count NUMBER := 0;
  
BEGIN
  -- Define 7 weeks
  v_weeks(1).week_num := 1; v_weeks(1).start_date := TO_DATE('2026-01-04', 'YYYY-MM-DD'); v_weeks(1).end_date := TO_DATE('2026-01-10', 'YYYY-MM-DD'); v_weeks(1).week_label := 'Week 1'; v_weeks(1).report_month := '2026-01';
  v_weeks(2).week_num := 2; v_weeks(2).start_date := TO_DATE('2026-01-11', 'YYYY-MM-DD'); v_weeks(2).end_date := TO_DATE('2026-01-17', 'YYYY-MM-DD'); v_weeks(2).week_label := 'Week 2'; v_weeks(2).report_month := '2026-01';
  v_weeks(3).week_num := 3; v_weeks(3).start_date := TO_DATE('2026-01-18', 'YYYY-MM-DD'); v_weeks(3).end_date := TO_DATE('2026-01-24', 'YYYY-MM-DD'); v_weeks(3).week_label := 'Week 3'; v_weeks(3).report_month := '2026-01';
  v_weeks(4).week_num := 4; v_weeks(4).start_date := TO_DATE('2026-01-25', 'YYYY-MM-DD'); v_weeks(4).end_date := TO_DATE('2026-01-31', 'YYYY-MM-DD'); v_weeks(4).week_label := 'Week 4'; v_weeks(4).report_month := '2026-01';
  v_weeks(5).week_num := 5; v_weeks(5).start_date := TO_DATE('2026-02-01', 'YYYY-MM-DD'); v_weeks(5).end_date := TO_DATE('2026-02-07', 'YYYY-MM-DD'); v_weeks(5).week_label := 'Week 5'; v_weeks(5).report_month := '2026-02';
  v_weeks(6).week_num := 6; v_weeks(6).start_date := TO_DATE('2026-02-08', 'YYYY-MM-DD'); v_weeks(6).end_date := TO_DATE('2026-02-14', 'YYYY-MM-DD'); v_weeks(6).week_label := 'Week 6'; v_weeks(6).report_month := '2026-02';
  v_weeks(7).week_num := 7; v_weeks(7).start_date := TO_DATE('2026-02-15', 'YYYY-MM-DD'); v_weeks(7).end_date := TO_DATE('2026-02-21', 'YYYY-MM-DD'); v_weeks(7).week_label := 'Week 7'; v_weeks(7).report_month := '2026-02';
  
  -- DC Infrastructure (35 components)
  v_dc_infra(1) := component_record('sdp', 'SDP', 'database', 'INFRASTRUCTURE');
  v_dc_infra(2) := component_record('cust', 'CUST', 'database', 'INFRASTRUCTURE');
  v_dc_infra(3) := component_record('ctlg', 'CTLG', 'database', 'INFRASTRUCTURE');
  v_dc_infra(4) := component_record('blus', 'BLUS', 'database', 'INFRASTRUCTURE');
  v_dc_infra(5) := component_record('upm-db', 'UPM DB', 'database', 'INFRASTRUCTURE');
  v_dc_infra(6) := component_record('roaming-db', 'Roaming DB', 'database', 'INFRASTRUCTURE');
  v_dc_infra(7) := component_record('sapi', 'SAPI', 'feNode', 'INFRASTRUCTURE');
  v_dc_infra(8) := component_record('rht', 'RHT', 'feNode', 'INFRASTRUCTURE');
  v_dc_infra(9) := component_record('billing', 'Billing', 'beNode', 'INFRASTRUCTURE');
  v_dc_infra(10) := component_record('ures', 'UREs', 'ratingCharging', 'INFRASTRUCTURE');
  v_dc_infra(11) := component_record('notif', 'Notif', 'ratingCharging', 'INFRASTRUCTURE');
  v_dc_infra(12) := component_record('sgu-1a', 'SGU 1a', 'sgu', 'INFRASTRUCTURE');
  v_dc_infra(13) := component_record('sgu-1b', 'SGU 1b', 'sgu', 'INFRASTRUCTURE');
  v_dc_infra(14) := component_record('sgu-sig1a', 'SGU SIG 1a', 'sgu', 'INFRASTRUCTURE');
  v_dc_infra(15) := component_record('sgu-sig1b', 'SGU SIG 1b', 'sgu', 'INFRASTRUCTURE');
  v_dc_infra(16) := component_record('dtr-1', 'DTR 1', 'dtr', 'INFRASTRUCTURE');
  v_dc_infra(17) := component_record('dtr-2', 'DTR 2', 'dtr', 'INFRASTRUCTURE');
  v_dc_infra(18) := component_record('sysrv-1', 'SYSRV 1', 'dtr', 'INFRASTRUCTURE');
  v_dc_infra(19) := component_record('sysrv-2', 'SYSRV 2', 'dtr', 'INFRASTRUCTURE');
  v_dc_infra(20) := component_record('ussd-cb1', 'USSD CB1', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(21) := component_record('ussd-cb2', 'USSD CB2', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(22) := component_record('ussd-gw1', 'USSD GW1', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(23) := component_record('ussd-gw2', 'USSD GW2', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(24) := component_record('notif-gw1', 'Notif GW1', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(25) := component_record('notif-gw2', 'Notif GW2', 'ussdGateway', 'INFRASTRUCTURE');
  v_dc_infra(26) := component_record('slu', 'SLU (1-12)', 'ure', 'INFRASTRUCTURE');
  v_dc_infra(27) := component_record('dslu', 'DSLU (1-4)', 'ure', 'INFRASTRUCTURE');
  v_dc_infra(28) := component_record('eci', 'ECI (1-2)', 'ure', 'INFRASTRUCTURE');
  v_dc_infra(29) := component_record('dslu-ro', 'DSLU Roaming', 'ure', 'INFRASTRUCTURE');
  v_dc_infra(30) := component_record('ccs-1a', 'CCS 1a', 'ccsIvr', 'INFRASTRUCTURE');
  v_dc_infra(31) := component_record('ccs-1b', 'CCS 1b', 'ccsIvr', 'INFRASTRUCTURE');
  v_dc_infra(32) := component_record('ccs-sig1a', 'CCS SIG 1a', 'ccsIvr', 'INFRASTRUCTURE');
  v_dc_infra(33) := component_record('ccs-sig1b', 'CCS SIG 1b', 'ccsIvr', 'INFRASTRUCTURE');
  v_dc_infra(34) := component_record('cms', 'CMS (1-6)', 'ccsIvr', 'INFRASTRUCTURE');
  v_dc_infra(35) := component_record('asu-ivr', 'ASU (1-3)', 'ccsIvr', 'INFRASTRUCTURE');
  
  -- DC Applications (16 components)
  v_dc_apps(1) := component_record('csm', 'CSM', NULL, 'APPLICATION');
  v_dc_apps(2) := component_record('voucher-gui', 'Voucher GUI', NULL, 'APPLICATION');
  v_dc_apps(3) := component_record('pcat', 'PCAT', NULL, 'APPLICATION');
  v_dc_apps(4) := component_record('recharges', 'Recharges', NULL, 'APPLICATION');
  v_dc_apps(5) := component_record('payments', 'Payments', NULL, 'APPLICATION');
  v_dc_apps(6) := component_record('resumption', 'Resumption', NULL, 'APPLICATION');
  v_dc_apps(7) := component_record('dui', 'DUI', NULL, 'APPLICATION');
  v_dc_apps(8) := component_record('voice', 'Voice', NULL, 'APPLICATION');
  v_dc_apps(9) := component_record('sms', 'SMS', NULL, 'APPLICATION');
  v_dc_apps(10) := component_record('data', 'Data', NULL, 'APPLICATION');
  v_dc_apps(11) := component_record('asu-ivr-app', 'ASU/IVR', NULL, 'APPLICATION');
  v_dc_apps(12) := component_record('ussd-app', 'USSD', NULL, 'APPLICATION');
  v_dc_apps(13) := component_record('security-server', 'Security Server', NULL, 'APPLICATION');
  v_dc_apps(14) := component_record('sapi-csm', 'SAPI CSM', NULL, 'APPLICATION');
  v_dc_apps(15) := component_record('sapi-extapp', 'SAPI (ExtApp)', NULL, 'APPLICATION');
  v_dc_apps(16) := component_record('rht-app', 'RHT', NULL, 'APPLICATION');
  
  -- JAM Infrastructure (8 components)
  v_jam_infra(1) := component_record('sdp', 'SDP', 'database', 'INFRASTRUCTURE');
  v_jam_infra(2) := component_record('cust', 'CUST', 'database', 'INFRASTRUCTURE');
  v_jam_infra(3) := component_record('ctlg', 'CTLG', 'database', 'INFRASTRUCTURE');
  v_jam_infra(4) := component_record('blus', 'BLUS', 'database', 'INFRASTRUCTURE');
  v_jam_infra(5) := component_record('sapi', 'SAPI', 'feNode', 'INFRASTRUCTURE');
  v_jam_infra(6) := component_record('billing', 'Billing', 'beNode', 'INFRASTRUCTURE');
  v_jam_infra(7) := component_record('ures', 'UREs', 'ratingCharging', 'INFRASTRUCTURE');
  v_jam_infra(8) := component_record('notif', 'Notif', 'ratingCharging', 'INFRASTRUCTURE');
  
  -- JAM Applications (5 components)
  v_jam_apps(1) := component_record('voucher-gui', 'Voucher GUI', NULL, 'APPLICATION');
  v_jam_apps(2) := component_record('recharges', 'Recharges', NULL, 'APPLICATION');
  v_jam_apps(3) := component_record('voice', 'Voice', NULL, 'APPLICATION');
  v_jam_apps(4) := component_record('sms', 'SMS', NULL, 'APPLICATION');
  v_jam_apps(5) := component_record('limeware', 'Limeware', NULL, 'APPLICATION');
  
  -- BAR Infrastructure (8 components)
  v_bar_infra(1) := component_record('sdp', 'SDP', 'database', 'INFRASTRUCTURE');
  v_bar_infra(2) := component_record('hist', 'HIST', 'database', 'INFRASTRUCTURE');
  v_bar_infra(3) := component_record('ctlg', 'CTLG', 'database', 'INFRASTRUCTURE');
  v_bar_infra(4) := component_record('blus', 'BLUS', 'database', 'INFRASTRUCTURE');
  v_bar_infra(5) := component_record('sapi', 'SAPI', 'feNode', 'INFRASTRUCTURE');
  v_bar_infra(6) := component_record('billing', 'Billing', 'beNode', 'INFRASTRUCTURE');
  v_bar_infra(7) := component_record('ures', 'UREs', 'ratingCharging', 'INFRASTRUCTURE');
  v_bar_infra(8) := component_record('notif', 'Notif', 'ratingCharging', 'INFRASTRUCTURE');
  
  -- BAR Applications (5 components - same as JAM)
  v_bar_apps(1) := component_record('voucher-gui', 'Voucher GUI', NULL, 'APPLICATION');
  v_bar_apps(2) := component_record('recharges', 'Recharges', NULL, 'APPLICATION');
  v_bar_apps(3) := component_record('voice', 'Voice', NULL, 'APPLICATION');
  v_bar_apps(4) := component_record('sms', 'SMS', NULL, 'APPLICATION');
  v_bar_apps(5) := component_record('limeware', 'Limeware', NULL, 'APPLICATION');
  
  DBMS_OUTPUT.PUT_LINE('============================================================================');
  DBMS_OUTPUT.PUT_LINE('Generating System Availability Weekly Data...');
  DBMS_OUTPUT.PUT_LINE('============================================================================');
  
  -- Generate DC Site data
  FOR week_idx IN 1..7 LOOP
    -- DC Infrastructure
    FOR comp_idx IN 1..35 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'DC', 'DC', '3.7',
        v_dc_infra(comp_idx).comp_id, v_dc_infra(comp_idx).comp_name, 
        v_dc_infra(comp_idx).comp_category, v_dc_infra(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    -- DC Applications
    FOR comp_idx IN 1..16 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'DC', 'DC', '3.7',
        v_dc_apps(comp_idx).comp_id, v_dc_apps(comp_idx).comp_name, 
        v_dc_apps(comp_idx).comp_category, v_dc_apps(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    DBMS_OUTPUT.PUT_LINE('✅ DC Site - ' || v_weeks(week_idx).week_label || ' complete (51 components)');
  END LOOP;
  
  -- Generate JAM Site data
  FOR week_idx IN 1..7 LOOP
    -- JAM Infrastructure
    FOR comp_idx IN 1..8 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'JAM', 'JAM', '5.0',
        v_jam_infra(comp_idx).comp_id, v_jam_infra(comp_idx).comp_name, 
        v_jam_infra(comp_idx).comp_category, v_jam_infra(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    -- JAM Applications
    FOR comp_idx IN 1..5 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'JAM', 'JAM', '5.0',
        v_jam_apps(comp_idx).comp_id, v_jam_apps(comp_idx).comp_name, 
        v_jam_apps(comp_idx).comp_category, v_jam_apps(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    DBMS_OUTPUT.PUT_LINE('✅ JAM Site - ' || v_weeks(week_idx).week_label || ' complete (13 components)');
  END LOOP;
  
  -- Generate BAR Site data
  FOR week_idx IN 1..7 LOOP
    -- BAR Infrastructure
    FOR comp_idx IN 1..8 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'BAR', 'BAR', '3.5',
        v_bar_infra(comp_idx).comp_id, v_bar_infra(comp_idx).comp_name, 
        v_bar_infra(comp_idx).comp_category, v_bar_infra(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    -- BAR Applications
    FOR comp_idx IN 1..5 LOOP
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
        ID, SITE_CODE, SITE_NAME, SITE_VERSION, 
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
        DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
      ) VALUES (
        CBS_OWNER.SEQ_SYSAVAIL_WEEKLY.NEXTVAL, 'BAR', 'BAR', '3.5',
        v_bar_apps(comp_idx).comp_id, v_bar_apps(comp_idx).comp_name, 
        v_bar_apps(comp_idx).comp_category, v_bar_apps(comp_idx).comp_type,
        v_weeks(week_idx).start_date, v_weeks(week_idx).end_date, 
        v_weeks(week_idx).week_label, v_weeks(week_idx).week_num, v_weeks(week_idx).report_month,
        0, 10080, 99.50
      );
      v_row_count := v_row_count + 1;
    END LOOP;
    
    DBMS_OUTPUT.PUT_LINE('✅ BAR Site - ' || v_weeks(week_idx).week_label || ' complete (13 components)');
  END LOOP;
  
  COMMIT;
  
  -- Gather statistics
  DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_WEEKLY', CASCADE => TRUE);
  
  DBMS_OUTPUT.PUT_LINE('============================================================================');
  DBMS_OUTPUT.PUT_LINE('✅ GENERATION COMPLETE');
  DBMS_OUTPUT.PUT_LINE('Total records inserted: ' || v_row_count);
  DBMS_OUTPUT.PUT_LINE('Expected: 539 records (DC: 357, JAM: 91, BAR: 91)');
  DBMS_OUTPUT.PUT_LINE('============================================================================');
  
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('❌ ERROR: ' || SQLERRM);
    RAISE;
END;
/

-- Final verification query
SELECT 
    SITE_CODE,
    COMPONENT_TYPE,
    COUNT(*) AS TOTAL_RECORDS,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENTS,
    COUNT(DISTINCT WEEK_START_DATE) AS WEEKS,
    MIN(WEEK_START_DATE) AS EARLIEST_WEEK,
    MAX(WEEK_START_DATE) AS LATEST_WEEK,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, COMPONENT_TYPE
ORDER BY SITE_CODE, COMPONENT_TYPE;

PROMPT ✅ Run QUICK_CHECK_DATA.sql to verify sample data
