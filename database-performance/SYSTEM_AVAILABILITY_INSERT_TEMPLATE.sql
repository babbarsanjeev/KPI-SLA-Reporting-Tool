-- ============================================================================
-- SYSTEM AVAILABILITY - WEEKLY DATA INSERTION TEMPLATE
-- Purpose: Template for inserting new weekly availability data
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- Instructions: Copy this template and update values for each new week
-- Creator: Digital COE Gen AI Team - Amdocs
-- ============================================================================

-- ============================================================================
-- INSTRUCTIONS FOR USE
-- ============================================================================
-- 1. Copy this template
-- 2. Update the week dates (WEEK_START_DATE, WEEK_END_DATE)
-- 3. Update WEEK_NUMBER (1-4 for weeks of the month)
-- 4. Update WEEK_LABEL (e.g., 'W2-Jan', 'W3-Jan', 'W4-Jan', 'W1-Feb')
-- 5. Update REPORT_MONTH (format: 'YYYY-MM')
-- 6. Update REPORT_YEAR
-- 7. Update AVAILABILITY_PCT for components with downtime
-- 8. Calculate DOWNTIME_MINUTES if availability < 100%
--    Formula: DOWNTIME_MINUTES = 10080 * (1 - AVAILABILITY_PCT/100)
-- 9. Update INCIDENT_COUNT if there were incidents
-- 10. Run the script
-- ============================================================================

-- ============================================================================
-- EXAMPLE: WEEK 2 OF JANUARY 2026 (January 13-19, 2026)
-- ============================================================================

PROMPT ============================================================================
PROMPT Inserting Week 2 of January 2026
PROMPT ============================================================================
PROMPT

-- Example: DC-SDP with 99.90% availability (10.08 minutes downtime)
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL,
    REPORT_MONTH, REPORT_YEAR,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES,
    INCIDENT_COUNT, SLA_TARGET, SLA_STATUS
) VALUES (
    'DC',                           -- SITE_CODE
    'DC',                           -- SITE_NAME
    '3.7',                          -- SITE_VERSION
    'dc-sdp',                       -- COMPONENT_ID
    'SDP',                          -- COMPONENT_NAME
    'database',                     -- COMPONENT_CATEGORY
    'INFRASTRUCTURE',               -- COMPONENT_TYPE
    TO_DATE('2026-01-13', 'YYYY-MM-DD'),  -- WEEK_START_DATE (Monday)
    TO_DATE('2026-01-19', 'YYYY-MM-DD'),  -- WEEK_END_DATE (Sunday)
    2,                              -- WEEK_NUMBER (2nd week of month)
    'W2-Jan',                       -- WEEK_LABEL
    '2026-01',                      -- REPORT_MONTH
    2026,                           -- REPORT_YEAR
    99.90,                          -- AVAILABILITY_PCT (update this)
    10.08,                          -- DOWNTIME_MINUTES (10080 * 0.001 = 10.08)
    10080,                          -- TOTAL_MINUTES (always 7 days * 24 hrs * 60 min)
    10069.92,                       -- UPTIME_MINUTES (10080 - 10.08)
    1,                              -- INCIDENT_COUNT (update this)
    99.5,                           -- SLA_TARGET
    'MET'                           -- SLA_STATUS (auto-calculated by trigger)
);

-- Example: DC-CUST with 100% availability
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL,
    REPORT_MONTH, REPORT_YEAR,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES,
    INCIDENT_COUNT, SLA_TARGET, SLA_STATUS
) VALUES (
    'DC', 'DC', '3.7',
    'dc-cust', 'CUST', 'database', 'INFRASTRUCTURE',
    TO_DATE('2026-01-13', 'YYYY-MM-DD'), TO_DATE('2026-01-19', 'YYYY-MM-DD'),
    2, 'W2-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080,
    0, 99.5, 'MET'
);

-- Repeat for all other components...

COMMIT;

PROMPT ✓ Week 2 data inserted successfully
PROMPT

