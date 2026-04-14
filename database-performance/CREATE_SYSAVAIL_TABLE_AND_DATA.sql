-- ============================================================================
-- CREATE SYSTEM_AVAILABILITY_WEEKLY TABLE + INITIALIZE DATA
-- ============================================================================
-- Purpose: Create complete System Availability tracking for Infrastructure & Applications
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Creator: Digital COE Gen AI Team - Amdocs
-- Date: February 16, 2026
-- ============================================================================

SET SERVEROUTPUT ON SIZE 1000000;
SET TIMING ON;

-- ============================================================================
-- STEP 1: CREATE TABLE
-- ============================================================================

PROMPT ==========================================;
PROMPT Creating SYSTEM_AVAILABILITY_WEEKLY table...
PROMPT ==========================================;

CREATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
    ID                  NUMBER(10) NOT NULL,
    SITE_CODE           VARCHAR2(10) NOT NULL,
    SITE_NAME           VARCHAR2(50) NOT NULL,
    SITE_VERSION        VARCHAR2(10) NOT NULL,
    COMPONENT_ID        VARCHAR2(50) NOT NULL,
    COMPONENT_NAME      VARCHAR2(100) NOT NULL,
    COMPONENT_CATEGORY  VARCHAR2(50),
    COMPONENT_TYPE      VARCHAR2(20) NOT NULL CHECK (COMPONENT_TYPE IN ('INFRASTRUCTURE', 'APPLICATION')),
    WEEK_START_DATE     DATE NOT NULL,
    WEEK_END_DATE       DATE NOT NULL,
    WEEK_LABEL          VARCHAR2(20) NOT NULL,
    WEEK_NUMBER         NUMBER(2),
    REPORT_MONTH        VARCHAR2(7) NOT NULL,
    DOWNTIME_MINUTES    NUMBER(10,2) DEFAULT 0 NOT NULL,
    TOTAL_MINUTES       NUMBER(10,2) DEFAULT 10080 NOT NULL,
    UPTIME_MINUTES      NUMBER(10,2),
    AVAILABILITY_PCT    NUMBER(5,2) DEFAULT 100.00,
    INCIDENT_COUNT      NUMBER(5) DEFAULT 0,
    SLA_TARGET          NUMBER(5,2) DEFAULT 99.50 NOT NULL,
    SLA_STATUS          VARCHAR2(10) CHECK (SLA_STATUS IN ('MET', 'BREACHED', 'WARNING')),
    CREATED_AT          TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    UPDATED_AT          TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CREATED_BY          VARCHAR2(50) DEFAULT USER,
    UPDATED_BY          VARCHAR2(50) DEFAULT USER,
    CONSTRAINT PK_SYSAVAIL_WEEKLY PRIMARY KEY (ID),
    CONSTRAINT UK_SYSAVAIL_WEEKLY UNIQUE (SITE_CODE, COMPONENT_ID, WEEK_START_DATE)
) TABLESPACE USERS;

PROMPT ✅ Table created successfully!

-- ============================================================================
-- STEP 2: CREATE SEQUENCE
-- ============================================================================

PROMPT Creating sequence for ID generation...

CREATE SEQUENCE CBS_OWNER.SEQ_SYSAVAIL_WEEKLY
    START WITH 1
    INCREMENT BY 1
    NOCACHE
    NOCYCLE;

PROMPT ✅ Sequence created!

-- ============================================================================
-- STEP 3: CREATE INDEXES
-- ============================================================================

PROMPT Creating performance indexes...

-- Index for date-based queries
CREATE INDEX CBS_OWNER.IDX_SYSAVAIL_DATES 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (SITE_CODE, WEEK_START_DATE DESC)
TABLESPACE USERS;

-- Index for component lookups
CREATE INDEX CBS_OWNER.IDX_SYSAVAIL_COMPONENT 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (COMPONENT_ID, WEEK_START_DATE DESC)
TABLESPACE USERS;

