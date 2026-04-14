// Payment KPI Queries for DC-3.7.7 System
// Sanjeev Babbar - Amdocs
//
// Database: DC-PROD-CUST
// Table: CBS_OWNER.PAY_KPI_DASH
// Description: Weekly payment processing success/failure metrics

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 20000; // 20s — align with ordering/journals; fewer false timeouts on PAY_KPI_DASH

// Raw database record interface
export interface PaymentKPIRecord {
  FROM_DATE: string;
  TO_DATE1: string;
  TOT_COUNT: number;
  SUCCESS_CNT: number;
  FAILURE_CNT: number;
  SUCCESS_PER: string;
  FAIL_PER: string;
  REPORT_RUN_DATE: string;
}

// Transformed summary interface for frontend
export interface PaymentKPISummary {
  periodStart: string;
  periodEnd: string;
  totalTransactions: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  failureRate: number;
  reportDate: string;
}

// Trend data for charts
export interface PaymentTrendData {
  period: string;
  periodStart: string;
  periodEnd: string;
  total: number;
  success: number;
  failure: number;
  successRate: number;
  failureRate: number;
}

// Statistics interface
export interface PaymentStatistics {
  avgSuccessRate: number;
  avgFailureRate: number;
  avgTotalTransactions: number;
  minSuccessRate: number;
  maxSuccessRate: number;
  totalTransactionsAllTime: number;
  totalSuccessAllTime: number;
  totalFailureAllTime: number;
  periodCount: number;
}

/**
 * Get payment KPI data
 * @param limit Number of records to fetch (default: 20 weeks)
 */
