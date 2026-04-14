/**
 * RECON KPI Database Queries
 * Queries for Collection Reconciliation KPI data from RECON_KPI_DASH table
 * 
 * Performance Optimized: Single query approach with JS aggregations
 * Author: Digital COE Gen AI Team - Amdocs
 */

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 10000; // 10 seconds max

// Cache for data to avoid duplicate queries within same request
let dataCache: { data: RECONKPIRecord[]; timestamp: number } | null = null;
const CACHE_TTL = 5000; // 5 seconds cache

export interface RECONKPIRecord {
  from_date: string;
  to_date: string;
  tot_count: number;
  failure_cnt: number;
  success_cnt: number;
  success_per: number;
  fail_per: number;
  report_run_date: string;
}

export interface RECONKPISummary {
  latest_success_per: number;
  latest_fail_per: number;
  avg_success_per: number;
  avg_fail_per: number;
  total_records: number;
  latest_tot_count: number;
  latest_success_cnt: number;
  latest_failure_cnt: number;
  min_success_per: number;
  max_success_per: number;
  last_report_date: string | null;
}

export interface RECONTrendRecord {
  month_label: string;
  from_date: string;
  to_date: string;
  success_per: number;
  fail_per: number;
  tot_count: number;
  success_cnt: number;
  failure_cnt: number;
}

/**
 * Get all raw RECON KPI data - no aggregations, just raw select
 * Uses caching to avoid duplicate queries within same request cycle
 */
export async function getRECONKPIData(limit: number = 100): Promise<RECONKPIRecord[]> {
  // Check cache first (for performance within same request)
  const now = Date.now();
  if (dataCache && (now - dataCache.timestamp) < CACHE_TTL && dataCache.data.length >= limit) {
    return dataCache.data.slice(0, limit);
  }

  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
        TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
        NVL(TOT_COUNT, 0) AS TOT_COUNT,
        NVL(FAILURE_CNT, 0) AS FAILURE_CNT,
        NVL(SUCCESS_CNT, 0) AS SUCCESS_CNT,
        NVL(SUCCESS_PER, 0) AS SUCCESS_PER,
        NVL(FAIL_PER, 0) AS FAIL_PER,
        TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') AS REPORT_RUN_DATE
      FROM RECON_KPI_DASH
      WHERE REPORT_RUN_DATE IS NOT NULL
      ORDER BY FROM_DATE DESC
    ) WHERE ROWNUM <= ${Math.max(limit, 100)}
  `;

  const { rows } = await executeQueryWithTimeout<any>(DB_ID, sql, {}, QUERY_TIMEOUT);

  const mappedData = rows.map(row => ({
    from_date: row.FROM_DATE || '',
    to_date: row.TO_DATE || '',
    tot_count: Number(row.TOT_COUNT) || 0,
    failure_cnt: Number(row.FAILURE_CNT) || 0,
    success_cnt: Number(row.SUCCESS_CNT) || 0,
    success_per: Number(row.SUCCESS_PER) || 0,
    fail_per: Number(row.FAIL_PER) || 0,
    report_run_date: row.REPORT_RUN_DATE || ''
  }));

  // Update cache
  dataCache = { data: mappedData, timestamp: now };

  return mappedData.slice(0, limit);
}

/**
 * Get RECON KPI summary - calculated from raw data in JS
 */
export async function getRECONKPISummary(): Promise<RECONKPISummary> {
  const records = await getRECONKPIData(100);
  
  if (records.length === 0) {
    return {
      latest_success_per: 0,
      latest_fail_per: 0,
      avg_success_per: 0,
      avg_fail_per: 0,
      total_records: 0,
      latest_tot_count: 0,
      latest_success_cnt: 0,
      latest_failure_cnt: 0,
      min_success_per: 0,
      max_success_per: 0,
      last_report_date: null
    };
  }

  const latest = records[0];
  const successPers = records.map(r => r.success_per).filter(v => v > 0);
  const failPers = records.map(r => r.fail_per).filter(v => v >= 0);

  return {
    latest_success_per: latest.success_per,
    latest_fail_per: latest.fail_per,
    avg_success_per: successPers.length > 0 ? Math.round((successPers.reduce((a, b) => a + b, 0) / successPers.length) * 100) / 100 : 0,
    avg_fail_per: failPers.length > 0 ? Math.round((failPers.reduce((a, b) => a + b, 0) / failPers.length) * 100) / 100 : 0,
    total_records: records.length,
    latest_tot_count: latest.tot_count,
    latest_success_cnt: latest.success_cnt,
    latest_failure_cnt: latest.failure_cnt,
    min_success_per: successPers.length > 0 ? Math.min(...successPers) : 0,
    max_success_per: successPers.length > 0 ? Math.max(...successPers) : 0,
    last_report_date: latest.report_run_date
  };
}

/**
 * Get weekly trend data - raw data with labels
 */
export async function getRECONKPIWeeklyTrend(weeks: number = 16): Promise<RECONTrendRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(FROM_DATE, 'DD-Mon') || ' to ' || TO_CHAR(TO_DATE1, 'DD-Mon') AS MONTH_LABEL,
        TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
        TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
        SUCCESS_PER,
        FAIL_PER,
        TOT_COUNT,
        SUCCESS_CNT,
        FAILURE_CNT
      FROM RECON_KPI_DASH
      WHERE REPORT_RUN_DATE IS NOT NULL
      ORDER BY FROM_DATE DESC
    ) WHERE ROWNUM <= ${weeks}
  `;

  const { rows } = await executeQueryWithTimeout<any>(DB_ID, sql, {}, QUERY_TIMEOUT);

  return rows.reverse().map(row => ({
    month_label: row.MONTH_LABEL || '',
    from_date: row.FROM_DATE || '',
    to_date: row.TO_DATE || '',
    success_per: parseFloat(row.SUCCESS_PER) || 0,
    fail_per: parseFloat(row.FAIL_PER) || 0,
    tot_count: parseFloat(row.TOT_COUNT) || 0,
    success_cnt: parseFloat(row.SUCCESS_CNT) || 0,
    failure_cnt: parseFloat(row.FAILURE_CNT) || 0
  }));
}