-- Index for monthly aggregations
CREATE INDEX CBS_OWNER.IDX_SYSAVAIL_MONTH 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (SITE_CODE, REPORT_MONTH, COMPONENT_TYPE)
TABLESPACE USERS;

PROMPT ✅ Indexes created!

-- ============================================================================
-- STEP 4: CREATE AUTO-CALCULATION TRIGGER
-- ============================================================================

PROMPT Creating auto-calculation trigger...

CREATE OR REPLACE TRIGGER CBS_OWNER.TRG_SYSAVAIL_AUTO_CALC
  BEFORE INSERT OR UPDATE ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
  FOR EACH ROW
BEGIN
  -- Set default values if not provided
  IF :NEW.TOTAL_MINUTES IS NULL OR :NEW.TOTAL_MINUTES = 0 THEN
    :NEW.TOTAL_MINUTES := 10080; -- 7 days in minutes
  END IF;
  
  IF :NEW.SLA_TARGET IS NULL THEN
    :NEW.SLA_TARGET := 99.50;
  END IF;
  
  -- Calculate uptime from downtime
  :NEW.UPTIME_MINUTES := :NEW.TOTAL_MINUTES - :NEW.DOWNTIME_MINUTES;
  
  -- Calculate availability percentage
  IF :NEW.TOTAL_MINUTES > 0 THEN
    :NEW.AVAILABILITY_PCT := ROUND(
      ((:NEW.TOTAL_MINUTES - :NEW.DOWNTIME_MINUTES) / :NEW.TOTAL_MINUTES) * 100, 
      2
    );
  ELSE
    :NEW.AVAILABILITY_PCT := 100.00;
  END IF;
  
  -- Determine SLA status
  IF :NEW.AVAILABILITY_PCT >= :NEW.SLA_TARGET THEN
    :NEW.SLA_STATUS := 'MET';
  ELSIF :NEW.AVAILABILITY_PCT >= (:NEW.SLA_TARGET - 0.5) THEN
    :NEW.SLA_STATUS := 'WARNING';
  ELSE
    :NEW.SLA_STATUS := 'BREACHED';
  END IF;
  
  -- Update timestamps
  IF INSERTING THEN
    :NEW.CREATED_AT := SYSTIMESTAMP;
    :NEW.CREATED_BY := USER;
  END IF;
  
  :NEW.UPDATED_AT := SYSTIMESTAMP;
  :NEW.UPDATED_BY := USER;
END;
/

PROMPT ✅ Trigger created!

-- ============================================================================
-- STEP 5: INITIALIZE DATA FOR LAST 4 WEEKS
-- ============================================================================

PROMPT 
PROMPT ==========================================;
PROMPT INITIALIZING DATA FOR LAST 4 WEEKS...
PROMPT ==========================================;

-- Week dates (Sun-Sat, descending from most recent)
DECLARE
    v_id NUMBER := 1;
    
    -- Define week ranges (Week 1 = most recent, Week 4 = oldest)
    TYPE week_rec IS RECORD (
        start_date DATE,
        end_date DATE,
        week_label VARCHAR2(20),
        week_num NUMBER,
        report_month VARCHAR2(7)
    );
    TYPE week_table IS TABLE OF week_rec INDEX BY PLS_INTEGER;
    v_weeks week_table;
    
    -- Site definitions
    TYPE site_rec IS RECORD (
        site_code VARCHAR2(10),
        site_name VARCHAR2(50),
        site_version VARCHAR2(10)
    );
    TYPE site_table IS TABLE OF site_rec INDEX BY PLS_INTEGER;
    v_sites site_table;
    
    -- Infrastructure components for ALL sites
    TYPE component_rec IS RECORD (
        component_id VARCHAR2(50),
        component_name VARCHAR2(100),
        component_category VARCHAR2(50)
    );
    TYPE component_table IS TABLE OF component_rec INDEX BY PLS_INTEGER;
    v_infra component_table;
    v_apps component_table;
    
