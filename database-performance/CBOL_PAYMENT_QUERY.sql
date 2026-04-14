-- ============================================================================
-- CBOL PAYMENT KPI - QUERY USED BY THE TOOL
-- ============================================================================
-- Database: DC-PROD-CTLG
-- Tables: UTS_CBOL_FILES (file metadata), UTS_CBOL_DATA (transaction details)
-- Purpose: Detailed CBOL payment analysis for DC CBOL Channel
-- Query Type: Single optimized query with JOIN and in-memory aggregation
-- Timeout: 60 seconds
-- ============================================================================

-- Main Query Used by the Tool (for last 7 days by default)
-- This query joins UTS_CBOL_FILES with UTS_CBOL_DATA and aggregates by date, bank, and status

SELECT 
  TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
  TO_CHAR(TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
  NVL(f.SENDER, 'Unknown') as BANK,
  d.STATUS,
  NVL(d.STATUS_MSG, 'Unknown') as STATUS_MSG,
  COUNT(*) as CNT,
  SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0'))) as TOTAL_AMT
FROM UTS_CBOL_FILES f 
JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE f.CREATE_DT >= TRUNC(SYSDATE) - 7  -- Last 7 days (parameter: :days)
  AND d.BMF_TRACKING_ID != 0              -- Exclude records with BMF_TRACKING_ID = 0
GROUP BY 
  TRUNC(f.CREATE_DT), 
  TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 
  f.SENDER, 
  d.STATUS, 
  d.STATUS_MSG;

-- ============================================================================
-- QUERY EXPLANATION
-- ============================================================================
-- 
-- FROM Clause:
--   - UTS_CBOL_FILES (f): Contains file metadata (file_id, sender/bank, create_dt)
--   - UTS_CBOL_DATA (d): Contains transaction details (file_id, status, status_msg, trans_amt)
--   - JOIN: Links files to their transactions via FILE_ID
--
-- WHERE Clause:
--   - f.CREATE_DT >= TRUNC(SYSDATE) - 7: Last 7 days of files
--   - Tool uses parameter :days (can be 7, 14, 30, 90, etc.)
--
-- SELECT Columns:
--   - PROCESS_DATE: Transaction date (YYYY-MM-DD format)
--   - WEEK_START: Week start date (Sunday) for weekly grouping
--   - BANK: Sender/Bank name (from UTS_CBOL_FILES.SENDER)
--   - STATUS: Transaction status (0 = success, other = failure)
--   - STATUS_MSG: Error message for failures
--   - CNT: Number of transactions
--   - TOTAL_AMT: Sum of transaction amounts (in cents, converted to ANG in code)
--
-- GROUP BY:
--   - Groups by date, week, bank, status, and status message
--   - Allows aggregation at multiple levels in one query
--
-- ============================================================================
-- QUERY FOR SPECIFIC DATE RANGE
-- ============================================================================

-- Alternative query when user selects specific date range
SELECT 
  TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
  TO_CHAR(TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
  NVL(f.SENDER, 'Unknown') as BANK,
  d.STATUS,
  NVL(d.STATUS_MSG, 'Unknown') as STATUS_MSG,
  COUNT(*) as CNT,
  SUM(TO_NUMBER(NVL(d.TRANS_AMT, '0'))) as TOTAL_AMT
FROM UTS_CBOL_FILES f 
JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE TRUNC(f.CREATE_DT) >= TO_DATE('2026-02-01', 'YYYY-MM-DD')
  AND TRUNC(f.CREATE_DT) <= TO_DATE('2026-02-28', 'YYYY-MM-DD')
  AND d.BMF_TRACKING_ID != 0              -- Exclude records with BMF_TRACKING_ID = 0
GROUP BY 
  TRUNC(f.CREATE_DT), 
  TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, 
  f.SENDER, 
  d.STATUS, 
  d.STATUS_MSG;

-- ============================================================================
-- PERFORMANCE OPTIMIZATION
-- ============================================================================

-- Recommended Indexes (if not already exist):

-- Index on CREATE_DT for date filtering
CREATE INDEX IDX_CBOL_FILES_CREATE_DT 
ON UTS_CBOL_FILES (CREATE_DT);

-- Index on FILE_ID for JOIN operation
CREATE INDEX IDX_CBOL_DATA_FILE_ID 
ON UTS_CBOL_DATA (FILE_ID);

-- Composite index for better query performance
CREATE INDEX IDX_CBOL_FILES_DT_SENDER 
ON UTS_CBOL_FILES (CREATE_DT, SENDER);

-- Gather statistics for optimizer
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_FILES', CASCADE => TRUE);
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'UTS_CBOL_DATA', CASCADE => TRUE);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check latest data in UTS_CBOL_FILES
SELECT 
  TO_CHAR(MAX(CREATE_DT), 'YYYY-MM-DD HH24:MI:SS') as LATEST_FILE_DATE,
  COUNT(*) as TOTAL_FILES,
  COUNT(DISTINCT SENDER) as TOTAL_BANKS
FROM UTS_CBOL_FILES;

-- Check latest data in UTS_CBOL_DATA
SELECT 
  COUNT(*) as TOTAL_TRANSACTIONS,
  COUNT(CASE WHEN STATUS = 0 THEN 1 END) as SUCCESS_COUNT,
  COUNT(CASE WHEN STATUS != 0 THEN 1 END) as FAILURE_COUNT
FROM UTS_CBOL_DATA;

-- Check data for last 7 days (same as tool query)
SELECT 
  TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
  f.SENDER as BANK,
  COUNT(*) as TRANSACTION_COUNT,
  COUNT(CASE WHEN d.STATUS = 0 THEN 1 END) as SUCCESS,
  COUNT(CASE WHEN d.STATUS != 0 THEN 1 END) as FAILURES,
  ROUND(COUNT(CASE WHEN d.STATUS = 0 THEN 1 END) * 100.0 / COUNT(*), 2) as SUCCESS_RATE
FROM UTS_CBOL_FILES f 
JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID 
WHERE f.CREATE_DT >= TRUNC(SYSDATE) - 7
  AND d.BMF_TRACKING_ID != 0  -- Exclude records with BMF_TRACKING_ID = 0
GROUP BY TRUNC(f.CREATE_DT), f.SENDER
ORDER BY PROCESS_DATE DESC, BANK;

-- Check banks (senders) in the system
SELECT 
  SENDER as BANK_NAME,
  COUNT(DISTINCT FILE_ID) as FILE_COUNT,
  MIN(CREATE_DT) as FIRST_FILE,
  MAX(CREATE_DT) as LATEST_FILE
FROM UTS_CBOL_FILES
GROUP BY SENDER
ORDER BY FILE_COUNT DESC;

-- ============================================================================
-- AGGREGATION LOGIC (Done in Node.js after query)
-- ============================================================================
--
-- The tool fetches the raw grouped data, then aggregates in memory for:
--
-- 1. Overall Summary:
--    - Total Transactions = SUM(CNT)
--    - Success Count = SUM(CNT WHERE STATUS = 0)
--    - Failure Count = SUM(CNT WHERE STATUS != 0)
--    - Success Rate % = (Success / Total) × 100
--    - Total Amount ANG = SUM(TOTAL_AMT) / 100
--
-- 2. Daily Summary:
--    - Group by PROCESS_DATE
--    - Calculate success rate per day
--
-- 3. Weekly Summary:
--    - Group by WEEK_START (Sunday start)
--    - Calculate success rate per week
--
-- 4. Bank Summary:
--    - Group by BANK (SENDER)
--    - Calculate success rate per bank
--    - Sort by transaction count DESC
--
-- 5. Failure Reasons:
--    - Group by STATUS and STATUS_MSG
--    - Calculate percentage of total failures
--    - Sort by count DESC
--
-- ============================================================================

-- Sample output structure:
-- PROCESS_DATE  | WEEK_START  | BANK          | STATUS | STATUS_MSG    | CNT  | TOTAL_AMT
-- 2026-02-23    | 2026-02-23  | MCB           | 0      | Success       | 1250 | 450000
-- 2026-02-23    | 2026-02-23  | MCB           | 500    | Timeout       | 5    | 2000
-- 2026-02-23    | 2026-02-23  | RBC Royal     | 0      | Success       | 890  | 320000
-- 2026-02-22    | 2026-02-16  | MCB           | 0      | Success       | 1180 | 425000
