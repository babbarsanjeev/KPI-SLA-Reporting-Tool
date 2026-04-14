// Journals Delivery KPI Queries
// Sanjeev Babbar - Amdocs
// LLA Journal Feed History - File vs DB reconciliation

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 20000; // 20 seconds max

// Interfaces
export interface JournalRecord {
  subcycleDate: string;
  completionDate: string;
  fileName: string | null;
  fileDetail: string | null;
  recordCountDb: number;
  feedFileAmount: number | null;
  dbAmount: number;
  absDbAmount: number;
  matchStatus: 'MATCH' | 'MISMATCH';
  feedType: 'DAILY' | 'MONTHLY';
}

export interface JournalSummary {
  totalRecords: number;
  totalMatched: number;
  totalMismatched: number;
  matchRate: number;
  totalRevenue: number;
  avgDailyRevenue: number;
  periodStart: string;
  periodEnd: string;
  kpiStatus: number; // 100 if yesterday's feed exists, else 0
  yesterdayFeedExists: boolean;
  /** Most recent feed date in DB (YYYY-MM-DD). Used to show breach / pending since. */
  lastFeedDate: string | null;
  /** When feeds are missing, first date with no feed (pending since). */
  pendingSince: string | null;
}

export interface DailyComparison {
  label: string;
  daysAgo: number;
  date: string;
  dateFormatted: string;
  dayName: string; // Monday, Tuesday, etc.
  recordCount: number;
  revenue: number;
  matchStatus: 'MATCH' | 'MISMATCH';
  fileName: string | null;
  changePercent: number | null; // % change vs previous comparison
}

export interface MonthlyComparison {
  label: string;
  monthsAgo: number;
  month: string;
  monthName: string;
  recordCount: number;
  revenue: number;
  fileCount: number;
  changePercent: number | null; // % change vs previous month
}

export interface JournalsKPIData {
  summary: JournalSummary;
  latestRecords: JournalRecord[];
  dailyComparisons: DailyComparison[];
  monthlyComparisons: MonthlyComparison[];
  dailyTrend: { date: string; dateLabel: string; records: number; revenue: number }[];
  monthlyTrend: { month: string; monthName: string; records: number; revenue: number }[];
  queryStats: {
    totalTime: number;
    queriesRun: number;
  };
}

// Month name mapping
const MONTH_NAMES: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
  '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
  '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec'
};

// Day name mapping
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatMonthName(yyyyMm: string): string {
  if (!yyyyMm || yyyyMm.length < 7) return yyyyMm;
  const [year, month] = yyyyMm.split('-');
  return `${MONTH_NAMES[month] || month} ${year}`;
}

function formatDateLabel(yyyyMmDd: string): string {
  if (!yyyyMmDd || yyyyMmDd.length < 10) return yyyyMmDd;
  const [, month, day] = yyyyMmDd.split('-');
  return `${MONTH_NAMES[month] || month} ${parseInt(day)}`;
}

function formatDateWithDay(yyyyMmDd: string): string {
  if (!yyyyMmDd || yyyyMmDd.length < 10) return yyyyMmDd;
  const date = new Date(yyyyMmDd);
  const [, month, day] = yyyyMmDd.split('-');
  const dayName = DAY_NAMES[date.getDay()];
  return `${MONTH_NAMES[month] || month} ${parseInt(day)} (${dayName})`;
}

function getDayName(yyyyMmDd: string): string {
  if (!yyyyMmDd || yyyyMmDd.length < 10) return '';
  const date = new Date(yyyyMmDd);
  return DAY_NAMES_FULL[date.getDay()];
}

/**
 * Determine feed type by date: monthly is always executed on the 1st of the month.
 * Any other date is DAILY.
 */
function getFeedType(subcycleDate: string): 'DAILY' | 'MONTHLY' {
  if (!subcycleDate || subcycleDate.length < 10) return 'DAILY';
  const day = subcycleDate.slice(8, 10); // YYYY-MM-DD -> DD
  return day === '01' ? 'MONTHLY' : 'DAILY';
}

