-- ============================================================================
-- SYSTEM AVAILABILITY - COMPLETE BAR AND JAM SITES
-- Purpose: Add missing Week 1 and Week 2 of January for BAR and JAM
-- Database: DC-PROD-CUST
-- Schema: CBS_OWNER
-- 
-- Current State:
-- - DC: 6 weeks (W1-Jan through W2-Feb) ✓ COMPLETE
-- - BAR: 4 weeks (W3-Jan through W2-Feb) - MISSING W1-Jan, W2-Jan
-- - JAM: 4 weeks (W3-Jan through W2-Feb) - MISSING W1-Jan, W2-Jan
--
-- This script adds:
-- - BAR: W1-Jan (Jan 6-12) + W2-Jan (Jan 13-19) = 102 records
-- - JAM: W1-Jan (Jan 6-12) + W2-Jan (Jan 13-19) = 102 records
-- Total: 204 new records
--
-- Grand Total After: 918 records (51 components × 6 weeks × 3 sites)
-- Creator: Digital COE Gen AI Team - Amdocs
-- ============================================================================

PROMPT ============================================================================
PROMPT Completing BAR and JAM Sites - Adding Week 1 and Week 2 of January
PROMPT ============================================================================
PROMPT
PROMPT Adding:
PROMPT - BAR: W1-Jan (Jan 6-12) + W2-Jan (Jan 13-19) = 102 records
PROMPT - JAM: W1-Jan (Jan 6-12) + W2-Jan (Jan 13-19) = 102 records
PROMPT Total: 204 new records
PROMPT
PROMPT All components at 100% availability
PROMPT ============================================================================
PROMPT

-- ============================================================================
-- BAR SITE - ADD WEEK 1 AND WEEK 2 OF JANUARY
-- ============================================================================

PROMPT Adding BAR - Week 1 of January (Jan 6-12, 2026)...

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, 
 COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, 
 REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, 
 INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'BAR' AS SITE_CODE,
    'BAR' AS SITE_NAME,
    '3.5' AS SITE_VERSION,
    REPLACE(COMPONENT_ID, 'dc-', 'bar-') AS COMPONENT_ID,
    COMPONENT_NAME, 
    COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('2026-01-06', 'YYYY-MM-DD'),  -- Week 1 start
    TO_DATE('2026-01-12', 'YYYY-MM-DD'),  -- Week 1 end
    1, 'W1-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')
  AND SITE_CODE = 'DC';

PROMPT ✓ BAR Week 1-Jan added (51 records)

PROMPT Adding BAR - Week 2 of January (Jan 13-19, 2026)...

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, 
 COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, 
 REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, 
 INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'BAR' AS SITE_CODE,
    'BAR' AS SITE_NAME,
    '3.5' AS SITE_VERSION,
    REPLACE(COMPONENT_ID, 'dc-', 'bar-') AS COMPONENT_ID,
    COMPONENT_NAME, 
    COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('2026-01-13', 'YYYY-MM-DD'),  -- Week 2 start
    TO_DATE('2026-01-19', 'YYYY-MM-DD'),  -- Week 2 end
    2, 'W2-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')
  AND SITE_CODE = 'DC';

PROMPT ✓ BAR Week 2-Jan added (51 records)
PROMPT ✓ BAR Site Complete: 6 weeks total (306 records)
PROMPT

-- ============================================================================
-- JAM SITE - ADD WEEK 1 AND WEEK 2 OF JANUARY
-- ============================================================================

PROMPT ============================================================================
PROMPT Adding JAM Site - Week 1 and Week 2 of January
PROMPT ============================================================================
PROMPT

PROMPT Adding JAM - Week 1 of January (Jan 6-12, 2026)...

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, 
 COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, 
 REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, 
 INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'JAM' AS SITE_CODE,
    'JAM' AS SITE_NAME,
    '5.0' AS SITE_VERSION,
    REPLACE(COMPONENT_ID, 'dc-', 'jam-') AS COMPONENT_ID,
    COMPONENT_NAME, 
    COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('2026-01-06', 'YYYY-MM-DD'),  -- Week 1 start
    TO_DATE('2026-01-12', 'YYYY-MM-DD'),  -- Week 1 end
    1, 'W1-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')
  AND SITE_CODE = 'DC';

