// App Config (PCAT) KPI Queries
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team
// Source: PCAT_KPI_DATA table in CUST DB

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';

// ============== INTERFACES ==============

export interface AppConfigRecord {
  jiraAmRequest: string;
  summary: string;
  receivedDate: string | null;
  requestType: string | null;
  priority: string | null;
  startDate: string | null;
  deliveryDate: string | null;
  status: string | null;
  pcatRemark: string | null;
  slaPercent: number | null;
  createdDate: string | null;
  lastUpdated: string | null;
}

export interface AppConfigSummary {
  totalRequests: number;
  closedRequests: number;
  completedRequests: number;
  inProgressRequests: number;
  uatTestingRequests: number;
  otherStatusRequests: number;
  avgSlaPercent: number;
  slaCompliance: number; // % of requests with SLA >= 100
  byPriority: { priority: string; count: number }[];
  byCategory: { category: string; count: number }[];
  byStatus: { status: string; count: number }[];
}

export interface AppConfigTrendData {
  date: string;
  received: number;
  delivered: number;
  avgSla: number;
}

export interface AppConfigWeeklyData {
  weekLabel: string;
  weekStart: string;
  received: number;
  delivered: number;
  completed: number;
  avgSla: number;
}

export interface AppConfigAnalytics {
  summary: AppConfigSummary;
  records: AppConfigRecord[];
  trendDaily: AppConfigTrendData[];
  trendWeekly: AppConfigWeeklyData[];
  latestRecords: AppConfigRecord[];
}

// ============== HELPER FUNCTIONS ==============

function mapRowToRecord(row: Record<string, unknown>): AppConfigRecord {
  return {
    jiraAmRequest: String(row.JIRA_AM_REQUEST || ''),
    summary: String(row.SUMMARY || ''),
    receivedDate: row.RECEIVED_DATE ? String(row.RECEIVED_DATE) : null,
    requestType: row.REQUEST_TYPE ? String(row.REQUEST_TYPE) : null,
    priority: row.PRIORITY ? String(row.PRIORITY) : null,
    startDate: row.START_DATE ? String(row.START_DATE) : null,
    deliveryDate: row.DELIVERY_DATE ? String(row.DELIVERY_DATE) : null,
    status: row.STATUS ? String(row.STATUS) : null,
    pcatRemark: row.PCAT_REMARK ? String(row.PCAT_REMARK) : null,
    slaPercent: row.SLA_PERCENT !== null && row.SLA_PERCENT !== undefined ? Number(row.SLA_PERCENT) : null,
    createdDate: row.CREATED_DATE ? String(row.CREATED_DATE) : null,
    lastUpdated: row.LAST_UPDATED ? String(row.LAST_UPDATED) : null,
  };
}

function periodToDays(period: string): number {
  const map: Record<string, number> = {
    '7d': 7, '14d': 14, '30d': 30, '60d': 60, '90d': 90,
    '1m': 30, '2m': 60, '3m': 90, '6m': 180, '1y': 365,
  };
  return map[period] || 90;
}

// ============== QUERY FUNCTIONS ==============

/**
 * Get all App Config records within a date range
 */
export async function getAppConfigRecords(days: number = 90): Promise<AppConfigRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        JIRA_AM_REQUEST,
        SUMMARY,
        RECEIVED_DATE,
        REQUEST_TYPE,
        PRIORITY,
        START_DATE,
        DELIVERY_DATE,
        STATUS,
        PCAT_REMARK,
        SLA_PERCENT,
        CREATED_DATE,
        LAST_UPDATED
      FROM CBS_OWNER.PCAT_KPI_DATA
      WHERE RECEIVED_DATE >= SYSDATE - :days
      ORDER BY RECEIVED_DATE DESC
    ) WHERE ROWNUM <= 500
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, { days }, 15000);
  return result.rows.map(mapRowToRecord);
}

/**
 * Get summary statistics for App Config KPI
 */