BEGIN
    -- Define weeks (adjust dates to match current calendar - assume today is Feb 16, 2026)
    -- Week 1: Feb 9-15 (most recent)
    v_weeks(1).start_date := TO_DATE('2026-02-09', 'YYYY-MM-DD');
    v_weeks(1).end_date := TO_DATE('2026-02-15', 'YYYY-MM-DD');
    v_weeks(1).week_label := 'Week 1';
    v_weeks(1).week_num := 7;  -- ISO week number
    v_weeks(1).report_month := '2026-02';
    
    -- Week 2: Feb 2-8
    v_weeks(2).start_date := TO_DATE('2026-02-02', 'YYYY-MM-DD');
    v_weeks(2).end_date := TO_DATE('2026-02-08', 'YYYY-MM-DD');
    v_weeks(2).week_label := 'Week 2';
    v_weeks(2).week_num := 6;
    v_weeks(2).report_month := '2026-02';
    
    -- Week 3: Jan 26 - Feb 1
    v_weeks(3).start_date := TO_DATE('2026-01-26', 'YYYY-MM-DD');
    v_weeks(3).end_date := TO_DATE('2026-02-01', 'YYYY-MM-DD');
    v_weeks(3).week_label := 'Week 3';
    v_weeks(3).week_num := 5;
    v_weeks(3).report_month := '2026-01';
    
    -- Week 4: Jan 19-25
    v_weeks(4).start_date := TO_DATE('2026-01-19', 'YYYY-MM-DD');
    v_weeks(4).end_date := TO_DATE('2026-01-25', 'YYYY-MM-DD');
    v_weeks(4).week_label := 'Week 4';
    v_weeks(4).week_num := 4;
    v_weeks(4).report_month := '2026-01';
    
    -- Define sites
    v_sites(1).site_code := 'DC';
    v_sites(1).site_name := 'DC';
    v_sites(1).site_version := '3.7';
    
    v_sites(2).site_code := 'JAM';
    v_sites(2).site_name := 'JAM';
    v_sites(2).site_version := '5.0';
    
    v_sites(3).site_code := 'BAR';
    v_sites(3).site_name := 'BAR';
    v_sites(3).site_version := '3.5';
    
    -- Define Infrastructure components (35 total)
    v_infra(1).component_id := 'sdp'; v_infra(1).component_name := 'SDP'; v_infra(1).component_category := 'database';
    v_infra(2).component_id := 'cust'; v_infra(2).component_name := 'CUST'; v_infra(2).component_category := 'database';
    v_infra(3).component_id := 'ctlg'; v_infra(3).component_name := 'CTLG'; v_infra(3).component_category := 'database';
    v_infra(4).component_id := 'blus'; v_infra(4).component_name := 'BLUS'; v_infra(4).component_category := 'database';
    v_infra(5).component_id := 'upm-db'; v_infra(5).component_name := 'UPM DB'; v_infra(5).component_category := 'database';
    v_infra(6).component_id := 'roaming-db'; v_infra(6).component_name := 'Roaming DB'; v_infra(6).component_category := 'database';
    v_infra(7).component_id := 'sapi'; v_infra(7).component_name := 'SAPI'; v_infra(7).component_category := 'database';
    v_infra(8).component_id := 'rht'; v_infra(8).component_name := 'RHT'; v_infra(8).component_category := 'database';
    v_infra(9).component_id := 'fe1'; v_infra(9).component_name := 'FE1'; v_infra(9).component_category := 'feNode';
    v_infra(10).component_id := 'fe2'; v_infra(10).component_name := 'FE2'; v_infra(10).component_category := 'feNode';
    v_infra(11).component_id := 'fe3'; v_infra(11).component_name := 'FE3'; v_infra(11).component_category := 'feNode';
    v_infra(12).component_id := 'fe4'; v_infra(12).component_name := 'FE4'; v_infra(12).component_category := 'feNode';
    v_infra(13).component_id := 'be1'; v_infra(13).component_name := 'BE1'; v_infra(13).component_category := 'beNode';
    v_infra(14).component_id := 'be2'; v_infra(14).component_name := 'BE2'; v_infra(14).component_category := 'beNode';
    v_infra(15).component_id := 'be3'; v_infra(15).component_name := 'BE3'; v_infra(15).component_category := 'beNode';
    v_infra(16).component_id := 'be4'; v_infra(16).component_name := 'BE4'; v_infra(16).component_category := 'beNode';
    v_infra(17).component_id := 'sgu'; v_infra(17).component_name := 'SGU'; v_infra(17).component_category := 'sgu';
    v_infra(18).component_id := 'sgu-1a'; v_infra(18).component_name := 'SGU 1a'; v_infra(18).component_category := 'sgu';
    v_infra(19).component_id := 'sgu-1b'; v_infra(19).component_name := 'SGU 1b'; v_infra(19).component_category := 'sgu';
    v_infra(20).component_id := 'ncuif'; v_infra(20).component_name := 'Ncuif'; v_infra(20).component_category := 'ratingCharging';
    v_infra(21).component_id := 'billing'; v_infra(21).component_name := 'Billing'; v_infra(21).component_category := 'beNode';
    v_infra(22).component_id := 'ures'; v_infra(22).component_name := 'UREs'; v_infra(22).component_category := 'ure';
    v_infra(23).component_id := 'dslu'; v_infra(23).component_name := 'DSLU'; v_infra(23).component_category := 'ure';
    v_infra(24).component_id := 'slu'; v_infra(24).component_name := 'SLU'; v_infra(24).component_category := 'ure';
    v_infra(25).component_id := 'eci'; v_infra(25).component_name := 'ECI'; v_infra(25).component_category := 'ure';
    v_infra(26).component_id := 'ussd-gw'; v_infra(26).component_name := 'USSD GW'; v_infra(26).component_category := 'ussdGateway';
    v_infra(27).component_id := 'ccs-cms'; v_infra(27).component_name := 'CCS/CMS'; v_infra(27).component_category := 'ccsIvr';
    v_infra(28).component_id := 'asu'; v_infra(28).component_name := 'ASU'; v_infra(28).component_category := 'ccsIvr';
    v_infra(29).component_id := 'ivr'; v_infra(29).component_name := 'IVR'; v_infra(29).component_category := 'ccsIvr';
    v_infra(30).component_id := 'dtr-db'; v_infra(30).component_name := 'DTR DB'; v_infra(30).component_category := 'dtr';
    v_infra(31).component_id := 'dtr-app'; v_infra(31).component_name := 'DTR App'; v_infra(31).component_category := 'dtr';
    v_infra(32).component_id := 'rc1'; v_infra(32).component_name := 'RC1'; v_infra(32).component_category := 'ratingCharging';
    v_infra(33).component_id := 'rc2'; v_infra(33).component_name := 'RC2'; v_infra(33).component_category := 'ratingCharging';
    v_infra(34).component_id := 'upm'; v_infra(34).component_name := 'UPM'; v_infra(34).component_category := 'beNode';
    v_infra(35).component_id := 'roaming-platform'; v_infra(35).component_name := 'Roaming Platform'; v_infra(35).component_category := 'beNode';
    
    -- Define Application components (16 total)
    v_apps(1).component_id := 'siu'; v_apps(1).component_name := 'SIU'; v_apps(1).component_category := NULL;
    v_apps(2).component_id := 'sim-mgmt'; v_apps(2).component_name := 'SIM Management'; v_apps(2).component_category := NULL;
    v_apps(3).component_id := 'payment-gw'; v_apps(3).component_name := 'Payment Gateway'; v_apps(3).component_category := NULL;
    v_apps(4).component_id := 'recharge-api'; v_apps(4).component_name := 'Recharge API'; v_apps(4).component_category := NULL;
    v_apps(5).component_id := 'order-mgmt'; v_apps(5).component_name := 'Order Management'; v_apps(5).component_category := NULL;
    v_apps(6).component_id := 'notification-service'; v_apps(6).component_name := 'Notification Service'; v_apps(6).component_category := NULL;
    v_apps(7).component_id := 'crm-portal'; v_apps(7).component_name := 'CRM Portal'; v_apps(7).component_category := NULL;
    v_apps(8).component_id := 'selfcare-portal'; v_apps(8).component_name := 'Self-Care Portal'; v_apps(8).component_category := NULL;
    v_apps(9).component_id := 'api-gateway'; v_apps(9).component_name := 'API Gateway'; v_apps(9).component_category := NULL;
    v_apps(10).component_id := 'reporting-service'; v_apps(10).component_name := 'Reporting Service'; v_apps(10).component_category := NULL;
    v_apps(11).component_id := 'batch-jobs'; v_apps(11).component_name := 'Batch Jobs Engine'; v_apps(11).component_category := NULL;
    v_apps(12).component_id := 'reconciliation'; v_apps(12).component_name := 'Reconciliation Service'; v_apps(12).component_category := NULL;
    v_apps(13).component_id := 'fraud-detection'; v_apps(13).component_name := 'Fraud Detection'; v_apps(13).component_category := NULL;
    v_apps(14).component_id := 'data-sync'; v_apps(14).component_name := 'Data Sync Service'; v_apps(14).component_category := NULL;
    v_apps(15).component_id := 'analytics-engine'; v_apps(15).component_name := 'Analytics Engine'; v_apps(15).component_category := NULL;
    v_apps(16).component_id := 'audit-logger'; v_apps(16).component_name := 'Audit Logger'; v_apps(16).component_category := NULL;
    
