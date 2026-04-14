// App Config (PCAT) KPI Queries
// Sanjeev Babbar - Amdocs
// Source: PCAT_KPI_DATA table in CUST DB

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const TABLE_NAME = 'CBS_OWNER.PCAT_KPI_DATA';

// ============== TYPE DEFINITIONS ==============

export interface PCATRequest {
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

export interface PCATSummary {
  totalRequests: number;
  completedRequests: number;
  pendingRequests: number;
  closedRequests: number;
  avgSlaPercent: number;
  byRequestType: { type: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  byStatus: { status: string; count: number }[];
}

export interface PCATTrendData {
  month: string;
  totalRequests: number;
  completed: number;
  avgSla: number;
}

export interface PCATOverallStats {
  summary: PCATSummary;
  trends: PCATTrendData[];
  recentRequests: PCATRequest[];
  deliveredThisMonth: number;
  deliveredLastMonth: number;
  currentMonthSLA: number;
}

// ============== DATE RANGE HELPERS ==============

export type PeriodPreset = 'this-week' | 'this-month' | 'last-month' | 'this-quarter' | 'last-quarter' | 'last-6-months' | 'ytd' | 'all' | 'custom';

export function resolvePeriodDates(preset: PeriodPreset, customFrom?: string, customTo?: string): { fromDate?: string; toDate?: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = now.getMonth();
  const dd = now.getDate();

  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  switch (preset) {
    case 'this-week': {
      const day = now.getDay();
      const start = new Date(yyyy, mm, dd - day);
      return { fromDate: fmt(start), toDate: fmt(now) };
    }
    case 'this-month':
      return { fromDate: fmt(new Date(yyyy, mm, 1)), toDate: fmt(now) };
    case 'last-month':
      return { fromDate: fmt(new Date(yyyy, mm - 1, 1)), toDate: fmt(new Date(yyyy, mm, 0)) };
    case 'this-quarter': {
      const qStart = Math.floor(mm / 3) * 3;
      return { fromDate: fmt(new Date(yyyy, qStart, 1)), toDate: fmt(now) };
    }
    case 'last-quarter': {
      const cqStart = Math.floor(mm / 3) * 3;
      return { fromDate: fmt(new Date(yyyy, cqStart - 3, 1)), toDate: fmt(new Date(yyyy, cqStart, 0)) };
    }
    case 'last-6-months':
      return { fromDate: fmt(new Date(yyyy, mm - 6, 1)), toDate: fmt(now) };
    case 'ytd':
      return { fromDate: fmt(new Date(yyyy, 0, 1)), toDate: fmt(now) };
    case 'custom':
      return { fromDate: customFrom, toDate: customTo };
    case 'all':
    default:
      return {};
  }
}

// ============== QUERY FUNCTIONS ==============

// Get all PCAT requests with optional filters
export async function getPCATRequests(
  options: {
    limit?: number;
    status?: string;
    requestType?: string;
    priority?: string;
    fromDate?: string;
    toDate?: string;
  } = {}
): Promise<PCATRequest[]> {
  const { limit = 100, status, requestType, priority, fromDate, toDate } = options;
  
  let whereClause = '1=1';
  const binds: Record<string, string | number> = { limit };
  
  if (status) {
    whereClause += ` AND STATUS = :status`;
    binds.status = status;
  }
  if (requestType) {
    whereClause += ` AND REQUEST_TYPE = :requestType`;
    binds.requestType = requestType;
  }
  if (priority) {
    whereClause += ` AND PRIORITY = :priority`;
    binds.priority = priority;
  }
  if (fromDate) {
    whereClause += ` AND RECEIVED_DATE >= TO_DATE(:fromDate, 'YYYY-MM-DD')`;
    binds.fromDate = fromDate;
  }
  if (toDate) {
    whereClause += ` AND RECEIVED_DATE <= TO_DATE(:toDate, 'YYYY-MM-DD')`;
    binds.toDate = toDate;
  }
  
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
      FROM ${TABLE_NAME}
      WHERE ${whereClause}
      ORDER BY RECEIVED_DATE DESC NULLS LAST
    ) WHERE ROWNUM <= :limit
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, binds, 15000);
  