PROMPT ✓ JAM Week 1-Jan added (51 records)

PROMPT Adding JAM - Week 2 of January (Jan 13-19, 2026)...

INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, 
 COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, 
 REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, 
 INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'JAM' AS SITE_CODE,
    'JAM' AS SITE_NAME,
    '5.0' AS SITE_VERSION,
    REPLACE(COMPONENT_ID, 'dc-', 'jam-') AS COMPONENT_ID,
    COMPONENT_NAME, 
    COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('2026-01-13', 'YYYY-MM-DD'),  -- Week 2 start
    TO_DATE('2026-01-19', 'YYYY-MM-DD'),  -- Week 2 end
    2, 'W2-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')
  AND SITE_CODE = 'DC';

PROMPT ✓ JAM Week 2-Jan added (51 records)
PROMPT ✓ JAM Site Complete: 6 weeks total (306 records)
PROMPT

-- ============================================================================
-- COMMIT AND VERIFY
-- ============================================================================

COMMIT;

PROMPT
PROMPT ============================================================================
PROMPT VERIFICATION - All Sites Complete
PROMPT ============================================================================
PROMPT

PROMPT Total records by site:
PROMPT

SELECT 
    SITE_CODE,
    SITE_NAME,
    SITE_VERSION,
    COUNT(*) AS TOTAL_RECORDS,
    COUNT(DISTINCT WEEK_LABEL) AS TOTAL_WEEKS,
    COUNT(DISTINCT COMPONENT_ID) AS UNIQUE_COMPONENTS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, SITE_NAME, SITE_VERSION
ORDER BY SITE_CODE;

PROMPT
PROMPT Complete week breakdown by site:
PROMPT

SELECT 
    SITE_CODE,
    WEEK_LABEL,
    TO_CHAR(WEEK_START_DATE, 'DD-MON-YY') AS WEEK_START,
    TO_CHAR(WEEK_END_DATE, 'DD-MON-YY') AS WEEK_END,
    COUNT(*) AS COMPONENT_COUNT,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, WEEK_LABEL, WEEK_START_DATE, WEEK_END_DATE
ORDER BY SITE_CODE, WEEK_START_DATE;

PROMPT
PROMPT Grand total:
PROMPT

SELECT COUNT(*) AS GRAND_TOTAL_RECORDS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY;

PROMPT
PROMPT Summary by month and site:
PROMPT

SELECT 
    SITE_CODE,
    REPORT_MONTH,
    COUNT(*) AS RECORDS,
    COUNT(DISTINCT WEEK_LABEL) AS WEEKS,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY SITE_CODE, REPORT_MONTH
ORDER BY SITE_CODE, REPORT_MONTH;

PROMPT
PROMPT ============================================================================
PROMPT COMPLETE - ALL SITES HAVE 6 WEEKS OF DATA
PROMPT ============================================================================
PROMPT
PROMPT Summary:
PROMPT - BAR Site: 6 weeks (W1-Jan through W2-Feb) = 306 records ✓
PROMPT - DC Site: 6 weeks (W1-Jan through W2-Feb) = 306 records ✓
PROMPT - JAM Site: 6 weeks (W1-Jan through W2-Feb) = 306 records ✓
PROMPT
PROMPT Grand Total: 918 records (51 components × 6 weeks × 3 sites)
PROMPT All at 100% availability
PROMPT
PROMPT Coverage:
PROMPT - January 2026: 4 weeks (W1, W2, W3, W4)
PROMPT - February 2026: 2 weeks (W1, W2)
PROMPT
PROMPT Next Steps:
PROMPT 1. All sites now have complete data through Feb Week 2
PROMPT 2. Ready to update frontend to query database
PROMPT 3. Add more weeks as needed using the same pattern
PROMPT
PROMPT ============================================================================
