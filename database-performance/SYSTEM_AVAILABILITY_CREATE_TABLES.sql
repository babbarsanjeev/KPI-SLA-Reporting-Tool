-- ============================================================================
-- SYSTEM AVAILABILITY - DATABASE TABLE CREATION (SIMPLIFIED)
-- Purpose: Create tables for System Availability - Weekly Data
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Start Date: Week 1 of January 2026
-- Default: 100% availability for all components
-- Creator: Digital COE Gen AI Team - Amdocs
-- ============================================================================

PROMPT ============================================================================
PROMPT Creating SYSTEM_AVAILABILITY_WEEKLY table
PROMPT ============================================================================
PROMPT

-- Main table for weekly system availability data
CREATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
    -- Primary Key
    ID NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    
    -- Site & Component Identification
    SITE_CODE VARCHAR2(10) NOT NULL,           -- DC, JAM, BAR, ANU
    SITE_NAME VARCHAR2(50) NOT NULL,           -- Full site name
    SITE_VERSION VARCHAR2(10),                 -- Version (3.7, 5.0, etc.)
    COMPONENT_ID VARCHAR2(50) NOT NULL,        -- dc-sdp, dc-cust, jam-app1, etc.
    COMPONENT_NAME VARCHAR2(100) NOT NULL,     -- SDP, CUST, Application Name
    COMPONENT_CATEGORY VARCHAR2(50),           -- database, feNode, beNode, etc.
    COMPONENT_TYPE VARCHAR2(20) NOT NULL,      -- 'INFRASTRUCTURE' or 'APPLICATION'
    
    -- Week Identification
    WEEK_START_DATE DATE NOT NULL,             -- Monday of the week
    WEEK_END_DATE DATE NOT NULL,               -- Sunday of the week
    WEEK_NUMBER NUMBER(2) NOT NULL,            -- Week 1-4 of month
    WEEK_LABEL VARCHAR2(20) NOT NULL,          -- 'W1-Jan', 'W2-Jan', etc.
    REPORT_MONTH VARCHAR2(7) NOT NULL,         -- YYYY-MM for grouping
    REPORT_YEAR NUMBER(4) NOT NULL,            -- Year
    
    -- Availability Metrics
    AVAILABILITY_PCT NUMBER(5,2) DEFAULT 100.00 NOT NULL,  -- Default 100%
    DOWNTIME_MINUTES NUMBER(10,2) DEFAULT 0,    -- Downtime in minutes
    TOTAL_MINUTES NUMBER(10,2) DEFAULT 10080,   -- 7 days * 24 hours * 60 min
    UPTIME_MINUTES NUMBER(10,2),                -- Calculated: TOTAL - DOWNTIME
    INCIDENT_COUNT NUMBER DEFAULT 0,            -- Number of incidents
    
    -- SLA Compliance
    SLA_TARGET NUMBER(5,2) DEFAULT 99.5,        -- Target availability %
    SLA_STATUS VARCHAR2(20) DEFAULT 'MET',      -- 'MET', 'BREACHED', 'WARNING'
    
    -- Metadata
    CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CREATED_BY VARCHAR2(50) DEFAULT USER,
    LAST_UPDATED_BY VARCHAR2(50) DEFAULT USER,
    
    -- Constraints
    CONSTRAINT CHK_SYSAVAIL_PCT CHECK (AVAILABILITY_PCT BETWEEN 0 AND 100),
    CONSTRAINT CHK_SYSAVAIL_TYPE CHECK (COMPONENT_TYPE IN ('INFRASTRUCTURE', 'APPLICATION')),
    CONSTRAINT CHK_SYSAVAIL_SLA_STATUS CHECK (SLA_STATUS IN ('MET', 'BREACHED', 'WARNING')),
    CONSTRAINT CHK_SYSAVAIL_WEEK CHECK (WEEK_NUMBER BETWEEN 1 AND 4),
    CONSTRAINT UNQ_SYSAVAIL_WEEKLY UNIQUE (SITE_CODE, COMPONENT_ID, WEEK_START_DATE)
);

PROMPT ✓ Table SYSTEM_AVAILABILITY_WEEKLY created successfully
PROMPT

-- ============================================================================
-- CREATE INDEXES FOR OPTIMAL PERFORMANCE
-- ============================================================================

PROMPT ============================================================================
PROMPT Creating indexes for optimal query performance
PROMPT ============================================================================
PROMPT

