// Recharges KPI Queries
// Sanjeev Babbar - Amdocs
// Daily recharge counts by channel for DC, JAM/CAY, BAR

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 15000; // 15 seconds max

// Interfaces
export interface RechargeRecord {
  rechargeDate: string;
  sourceId: number;
  sourceName: string;
  count: number;
}

export interface DailyRechargeTotal {
  date: string;
  totalRecharges: number;
  channelCount: number;
}

export interface ChannelSummary {
  sourceId: number;
  sourceName: string;
  totalRecharges: number;
  avgDaily: number;
  percentageShare: number;
}

export interface RechargeOverallSummary {
  totalRecharges: number;
  avgDailyRecharges: number;
  totalDays: number;
  activeChannels: number;
  topChannel: string;
  topChannelCount: number;
  periodStart: string;
  periodEnd: string;
}

export interface WeeklyRechargeData {
  weekStart: string;
  totalRecharges: number;
  avgDaily: number;
}

export interface RechargesKPIData {
  overall: RechargeOverallSummary;
  dailyTotals: DailyRechargeTotal[];
  channelBreakdown: ChannelSummary[];
  weeklyTrend: WeeklyRechargeData[];
  latestByChannel: RechargeRecord[];
  queryStats: {
    totalTime: number;
    queriesRun: number;
  };
}

/**
 * Get overall summary statistics for recharges
 */
export async function getRechargeOverallSummary(
  days: number = 30,
  startDate?: string,
  endDate?: string
): Promise<RechargeOverallSummary> {
  // Build date filter based on parameters
  const dateFilter = startDate && endDate
    ? `RECHARGE_DATE >= TO_DATE('${startDate}', 'YYYY-MM-DD') AND RECHARGE_DATE <= TO_DATE('${endDate}', 'YYYY-MM-DD')`
    : `RECHARGE_DATE >= TRUNC(SYSDATE) - :days AND RECHARGE_DATE < TRUNC(SYSDATE) + 1`;
  
  const sql = `
    SELECT 
      SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
      ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY,
      COUNT(DISTINCT RECHARGE_DATE) as TOTAL_DAYS,
      COUNT(DISTINCT RECHARGE_SOURCE_ID) as ACTIVE_CHANNELS,
      TO_CHAR(MIN(RECHARGE_DATE), 'YYYY-MM-DD') as PERIOD_START,
      TO_CHAR(MAX(RECHARGE_DATE), 'YYYY-MM-DD') as PERIOD_END
    FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
    WHERE ${dateFilter}
  `;
  
  // Query for top channel
  const topChannelSql = `
    SELECT * FROM (
      SELECT 
        RECHARGE_SOURCE as SOURCE_NAME,
        SUM(RECHARGE_COUNT) as TOTAL_COUNT
      FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
      WHERE ${dateFilter}
      GROUP BY RECHARGE_SOURCE
      ORDER BY TOTAL_COUNT DESC
    ) WHERE ROWNUM = 1
  `;

  const bindParams = startDate && endDate ? {} : { days };

  // Sequential (not parallel with each other): lowers peak concurrent connections when
  // getAllRechargesKPI runs five jobs in parallel — avoids 6 simultaneous CUST pool checkouts.
  const summaryResult = await executeQueryWithTimeout<{
    TOTAL_RECHARGES: number;
    AVG_DAILY: number;
    TOTAL_DAYS: number;
    ACTIVE_CHANNELS: number;
    PERIOD_START: string;
    PERIOD_END: string;
  }>(DB_ID, sql, bindParams, QUERY_TIMEOUT);
  const topChannelResult = await executeQueryWithTimeout<{
    SOURCE_NAME: string;
    TOTAL_COUNT: number;
  }>(DB_ID, topChannelSql, bindParams, QUERY_TIMEOUT);

  const summary = summaryResult.rows[0];
  const topChannel = topChannelResult.rows[0];

  return {
    totalRecharges: summary?.TOTAL_RECHARGES || 0,
    avgDailyRecharges: summary?.AVG_DAILY || 0,
    totalDays: summary?.TOTAL_DAYS || 0,
    activeChannels: summary?.ACTIVE_CHANNELS || 0,
    topChannel: topChannel?.SOURCE_NAME || 'N/A',
    topChannelCount: topChannel?.TOTAL_COUNT || 0,
    periodStart: summary?.PERIOD_START || '',
    periodEnd: summary?.PERIOD_END || '',
  };
}