BEGIN
    DBMS_OUTPUT.PUT_LINE('Inserting data for 3 sites x (35 infra + 16 apps) x 4 weeks = 612 records...');
    
    -- Loop through sites
    FOR site_idx IN 1..v_sites.COUNT LOOP
        DBMS_OUTPUT.PUT_LINE('  Processing site: ' || v_sites(site_idx).site_name);
        
        -- Loop through weeks
        FOR week_idx IN 1..v_weeks.COUNT LOOP
            
            -- Insert infrastructure components
            FOR comp_idx IN 1..v_infra.COUNT LOOP
                INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
                    ID, SITE_CODE, SITE_NAME, SITE_VERSION,
                    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
                    WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
                    DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
                ) VALUES (
                    v_id,
                    v_sites(site_idx).site_code,
                    v_sites(site_idx).site_name,
                    v_sites(site_idx).site_version,
                    v_infra(comp_idx).component_id,
                    v_infra(comp_idx).component_name,
                    v_infra(comp_idx).component_category,
                    'INFRASTRUCTURE',
                    v_weeks(week_idx).start_date,
                    v_weeks(week_idx).end_date,
                    v_weeks(week_idx).week_label,
                    v_weeks(week_idx).week_num,
                    v_weeks(week_idx).report_month,
                    0,      -- Default: no downtime
                    10080,  -- Total minutes in a week
                    99.50   -- SLA target
                );
                v_id := v_id + 1;
            END LOOP;
            
            -- Insert application components
            FOR comp_idx IN 1..v_apps.COUNT LOOP
                INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
                    ID, SITE_CODE, SITE_NAME, SITE_VERSION,
                    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
                    WEEK_START_DATE, WEEK_END_DATE, WEEK_LABEL, WEEK_NUMBER, REPORT_MONTH,
                    DOWNTIME_MINUTES, TOTAL_MINUTES, SLA_TARGET
                ) VALUES (
                    v_id,
                    v_sites(site_idx).site_code,
                    v_sites(site_idx).site_name,
                    v_sites(site_idx).site_version,
                    v_apps(comp_idx).component_id,
                    v_apps(comp_idx).component_name,
                    v_apps(comp_idx).component_category,
                    'APPLICATION',
                    v_weeks(week_idx).start_date,
                    v_weeks(week_idx).end_date,
                    v_weeks(week_idx).week_label,
                    v_weeks(week_idx).week_num,
                    v_weeks(week_idx).report_month,
                    0,      -- Default: no downtime
                    10080,  -- Total minutes in a week
                    99.50   -- SLA target
                );
                v_id := v_id + 1;
            END LOOP;
            
        END LOOP;
        
    END LOOP;
    
    COMMIT;
    
    DBMS_OUTPUT.PUT_LINE('✅ Inserted ' || (v_id - 1) || ' records successfully!');
