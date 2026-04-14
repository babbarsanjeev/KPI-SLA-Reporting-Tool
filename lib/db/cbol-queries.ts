// CBOL Payment Queries for DC PROD CTLG Database
// Sanjeev Babbar - Amdocs
//
// Database: DC-PROD-CTLG
// Tables: UTS_CBOL_FILES, UTS_CBOL_DATA
// Purpose: Detailed CBOL payment analysis for DC CBOL Channel
//
// Query reference (canonical SQL, indexes, verification):
//   database-performance/CBOL_PAYMENT_QUERY.sql
//
// OPTIMIZATION STRATEGY:
// Single query approach - do all JOINs once and aggregate in memory
// This avoids multiple expensive table scans

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CTLG';
const QUERY_TIMEOUT = 60000;

// Interfaces
export interface CBOLWeeklySummary {
  weekStart: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
}

export interface CBOLBankSummary {
  bank: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
  totalAmountANG: number;
}

export interface CBOLFailureReason {
  status: number;
  statusMsg: string;
  count: number;
  percentage?: number;
}

export interface CBOLDailySummary {
  processDate: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
  totalAmountANG: number;
}

export interface CBOLOverallSummary {
  totalTransactions: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  totalAmountANG: number;
  periodStart: string;
  periodEnd: string;
}

export function periodToDays(period: string): number {
  let days = 7; // default 7 days
  if (period.endsWith('d')) {
    days = parseInt(period.replace('d', ''));
  } else if (period.endsWith('w')) {
    days = parseInt(period.replace('w', '')) * 7;
  } else if (period.endsWith('m')) {
    days = parseInt(period.replace('m', '')) * 30;
  }
  return Math.min(days, 90); // Cap at 90 days for performance
}

/**
 * Get ALL CBOL analytics in a single efficient query
 * Fetches raw transactions and aggregates in Node.js to avoid multiple JOINs
 */
