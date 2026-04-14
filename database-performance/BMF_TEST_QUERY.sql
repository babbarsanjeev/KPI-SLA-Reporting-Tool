-- BMF Payment Analytics - TEST QUERY
-- Run this directly in SQL Developer/Toad to verify table structure and data
-- Before implementing in the application

-- =====================================================
-- TEST 1: Verify BMF table exists and check structure
-- =====================================================
SELECT COUNT(*) as TABLE_EXISTS
FROM ALL_TABLES
WHERE OWNER = 'CBS_OWNER'
  AND TABLE_NAME = 'BMF';
-- Expected: 1 row with count = 1

-- =====================================================
-- TEST 2: Check available columns
-- =====================================================
SELECT COLUMN_NAME, DATA_TYPE, NULLABLE
FROM ALL_TAB_COLUMNS
WHERE OWNER = 'CBS_OWNER'
  AND TABLE_NAME = 'BMF'
ORDER BY COLUMN_ID;
-- Verify these columns exist:
-- - TRANS_DATE (DATE)
-- - TRANS_SUBMITTER (VARCHAR2)
-- - ACTION_CODE (VARCHAR2)
-- - RESULT_CODE (NUMBER)
-- - TRANS_AMT (NUMBER or VARCHAR2)

-- =====================================================
-- TEST 3: Check if data exists (last 7 days)
-- =====================================================
SELECT COUNT(*) as TOTAL_ROWS
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 7;
-- If 0 rows, adjust the date range or use sample INSERT statements below

-- =====================================================
-- TEST 4: Check ACTION_CODE values
-- =====================================================
SELECT ACTION_CODE, COUNT(*) as CNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 30
GROUP BY ACTION_CODE
ORDER BY CNT DESC;
-- Check if 'APP' exists

-- =====================================================
-- TEST 5: Check TRANS_SUBMITTER values (exclude BIP)
-- =====================================================
SELECT TRANS_SUBMITTER, COUNT(*) as CNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 30
  AND UPPER(TRANS_SUBMITTER) NOT LIKE '%BIP%'
  AND TRANS_SUBMITTER IS NOT NULL
GROUP BY TRANS_SUBMITTER
ORDER BY CNT DESC
FETCH FIRST 10 ROWS ONLY;
-- Should show top submitters