export async function getPaymentKPIData(limit: number = 20): Promise<PaymentKPIRecord[]> {
  // Use subquery to ensure ORDER BY is applied before ROWNUM limit
  const sql = `
    SELECT * FROM (
      SELECT
        FROM_DATE,
        TO_DATE1,
        TOT_COUNT,
        SUCCESS_CNT,
        FAILURE_CNT,
        SUCCESS_PER,
        FAIL_PER,
        REPORT_RUN_DATE
      FROM CBS_OWNER.PAY_KPI_DASH
      ORDER BY FROM_DATE DESC
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<PaymentKPIRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get latest payment KPI record
 */
export async function getLatestPaymentKPI(): Promise<PaymentKPIRecord | null> {
  // Optimized query - order by FROM_DATE DESC and get first row (uses index)
  const sql = `
    SELECT * FROM (
      SELECT
        FROM_DATE,
        TO_DATE1,
        TOT_COUNT,
        SUCCESS_CNT,
        FAILURE_CNT,
        SUCCESS_PER,
        FAIL_PER,
        REPORT_RUN_DATE
      FROM CBS_OWNER.PAY_KPI_DASH
      ORDER BY FROM_DATE DESC
    ) WHERE ROWNUM = 1
  `;

  const { rows } = await executeQueryWithTimeout<PaymentKPIRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows[0] || null;
}

/**
 * Get payment KPI data for a specific date range
 */
export async function getPaymentKPIByDateRange(
  startDate: string,
  endDate: string
): Promise<PaymentKPIRecord[]> {
  const sql = `
    SELECT
      FROM_DATE,
      TO_DATE1,
      TOT_COUNT,
      SUCCESS_CNT,
      FAILURE_CNT,
      SUCCESS_PER,
      FAIL_PER,
      REPORT_RUN_DATE
    FROM CBS_OWNER.PAY_KPI_DASH
    WHERE FROM_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
    ORDER BY FROM_DATE DESC
  `;

  const { rows } = await executeQueryWithTimeout<PaymentKPIRecord>(DB_ID, sql, { startDate, endDate }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get all payment KPI data - LIMITED to prevent full table scan
 * @param limit Maximum rows to fetch (default: 200 weeks ~ 4 years)
 */
export async function getAllPaymentKPIHistory(limit: number = 200): Promise<PaymentKPIRecord[]> {
  // PRODUCTION SAFETY: Always use ROWNUM limit to prevent full table scans
  const sql = `
    SELECT * FROM (
      SELECT
        FROM_DATE,
        TO_DATE1,
        TOT_COUNT,
        SUCCESS_CNT,
        FAILURE_CNT,
        SUCCESS_PER,
        FAIL_PER,
        REPORT_RUN_DATE
      FROM CBS_OWNER.PAY_KPI_DASH
      ORDER BY FROM_DATE DESC
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<PaymentKPIRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Transform raw payment record to summary format
 */
export function transformToSummary(record: PaymentKPIRecord): PaymentKPISummary {
  return {
    periodStart: record.FROM_DATE,
    periodEnd: record.TO_DATE1,
    totalTransactions: record.TOT_COUNT,
    successCount: record.SUCCESS_CNT,
    failureCount: record.FAILURE_CNT,
    successRate: parseFloat(record.SUCCESS_PER) || 0,
    failureRate: parseFloat(record.FAIL_PER) || 0,
    reportDate: record.REPORT_RUN_DATE,
  };
}

/**
 * Transform payment records to trend data for charts
 */
export function transformToTrendData(records: PaymentKPIRecord[]): PaymentTrendData[] {
  return records.map(record => {
    const startDate = new Date(record.FROM_DATE);
    const endDate = new Date(record.TO_DATE1);
    
    // Create a period label like "Jun 3-9"
    const periodLabel = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${endDate.getDate()}`;
    
    return {
      period: periodLabel,
      periodStart: record.FROM_DATE,
      periodEnd: record.TO_DATE1,
      total: record.TOT_COUNT,
      success: record.SUCCESS_CNT,
      failure: record.FAILURE_CNT,
      successRate: parseFloat(record.SUCCESS_PER) || 0,
      failureRate: parseFloat(record.FAIL_PER) || 0,
    };
  }).reverse(); // Reverse for chronological order in charts
}

/**
 * Calculate statistics from payment records
 */
export function calculateStatistics(records: PaymentKPIRecord[]): PaymentStatistics {
  if (records.length === 0) {
    return {
      avgSuccessRate: 0,
      avgFailureRate: 0,
      avgTotalTransactions: 0,
      minSuccessRate: 0,
      maxSuccessRate: 0,
      totalTransactionsAllTime: 0,
      totalSuccessAllTime: 0,
      totalFailureAllTime: 0,
      periodCount: 0,
    };
  }

  const successRates = records.map(r => parseFloat(r.SUCCESS_PER) || 0);
  const failureRates = records.map(r => parseFloat(r.FAIL_PER) || 0);
  const totals = records.map(r => r.TOT_COUNT);
  
  const totalTransactionsAllTime = records.reduce((sum, r) => sum + r.TOT_COUNT, 0);
  const totalSuccessAllTime = records.reduce((sum, r) => sum + r.SUCCESS_CNT, 0);
  const totalFailureAllTime = records.reduce((sum, r) => sum + r.FAILURE_CNT, 0);

  return {
    avgSuccessRate: Math.round((successRates.reduce((a, b) => a + b, 0) / successRates.length) * 100) / 100,
    avgFailureRate: Math.round((failureRates.reduce((a, b) => a + b, 0) / failureRates.length) * 100) / 100,
    avgTotalTransactions: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
    minSuccessRate: Math.min(...successRates),
    maxSuccessRate: Math.max(...successRates),
    totalTransactionsAllTime,
    totalSuccessAllTime,
    totalFailureAllTime,
    periodCount: records.length,
  };
}

/**
 * Calculate week-over-week change
 */
export function calculateWeeklyChange(
  current: PaymentKPIRecord,
  previous: PaymentKPIRecord | null
): {
  transactionChange: number;
  transactionChangePercent: number;
  successRateChange: number;
  failureChange: number;
} {
  if (!previous) {
    return {
      transactionChange: 0,
      transactionChangePercent: 0,
      successRateChange: 0,
      failureChange: 0,
    };
  }

  const transactionChange = current.TOT_COUNT - previous.TOT_COUNT;
  const transactionChangePercent = previous.TOT_COUNT > 0
    ? ((transactionChange / previous.TOT_COUNT) * 100)
    : 0;

  const currentSuccessRate = parseFloat(current.SUCCESS_PER) || 0;
  const previousSuccessRate = parseFloat(previous.SUCCESS_PER) || 0;
  const successRateChange = currentSuccessRate - previousSuccessRate;

  const failureChange = current.FAILURE_CNT - previous.FAILURE_CNT;

  return {
    transactionChange,
    transactionChangePercent: Math.round(transactionChangePercent * 100) / 100,
    successRateChange: Math.round(successRateChange * 100) / 100,
    failureChange,
  };
}

/**
 * Get all payment KPI data with summaries, trends, and statistics
 */
export async function getAllPaymentKPIs(): Promise<{
  latest: PaymentKPISummary | null;
  previous: PaymentKPISummary | null;
  weeklyChange: ReturnType<typeof calculateWeeklyChange>;
  trend: PaymentTrendData[];
  statistics: PaymentStatistics;
  rawData: PaymentKPIRecord[];
}> {
  const records = await getPaymentKPIData(20);

  const latestRecord = records[0] || null;
  const previousRecord = records[1] || null;

  return {
    latest: latestRecord ? transformToSummary(latestRecord) : null,
    previous: previousRecord ? transformToSummary(previousRecord) : null,
    weeklyChange: latestRecord
      ? calculateWeeklyChange(latestRecord, previousRecord)
      : { transactionChange: 0, transactionChangePercent: 0, successRateChange: 0, failureChange: 0 },
    trend: transformToTrendData(records),
    statistics: calculateStatistics(records),
    rawData: records,
  };
}

export { DB_ID };