-- ============================================================================
-- AVAILABILITY CALCULATION REFERENCE
-- ============================================================================
-- Total Minutes in a Week: 10,080 minutes (7 days * 24 hours * 60 minutes)
--
-- To calculate DOWNTIME_MINUTES from AVAILABILITY_PCT:
--   DOWNTIME_MINUTES = 10080 * (1 - AVAILABILITY_PCT/100)
--
-- Examples:
--   100.00% availability = 0 minutes downtime
--   99.90% availability = 10.08 minutes downtime
--   99.50% availability = 50.4 minutes downtime
--   99.00% availability = 100.8 minutes downtime
--   95.00% availability = 504 minutes downtime (8.4 hours)
--
-- To calculate AVAILABILITY_PCT from DOWNTIME_MINUTES:
--   AVAILABILITY_PCT = 100 * (1 - DOWNTIME_MINUTES/10080)
--
-- Examples:
--   0 minutes downtime = 100.00%
--   10 minutes downtime = 99.90%
--   60 minutes downtime = 99.40%
--   120 minutes downtime = 98.81%
-- ============================================================================

-- ============================================================================
-- SLA STATUS CALCULATION
-- ============================================================================
-- The trigger automatically calculates SLA_STATUS based on AVAILABILITY_PCT:
--
--   AVAILABILITY_PCT >= SLA_TARGET (99.5%)        → 'MET'
--   AVAILABILITY_PCT >= (SLA_TARGET - 0.5) (99.0%) → 'WARNING'
--   AVAILABILITY_PCT < 99.0%                       → 'BREACHED'
--
-- You don't need to set SLA_STATUS manually; it's auto-calculated.
-- ============================================================================

-- ============================================================================
-- BULK INSERT TEMPLATE FOR ALL DC COMPONENTS AT 100%
-- ============================================================================
-- Use this when all components are at 100% for the week:

/*
-- Update these values for each new week:
DEFINE week_start = '2026-01-20'
DEFINE week_end = '2026-01-26'
DEFINE week_num = 3
DEFINE week_label = 'W3-Jan'
DEFINE report_month = '2026-01'
DEFINE report_year = 2026

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'DC', 'DC', '3.7',
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('&week_start', 'YYYY-MM-DD'), TO_DATE('&week_end', 'YYYY-MM-DD'),
    &week_num, '&week_label', '&report_month', &report_year,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')  -- Copy from Week 1
AND SITE_CODE = 'DC';

COMMIT;
*/

-- ============================================================================
-- UPDATE EXISTING WEEK DATA
-- ============================================================================
-- Use this to update availability for a component in an existing week:

/*
UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
SET 
    AVAILABILITY_PCT = 99.85,                                    -- Update availability
    DOWNTIME_MINUTES = 10080 * (1 - 99.85/100),                -- Auto-calculate downtime
    UPTIME_MINUTES = 10080 - (10080 * (1 - 99.85/100)),        -- Auto-calculate uptime
    INCIDENT_COUNT = 2                                           -- Update incident count
WHERE SITE_CODE = 'DC'
  AND COMPONENT_ID = 'dc-sdp'
  AND WEEK_START_DATE = TO_DATE('2026-01-13', 'YYYY-MM-DD');

COMMIT;
*/

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check data for a specific week
/*
SELECT 
    SITE_CODE,
    COMPONENT_ID,
    COMPONENT_NAME,
    AVAILABILITY_PCT,
    DOWNTIME_MINUTES,
    INCIDENT_COUNT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-13', 'YYYY-MM-DD')
ORDER BY COMPONENT_TYPE, COMPONENT_NAME;
*/

-- Check weekly summary
/*
SELECT 
    WEEK_LABEL,
    WEEK_START_DATE,
    COUNT(*) AS TOTAL_COMPONENTS,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
    SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
    SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
  AND REPORT_MONTH = '2026-01'
GROUP BY WEEK_LABEL, WEEK_START_DATE
ORDER BY WEEK_START_DATE;
*/

-- Check for missing weeks
/*
SELECT 
    TO_CHAR(WEEK_START_DATE, 'YYYY-MM-DD') AS WEEK_START,
    WEEK_LABEL,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENT_COUNT
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
GROUP BY WEEK_START_DATE, WEEK_LABEL
ORDER BY WEEK_START_DATE DESC;
*/

PROMPT
PROMPT ============================================================================
PROMPT TEMPLATE READY FOR USE
PROMPT ============================================================================
PROMPT
PROMPT Copy and modify this template to insert data for new weeks.
PROMPT Remember to:
PROMPT   1. Update week dates
PROMPT   2. Update week number and label
PROMPT   3. Update month and year
PROMPT   4. Set availability and downtime for affected components
PROMPT   5. Commit after insertion
PROMPT
PROMPT ============================================================================