/**
 * Get monthly aggregated data - aggregation done in JS
 */
export async function getRECONKPIMonthlyTrend(months: number = 12): Promise<RECONTrendRecord[]> {
  const records = await getRECONKPIData(100);
  
  // Group by month in JavaScript
  const monthMap = new Map<string, RECONKPIRecord[]>();
  
  records.forEach(record => {
    if (record.from_date) {
      const date = new Date(record.from_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, []);
      }
      monthMap.get(monthKey)!.push(record);
    }
  });

  // Convert to trend records
  const result: RECONTrendRecord[] = [];
  const sortedKeys = Array.from(monthMap.keys()).sort();
  
  sortedKeys.slice(-months).forEach(key => {
    const records = monthMap.get(key)!;
    const date = new Date(key + '-01');
    
    result.push({
      month_label: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      from_date: records[records.length - 1].from_date,
      to_date: records[0].to_date,
      success_per: Math.round((records.reduce((sum, r) => sum + r.success_per, 0) / records.length) * 100) / 100,
      fail_per: Math.round((records.reduce((sum, r) => sum + r.fail_per, 0) / records.length) * 100) / 100,
      tot_count: records.reduce((sum, r) => sum + r.tot_count, 0),
      success_cnt: records.reduce((sum, r) => sum + r.success_cnt, 0),
      failure_cnt: records.reduce((sum, r) => sum + r.failure_cnt, 0)
    });
  });

  return result;
}

/**
 * Get recent records for table display
 */
export async function getRECONKPIRecent(limit: number = 50): Promise<RECONKPIRecord[]> {
  return getRECONKPIData(limit);
}

/**
 * Get RECON KPI data for a specific date range
 * Fixed: Uses bind parameters to prevent SQL injection
 */
export async function getRECONKPIByDateRange(startDate: Date, endDate: Date): Promise<RECONKPIRecord[]> {
  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];
  
  const sql = `
    SELECT 
      TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
      TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
      NVL(TOT_COUNT, 0) AS TOT_COUNT,
      NVL(FAILURE_CNT, 0) AS FAILURE_CNT,
      NVL(SUCCESS_CNT, 0) AS SUCCESS_CNT,
      NVL(SUCCESS_PER, 0) AS SUCCESS_PER,
      NVL(FAIL_PER, 0) AS FAIL_PER,
      TO_CHAR(REPORT_RUN_DATE, 'YYYY-MM-DD HH24:MI:SS') AS REPORT_RUN_DATE
    FROM RECON_KPI_DASH
    WHERE REPORT_RUN_DATE IS NOT NULL
      AND TRUNC(FROM_DATE) >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND TRUNC(TO_DATE1) <= TO_DATE(:endDate, 'YYYY-MM-DD')
    ORDER BY FROM_DATE DESC
  `;

  const { rows } = await executeQueryWithTimeout<any>(DB_ID, sql, { startDate: startDateStr, endDate: endDateStr }, QUERY_TIMEOUT);

  return rows.map(row => ({
    from_date: row.FROM_DATE || '',
    to_date: row.TO_DATE || '',
    tot_count: Number(row.TOT_COUNT) || 0,
    failure_cnt: Number(row.FAILURE_CNT) || 0,
    success_cnt: Number(row.SUCCESS_CNT) || 0,
    success_per: Number(row.SUCCESS_PER) || 0,
    fail_per: Number(row.FAIL_PER) || 0,
    report_run_date: row.REPORT_RUN_DATE || ''
  }));
}

/**
 * Clear data cache - useful when forcing refresh
 */
export function clearRECONCache(): void {
  dataCache = null;
}