-- Index 1: Week-based queries (most common)
CREATE INDEX IDX_SYSAVAIL_WEEK_DATE 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (WEEK_START_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_WEEK_DATE created
PROMPT

-- Index 2: Site and week queries
CREATE INDEX IDX_SYSAVAIL_SITE_WEEK 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (SITE_CODE, WEEK_START_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_SITE_WEEK created
PROMPT

-- Index 3: Component-specific queries
CREATE INDEX IDX_SYSAVAIL_COMPONENT_WEEK 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (SITE_CODE, COMPONENT_ID, WEEK_START_DATE DESC) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_COMPONENT_WEEK created
PROMPT

-- Index 4: Month-based aggregation
CREATE INDEX IDX_SYSAVAIL_MONTH 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (REPORT_MONTH DESC, SITE_CODE) 
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_MONTH created
PROMPT

-- Index 5: SLA breach queries
CREATE INDEX IDX_SYSAVAIL_SLA 
ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (SLA_STATUS, WEEK_START_DATE DESC) 
WHERE SLA_STATUS != 'MET'
NOLOGGING;

PROMPT ✓ Index IDX_SYSAVAIL_SLA created
PROMPT

-- ============================================================================
-- CONVERT INDEXES TO LOGGING MODE
-- ============================================================================

PROMPT ============================================================================
PROMPT Converting indexes to LOGGING mode
PROMPT ============================================================================
PROMPT

ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_WEEK_DATE LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SITE_WEEK LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_COMPONENT_WEEK LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_MONTH LOGGING;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SLA LOGGING;

PROMPT ✓ All indexes converted to LOGGING mode
PROMPT

-- ============================================================================
-- CREATE TRIGGER FOR AUTOMATIC TIMESTAMP UPDATES
-- ============================================================================

PROMPT ============================================================================
PROMPT Creating trigger for automatic timestamp updates
PROMPT ============================================================================
PROMPT

CREATE OR REPLACE TRIGGER CBS_OWNER.TRG_SYSAVAIL_UPDATE_TIME
BEFORE UPDATE ON CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
FOR EACH ROW
BEGIN
    :NEW.UPDATED_AT := SYSTIMESTAMP;
    :NEW.LAST_UPDATED_BY := USER;
    
    -- Auto-calculate uptime minutes
    IF :NEW.TOTAL_MINUTES IS NOT NULL AND :NEW.DOWNTIME_MINUTES IS NOT NULL THEN
        :NEW.UPTIME_MINUTES := :NEW.TOTAL_MINUTES - :NEW.DOWNTIME_MINUTES;
    END IF;
    
    -- Auto-calculate SLA status
    IF :NEW.AVAILABILITY_PCT >= :NEW.SLA_TARGET THEN
        :NEW.SLA_STATUS := 'MET';
    ELSIF :NEW.AVAILABILITY_PCT >= (:NEW.SLA_TARGET - 0.5) THEN
        :NEW.SLA_STATUS := 'WARNING';
    ELSE
        :NEW.SLA_STATUS := 'BREACHED';
    END IF;
END;
/

PROMPT ✓ Trigger TRG_SYSAVAIL_UPDATE_TIME created
PROMPT

-- ============================================================================
-- CREATE HELPER VIEW FOR MONTHLY SUMMARY
-- ============================================================================

PROMPT ============================================================================
PROMPT Creating helper view for monthly summary
PROMPT ============================================================================
PROMPT

CREATE OR REPLACE VIEW CBS_OWNER.V_SYSAVAIL_MONTHLY_SUMMARY AS
SELECT 
    SITE_CODE,
    SITE_NAME,
    REPORT_MONTH,
    REPORT_YEAR,
    COMPONENT_TYPE,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENT_COUNT,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
    MIN(AVAILABILITY_PCT) AS MIN_AVAILABILITY,
    MAX(AVAILABILITY_PCT) AS MAX_AVAILABILITY,
    SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
    SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, SITE_NAME, REPORT_MONTH, REPORT_YEAR, COMPONENT_TYPE;

PROMPT ✓ View V_SYSAVAIL_MONTHLY_SUMMARY created
PROMPT

-- ============================================================================
-- GATHER STATISTICS
-- ============================================================================

PROMPT ============================================================================
PROMPT Gathering table and index statistics
PROMPT ============================================================================
PROMPT

EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_WEEKLY', CASCADE => TRUE);

PROMPT ✓ Statistics gathered successfully
PROMPT

-- ============================================================================
-- VERIFICATION
-- ============================================================================

PROMPT ============================================================================
PROMPT Verification - Check table structure
PROMPT ============================================================================
PROMPT

SELECT 
    'Table exists: SYSTEM_AVAILABILITY_WEEKLY' AS verification,
    'YES' AS status
FROM all_tables
WHERE owner = 'CBS_OWNER'
    AND table_name = 'SYSTEM_AVAILABILITY_WEEKLY';

PROMPT
PROMPT Indexes created:
PROMPT

SELECT 
    index_name,
    table_name,
    status,
    uniqueness,
    TO_CHAR(last_ddl_time, 'YYYY-MM-DD HH24:MI:SS') AS created_at
FROM all_indexes
WHERE owner = 'CBS_OWNER'
    AND table_name = 'SYSTEM_AVAILABILITY_WEEKLY'
ORDER BY index_name;

PROMPT
PROMPT ============================================================================
PROMPT TABLE CREATION COMPLETE
PROMPT ============================================================================
PROMPT
PROMPT Next Steps:
PROMPT 1. Run initialization script to populate Week 1 of January 2026
PROMPT 2. All components will be set to 100% availability by default
PROMPT 3. Update application code to query weekly data
PROMPT
PROMPT ============================================================================
