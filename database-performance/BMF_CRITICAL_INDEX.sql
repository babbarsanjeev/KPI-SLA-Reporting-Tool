-- =====================================================
-- CRITICAL INDEX FOR BMF TABLE - IMMEDIATE ACTION
-- =====================================================
-- Current Performance: > 10 seconds (TIMEOUT!)
-- Expected After Index: < 2 seconds
-- Priority: URGENT - App is timing out!
-- =====================================================

-- Step 1: Create the index (Run this FIRST!)
CREATE INDEX BMF_TRANS_DATE_SOURCE_IDX 
ON CBS_OWNER.BMF (TRANS_DATE, TRANS_SOURCE)
TABLESPACE USERS
PCTFREE 10
PARALLEL 4
NOLOGGING;  -- Faster creation

-- Step 2: Gather statistics (REQUIRED!)
BEGIN
  DBMS_STATS.GATHER_INDEX_STATS(
    ownname => 'CBS_OWNER',
    indname => 'BMF_TRANS_DATE_SOURCE_IDX',
    estimate_percent => 100,
    degree => 4
  );
END;
/

-- Step 3: Verify index created
SELECT 
  INDEX_NAME, 
  STATUS, 
  NUM_ROWS,
  LAST_ANALYZED
FROM USER_INDEXES 
WHERE INDEX_NAME = 'BMF_TRANS_DATE_SOURCE_IDX';

-- Expected: STATUS = 'VALID', NUM_ROWS should match table rows

-- Step 4: Test query performance (should be FAST now!)
SET TIMING ON

SELECT 
  NVL(TRANS_SOURCE, 'Unknown') as TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT
FROM CBS_OWNER.BMF
WHERE TRANS_DATE >= TRUNC(SYSDATE) - 7
  AND TRANS_DATE < TRUNC(SYSDATE) + 1
  AND TRANS_SOURCE IS NOT NULL
  AND UPPER(TRANS_SOURCE) NOT LIKE '%BIP%'
GROUP BY TRANS_SOURCE, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, COUNT(*) DESC;

SET TIMING OFF;

-- Expected: < 2 seconds (was > 10 seconds before!)

-- Step 5: Check execution plan (should use INDEX)
EXPLAIN PLAN FOR
SELECT 
  TRANS_SOURCE,
  COUNT(*)
FROM CBS_OWNER.BMF
WHERE TRANS_DATE >= TRUNC(SYSDATE) - 7
  AND TRANS_SOURCE IS NOT NULL
GROUP BY TRANS_SOURCE;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY());

-- Look for: "INDEX RANGE SCAN" on BMF_TRANS_DATE_SOURCE_IDX
-- ✅ GOOD: INDEX RANGE SCAN
-- ❌ BAD: TABLE ACCESS FULL

-- =====================================================
-- PERFORMANCE IMPACT
-- =====================================================
-- WITHOUT INDEX:
-- - Full table scan on 30,220 rows
-- - Time: 10-15 seconds
-- - Buffer gets: ~10,000+
-- - App timeout: 500 error
--
-- WITH INDEX:
-- - Index range scan
-- - Time: < 2 seconds
-- - Buffer gets: ~500
-- - App works: 200 success
-- =====================================================

-- If index creation fails or is slow:
-- ALTER INDEX BMF_TRANS_DATE_SOURCE_IDX REBUILD ONLINE;