  return result.rows.map((row: Record<string, unknown>) => ({
    jiraAmRequest: row.JIRA_AM_REQUEST as string,
    summary: row.SUMMARY as string,
    receivedDate: row.RECEIVED_DATE ? (row.RECEIVED_DATE as Date).toISOString() : null,
    requestType: row.REQUEST_TYPE as string | null,
    priority: row.PRIORITY as string | null,
    startDate: row.START_DATE ? (row.START_DATE as Date).toISOString() : null,
    deliveryDate: row.DELIVERY_DATE ? (row.DELIVERY_DATE as Date).toISOString() : null,
    status: row.STATUS as string | null,
    pcatRemark: row.PCAT_REMARK as string | null,
    slaPercent: row.SLA_PERCENT as number | null,
    createdDate: row.CREATED_DATE ? (row.CREATED_DATE as Date).toISOString() : null,
    lastUpdated: row.LAST_UPDATED ? (row.LAST_UPDATED as Date).toISOString() : null,
  }));
}

// Get PCAT summary statistics
export async function getPCATSummary(options: { fromDate?: string; toDate?: string } = {}): Promise<PCATSummary> {
  const { fromDate, toDate } = options;
  let dateFilter = '';
  const binds: Record<string, string> = {};
  if (fromDate) { dateFilter += ` AND RECEIVED_DATE >= TO_DATE(:fromDate, 'YYYY-MM-DD')`; binds.fromDate = fromDate; }
  if (toDate)   { dateFilter += ` AND RECEIVED_DATE <= TO_DATE(:toDate, 'YYYY-MM-DD') + 1`; binds.toDate = toDate; }

  const summarySQL = `
    SELECT 
      COUNT(*) AS TOTAL_REQUESTS,
      SUM(CASE WHEN STATUS = 'Completed' THEN 1 ELSE 0 END) AS COMPLETED,
      SUM(CASE WHEN STATUS NOT IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS PENDING,
      SUM(CASE WHEN STATUS = 'Closed' THEN 1 ELSE 0 END) AS CLOSED,
      AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
    FROM ${TABLE_NAME}
    WHERE 1=1 ${dateFilter}
  `;
  
  const byTypeSQL = `
    SELECT REQUEST_TYPE AS TYPE, COUNT(*) AS CNT
    FROM ${TABLE_NAME}
    WHERE REQUEST_TYPE IS NOT NULL ${dateFilter}
    GROUP BY REQUEST_TYPE
    ORDER BY CNT DESC
  `;
  
  const byPrioritySQL = `
    SELECT PRIORITY, COUNT(*) AS CNT
    FROM ${TABLE_NAME}
    WHERE PRIORITY IS NOT NULL ${dateFilter}
    GROUP BY PRIORITY
    ORDER BY CNT DESC
  `;
  
  const byStatusSQL = `
    SELECT STATUS, COUNT(*) AS CNT
    FROM ${TABLE_NAME}
    WHERE STATUS IS NOT NULL ${dateFilter}
    GROUP BY STATUS
    ORDER BY CNT DESC
  `;
  
  const [summaryResult, typeResult, priorityResult, statusResult] = await Promise.all([
    executeQueryWithTimeout(DB_ID, summarySQL, binds, 15000),
    executeQueryWithTimeout(DB_ID, byTypeSQL, binds, 15000),
    executeQueryWithTimeout(DB_ID, byPrioritySQL, binds, 15000),
    executeQueryWithTimeout(DB_ID, byStatusSQL, binds, 15000),
  ]);
  
  const summaryRow = summaryResult.rows[0] as Record<string, unknown>;
  
  return {
    totalRequests: (summaryRow.TOTAL_REQUESTS as number) || 0,
    completedRequests: (summaryRow.COMPLETED as number) || 0,
    pendingRequests: (summaryRow.PENDING as number) || 0,
    closedRequests: (summaryRow.CLOSED as number) || 0,
    avgSlaPercent: Math.round(((summaryRow.AVG_SLA as number) || 100) * 10) / 10,
    byRequestType: typeResult.rows.map((r: Record<string, unknown>) => ({
      type: r.TYPE as string,
      count: r.CNT as number,
    })),
    byPriority: priorityResult.rows.map((r: Record<string, unknown>) => ({
      priority: r.PRIORITY as string,
      count: r.CNT as number,
    })),
    byStatus: statusResult.rows.map((r: Record<string, unknown>) => ({
      status: r.STATUS as string,
      count: r.CNT as number,
    })),
  };
}

