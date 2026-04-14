// RCS (Rich Communication Services) KPI Queries
// Sanjeev Babbar - Amdocs
// Performance Optimized: 2026-02-16 by Digital COE Gen AI Team
//
// Database: DC-PROD-CUST
// Table: MON_RCS_KPI_DASH
//
// CONNECTION MANAGEMENT GUARANTEE:
// All functions use executeQueryWithTimeout() which ensures proper connection cleanup
// via try-finally blocks in oracle-client.ts (lines 219-227). Connections are ALWAYS
// released back to the pool, even on timeout or error.

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 10000; // 10 seconds max

// RCS KPI data interface
export interface RCSKPIRecord {
  ACCOUNT_KPI_ID: number;
  RESULT_TYPE: string;
  VALUES_1: number;
  START_DATE: string;
  END_DATE: string;
  REPORT_RUN_DATE: string;
}

export interface RCSKPISummary {
  totalRecords: number;
  latestValue: number;
  avgValue: number;
  minValue: number;
  maxValue: number;
  periodStart: string;
  periodEnd: string;
  lastReportDate: string;
}

export interface RCSMonthlyTrend {
  month: string;
  monthLabel: string;
  value: number;
  count: number;
}

/**
 * Get all RCS KPI data
 * OPTIMIZED: Reduced default limit from 100 to 50 for faster initial load
 * Uses template literal for limit to avoid Oracle bind parameter type issues
 * Connection cleanup guaranteed by executeQueryWithTimeout's finally block
 */