/**
 * Get daily recharge totals
 */
export async function getDailyRechargeTotals(
  days: number = 30,
  startDate?: string,
  endDate?: string
): Promise<DailyRechargeTotal[]> {
  const dateFilter = startDate && endDate
    ? `RECHARGE_DATE >= TO_DATE('${startDate}', 'YYYY-MM-DD') AND RECHARGE_DATE <= TO_DATE('${endDate}', 'YYYY-MM-DD')`
    : `RECHARGE_DATE >= TRUNC(SYSDATE) - :days AND RECHARGE_DATE < TRUNC(SYSDATE) + 1`;
  
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(RECHARGE_DATE, 'YYYY-MM-DD') as RECHARGE_DATE,
        SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
        COUNT(DISTINCT RECHARGE_SOURCE_ID) as CHANNEL_COUNT
      FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
      WHERE ${dateFilter}
      GROUP BY RECHARGE_DATE
      ORDER BY RECHARGE_DATE DESC
    ) WHERE ROWNUM <= ${days + 10}
  `;

  const bindParams = startDate && endDate ? {} : { days };
  const { rows } = await executeQueryWithTimeout<{
    RECHARGE_DATE: string;
    TOTAL_RECHARGES: number;
    CHANNEL_COUNT: number;
  }>(DB_ID, sql, bindParams, QUERY_TIMEOUT);

  return rows.map(row => ({
    date: row.RECHARGE_DATE,
    totalRecharges: row.TOTAL_RECHARGES,
    channelCount: row.CHANNEL_COUNT,
  }));
}

/**
 * Get channel-wise breakdown summary
 */
export async function getChannelBreakdown(
  days: number = 30,
  startDate?: string,
  endDate?: string
): Promise<ChannelSummary[]> {
  const dateFilter = startDate && endDate
    ? `RECHARGE_DATE >= TO_DATE('${startDate}', 'YYYY-MM-DD') AND RECHARGE_DATE <= TO_DATE('${endDate}', 'YYYY-MM-DD')`
    : `RECHARGE_DATE >= TRUNC(SYSDATE) - :days AND RECHARGE_DATE < TRUNC(SYSDATE) + 1`;
  
  const sql = `
    SELECT * FROM (
      SELECT 
        RECHARGE_SOURCE_ID as SOURCE_ID,
        RECHARGE_SOURCE as SOURCE_NAME,
        SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
        ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY,
        ROUND(
          SUM(RECHARGE_COUNT) * 100.0 / 
          SUM(SUM(RECHARGE_COUNT)) OVER(), 
          2
        ) as PERCENTAGE_SHARE
      FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
      WHERE ${dateFilter}
      GROUP BY RECHARGE_SOURCE_ID, RECHARGE_SOURCE
      ORDER BY TOTAL_RECHARGES DESC
    ) WHERE ROWNUM <= 20
  `;

  const bindParams = startDate && endDate ? {} : { days };
  const { rows } = await executeQueryWithTimeout<{
    SOURCE_ID: number;
    SOURCE_NAME: string;
    TOTAL_RECHARGES: number;
    AVG_DAILY: number;
    PERCENTAGE_SHARE: number;
  }>(DB_ID, sql, bindParams, QUERY_TIMEOUT);

  return rows.map(row => ({
    sourceId: row.SOURCE_ID,
    sourceName: row.SOURCE_NAME || 'Unknown',
    totalRecharges: row.TOTAL_RECHARGES,
    avgDaily: row.AVG_DAILY,
    percentageShare: row.PERCENTAGE_SHARE,
  }));
}

/**
 * Get weekly recharge trends
 */
export async function getWeeklyRecharges(
  days: number = 60,
  startDate?: string,
  endDate?: string
): Promise<WeeklyRechargeData[]> {
  const dateFilter = startDate && endDate
    ? `RECHARGE_DATE >= TO_DATE('${startDate}', 'YYYY-MM-DD') AND RECHARGE_DATE <= TO_DATE('${endDate}', 'YYYY-MM-DD')`
    : `RECHARGE_DATE >= TRUNC(SYSDATE) - :days AND RECHARGE_DATE < TRUNC(SYSDATE) + 1`;
  
  // Week definition: Sunday to Saturday (NLS-independent calculation)
  // Formula: TRUNC(date) - TO_CHAR(date, 'D') + 1 gives Sunday (D returns 1=Sunday, 7=Saturday)
  const sql = `
    SELECT * FROM (
      SELECT 
        TO_CHAR(TRUNC(RECHARGE_DATE) - TO_CHAR(RECHARGE_DATE, 'D') + 1, 'YYYY-MM-DD') as WEEK_START,
        SUM(RECHARGE_COUNT) as TOTAL_RECHARGES,
        ROUND(SUM(RECHARGE_COUNT) / COUNT(DISTINCT RECHARGE_DATE), 2) as AVG_DAILY
      FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
      WHERE ${dateFilter}
      GROUP BY TRUNC(RECHARGE_DATE) - TO_CHAR(RECHARGE_DATE, 'D') + 1
      ORDER BY WEEK_START DESC
    ) WHERE ROWNUM <= 12
  `;

  const bindParams = startDate && endDate ? {} : { days };
  const { rows } = await executeQueryWithTimeout<{
    WEEK_START: string;
    TOTAL_RECHARGES: number;
    AVG_DAILY: number;
  }>(DB_ID, sql, bindParams, QUERY_TIMEOUT);

  return rows.map(row => ({
    weekStart: row.WEEK_START,
    totalRecharges: row.TOTAL_RECHARGES,
    avgDaily: row.AVG_DAILY,
  }));
}

/**
 * Get latest day's channel-wise breakdown
 */
export async function getLatestByChannel(): Promise<RechargeRecord[]> {
  const sql = `
    SELECT 
      TO_CHAR(RECHARGE_DATE, 'YYYY-MM-DD') as RECHARGE_DATE,
      RECHARGE_SOURCE_ID,
      RECHARGE_SOURCE,
      RECHARGE_COUNT
    FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
    WHERE RECHARGE_DATE = (
      SELECT MAX(RECHARGE_DATE) 
      FROM CBS_OWNER.TMP_RECHARGE_COUNT_BY_SRC
    )
    ORDER BY RECHARGE_COUNT DESC
  `;

  const { rows } = await executeQueryWithTimeout<{
    RECHARGE_DATE: string;
    RECHARGE_SOURCE_ID: number;
    RECHARGE_SOURCE: string;
    RECHARGE_COUNT: number;
  }>(DB_ID, sql, {}, QUERY_TIMEOUT);

  return rows.map(row => ({
    rechargeDate: row.RECHARGE_DATE,
    sourceId: row.RECHARGE_SOURCE_ID,
    sourceName: row.RECHARGE_SOURCE || 'Unknown',
    count: row.RECHARGE_COUNT,
  }));
}

/**
 * Get all recharges KPI data with parallel execution
 */
export async function getAllRechargesKPI(
  days: number = 30,
  startDate?: string,
  endDate?: string
): Promise<RechargesKPIData> {
  const startTime = Date.now();

  const results = await Promise.allSettled([
    getRechargeOverallSummary(days, startDate, endDate),
    getDailyRechargeTotals(days, startDate, endDate),
    getChannelBreakdown(days, startDate, endDate),
    getWeeklyRecharges(Math.max(days, 60), startDate, endDate),
    getLatestByChannel(),
  ]);

  const endTime = Date.now();

  // Extract results with fallbacks
  const overall = results[0].status === 'fulfilled' 
    ? results[0].value 
    : {
        totalRecharges: 0,
        avgDailyRecharges: 0,
        totalDays: 0,
        activeChannels: 0,
        topChannel: 'N/A',
        topChannelCount: 0,
        periodStart: '',
        periodEnd: '',
      };

  const dailyTotals = results[1].status === 'fulfilled' ? results[1].value : [];
  const channelBreakdown = results[2].status === 'fulfilled' ? results[2].value : [];
  const weeklyTrend = results[3].status === 'fulfilled' ? results[3].value : [];
  const latestByChannel = results[4].status === 'fulfilled' ? results[4].value : [];

  // Log any failures
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(`Recharges query ${index} failed:`, result.reason);
    }
  });

  return {
    overall,
    dailyTotals,
    channelBreakdown,
    weeklyTrend,
    latestByChannel,
    queryStats: {
      totalTime: endTime - startTime,
      queriesRun: results.filter(r => r.status === 'fulfilled').length,
    },
  };
}