-- =====================================================
-- TEST 6: ENHANCED QUERY (What the application will run)
-- =====================================================
-- This is the EXACT query that will be used
-- Replace :days with actual number (e.g., 7)
SELECT 
  TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT,
  NVL(SUM(TO_NUMBER(NVL(TRANS_AMT, '0'))), 0) as TOTAL_AMOUNT,
  COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) as SUCCESS_COUNT,
  COUNT(CASE WHEN NVL(RESULT_CODE, -1) != 0 THEN 1 END) as FAILURE_COUNT,
  ROUND(
    COUNT(CASE WHEN RESULT_CODE = 0 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 
    2
  ) as SUCCESS_RATE
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - 7  -- Change 7 to number of days
  AND TRUNC(TRANS_DATE) <= TRUNC(SYSDATE)
  AND ACTION_CODE = 'APP'
  AND UPPER(TRANS_SUBMITTER) NOT LIKE '%BIP%'
  AND TRANS_SUBMITTER IS NOT NULL
GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, TRANSACTION_COUNT DESC
FETCH FIRST 100 ROWS ONLY;  -- Limit for testing

-- =====================================================
-- TEST 7: If TRANS_AMT column doesn't exist or has different name
-- =====================================================
-- Run this to find amount-related columns
SELECT COLUMN_NAME
FROM ALL_TAB_COLUMNS
WHERE OWNER = 'CBS_OWNER'
  AND TABLE_NAME = 'BMF'
  AND (UPPER(COLUMN_NAME) LIKE '%AMT%' 
    OR UPPER(COLUMN_NAME) LIKE '%AMOUNT%'
    OR UPPER(COLUMN_NAME) LIKE '%VALUE%');

-- =====================================================
-- TEST 8: If RESULT_CODE column doesn't exist
-- =====================================================
-- Run this to find result/status-related columns
SELECT COLUMN_NAME
FROM ALL_TAB_COLUMNS
WHERE OWNER = 'CBS_OWNER'
  AND TABLE_NAME = 'BMF'
  AND (UPPER(COLUMN_NAME) LIKE '%RESULT%' 
    OR UPPER(COLUMN_NAME) LIKE '%STATUS%'
    OR UPPER(COLUMN_NAME) LIKE '%CODE%');

-- =====================================================
-- SAMPLE DATA INSERT (if table is empty for testing)
-- =====================================================
-- Uncomment and run ONLY IF you need test data

/*
INSERT ALL
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 1, 'PAYMENT_PORTAL_A', 'APP', 0, 1500.50)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 1, 'PAYMENT_PORTAL_A', 'APP', 0, 2300.75)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 1, 'MOBILE_APP_PAY', 'APP', 0, 850.00)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 1, 'MOBILE_APP_PAY', 'APP', 1, 950.00)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 2, 'WEB_PORTAL_B', 'APP', 0, 3200.00)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 2, 'PAYMENT_PORTAL_A', 'APP', 0, 1750.25)
  
  INTO CBS_OWNER.BMF (TRANS_DATE, TRANS_SUBMITTER, ACTION_CODE, RESULT_CODE, TRANS_AMT)
  VALUES (SYSDATE - 3, 'KIOSK_PAYMENT', 'APP', 0, 500.00)
SELECT * FROM DUAL;

COMMIT;
*/

-- =====================================================
-- EXPECTED RESULTS FORMAT
-- =====================================================
-- TRANS_SUBMITTER      | TRANS_DATE  | TRANSACTION_COUNT | TOTAL_AMOUNT | SUCCESS_COUNT | FAILURE_COUNT | SUCCESS_RATE
-- -------------------- | ----------- | ----------------- | ------------ | ------------- | ------------- | ------------
-- PAYMENT_PORTAL_A     | 2026-03-02  | 2345             | 1875000.50   | 2320          | 25            | 98.93
-- MOBILE_APP_PAY       | 2026-03-02  | 1250             | 987500.75    | 1230          | 20            | 98.40
-- WEB_PORTAL_B         | 2026-03-02  | 890              | 445000.25    | 880           | 10            | 98.88
-- ...

-- =====================================================
-- TROUBLESHOOTING
-- =====================================================
-- If queries return no data:
-- 1. Check date range: SELECT MIN(TRANS_DATE), MAX(TRANS_DATE) FROM CBS_OWNER.BMF;
-- 2. Check ACTION_CODE: SELECT DISTINCT ACTION_CODE FROM CBS_OWNER.BMF;
-- 3. Check TRANS_SUBMITTER: SELECT DISTINCT TRANS_SUBMITTER FROM CBS_OWNER.BMF FETCH FIRST 20 ROWS ONLY;
-- 4. Verify table has data: SELECT COUNT(*) FROM CBS_OWNER.BMF;

-- =====================================================
-- COLUMN NAME ALTERNATIVES
-- =====================================================
-- If the enhanced query fails, the column names might be different:
-- 
-- TRANS_AMT alternatives: AMOUNT, TRANSACTION_AMOUNT, AMT, VALUE, TRANS_VALUE
-- RESULT_CODE alternatives: STATUS, STATUS_CODE, RESULT, RESPONSE_CODE, ERROR_CODE
-- TRANS_SUBMITTER alternatives: SUBMITTER, SOURCE, PAYMENT_SOURCE, CHANNEL
-- TRANS_DATE alternatives: TRANSACTION_DATE, CREATE_DATE, TXN_DATE
-- ACTION_CODE alternatives: ACTION, TXN_TYPE, TRANSACTION_TYPE