export async function getRCSKPIData(limit: number = 50): Promise<RCSKPIRecord[]> {
  const sql = `
    SELECT /*+ INDEX_DESC(MON_RCS_KPI_DASH IDX_RCS_REPORT_DATE) */
      * FROM (
      SELECT 
        ACCOUNT_KPI_ID,
        RESULT_TYPE,
        NVL(VALUES_1, 0) AS VALUES_1,
        TO_CHAR(START_DATE, 'YYYY-MM-DD') as START_DATE,
        TO_CHAR(END_DATE, 'YYYY-MM-DD') as END_DATE,
        TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') as REPORT_RUN_DATE
      FROM MON_RCS_KPI_DASH
      WHERE REPORT_RUN_DATE IS NOT NULL
      ORDER BY REPORT_RUN_DATE DESC
    ) WHERE ROWNUM <= ${limit}
  `;

  const { rows } = await executeQueryWithTimeout<RCSKPIRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get RCS KPI data for a specific date range
 */
export async function getRCSKPIByDateRange(
  startDate: string,
  endDate: string
): Promise<RCSKPIRecord[]> {
  const sql = `
    SELECT 
      ACCOUNT_KPI_ID,
      RESULT_TYPE,
      NVL(VALUES_1, 0) AS VALUES_1,
      TO_CHAR(START_DATE, 'YYYY-MM-DD') as START_DATE,
      TO_CHAR(END_DATE, 'YYYY-MM-DD') as END_DATE,
      TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') as REPORT_RUN_DATE
    FROM MON_RCS_KPI_DASH
    WHERE REPORT_RUN_DATE IS NOT NULL
      AND TRUNC(START_DATE) >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND TRUNC(END_DATE) <= TO_DATE(:endDate, 'YYYY-MM-DD')
    ORDER BY START_DATE DESC
  `;

  const { rows } = await executeQueryWithTimeout<RCSKPIRecord>(DB_ID, sql, { startDate, endDate }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get RCS KPI Summary Statistics
 * OPTIMIZED: Uses single query with MAX(...) KEEP to avoid ORA-00937 error
 * Ensures connection is properly released via executeQueryWithTimeout's finally block
 */
export async function getRCSKPISummary(): Promise<RCSKPISummary | null> {
  // Single query using MAX(...) KEEP (DENSE_RANK FIRST...) for latest value
  // This is Oracle's recommended way to get the latest value in an aggregate query
  const sql = `
    SELECT 
      COUNT(*) as TOTAL_RECORDS,
      NVL(ROUND(AVG(VALUES_1), 2), 0) as AVG_VALUE,
      NVL(MIN(VALUES_1), 0) as MIN_VALUE,
      NVL(MAX(VALUES_1), 0) as MAX_VALUE,
      TO_CHAR(MIN(START_DATE), 'YYYY-MM-DD') as PERIOD_START,
      TO_CHAR(MAX(END_DATE), 'YYYY-MM-DD') as PERIOD_END,
      TO_CHAR(MAX(REPORT_RUN_DATE), 'YYYY-MM-DD HH24:MI:SS') as LAST_REPORT_DATE,
      NVL(
        MAX(VALUES_1) KEEP (DENSE_RANK FIRST ORDER BY REPORT_RUN_DATE DESC),
        0
      ) as LATEST_VALUE
    FROM MON_RCS_KPI_DASH
    WHERE REPORT_RUN_DATE IS NOT NULL
  `;

  const { rows } = await executeQueryWithTimeout<{
    TOTAL_RECORDS: number;
    AVG_VALUE: number;
    MIN_VALUE: number;
    MAX_VALUE: number;
    PERIOD_START: string;
    PERIOD_END: string;
    LAST_REPORT_DATE: string;
    LATEST_VALUE: number;
  }>(DB_ID, sql, {}, QUERY_TIMEOUT);

  if (rows.length === 0) return null;

  const row = rows[0];

  return {
    totalRecords: Number(row.TOTAL_RECORDS) || 0,
    latestValue: Number(row.LATEST_VALUE) || 0,
    avgValue: Number(row.AVG_VALUE) || 0,
    minValue: Number(row.MIN_VALUE) || 0,
    maxValue: Number(row.MAX_VALUE) || 0,
    periodStart: row.PERIOD_START || '',
    periodEnd: row.PERIOD_END || '',
    lastReportDate: row.LAST_REPORT_DATE || '',
  };
}

/**
 * Get RCS KPI Monthly Trend
 * OPTIMIZED: Uses index hint for faster date range filtering
 * Uses template literal for months to avoid Oracle bind parameter type issues
 * Connection cleanup guaranteed by executeQueryWithTimeout's finally block
 */
export async function getRCSKPIMonthlyTrend(months: number = 12): Promise<RCSMonthlyTrend[]> {
  const sql = `
    SELECT /*+ INDEX(MON_RCS_KPI_DASH IDX_RCS_START_DATE) */
      * FROM (
      SELECT 
        TO_CHAR(START_DATE, 'YYYY-MM') as MONTH,
        TO_CHAR(START_DATE, 'Mon YYYY') as MONTH_LABEL,
        NVL(ROUND(AVG(VALUES_1), 2), 0) as AVG_VALUE,
        COUNT(*) as RECORD_COUNT
      FROM MON_RCS_KPI_DASH
      WHERE REPORT_RUN_DATE IS NOT NULL
        AND START_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -${months})
      GROUP BY TO_CHAR(START_DATE, 'YYYY-MM'), TO_CHAR(START_DATE, 'Mon YYYY')
      ORDER BY 1 DESC
    ) WHERE ROWNUM <= ${months}
  `;

  const { rows } = await executeQueryWithTimeout<{
    MONTH: string;
    MONTH_LABEL: string;
    AVG_VALUE: number;
    RECORD_COUNT: number;
  }>(DB_ID, sql, {}, QUERY_TIMEOUT);

  return rows.map(row => ({
    month: row.MONTH || '',
    monthLabel: row.MONTH_LABEL || '',
    value: Number(row.AVG_VALUE) || 0,
    count: Number(row.RECORD_COUNT) || 0,
  })).reverse(); // Chronological order
}

/**
 * Get distinct KPI IDs in the RCS table
 */
export async function getRCSKPIIds(): Promise<{ kpiId: number; count: number }[]> {
  const sql = `
    SELECT 
      ACCOUNT_KPI_ID as KPI_ID,
      COUNT(*) as RECORD_COUNT
    FROM MON_RCS_KPI_DASH
    WHERE REPORT_RUN_DATE IS NOT NULL
    GROUP BY ACCOUNT_KPI_ID
    ORDER BY ACCOUNT_KPI_ID
  `;

  const { rows } = await executeQueryWithTimeout<{ KPI_ID: number; RECORD_COUNT: number }>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows.map(row => ({
    kpiId: Number(row.KPI_ID) || 0,
    count: Number(row.RECORD_COUNT) || 0,
  }));
}

/**
 * Get RCS KPI data by specific KPI ID
 * Uses template literals for numeric parameters to avoid Oracle type issues
 */
export async function getRCSKPIByKPIId(kpiId: number, limit: number = 50): Promise<RCSKPIRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        ACCOUNT_KPI_ID,
        RESULT_TYPE,
        NVL(VALUES_1, 0) AS VALUES_1,
        TO_CHAR(START_DATE, 'YYYY-MM-DD') as START_DATE,
        TO_CHAR(END_DATE, 'YYYY-MM-DD') as END_DATE,
        TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') as REPORT_RUN_DATE
      FROM MON_RCS_KPI_DASH
      WHERE REPORT_RUN_DATE IS NOT NULL
        AND ACCOUNT_KPI_ID = ${kpiId}
      ORDER BY REPORT_RUN_DATE DESC
    ) WHERE ROWNUM <= ${limit}
  `;

  const { rows } = await executeQueryWithTimeout<RCSKPIRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows;
}

