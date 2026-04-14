-- ============================================================================
-- SYSTEM AVAILABILITY - DATABASE MIGRATION SCRIPT
-- Purpose: Migrate System Availability from JSON to Oracle Database
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Date: February 18, 2026
-- Creator: Digital COE Gen AI Team - Amdocs
-- ============================================================================

-- ============================================================================
-- PHASE 1: CREATE DATABASE TABLES
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 1: Creating SYSTEM_AVAILABILITY_HIST table
PROMPT ============================================================================
PROMPT

-- Main table for system availability data
CREATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
    -- Primary Key
    ID NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    
    -- Site & Component Identification
    SITE_CODE VARCHAR2(10) NOT NULL,           -- DC, JAM, BAR, ANU
    SITE_NAME VARCHAR2(50) NOT NULL,           -- Full site name
    SITE_VERSION VARCHAR2(10),                 -- Version (3.7, 5.0, etc.)
    COMPONENT_ID VARCHAR2(50) NOT NULL,        -- dc-sdp, dc-cust, jam-app1, etc.
    COMPONENT_NAME VARCHAR2(100) NOT NULL,     -- SDP, CUST, Application Name
    COMPONENT_CATEGORY VARCHAR2(50),           -- database, feNode, beNode, ure, ccsIvr, etc.
    COMPONENT_TYPE VARCHAR2(20) NOT NULL,      -- 'INFRASTRUCTURE' or 'APPLICATION'
    
    -- Time Period
    REPORT_DATE DATE NOT NULL,                 -- Specific date (daily/weekly reports)
    REPORT_MONTH VARCHAR2(7) NOT NULL,         -- YYYY-MM for aggregation
    REPORT_WEEK VARCHAR2(7),                   -- WW-YYYY for weekly reports
    PERIOD_TYPE VARCHAR2(10) NOT NULL,         -- 'DAILY', 'WEEKLY', 'MONTHLY'
    WEEK_NUMBER NUMBER(2),                     -- Week 1-4 of month
    
    -- Availability Metrics
    AVAILABILITY_PCT NUMBER(5,2) NOT NULL,     -- 99.95
    DOWNTIME_MINUTES NUMBER(10,2) DEFAULT 0,   -- Total downtime in period
    TOTAL_MINUTES NUMBER(10,2) DEFAULT 0,      -- Total minutes in period
    UPTIME_MINUTES NUMBER(10,2),               -- Calculated: TOTAL - DOWNTIME
    INCIDENT_COUNT NUMBER DEFAULT 0,           -- Number of incidents
    
    -- SLA Compliance
    SLA_TARGET NUMBER(5,2) DEFAULT 99.5,       -- Target availability %
    SLA_STATUS VARCHAR2(20),                   -- 'MET', 'BREACHED', 'WARNING'
    
    -- Metadata
    CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CREATED_BY VARCHAR2(50) DEFAULT USER,
    DATA_SOURCE VARCHAR2(50) DEFAULT 'MANUAL',  -- MANUAL, AUTOMATED, MIGRATED
    
    -- Constraints
    CONSTRAINT CHK_SYSAVAIL_PCT CHECK (AVAILABILITY_PCT BETWEEN 0 AND 100),
    CONSTRAINT CHK_SYSAVAIL_PERIOD CHECK (PERIOD_TYPE IN ('DAILY', 'WEEKLY', 'MONTHLY')),
    CONSTRAINT CHK_SYSAVAIL_TYPE CHECK (COMPONENT_TYPE IN ('INFRASTRUCTURE', 'APPLICATION')),
    CONSTRAINT CHK_SYSAVAIL_SLA_STATUS CHECK (SLA_STATUS IN ('MET', 'BREACHED', 'WARNING', NULL)),
    CONSTRAINT UNQ_SYSAVAIL_RECORD UNIQUE (SITE_CODE, COMPONENT_ID, REPORT_DATE, PERIOD_TYPE)
);

PROMPT ✓ Table SYSTEM_AVAILABILITY_HIST created successfully
PROMPT

-- ============================================================================
-- PHASE 2: CREATE INDEXES
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 2: Creating indexes for optimal query performance
PROMPT ============================================================================
PROMPT