END;
/

-- ============================================================================
-- STEP 6: GATHER STATISTICS
-- ============================================================================

PROMPT 
PROMPT Gathering optimizer statistics...

BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname          => 'CBS_OWNER',
        tabname          => 'SYSTEM_AVAILABILITY_WEEKLY',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
        cascade          => TRUE,
        degree           => 4
    );
    DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered!');
END;
/

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

PROMPT 
PROMPT ==========================================;
PROMPT VERIFICATION REPORT
PROMPT ==========================================;

-- Table info
SELECT 
    table_name,
    num_rows,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name = 'SYSTEM_AVAILABILITY_WEEKLY';

-- Sample data by site
PROMPT 
PROMPT Data Distribution by Site:
SELECT 
    SITE_CODE,
    COMPONENT_TYPE,
    COUNT(*) AS RECORD_COUNT,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENT_COUNT,
    COUNT(DISTINCT WEEK_START_DATE) AS WEEK_COUNT
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, COMPONENT_TYPE
ORDER BY SITE_CODE, COMPONENT_TYPE;

-- Verify trigger auto-calculations
PROMPT 
PROMPT Sample Records (verify auto-calculated fields):
SELECT 
    SITE_CODE,
    COMPONENT_NAME,
    COMPONENT_TYPE,
    TO_CHAR(WEEK_START_DATE, 'YYYY-MM-DD') AS WEEK_START,
    DOWNTIME_MINUTES,
    UPTIME_MINUTES,
    AVAILABILITY_PCT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE ROWNUM <= 10
