-- ============================================================================
-- VERIFY TRIGGER STATUS
-- ============================================================================
-- Purpose: Confirm the trigger was created and is enabled
-- ============================================================================

SET LINESIZE 200
SET SERVEROUTPUT ON

PROMPT ============================================================================
PROMPT Checking Trigger Status
PROMPT ============================================================================
PROMPT

-- Check if trigger exists and is enabled
SELECT 
    trigger_name,
    status,
    trigger_type,
    triggering_event,
    table_name,
    TO_CHAR(last_ddl_time, 'YYYY-MM-DD HH24:MI:SS') as CREATED_DATE
FROM all_triggers
WHERE owner = 'CBS_OWNER'
  AND trigger_name = 'TRG_SYSAVAIL_AUTO_CALC';

PROMPT
PROMPT ============================================================================
PROMPT Manual Test: Update Downtime and Verify Auto-Calculation
PROMPT ============================================================================
PROMPT

-- Test: Update downtime on a component and verify auto-calculation
DECLARE
    v_component_name VARCHAR2(100);
    v_before_avail NUMBER(5,2);
    v_before_downtime NUMBER(10,2);
    v_after_avail NUMBER(5,2);
    v_after_downtime NUMBER(10,2);
    v_after_uptime NUMBER(10,2);
    v_after_sla VARCHAR2(20);
BEGIN
    -- Get current state of first DC component
    SELECT COMPONENT_NAME, AVAILABILITY_PCT, DOWNTIME_MINUTES
    INTO v_component_name, v_before_avail, v_before_downtime
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = 'DC'
      AND COMPONENT_TYPE = 'INFRASTRUCTURE'
      AND WEEK_START_DATE = (SELECT MAX(WEEK_START_DATE) FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY WHERE SITE_CODE = 'DC')
      AND ROWNUM = 1;
    
    DBMS_OUTPUT.PUT_LINE('Testing Auto-Calculation on: ' || v_component_name);
    DBMS_OUTPUT.PUT_LINE('Before: ' || v_before_downtime || ' mins downtime, ' || v_before_avail || '% availability');
    DBMS_OUTPUT.PUT_LINE('');
    
    -- Update downtime to 20 minutes (should trigger auto-calculation)
    UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    SET DOWNTIME_MINUTES = 20,
        INCIDENT_COUNT = 1
    WHERE SITE_CODE = 'DC'
      AND COMPONENT_NAME = v_component_name
      AND WEEK_START_DATE = (SELECT MAX(WEEK_START_DATE) FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY WHERE SITE_CODE = 'DC')
      AND ROWNUM = 1;
    
    -- Get updated values
    SELECT AVAILABILITY_PCT, DOWNTIME_MINUTES, UPTIME_MINUTES, SLA_STATUS
    INTO v_after_avail, v_after_downtime, v_after_uptime, v_after_sla
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = 'DC'
      AND COMPONENT_NAME = v_component_name
      AND WEEK_START_DATE = (SELECT MAX(WEEK_START_DATE) FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY WHERE SITE_CODE = 'DC')
      AND ROWNUM = 1;
    
    DBMS_OUTPUT.PUT_LINE('After Update (20 mins downtime):');
    DBMS_OUTPUT.PUT_LINE('  Downtime: ' || v_after_downtime || ' minutes');
    DBMS_OUTPUT.PUT_LINE('  Availability: ' || v_after_avail || '%');
    DBMS_OUTPUT.PUT_LINE('  Uptime: ' || v_after_uptime || ' minutes');
    DBMS_OUTPUT.PUT_LINE('  SLA Status: ' || v_after_sla);
    DBMS_OUTPUT.PUT_LINE('');
    
    -- Verify calculation is correct
    IF v_after_avail = 99.80 THEN
        DBMS_OUTPUT.PUT_LINE('✅ SUCCESS: Trigger working correctly!');
        DBMS_OUTPUT.PUT_LINE('   Formula: ((10080 - 20) / 10080) * 100 = 99.80%');
    ELSE
        DBMS_OUTPUT.PUT_LINE('⚠️ WARNING: Expected 99.80%, got ' || v_after_avail || '%');
    END IF;
    
    -- Rollback the test change
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('');
    DBMS_OUTPUT.PUT_LINE('✓ Test changes rolled back');
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('❌ ERROR: ' || SQLERRM);
        ROLLBACK;
END;
/

PROMPT
PROMPT ============================================================================
PROMPT Verification Complete
PROMPT ============================================================================
PROMPT
PROMPT If you see "✅ SUCCESS: Trigger working correctly!" above, you're ready to go!
PROMPT
PROMPT Next: Test in the UI at http://localhost:3001/kpi/system-availability
PROMPT
PROMPT ============================================================================