/**
 * Get overall summary statistics
 */
/** Add one day to YYYY-MM-DD and return YYYY-MM-DD */
function addDay(yyyyMmDd: string): string {
  const d = new Date(yyyyMmDd + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function getJournalSummary(days: number = 7): Promise<JournalSummary> {
  // Check if yesterday's feed exists (for KPI status)
  const yesterdaySql = `
    SELECT COUNT(*) AS CNT
    FROM CBS_OWNER.LLA_JNL_FEED_HIST
    WHERE JNL_SUBCYCLE_END_DT = TRUNC(SYSDATE) - 1
      AND FILE_NAME IS NOT NULL
  `;

  // Most recent feed date (for breach / pending since)
  const lastFeedSql = `
    SELECT TO_CHAR(MAX(JNL_SUBCYCLE_END_DT), 'YYYY-MM-DD') AS LAST_FEED
    FROM CBS_OWNER.LLA_JNL_FEED_HIST
  `;

  const summarySql = `
    SELECT 
      COUNT(*) AS TOTAL_RECORDS,
      SUM(CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 THEN 1 ELSE 0 END) AS TOTAL_MATCHED,
      SUM(CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) >= 1 THEN 1 ELSE 0 END) AS TOTAL_MISMATCHED,
      ROUND(SUM(ABS(NVL(DB_AMOUNT, 0))), 2) AS TOTAL_REVENUE,
      ROUND(SUM(ABS(NVL(DB_AMOUNT, 0))) / NULLIF(COUNT(DISTINCT JNL_SUBCYCLE_END_DT), 0), 2) AS AVG_DAILY_REVENUE,
      TO_CHAR(MIN(JNL_SUBCYCLE_END_DT), 'YYYY-MM-DD') AS PERIOD_START,
      TO_CHAR(MAX(JNL_SUBCYCLE_END_DT), 'YYYY-MM-DD') AS PERIOD_END
    FROM CBS_OWNER.LLA_JNL_FEED_HIST
    WHERE JNL_SUBCYCLE_END_DT >= TRUNC(SYSDATE) - :days
      AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
  `;

  const [yesterdayResult, lastFeedResult, summaryResult] = await Promise.all([
    executeQueryWithTimeout<{ CNT: number }>(DB_ID, yesterdaySql, {}, QUERY_TIMEOUT),
    executeQueryWithTimeout<{ LAST_FEED: string | null }>(DB_ID, lastFeedSql, {}, QUERY_TIMEOUT),
    executeQueryWithTimeout<{
      TOTAL_RECORDS: number;
      TOTAL_MATCHED: number;
      TOTAL_MISMATCHED: number;
      TOTAL_REVENUE: number;
      AVG_DAILY_REVENUE: number;
      PERIOD_START: string;
      PERIOD_END: string;
    }>(DB_ID, summarySql, { days }, QUERY_TIMEOUT),
  ]);

  const yesterdayFeedExists = (yesterdayResult.rows[0]?.CNT || 0) > 0;
  const lastFeedDate = lastFeedResult.rows[0]?.LAST_FEED?.trim() || null;
  const pendingSince =
    !yesterdayFeedExists && lastFeedDate ? addDay(lastFeedDate) : null;

  const data = summaryResult.rows[0];
  const total = data?.TOTAL_RECORDS || 0;
  const matched = data?.TOTAL_MATCHED || 0;

  return {
    totalRecords: total,
    totalMatched: matched,
    totalMismatched: data?.TOTAL_MISMATCHED || 0,
    matchRate: total > 0 ? Math.round((matched / total) * 10000) / 100 : 100,
    totalRevenue: data?.TOTAL_REVENUE || 0,
    avgDailyRevenue: data?.AVG_DAILY_REVENUE || 0,
    periodStart: data?.PERIOD_START || '',
    periodEnd: data?.PERIOD_END || '',
    kpiStatus: yesterdayFeedExists ? 100 : 0,
    yesterdayFeedExists,
    lastFeedDate,
    pendingSince,
  };
}

/**
 * Get latest journal records
 */
export async function getLatestRecords(limit: number = 20): Promise<JournalRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS SUBCYCLE_DATE,
        TO_CHAR(JNL_COMPLETION_DT, 'YYYY-MM-DD') AS COMPLETION_DATE,
        FILE_NAME,
        FILE_DETAIL,
        RECORD_COUNT_DB,
        FEED_FILE_AMOUNT,
        DB_AMOUNT,
        ABS(NVL(DB_AMOUNT, 0)) AS ABS_DB_AMOUNT,
        CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 THEN 'MATCH' ELSE 'MISMATCH' END AS MATCH_STATUS
      FROM CBS_OWNER.LLA_JNL_FEED_HIST
      ORDER BY JNL_SUBCYCLE_END_DT DESC
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<{
    SUBCYCLE_DATE: string;
    COMPLETION_DATE: string;
    FILE_NAME: string | null;
    FILE_DETAIL: string | null;
    RECORD_COUNT_DB: number;
    FEED_FILE_AMOUNT: number | null;
    DB_AMOUNT: number;
    ABS_DB_AMOUNT: number;
    MATCH_STATUS: string;
  }>(DB_ID, sql, { limit }, QUERY_TIMEOUT);

  return rows.map(row => ({
    subcycleDate: row.SUBCYCLE_DATE,
    completionDate: row.COMPLETION_DATE,
    fileName: row.FILE_NAME,
    fileDetail: row.FILE_DETAIL,
    recordCountDb: row.RECORD_COUNT_DB,
    feedFileAmount: row.FEED_FILE_AMOUNT,
    dbAmount: row.DB_AMOUNT,
    absDbAmount: row.ABS_DB_AMOUNT,
    matchStatus: row.MATCH_STATUS as 'MATCH' | 'MISMATCH',
    feedType: getFeedType(row.SUBCYCLE_DATE),
  }));
}

/**
 * Get daily feed comparisons for -7, -14, -21, -30 days
 */
export async function getDailyComparisons(): Promise<DailyComparison[]> {
  // Get all data at once for better efficiency
  const sql = `
    SELECT 
      TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS SUBCYCLE_DATE,
      TRUNC(SYSDATE) - JNL_SUBCYCLE_END_DT AS DAYS_AGO,
      RECORD_COUNT_DB,
      ABS(NVL(DB_AMOUNT, 0)) AS REVENUE,
      FILE_NAME,
      CASE WHEN ABS(NVL(FEED_FILE_AMOUNT,0) - ABS(NVL(DB_AMOUNT,0))) < 1 THEN 'MATCH' ELSE 'MISMATCH' END AS MATCH_STATUS
    FROM CBS_OWNER.LLA_JNL_FEED_HIST
    WHERE JNL_SUBCYCLE_END_DT IN (
      TRUNC(SYSDATE) - 7,
      TRUNC(SYSDATE) - 14,
      TRUNC(SYSDATE) - 21,
      TRUNC(SYSDATE) - 30
    )
    AND TO_CHAR(JNL_SUBCYCLE_END_DT, 'DD') != '01'
    ORDER BY JNL_SUBCYCLE_END_DT DESC
  `;

  try {
    const { rows } = await executeQueryWithTimeout<{
      SUBCYCLE_DATE: string;
      DAYS_AGO: number;
      RECORD_COUNT_DB: number;
      REVENUE: number;
      FILE_NAME: string | null;
      MATCH_STATUS: string;
    }>(DB_ID, sql, {}, QUERY_TIMEOUT);

    // Group by days and pick one record per day
    const dayMap = new Map<number, typeof rows[0]>();
    const targetDays = [7, 14, 21, 30];
    
    rows.forEach(row => {
      const daysAgo = Math.round(row.DAYS_AGO);
      if (targetDays.includes(daysAgo) && !dayMap.has(daysAgo)) {
        dayMap.set(daysAgo, row);
      }
    });

    // Build comparison points in order: -7d, -14d, -21d, -30d
    // and compare each point with the next older point.
    const ordered = targetDays
      .map((daysAgo) => ({ daysAgo, row: dayMap.get(daysAgo) }))
      .filter((x): x is { daysAgo: number; row: NonNullable<typeof x.row> } => !!x.row);

    const results: DailyComparison[] = ordered.map(({ daysAgo, row }, idx) => {
      const priorPointRevenue = ordered[idx + 1]?.row.REVENUE ?? null;
      const changePercent = priorPointRevenue !== null && priorPointRevenue > 0
        ? Math.round(((row.REVENUE - priorPointRevenue) / priorPointRevenue) * 10000) / 100
        : null;

      return {
        label: `-${daysAgo}d`,
        daysAgo,
        date: row.SUBCYCLE_DATE,
        dateFormatted: formatDateWithDay(row.SUBCYCLE_DATE),
        dayName: getDayName(row.SUBCYCLE_DATE),
        recordCount: row.RECORD_COUNT_DB,
        revenue: row.REVENUE,
        matchStatus: row.MATCH_STATUS as 'MATCH' | 'MISMATCH',
        fileName: row.FILE_NAME,
        changePercent,
      };
    });

    return results;
  } catch (error) {
    console.error('Error fetching daily comparisons:', error);
    return [];
  }
}

/**
 * Get monthly feed comparisons for -1 to -6 months
 */
export async function getMonthlyComparisons(): Promise<MonthlyComparison[]> {
  const sql = `
    SELECT 
      TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM') AS MONTH_LABEL,
      SUM(RECORD_COUNT_DB) AS TOTAL_RECORDS,
      SUM(ABS(NVL(DB_AMOUNT, 0))) AS TOTAL_REVENUE,
      COUNT(*) AS FILE_COUNT
    FROM CBS_OWNER.LLA_JNL_FEED_HIST
    WHERE JNL_SUBCYCLE_END_DT >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -6)
      AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE, 'MM')
    GROUP BY TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM')
    ORDER BY MONTH_LABEL DESC
  `;

  try {
    const { rows } = await executeQueryWithTimeout<{
      MONTH_LABEL: string;
      TOTAL_RECORDS: number;
      TOTAL_REVENUE: number;
      FILE_COUNT: number;
    }>(DB_ID, sql, {}, QUERY_TIMEOUT);

    const results: MonthlyComparison[] = [];

    rows.forEach((row, idx) => {
      // rows are sorted DESC (latest -> oldest), so compare each month to the next
      // element in the list (the true previous month in chronology).
      const priorMonthRevenue = rows[idx + 1]?.TOTAL_REVENUE ?? null;
      const changePercent = priorMonthRevenue !== null && priorMonthRevenue > 0
        ? Math.round(((row.TOTAL_REVENUE - priorMonthRevenue) / priorMonthRevenue) * 10000) / 100
        : null;

      results.push({
        label: `-${idx + 1}m`,
        monthsAgo: idx + 1,
        month: row.MONTH_LABEL,
        monthName: formatMonthName(row.MONTH_LABEL),
        recordCount: row.TOTAL_RECORDS,
        revenue: row.TOTAL_REVENUE,
        fileCount: row.FILE_COUNT,
        changePercent,
      });

    });

    return results;
  } catch (error) {
    console.error('Error fetching monthly comparisons:', error);
    return [];
  }
}

/**
 * Get daily trend for chart (last N days - daily feeds only)
 */
export async function getDailyTrend(days: number = 7): Promise<{ date: string; dateLabel: string; records: number; revenue: number }[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM-DD') AS FEED_DATE,
        RECORD_COUNT_DB AS RECORDS,
        ABS(NVL(DB_AMOUNT, 0)) AS REVENUE
      FROM CBS_OWNER.LLA_JNL_FEED_HIST
      WHERE JNL_SUBCYCLE_END_DT >= TRUNC(SYSDATE) - :days
        AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
        AND TO_CHAR(JNL_SUBCYCLE_END_DT, 'DD') != '01'
      ORDER BY JNL_SUBCYCLE_END_DT DESC
    ) WHERE ROWNUM <= :days
  `;

  const { rows } = await executeQueryWithTimeout<{
    FEED_DATE: string;
    RECORDS: number;
    REVENUE: number;
  }>(DB_ID, sql, { days }, QUERY_TIMEOUT);

  return rows.map(row => ({
    date: row.FEED_DATE,
    dateLabel: formatDateLabel(row.FEED_DATE),
    records: row.RECORDS,
    revenue: row.REVENUE,
  })).reverse();
}

/**
 * Get monthly trend for chart (last 12 months - all feeds aggregated)
 */
export async function getMonthlyTrend(): Promise<{ month: string; monthName: string; records: number; revenue: number }[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM') AS FEED_MONTH,
        SUM(RECORD_COUNT_DB) AS TOTAL_RECORDS,
        SUM(ABS(NVL(DB_AMOUNT, 0))) AS TOTAL_REVENUE
      FROM CBS_OWNER.LLA_JNL_FEED_HIST
      WHERE JNL_SUBCYCLE_END_DT >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -12)
        AND JNL_SUBCYCLE_END_DT < TRUNC(SYSDATE) + 1
      GROUP BY TO_CHAR(JNL_SUBCYCLE_END_DT, 'YYYY-MM')
      ORDER BY FEED_MONTH DESC
    ) WHERE ROWNUM <= 12
  `;

  const { rows } = await executeQueryWithTimeout<{
    FEED_MONTH: string;
    TOTAL_RECORDS: number;
    TOTAL_REVENUE: number;
  }>(DB_ID, sql, {}, QUERY_TIMEOUT);

  return rows.map(row => ({
    month: row.FEED_MONTH,
    monthName: formatMonthName(row.FEED_MONTH),
    records: row.TOTAL_RECORDS,
    revenue: row.TOTAL_REVENUE,
  })).reverse();
}