ORDER BY WEEK_START_DATE DESC, COMPONENT_NAME;

-- Check most recent week
PROMPT 
PROMPT Most Recent Week (Week 1 - Feb 9-15):
SELECT 
    SITE_CODE,
    COMPONENT_TYPE,
    COUNT(*) AS components,
    MIN(AVAILABILITY_PCT) AS min_avail,
    MAX(AVAILABILITY_PCT) AS max_avail,
    AVG(AVAILABILITY_PCT) AS avg_avail
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = (SELECT MAX(WEEK_START_DATE) FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY)
GROUP BY SITE_CODE, COMPONENT_TYPE
ORDER BY SITE_CODE, COMPONENT_TYPE;

PROMPT 
PROMPT ==========================================;
PROMPT ✅ TABLE CREATION & INITIALIZATION COMPLETE!
PROMPT ==========================================;
PROMPT 
PROMPT Summary:
PROMPT   - Table: CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
PROMPT   - Sites: 3 (DC, JAM, BAR)
PROMPT   - Components: 51 per site (35 infra + 16 apps)
PROMPT   - Weeks: 4 (Jan 19 - Feb 15, 2026)
PROMPT   - Total Records: 612
PROMPT   - Trigger: TRG_SYSAVAIL_AUTO_CALC (auto-calculates availability)
PROMPT   - Indexes: 3 (dates, component, month)
PROMPT 
PROMPT Next Steps:
PROMPT   1. Reload System Availability page in UI
PROMPT   2. Test downtime editing functionality
PROMPT   3. Verify auto-calculation works
PROMPT ==========================================;