// Get monthly trends
export async function getPCATMonthlyTrends(months: number = 6, options: { fromDate?: string; toDate?: string } = {}): Promise<PCATTrendData[]> {
  const { fromDate, toDate } = options;
  let dateFilter: string;
  const binds: Record<string, string | number> = {};

  if (fromDate || toDate) {
    dateFilter = '1=1';
    if (fromDate) { dateFilter += ` AND RECEIVED_DATE >= TO_DATE(:fromDate, 'YYYY-MM-DD')`; binds.fromDate = fromDate; }
    if (toDate)   { dateFilter += ` AND RECEIVED_DATE <= TO_DATE(:toDate, 'YYYY-MM-DD') + 1`; binds.toDate = toDate; }
  } else {
    dateFilter = `RECEIVED_DATE >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), -:months)`;
    binds.months = months;
  }

  const sql = `
    SELECT 
      TO_CHAR(RECEIVED_DATE, 'YYYY-MM') AS MONTH,
      COUNT(*) AS TOTAL_REQUESTS,
      SUM(CASE WHEN STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS COMPLETED,
      AVG(NVL(SLA_PERCENT, 100)) AS AVG_SLA
    FROM ${TABLE_NAME}
    WHERE ${dateFilter}
    GROUP BY TO_CHAR(RECEIVED_DATE, 'YYYY-MM')
    ORDER BY MONTH DESC
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, binds, 15000);
  
  return result.rows.map((row: Record<string, unknown>) => ({
    month: row.MONTH as string,
    totalRequests: (row.TOTAL_REQUESTS as number) || 0,
    completed: (row.COMPLETED as number) || 0,
    avgSla: Math.round(((row.AVG_SLA as number) || 100) * 10) / 10,
  }));
}

// Get current month vs last month comparison
export async function getPCATMonthComparison(): Promise<{
  currentMonth: { delivered: number; sla: number };
  lastMonth: { delivered: number; sla: number };
}> {
  const sql = `
    SELECT 
      SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
               AND STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS CURRENT_DELIVERED,
      AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(SYSDATE, 'YYYY-MM') 
               THEN NVL(SLA_PERCENT, 100) ELSE NULL END) AS CURRENT_SLA,
      SUM(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
               AND STATUS IN ('Completed', 'Closed') THEN 1 ELSE 0 END) AS LAST_DELIVERED,
      AVG(CASE WHEN TO_CHAR(DELIVERY_DATE, 'YYYY-MM') = TO_CHAR(ADD_MONTHS(SYSDATE, -1), 'YYYY-MM')
               THEN NVL(SLA_PERCENT, 100) ELSE NULL END) AS LAST_SLA
    FROM ${TABLE_NAME}
  `;
  
  const result = await executeQueryWithTimeout(DB_ID, sql, {}, 15000);
  const row = result.rows[0] as Record<string, unknown>;
  
  return {
    currentMonth: {
      delivered: (row.CURRENT_DELIVERED as number) || 0,
      sla: Math.round(((row.CURRENT_SLA as number) || 100) * 10) / 10,
    },
    lastMonth: {
      delivered: (row.LAST_DELIVERED as number) || 0,
      sla: Math.round(((row.LAST_SLA as number) || 100) * 10) / 10,
    },
  };
}

// Get all data for App Config KPI (with optional date range)
export async function getAllAppConfigKPIs(options: { fromDate?: string; toDate?: string } = {}): Promise<PCATOverallStats> {
  const { fromDate, toDate } = options;
  const dateOpts = { fromDate, toDate };

  const [summary, trends, recentRequests, monthComparison] = await Promise.all([
    getPCATSummary(dateOpts),
    getPCATMonthlyTrends(6, dateOpts),
    getPCATRequests({ limit: 5000, fromDate, toDate }),
    getPCATMonthComparison(),
  ]);
  
  return {
    summary,
    trends,
    recentRequests,
    deliveredThisMonth: monthComparison.currentMonth.delivered,
    deliveredLastMonth: monthComparison.lastMonth.delivered,
    currentMonthSLA: monthComparison.currentMonth.sla,
  };
}