export async function getAllCBOLAnalytics(days: number = 7): Promise<{
  overall: CBOLOverallSummary;
  weekly: CBOLWeeklySummary[];
  banks: CBOLBankSummary[];
  failures: CBOLFailureReason[];
  daily: CBOLDailySummary[];
  queryStats: { totalTime: number; queriesRun: number };
}> {
  const startTime = Date.now();
  const effectiveDays = Math.min(days, 90); // Allow up to 90 days
  
  console.log(`🔍 CBOL Analysis: Single query for ${effectiveDays} days...`);

  // Single query to get daily aggregated data with bank info and amount
  // This does ONE table scan instead of 5
  // Week definition: Sunday to Saturday (NLS-independent calculation)
  // Formula: TRUNC(date) - TO_CHAR(date, 'D') + 1 gives Sunday (D returns 1=Sunday, 7=Saturday)
  const sql = `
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
    WHERE f.CREATE_DT >= TRUNC(SYSDATE) - :days
      AND d.BMF_TRACKING_ID != 0
    GROUP BY TRUNC(f.CREATE_DT), TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, f.SENDER, d.STATUS, d.STATUS_MSG
  `;

  try {
    const queryStart = Date.now();
    const { rows } = await executeQueryWithTimeout<{
      PROCESS_DATE: string;
      WEEK_START: string;
      BANK: string;
      STATUS: number;
      STATUS_MSG: string;
      CNT: number;
      TOTAL_AMT: number;
    }>(DB_ID, sql, { days: effectiveDays }, QUERY_TIMEOUT);
    console.log(`    Raw query: ${Date.now() - queryStart}ms, ${rows.length} rows`);

    // Aggregate in memory
    const aggregateStart = Date.now();
    
    // Overall summary
    let totalTransactions = 0;
    let successCount = 0;
    let failureCount = 0;
    let totalAmountANG = 0;
    let minDate = '';
    let maxDate = '';
    
    // Daily breakdown
    const dailyMap = new Map<string, { success: number; failure: number; total: number; amount: number }>();
    
    // Weekly breakdown  
    const weeklyMap = new Map<string, { success: number; failure: number; total: number }>();
    
    // Bank breakdown
    const bankMap = new Map<string, { success: number; failure: number; total: number; amount: number }>();
    
    // Failure reasons
    const failureMap = new Map<string, { status: number; msg: string; count: number }>();

    for (const row of rows) {
      const cnt = row.CNT || 0;
      const amt = (row.TOTAL_AMT || 0) / 100; // Convert cents to ANG
      const isSuccess = row.STATUS === 0;
      
      totalTransactions += cnt;
      totalAmountANG += amt;
      if (isSuccess) {
        successCount += cnt;
      } else {
        failureCount += cnt;
      }
      
      // Track dates
      if (!minDate || row.PROCESS_DATE < minDate) minDate = row.PROCESS_DATE;
      if (!maxDate || row.PROCESS_DATE > maxDate) maxDate = row.PROCESS_DATE;
      
      // Daily
      const dailyKey = row.PROCESS_DATE;
      const daily = dailyMap.get(dailyKey) || { success: 0, failure: 0, total: 0, amount: 0 };
      daily.total += cnt;
      daily.amount += amt;
      if (isSuccess) daily.success += cnt; else daily.failure += cnt;
      dailyMap.set(dailyKey, daily);
      
      // Weekly
      const weeklyKey = row.WEEK_START;
      const weekly = weeklyMap.get(weeklyKey) || { success: 0, failure: 0, total: 0 };
      weekly.total += cnt;
      if (isSuccess) weekly.success += cnt; else weekly.failure += cnt;
      weeklyMap.set(weeklyKey, weekly);
      
      // Bank
      const bankKey = row.BANK;
      const bank = bankMap.get(bankKey) || { success: 0, failure: 0, total: 0, amount: 0 };
      bank.total += cnt;
      bank.amount += amt;
      if (isSuccess) bank.success += cnt; else bank.failure += cnt;
      bankMap.set(bankKey, bank);
      
      // Failures
      if (!isSuccess) {
        const failKey = `${row.STATUS}|${row.STATUS_MSG}`;
        const fail = failureMap.get(failKey) || { status: row.STATUS, msg: row.STATUS_MSG, count: 0 };
        fail.count += cnt;
        failureMap.set(failKey, fail);
      }
    }
    
    console.log(`    Aggregation: ${Date.now() - aggregateStart}ms`);

    // Convert to output format
    const overall: CBOLOverallSummary = {
      totalTransactions,
      successCount,
      failureCount,
      successRate: totalTransactions > 0 ? Math.round(successCount * 10000 / totalTransactions) / 100 : 0,
      totalAmountANG: Math.round(totalAmountANG * 100) / 100,
      periodStart: minDate,
      periodEnd: maxDate,
    };

    const daily: CBOLDailySummary[] = Array.from(dailyMap.entries())
      .map(([date, d]) => ({
        processDate: date,
        successCount: d.success,
        failureCount: d.failure,
        totalCount: d.total,
        successRate: d.total > 0 ? Math.round(d.success * 10000 / d.total) / 100 : 0,
        totalAmountANG: Math.round(d.amount * 100) / 100,
      }))
      .sort((a, b) => b.processDate.localeCompare(a.processDate))
      .slice(0, effectiveDays);

    const weekly: CBOLWeeklySummary[] = Array.from(weeklyMap.entries())
      .map(([date, w]) => ({
        weekStart: date,
        successCount: w.success,
        failureCount: w.failure,
        totalCount: w.total,
        successRate: w.total > 0 ? Math.round(w.success * 10000 / w.total) / 100 : 0,
      }))
      .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
      .slice(0, 5);

    const banks: CBOLBankSummary[] = Array.from(bankMap.entries())
      .map(([name, b]) => ({
        bank: name,
        successCount: b.success,
        failureCount: b.failure,
        totalCount: b.total,
        successRate: b.total > 0 ? Math.round(b.success * 10000 / b.total) / 100 : 0,
        totalAmountANG: Math.round(b.amount * 100) / 100,
      }))
      .sort((a, b) => b.totalCount - a.totalCount)
      .slice(0, 10);

    const totalFailures = failureCount;
    const failures: CBOLFailureReason[] = Array.from(failureMap.values())
      .map(f => ({
        status: f.status,
        statusMsg: f.msg,
        count: f.count,
        percentage: totalFailures > 0 ? Math.round(f.count * 1000 / totalFailures) / 10 : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const totalTime = Date.now() - startTime;
    console.log(`✅ CBOL Complete: ${totalTransactions} txns in ${(totalTime/1000).toFixed(1)}s`);

    return {
      overall,
      weekly,
      banks,
      failures,
      daily,
      queryStats: { totalTime, queriesRun: 1 },
    };
  } catch (error) {
    console.error('CBOL Analysis error:', error);
    
    const totalTime = Date.now() - startTime;
    return {
      overall: { totalTransactions: 0, successCount: 0, failureCount: 0, successRate: 0, totalAmountANG: 0, periodStart: '', periodEnd: '' },
      weekly: [],
      banks: [],
      failures: [],
      daily: [],
      queryStats: { totalTime, queriesRun: 0 },
    };
  }
}

/**
 * Get CBOL analytics for a specific date range
 * Used for month selection feature
 */
export async function getCBOLAnalyticsByDateRange(startDate: string, endDate: string): Promise<{
  overall: CBOLOverallSummary;
  weekly: CBOLWeeklySummary[];
  banks: CBOLBankSummary[];
  failures: CBOLFailureReason[];
  daily: CBOLDailySummary[];
  queryStats: { totalTime: number; queriesRun: number };
}> {
  const startTime = Date.now();
  
  console.log(`🔍 CBOL Analysis: Date range ${startDate} to ${endDate}...`);

  const sql = `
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
    WHERE TRUNC(f.CREATE_DT) >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND TRUNC(f.CREATE_DT) <= TO_DATE(:endDate, 'YYYY-MM-DD')
      AND d.BMF_TRACKING_ID != 0
    GROUP BY TRUNC(f.CREATE_DT), TRUNC(f.CREATE_DT) - TO_CHAR(f.CREATE_DT, 'D') + 1, f.SENDER, d.STATUS, d.STATUS_MSG
  `;

  try {
    const queryStart = Date.now();
    const { rows } = await executeQueryWithTimeout<{
      PROCESS_DATE: string;
      WEEK_START: string;
      BANK: string;
      STATUS: number;
      STATUS_MSG: string;
      CNT: number;
      TOTAL_AMT: number;
    }>(DB_ID, sql, { startDate, endDate }, QUERY_TIMEOUT);
    console.log(`    Raw query: ${Date.now() - queryStart}ms, ${rows.length} rows`);

    // Aggregate in memory (same logic as getAllCBOLAnalytics)
    const aggregateStart = Date.now();
    
    let totalTransactions = 0;
    let successCount = 0;
    let failureCount = 0;
    let totalAmountANG = 0;
    let minDate = '';
    let maxDate = '';
    
    const dailyMap = new Map<string, { success: number; failure: number; total: number; amount: number }>();
    const weeklyMap = new Map<string, { success: number; failure: number; total: number }>();
    const bankMap = new Map<string, { success: number; failure: number; total: number; amount: number }>();
    const failureMap = new Map<string, { status: number; msg: string; count: number }>();

    for (const row of rows) {
      const cnt = row.CNT || 0;
      const amt = (row.TOTAL_AMT || 0) / 100;
      const isSuccess = row.STATUS === 0;
      
      totalTransactions += cnt;
      totalAmountANG += amt;
      if (isSuccess) {
        successCount += cnt;
      } else {
        failureCount += cnt;
      }
      
      if (!minDate || row.PROCESS_DATE < minDate) minDate = row.PROCESS_DATE;
      if (!maxDate || row.PROCESS_DATE > maxDate) maxDate = row.PROCESS_DATE;
      
      // Daily
      const dailyKey = row.PROCESS_DATE;
      const daily = dailyMap.get(dailyKey) || { success: 0, failure: 0, total: 0, amount: 0 };
      daily.total += cnt;
      daily.amount += amt;
      if (isSuccess) daily.success += cnt; else daily.failure += cnt;
      dailyMap.set(dailyKey, daily);
      
      // Weekly
      const weeklyKey = row.WEEK_START;
      const weekly = weeklyMap.get(weeklyKey) || { success: 0, failure: 0, total: 0 };
      weekly.total += cnt;
      if (isSuccess) weekly.success += cnt; else weekly.failure += cnt;
      weeklyMap.set(weeklyKey, weekly);
      
      // Bank
      const bankKey = row.BANK;
      const bank = bankMap.get(bankKey) || { success: 0, failure: 0, total: 0, amount: 0 };
      bank.total += cnt;
      bank.amount += amt;
      if (isSuccess) bank.success += cnt; else bank.failure += cnt;
      bankMap.set(bankKey, bank);
      
      // Failures
      if (!isSuccess) {
        const failKey = `${row.STATUS}|${row.STATUS_MSG}`;
        const fail = failureMap.get(failKey) || { status: row.STATUS, msg: row.STATUS_MSG, count: 0 };
        fail.count += cnt;
        failureMap.set(failKey, fail);
      }
    }
    
    console.log(`    Aggregation: ${Date.now() - aggregateStart}ms`);

    const overall: CBOLOverallSummary = {
      totalTransactions,
      successCount,
      failureCount,
      successRate: totalTransactions > 0 ? Math.round(successCount * 10000 / totalTransactions) / 100 : 0,
      totalAmountANG: Math.round(totalAmountANG * 100) / 100,
      periodStart: minDate || startDate,
      periodEnd: maxDate || endDate,
    };

    const daily: CBOLDailySummary[] = Array.from(dailyMap.entries())
      .map(([date, d]) => ({
        processDate: date,
        successCount: d.success,
        failureCount: d.failure,
        totalCount: d.total,
        successRate: d.total > 0 ? Math.round(d.success * 10000 / d.total) / 100 : 0,
        totalAmountANG: Math.round(d.amount * 100) / 100,
      }))
      .sort((a, b) => b.processDate.localeCompare(a.processDate));

    const weekly: CBOLWeeklySummary[] = Array.from(weeklyMap.entries())
      .map(([date, w]) => ({
        weekStart: date,
        successCount: w.success,
        failureCount: w.failure,
        totalCount: w.total,
        successRate: w.total > 0 ? Math.round(w.success * 10000 / w.total) / 100 : 0,
      }))
      .sort((a, b) => b.weekStart.localeCompare(a.weekStart));

    const banks: CBOLBankSummary[] = Array.from(bankMap.entries())
      .map(([name, b]) => ({
        bank: name,
        successCount: b.success,
        failureCount: b.failure,
        totalCount: b.total,
        successRate: b.total > 0 ? Math.round(b.success * 10000 / b.total) / 100 : 0,
        totalAmountANG: Math.round(b.amount * 100) / 100,
      }))
      .sort((a, b) => b.totalCount - a.totalCount);

    const totalFailures = failureCount;
    const failures: CBOLFailureReason[] = Array.from(failureMap.values())
      .map(f => ({
        status: f.status,
        statusMsg: f.msg,
        count: f.count,
        percentage: totalFailures > 0 ? Math.round(f.count * 1000 / totalFailures) / 10 : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const totalTime = Date.now() - startTime;
    console.log(`✅ CBOL Complete: ${totalTransactions} txns in ${(totalTime/1000).toFixed(1)}s`);

    return {
      overall,
      weekly,
      banks,
      failures,
      daily,
      queryStats: { totalTime, queriesRun: 1 },
    };
  } catch (error) {
    console.error('CBOL Analysis error:', error);
    
    const totalTime = Date.now() - startTime;
    return {
      overall: { totalTransactions: 0, successCount: 0, failureCount: 0, successRate: 0, totalAmountANG: 0, periodStart: startDate, periodEnd: endDate },
      weekly: [],
      banks: [],
      failures: [],
      daily: [],
      queryStats: { totalTime, queriesRun: 0 },
    };
  }
}

// ============================================================================
// CBOL Analytics Tab – Verification queries + Effective Payments (from CBOL_PAYMENT_QUERY.sql and user query)
// ============================================================================

export interface CBOLFileStats {
  latestFileDate: string | null;
  totalFiles: number;
  totalBanks: number;
}

export interface CBOLTransactionStats {
  totalTransactions: number;
  successCount: number;
  failureCount: number;
}

export interface CBOLLast7DaysByBankRow {
  processDate: string;
  bank: string;
  transactionCount: number;
  success: number;
  failures: number;
  successRate: number;
}

export interface CBOLBankListRow {
  bankName: string;
  fileCount: number;
  firstFile: string | null;
  latestFile: string | null;
}

/** Successful payments only, excluding Recharge (status=0, status_msg NOT LIKE '%Recharge%'). Joins UTS_CBOL_FILES × UTS_CBOL_DATA. */
export interface CBOLEffectivePaymentRow {
  accountNo: string;
  transAmt: string;
  transAmt1: string;
  paymentDate: string;
  bmfTransType: string;
  sender: string;
}

/** Verification: Latest file date, total files, total banks (CBOL_PAYMENT_QUERY.sql) */
export async function getCBOLFileStats(): Promise<CBOLFileStats> {
  const sql = `
    SELECT
      TO_CHAR(MAX(CREATE_DT), 'YYYY-MM-DD HH24:MI:SS') as LATEST_FILE_DATE,
      COUNT(*) as TOTAL_FILES,
      COUNT(DISTINCT SENDER) as TOTAL_BANKS
    FROM UTS_CBOL_FILES
  `;
  const { rows } = await executeQueryWithTimeout<{ LATEST_FILE_DATE: string | null; TOTAL_FILES: number; TOTAL_BANKS: number }>(
    DB_ID, sql, {}, Math.min(QUERY_TIMEOUT, 15000)
  );
  const r = rows[0];
  return {
    latestFileDate: r?.LATEST_FILE_DATE ?? null,
    totalFiles: r?.TOTAL_FILES ?? 0,
    totalBanks: r?.TOTAL_BANKS ?? 0,
  };
}

/** Verification: Total / success / failure counts (CBOL_PAYMENT_QUERY.sql) */
export async function getCBOLTransactionStats(): Promise<CBOLTransactionStats> {
  const sql = `
    SELECT
      COUNT(*) as TOTAL_TRANSACTIONS,
      COUNT(CASE WHEN STATUS = 0 THEN 1 END) as SUCCESS_COUNT,
      COUNT(CASE WHEN STATUS != 0 THEN 1 END) as FAILURE_COUNT
    FROM UTS_CBOL_DATA
  `;
  const { rows } = await executeQueryWithTimeout<{ TOTAL_TRANSACTIONS: number; SUCCESS_COUNT: number; FAILURE_COUNT: number }>(
    DB_ID, sql, {}, Math.min(QUERY_TIMEOUT, 15000)
  );
  const r = rows[0];
  return {
    totalTransactions: r?.TOTAL_TRANSACTIONS ?? 0,
    successCount: r?.SUCCESS_COUNT ?? 0,
    failureCount: r?.FAILURE_COUNT ?? 0,
  };
}

/** Verification: Last 7 days by date and bank, with success rate (CBOL_PAYMENT_QUERY.sql) */
export async function getCBOLLast7DaysByBank(): Promise<CBOLLast7DaysByBankRow[]> {
  const sql = `
    SELECT
      TO_CHAR(TRUNC(f.CREATE_DT), 'YYYY-MM-DD') as PROCESS_DATE,
      NVL(f.SENDER, 'Unknown') as BANK,
      COUNT(*) as TRANSACTION_COUNT,
      COUNT(CASE WHEN d.STATUS = 0 THEN 1 END) as SUCCESS,
      COUNT(CASE WHEN d.STATUS != 0 THEN 1 END) as FAILURES,
      ROUND(COUNT(CASE WHEN d.STATUS = 0 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as SUCCESS_RATE
    FROM UTS_CBOL_FILES f
    JOIN UTS_CBOL_DATA d ON f.FILE_ID = d.FILE_ID
    WHERE f.CREATE_DT >= TRUNC(SYSDATE) - 7
      AND d.BMF_TRACKING_ID != 0
    GROUP BY TRUNC(f.CREATE_DT), f.SENDER
    ORDER BY PROCESS_DATE DESC, BANK
  `;
  const { rows } = await executeQueryWithTimeout<{
    PROCESS_DATE: string;
    BANK: string;
    TRANSACTION_COUNT: number;
    SUCCESS: number;
    FAILURES: number;
    SUCCESS_RATE: number;
  }>(DB_ID, sql, {}, Math.min(QUERY_TIMEOUT, 20000));
  return rows.map((r) => ({
    processDate: r.PROCESS_DATE,
    bank: r.BANK,
    transactionCount: r.TRANSACTION_COUNT,
    success: r.SUCCESS,
    failures: r.FAILURES,
    successRate: r.SUCCESS_RATE,
  }));
}

/** Verification: Banks (senders) with file counts (CBOL_PAYMENT_QUERY.sql) */
export async function getCBOLBanksList(): Promise<CBOLBankListRow[]> {
  const sql = `
    SELECT
      SENDER as BANK_NAME,
      COUNT(DISTINCT FILE_ID) as FILE_COUNT,
      TO_CHAR(MIN(CREATE_DT), 'YYYY-MM-DD') as FIRST_FILE,
      TO_CHAR(MAX(CREATE_DT), 'YYYY-MM-DD') as LATEST_FILE
    FROM UTS_CBOL_FILES
    GROUP BY SENDER
    ORDER BY FILE_COUNT DESC
  `;
  const { rows } = await executeQueryWithTimeout<{
    BANK_NAME: string;
    FILE_COUNT: number;
    FIRST_FILE: string | null;
    LATEST_FILE: string | null;
  }>(DB_ID, sql, {}, Math.min(QUERY_TIMEOUT, 15000));
  return rows.map((r) => ({
    bankName: r.BANK_NAME,
    fileCount: r.FILE_COUNT,
    firstFile: r.FIRST_FILE ?? null,
    latestFile: r.LATEST_FILE ?? null,
  }));
}

/**
 * Effective payments: successful (status=0), non-Recharge, last 5 days (TRUNC(SYSDATE)-5 to TRUNC(SYSDATE)-1).
 * Query: UTS_CBOL_FILES a, UTS_CBOL_DATA b; JOIN on file_id; filters as per user specification.
 */
export async function getCBOLEffectivePayments(limitRows: number = 5000): Promise<{
  rows: CBOLEffectivePaymentRow[];
  bySender: { sender: string; count: number; totalAmt: number }[];
  byTransType: { bmfTransType: string; count: number; totalAmt: number }[];
  byPaymentDate: { paymentDate: string; count: number; totalAmt: number }[];
}> {
  const sql = `
    SELECT
      b.ACCOUNT_NO as ACCOUNT_NO,
      b.TRANS_AMT as TRANS_AMT,
      LTRIM(b.TRANS_AMT, '0') as TRANS_AMT1,
      TO_CHAR(b.PAYMENT_DATE, 'YYYY-MM-DD') as PAYMENT_DATE,
      NVL(b.BMF_TRANS_TYPE, 'Unknown') as BMF_TRANS_TYPE,
      NVL(a.SENDER, 'Unknown') as SENDER
    FROM UTS_CBOL_FILES a, UTS_CBOL_DATA b
    WHERE TRUNC(a.CREATE_DT) BETWEEN TRUNC(SYSDATE) - 5 AND TRUNC(SYSDATE) - 1
      AND a.FILE_ID = b.FILE_ID
      AND b.STATUS = 0
      AND (b.STATUS_MSG IS NULL OR b.STATUS_MSG NOT LIKE '%Recharge%')
    ORDER BY b.PAYMENT_DATE DESC
  `;
  const { rows } = await executeQueryWithTimeout<{
    ACCOUNT_NO: string;
    TRANS_AMT: string;
    TRANS_AMT1: string;
    PAYMENT_DATE: string;
    BMF_TRANS_TYPE: string;
    SENDER: string;
  }>(DB_ID, sql, {}, Math.min(QUERY_TIMEOUT, 30000));

  const limited = rows.slice(0, limitRows);
  const bySenderMap = new Map<string, { count: number; totalAmt: number }>();
  const byTransTypeMap = new Map<string, { count: number; totalAmt: number }>();
  const byPaymentDateMap = new Map<string, { count: number; totalAmt: number }>();

  for (const r of limited) {
    const amt = parseFloat(String(r.TRANS_AMT || '0').replace(/,/g, '')) / 100;
    const sender = r.SENDER || 'Unknown';
    const transType = r.BMF_TRANS_TYPE || 'Unknown';
    const payDate = r.PAYMENT_DATE || '';

    const s = bySenderMap.get(sender) || { count: 0, totalAmt: 0 };
    s.count++;
    s.totalAmt += amt;
    bySenderMap.set(sender, s);

    const t = byTransTypeMap.get(transType) || { count: 0, totalAmt: 0 };
    t.count++;
    t.totalAmt += amt;
    byTransTypeMap.set(transType, t);

    const d = byPaymentDateMap.get(payDate) || { count: 0, totalAmt: 0 };
    d.count++;
    d.totalAmt += amt;
    byPaymentDateMap.set(payDate, d);
  }

  const bySender = Array.from(bySenderMap.entries())
    .map(([sender, v]) => ({ sender, count: v.count, totalAmt: Math.round(v.totalAmt * 100) / 100 }))
    .sort((a, b) => b.count - a.count);
  const byTransType = Array.from(byTransTypeMap.entries())
    .map(([bmfTransType, v]) => ({ bmfTransType, count: v.count, totalAmt: Math.round(v.totalAmt * 100) / 100 }))
    .sort((a, b) => b.count - a.count);
  const byPaymentDate = Array.from(byPaymentDateMap.entries())
    .map(([paymentDate, v]) => ({ paymentDate, count: v.count, totalAmt: Math.round(v.totalAmt * 100) / 100 }))
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  return {
    rows: limited.map((r) => ({
      accountNo: String(r.ACCOUNT_NO ?? ''),
      transAmt: String(r.TRANS_AMT ?? ''),
      transAmt1: String(r.TRANS_AMT1 ?? ''),
      paymentDate: String(r.PAYMENT_DATE ?? ''),
      bmfTransType: String(r.BMF_TRANS_TYPE ?? ''),
      sender: String(r.SENDER ?? ''),
    })),
    bySender,
    byTransType,
    byPaymentDate,
  };
}

// Individual query exports (kept for compatibility, but getAllCBOLAnalytics is preferred)
export async function getCBOLOverallSummary(days: number = 7): Promise<CBOLOverallSummary> {
  const result = await getAllCBOLAnalytics(days);
  return result.overall;
}

export async function getCBOLDailySummary(days: number = 7): Promise<CBOLDailySummary[]> {
  const result = await getAllCBOLAnalytics(days);
  return result.daily;
}

export async function getCBOLWeeklySummary(days: number = 14): Promise<CBOLWeeklySummary[]> {
  const result = await getAllCBOLAnalytics(days);
  return result.weekly;
}

export async function getCBOLBankSummary(days: number = 7): Promise<CBOLBankSummary[]> {
  const result = await getAllCBOLAnalytics(days);
  return result.banks;
}

export async function getCBOLFailureReasons(days: number = 7): Promise<CBOLFailureReason[]> {
  const result = await getAllCBOLAnalytics(days);
  return result.failures;
}

export { DB_ID };