-- Index 1: Date-based queries (most common)
CREATE INDEX IDX_SYSAVAIL_DATE 
ON CBS_OWNER.SYSTEM_AVAILABILITY_HIST (REPORT_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_DATE created
PROMPT

-- Index 2: Monthly aggregation queries
CREATE INDEX IDX_SYSAVAIL_MONTH_SITE 
ON CBS_OWNER.SYSTEM_AVAILABILITY_HIST (REPORT_MONTH DESC, SITE_CODE) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_MONTH_SITE created
PROMPT

-- Index 3: Component-specific queries
CREATE INDEX IDX_SYSAVAIL_COMPONENT 
ON CBS_OWNER.SYSTEM_AVAILABILITY_HIST (SITE_CODE, COMPONENT_ID, REPORT_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_COMPONENT created
PROMPT

-- Index 4: Period type queries
CREATE INDEX IDX_SYSAVAIL_PERIOD 
ON CBS_OWNER.SYSTEM_AVAILABILITY_HIST (PERIOD_TYPE, REPORT_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_PERIOD created
PROMPT

-- Index 5: SLA breach queries
CREATE INDEX IDX_SYSAVAIL_SLA_STATUS 
ON CBS_OWNER.SYSTEM_AVAILABILITY_HIST (SLA_STATUS, REPORT_DATE DESC) 
WHERE SLA_STATUS IS NOT NULL
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_SLA_STATUS created
PROMPT

-- ============================================================================
-- PHASE 3: CONVERT INDEXES TO LOGGING MODE (BEST PRACTICE)
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 3: Converting indexes to LOGGING mode
PROMPT ============================================================================
PROMPT

ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_DATE LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_MONTH_SITE LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_COMPONENT LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_PERIOD LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SLA_STATUS LOGGING;

PROMPT ✓ All indexes converted to LOGGING mode
PROMPT

-- ============================================================================
-- PHASE 4: GATHER STATISTICS (CRITICAL!)
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 4: Gathering table and index statistics
PROMPT ============================================================================
PROMPT

EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_HIST', CASCADE => TRUE);

PROMPT ✓ Statistics gathered successfully
PROMPT

-- ============================================================================
-- PHASE 5: CREATE HELPER VIEW FOR EASY QUERYING
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 5: Creating helper view for monthly summary
PROMPT ============================================================================
PROMPT

CREATE OR REPLACE VIEW CBS_OWNER.V_SYSAVAIL_MONTHLY_SUMMARY AS
SELECT 
    SITE_CODE,
    SITE_NAME,
    REPORT_MONTH,
    COMPONENT_TYPE,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENT_COUNT,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
    MIN(AVAILABILITY_PCT) AS MIN_AVAILABILITY,
    MAX(AVAILABILITY_PCT) AS MAX_AVAILABILITY,
    SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
    SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
WHERE PERIOD_TYPE = 'MONTHLY'
GROUP BY SITE_CODE, SITE_NAME, REPORT_MONTH, COMPONENT_TYPE;

PROMPT ✓ View V_SYSAVAIL_MONTHLY_SUMMARY created
PROMPT

-- ============================================================================
-- PHASE 6: CREATE DATA RETENTION POLICY
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 6: Creating data retention and archive procedures
PROMPT ============================================================================
PROMPT

-- Archive table for data older than 5 years (optional)
CREATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_HIST_ARCHIVE (
    ID NUMBER PRIMARY KEY,
    SITE_CODE VARCHAR2(10),
    SITE_NAME VARCHAR2(50),
    COMPONENT_ID VARCHAR2(50),
    COMPONENT_NAME VARCHAR2(100),
    COMPONENT_CATEGORY VARCHAR2(50),
    COMPONENT_TYPE VARCHAR2(20),
    REPORT_DATE DATE,
    REPORT_MONTH VARCHAR2(7),
    AVAILABILITY_PCT NUMBER(5,2),
    DOWNTIME_MINUTES NUMBER(10,2),
    INCIDENT_COUNT NUMBER,
    ARCHIVED_AT TIMESTAMP DEFAULT SYSTIMESTAMP
);

PROMPT ✓ Archive table created
PROMPT

-- Procedure to archive old data (run monthly)
CREATE OR REPLACE PROCEDURE CBS_OWNER.ARCHIVE_OLD_SYSAVAIL_DATA AS
    v_archived_count NUMBER := 0;
BEGIN
    -- Archive data older than 5 years
    INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_HIST_ARCHIVE
    SELECT 
        ID, SITE_CODE, SITE_NAME, COMPONENT_ID, COMPONENT_NAME,
        COMPONENT_CATEGORY, COMPONENT_TYPE, REPORT_DATE, REPORT_MONTH,
        AVAILABILITY_PCT, DOWNTIME_MINUTES, INCIDENT_COUNT,
        SYSTIMESTAMP
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
    WHERE REPORT_DATE < ADD_MONTHS(TRUNC(SYSDATE), -60); -- 5 years
    
    v_archived_count := SQL%ROWCOUNT;
    
    -- Delete archived records
    DELETE FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
    WHERE REPORT_DATE < ADD_MONTHS(TRUNC(SYSDATE), -60);
    
    COMMIT;
    
    DBMS_OUTPUT.PUT_LINE('Archived ' || v_archived_count || ' records older than 5 years');
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;
/

PROMPT ✓ Archive procedure created
PROMPT

-- ============================================================================
-- PHASE 7: VERIFICATION QUERIES
-- ============================================================================

PROMPT ============================================================================
PROMPT PHASE 7: Verification - Check table structure
PROMPT ============================================================================
PROMPT

SELECT 
    'Table exists: SYSTEM_AVAILABILITY_HIST' AS verification,
    'YES' AS status
FROM all_tables
WHERE owner = 'CBS_OWNER'
    AND table_name = 'SYSTEM_AVAILABILITY_HIST';

PROMPT
PROMPT Indexes created:
PROMPT

SELECT 
    index_name,
    table_name,
    status,
    num_rows,
    TO_CHAR(last_analyzed, 'YYYY-MM-DD HH24:MI:SS') AS last_analyzed
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND table_name = 'SYSTEM_AVAILABILITY_HIST'
ORDER BY index_name;

PROMPT
PROMPT ============================================================================
PROMPT PHASE 8: SAMPLE DATA INSERT (FOR TESTING)
PROMPT ============================================================================
PROMPT
PROMPT Inserting sample data for current month to test...
PROMPT

-- Insert sample monthly data for DC site (current month)
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    REPORT_DATE, REPORT_MONTH, PERIOD_TYPE,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, INCIDENT_COUNT,
    SLA_TARGET, SLA_STATUS, DATA_SOURCE
) VALUES (
    'DC', 'DC', '3.7',
    'dc-sdp', 'SDP', 'database', 'INFRASTRUCTURE',
    TRUNC(SYSDATE, 'MM'), TO_CHAR(SYSDATE, 'YYYY-MM'), 'MONTHLY',
    100.00, 0, 44640, 0,  -- 31 days * 24 hours * 60 min = 44640 min
    99.5, 'MET', 'MANUAL'
);

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    REPORT_DATE, REPORT_MONTH, PERIOD_TYPE,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, INCIDENT_COUNT,
    SLA_TARGET, SLA_STATUS, DATA_SOURCE
) VALUES (
    'DC', 'DC', '3.7',
    'dc-cust', 'CUST', 'database', 'INFRASTRUCTURE',
    TRUNC(SYSDATE, 'MM'), TO_CHAR(SYSDATE, 'YYYY-MM'), 'MONTHLY',
    100.00, 0, 44640, 0,
    99.5, 'MET', 'MANUAL'
);

COMMIT;

PROMPT ✓ Sample data inserted for testing
PROMPT

-- Test query
SELECT 
    SITE_CODE,
    COMPONENT_NAME,
    REPORT_MONTH,
    AVAILABILITY_PCT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
WHERE ROWNUM <= 5;

PROMPT
PROMPT ============================================================================
PROMPT MIGRATION SCRIPT COMPLETE
PROMPT ============================================================================
PROMPT
PROMPT Next Steps:
PROMPT 1. Review table structure above
PROMPT 2. Run data migration script (separate Node.js script)
PROMPT 3. Update application code to query database
PROMPT 4. Test thoroughly
PROMPT 5. Keep JSON as backup
PROMPT
PROMPT ============================================================================