/**
 * Get all Journals KPI data with parallel execution
 */
export async function getAllJournalsKPI(days: number = 7): Promise<JournalsKPIData> {
  const startTime = Date.now();

  const results = await Promise.allSettled([
    getJournalSummary(days),
    getLatestRecords(30),
    getDailyComparisons(),
    getMonthlyComparisons(),
    getDailyTrend(days),
    getMonthlyTrend(),
  ]);

  const endTime = Date.now();

  // Extract results with fallbacks
  const summary = results[0].status === 'fulfilled'
    ? results[0].value
    : {
        totalRecords: 0,
        totalMatched: 0,
        totalMismatched: 0,
        matchRate: 100,
        totalRevenue: 0,
        avgDailyRevenue: 0,
        periodStart: '',
        periodEnd: '',
        kpiStatus: 0,
        yesterdayFeedExists: false,
        lastFeedDate: null as string | null,
        pendingSince: null as string | null,
      };

  const latestRecords = results[1].status === 'fulfilled' ? results[1].value : [];
  const dailyComparisons = results[2].status === 'fulfilled' ? results[2].value : [];
  const monthlyComparisons = results[3].status === 'fulfilled' ? results[3].value : [];
  const dailyTrend = results[4].status === 'fulfilled' ? results[4].value : [];
  const monthlyTrend = results[5].status === 'fulfilled' ? results[5].value : [];

  // Log any failures
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(`Journals query ${index} failed:`, result.reason);
    }
  });

  return {
    summary,
    latestRecords,
    dailyComparisons,
    monthlyComparisons,
    dailyTrend,
    monthlyTrend,
    queryStats: {
      totalTime: endTime - startTime,
      queriesRun: results.filter(r => r.status === 'fulfilled').length,
    },
  };
}
