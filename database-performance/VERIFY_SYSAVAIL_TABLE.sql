-- ============================================================================
-- VERIFY SYSTEM_AVAILABILITY_WEEKLY TABLE EXISTS
-- ============================================================================
-- Purpose: Check if the System Availability table was created successfully
-- Creator: Digital COE Gen AI Team - Amdocs
-- Date: February 16, 2026
-- ============================================================================

-- Check if table exists
SELECT 
    table_name,
    tablespace_name,
    num_rows,
    last_analyzed,
    'EXISTS' AS status
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name = 'SYSTEM_AVAILABILITY_WEEKLY';

-- If table exists, check row count
SELECT COUNT(*) AS TOTAL_ROWS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY;

-- Sample recent records
SELECT 
    SITE_CODE,
    COMPONENT_NAME,
    COMPONENT_TYPE,
    WEEK_START_DATE,
    WEEK_END_DATE,
    WEEK_LABEL,
    DOWNTIME_MINUTES,
    AVAILABILITY_PCT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE ROWNUM <= 10
ORDER BY WEEK_START_DATE DESC;

-- Check last 4 weeks for DC site
SELECT 
    COMPONENT_ID,
    COMPONENT_NAME,
    COMPONENT_TYPE,
    TO_CHAR(WEEK_START_DATE, 'YYYY-MM-DD') AS WEEK_START,
    WEEK_LABEL,
    DOWNTIME_MINUTES,
    AVAILABILITY_PCT
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
  AND WEEK_START_DATE >= (
    SELECT MAX(WEEK_START_DATE) - INTERVAL '27' DAY
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = 'DC'
  )
ORDER BY COMPONENT_TYPE, COMPONENT_NAME, WEEK_START_DATE DESC;