export async function getAppConfigSummary(days: number = 90): Promise<AppConfigSummary> {
  // Main summary query
  const summarySql = `
    SELECT 
      COUNT(*) as TOTAL_REQUESTS,
      SUM(CASE WHEN UPPER(STATUS) = 'CLOSED' THEN 1 ELSE 0 END) as CLOSED_REQUESTS,
      SUM(CASE WHEN UPPER(STATUS) = 'COMPLETED' THEN 1 ELSE 0 END) as COMPLETED_REQUESTS,
      SUM(CASE WHEN UPPER(STATUS) LIKE '%PROGRESS%' OR UPPER(STATUS) LIKE '%WIP%' THEN 1 ELSE 0 END) as IN_PROGRESS_REQUESTS,
      SUM(CASE WHEN UPPER(STATUS) LIKE '%UAT%' OR UPPER(STATUS) LIKE '%TEST%' THEN 1 ELSE 0 END) as UAT_TESTING_REQUESTS,
      ROUND(AVG(NVL(SLA_PERCENT, 0)), 1) as AVG_SLA_PERCENT,
      ROUND(SUM(CASE WHEN NVL(SLA_PERCENT, 0) >= 100 THEN 1 ELSE 0 END) * 100 / COUNT(*), 1) as SLA_COMPLIANCE
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - :days
  `;
  
  // By Priority
  const prioritySql = `
    SELECT PRIORITY, COUNT(*) as CNT
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - :days AND PRIORITY IS NOT NULL
    GROUP BY PRIORITY
    ORDER BY CNT DESC
  `;
  
  // By Category (Request Type)
  const categorySql = `
    SELECT REQUEST_TYPE, COUNT(*) as CNT
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - :days AND REQUEST_TYPE IS NOT NULL
    GROUP BY REQUEST_TYPE
    ORDER BY REQUEST_TYPE
  `;
  
  // By Status
  const statusSql = `
    SELECT STATUS, COUNT(*) as CNT
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - :days AND STATUS IS NOT NULL
    GROUP BY STATUS
    ORDER BY CNT DESC
  `;
  
  const [summaryResult, priorityResult, categoryResult, statusResult] = await Promise.all([
    executeQueryWithTimeout(DB_ID, summarySql, { days }, 15000),
    executeQueryWithTimeout(DB_ID, prioritySql, { days }, 15000),
    executeQueryWithTimeout(DB_ID, categorySql, { days }, 15000),
    executeQueryWithTimeout(DB_ID, statusSql, { days }, 15000),
  ]);
  
  const row = summaryResult.rows[0] || {};
  const total = Number(row.TOTAL_REQUESTS || 0);
  const closed = Number(row.CLOSED_REQUESTS || 0);
  const completed = Number(row.COMPLETED_REQUESTS || 0);
  const inProgress = Number(row.IN_PROGRESS_REQUESTS || 0);
  const uatTesting = Number(row.UAT_TESTING_REQUESTS || 0);
  
  return {
    totalRequests: total,
    closedRequests: closed,
    completedRequests: completed,
    inProgressRequests: inProgress,
    uatTestingRequests: uatTesting,
    otherStatusRequests: total - closed - completed - inProgress - uatTesting,
    avgSlaPercent: Number(row.AVG_SLA_PERCENT || 0),
    slaCompliance: Number(row.SLA_COMPLIANCE || 0),
    byPriority: priorityResult.rows.map(r => ({
      priority: String(r.PRIORITY || 'Unknown'),
      count: Number(r.CNT || 0),
    })),
    byCategory: categoryResult.rows.map(r => ({
      category: String(r.REQUEST_TYPE || 'Unknown'),
      count: Number(r.CNT || 0),
    })),
    byStatus: statusResult.rows.map(r => ({
      status: String(r.STATUS || 'Unknown'),
      count: Number(r.CNT || 0),
    })),
  };
}

/**
 * Get daily trend data for App Config KPI
 */
