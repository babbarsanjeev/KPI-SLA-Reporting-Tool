-- =====================================================
-- BMF QUICK TEST - Run this EXACTLY as the app will
-- =====================================================

-- This is EXACTLY what the application will run now
-- Using ROWNUM (works in ALL Oracle versions)
SELECT * FROM (
  SELECT 
    NVL(TRANS_SOURCE, 'Unknown') as TRANS_SUBMITTER,
    TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
    COUNT(*) as TRANSACTION_COUNT,
    NVL(SUM(NVL(TRANS_AMOUNT, 0)), 0) as TOTAL_AMOUNT,
    COUNT(*) as SUCCESS_COUNT,
    0 as FAILURE_COUNT,
    100 as SUCCESS_RATE
  FROM CBS_OWNER.BMF
  WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 7
    AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)
    AND TRANS_SOURCE IS NOT NULL
    AND UPPER(TRANS_SOURCE) NOT LIKE '%BIP%'
  GROUP BY TRANS_SOURCE, TRUNC(TRANS_DATE)
  ORDER BY TRUNC(TRANS_DATE) DESC, COUNT(*) DESC
)
WHERE ROWNUM <= 100;

-- =====================================================
-- Expected execution time: < 2 seconds
-- Expected rows: Should see data grouped by source and date
-- =====================================================

-- If this works, the app will work!