export async function getAppConfigDailyTrend(days: number = 30): Promise<AppConfigTrendData[]> {
  const sql = `
    SELECT 
      TRUNC(RECEIVED_DATE) as TREND_DATE,
      COUNT(*) as RECEIVED_COUNT,
      SUM(CASE WHEN DELIVERY_DATE IS NOT NULL THEN 1 ELSE 0 END) as DELIVERED_COUNT,
      ROUND(AVG(NVL(SLA_PERCENT, 0)), 1) as AVG_SLA
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - :days
    GROUP BY TRUNC(RECEIVED_DATE)
    ORDER BY TREND_DATE DESC
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, { days }, 15000);
  
  return result.rows.map(row => ({
    date: row.TREND_DATE ? new Date(String(row.TREND_DATE)).toISOString().slice(0, 10) : '',
    received: Number(row.RECEIVED_COUNT || 0),
    delivered: Number(row.DELIVERED_COUNT || 0),
    avgSla: Number(row.AVG_SLA || 0),
  }));
}

/**
 * Get weekly trend data for App Config KPI
 */
export async function getAppConfigWeeklyTrend(weeks: number = 12): Promise<AppConfigWeeklyData[]> {
  // Week definition: Sunday to Saturday (NLS-independent calculation)
  // Formula: TRUNC(date) - TO_CHAR(date, 'D') + 1 gives Sunday (D returns 1=Sunday, 7=Saturday)
  const sql = `
    SELECT 
      TRUNC(RECEIVED_DATE) - TO_CHAR(RECEIVED_DATE, 'D') + 1 as WEEK_START,
      COUNT(*) as RECEIVED_COUNT,
      SUM(CASE WHEN DELIVERY_DATE IS NOT NULL THEN 1 ELSE 0 END) as DELIVERED_COUNT,
      SUM(CASE WHEN UPPER(STATUS) IN ('CLOSED', 'COMPLETED') THEN 1 ELSE 0 END) as COMPLETED_COUNT,
      ROUND(AVG(NVL(SLA_PERCENT, 0)), 1) as AVG_SLA
    FROM CBS_OWNER.PCAT_KPI_DATA
    WHERE RECEIVED_DATE >= SYSDATE - (:weeks * 7)
    GROUP BY TRUNC(RECEIVED_DATE) - TO_CHAR(RECEIVED_DATE, 'D') + 1
    ORDER BY WEEK_START DESC
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, { weeks }, 15000);
  
  return result.rows.map(row => {
    const weekStart = row.WEEK_START ? new Date(String(row.WEEK_START)) : new Date();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
    const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });
    const startDay = weekStart.getDate();
    const endDay = weekEnd.getDate();
    
    const weekLabel = startMonth === endMonth 
      ? `${startMonth} ${startDay}-${endDay}`
      : `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
    
    return {
      weekLabel,
      weekStart: weekStart.toISOString().slice(0, 10),
      received: Number(row.RECEIVED_COUNT || 0),
      delivered: Number(row.DELIVERED_COUNT || 0),
      completed: Number(row.COMPLETED_COUNT || 0),
      avgSla: Number(row.AVG_SLA || 0),
    };
  });
}

/**
 * Get latest/recent App Config records
 */
export async function getLatestAppConfigRecords(limit: number = 10): Promise<AppConfigRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        JIRA_AM_REQUEST,
        SUMMARY,
        RECEIVED_DATE,
        REQUEST_TYPE,
        PRIORITY,
        START_DATE,
        DELIVERY_DATE,
        STATUS,
        PCAT_REMARK,
        SLA_PERCENT,
        CREATED_DATE,
        LAST_UPDATED
      FROM CBS_OWNER.PCAT_KPI_DATA
      ORDER BY RECEIVED_DATE DESC
    ) WHERE ROWNUM <= :limit
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, { limit }, 15000);
  return result.rows.map(mapRowToRecord);
}

/**
 * Get all App Config analytics data in one call
 */
export async function getAllAppConfigAnalytics(period: string = '90d'): Promise<AppConfigAnalytics> {
  const days = periodToDays(period);
  
  const [summary, records, trendDaily, trendWeekly, latestRecords] = await Promise.allSettled([
    getAppConfigSummary(days),
    getAppConfigRecords(days),
    getAppConfigDailyTrend(Math.min(days, 30)),
    getAppConfigWeeklyTrend(Math.ceil(days / 7)),
    getLatestAppConfigRecords(20),
  ]);
  
  return {
    summary: summary.status === 'fulfilled' ? summary.value : {
      totalRequests: 0, closedRequests: 0, completedRequests: 0, inProgressRequests: 0,
      uatTestingRequests: 0, otherStatusRequests: 0, avgSlaPercent: 0, slaCompliance: 0,
      byPriority: [], byCategory: [], byStatus: [],
    },
    records: records.status === 'fulfilled' ? records.value : [],
    trendDaily: trendDaily.status === 'fulfilled' ? trendDaily.value : [],
    trendWeekly: trendWeekly.status === 'fulfilled' ? trendWeekly.value : [],
    latestRecords: latestRecords.status === 'fulfilled' ? latestRecords.value : [],
  };
}

