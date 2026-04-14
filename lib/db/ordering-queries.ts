// Ordering KPI Queries for DC-3.7.7 System
// Sanjeev Babbar - Amdocs
//
// Database: DC-PROD-CUST
// Tables: CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
// Business Units: DC (Dutch Caribbean), ANU (Antigua)

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 30000; // 30s — ordering page runs 4+ queries in parallel; needs headroom under production load

// Pending Orders data interface
export interface PendingOrdersRecord {
  REPORT_DATE: string;
  TOTAL_PENDING_ORDERS: number;
  AMD_NODE_ANU: number;
  AMD_NODE_DC: number;
  LLA_NODE_ANU: number;
  LLA_NODE_DC: number;
}

// Summary interface for frontend
export interface PendingOrdersSummary {
  reportDate: string;
  totalPending: number;
  amdocs: {
    anu: number;
    dc: number;
    total: number;
  };
  lla: {
    anu: number;
    dc: number;
    total: number;
  };
  byBusinessUnit: {
    anu: number;
    dc: number;
  };
}

// Trend data for charts
export interface OrdersTrendData {
  date: string;
  total: number;
  amdocsTotal: number;
  llaTotal: number;
  amdocsDC: number;
  amdocsANU: number;
  llaDC: number;
  llaANU: number;
}

/**
 * Get pending service orders data
 * @param limit Number of records to fetch (default: 30 days)
 */
export async function getPendingOrders(limit: number = 30): Promise<PendingOrdersRecord[]> {
  // Use subquery to ensure ORDER BY is applied before ROWNUM limit
  const sql = `
    SELECT * FROM (
      SELECT 
        REPORT_DATE,
        TOTAL_PENDING_ORDERS,
        AMD_NODE_ANU,
        AMD_NODE_DC,
        LLA_NODE_ANU,
        LLA_NODE_DC
      FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
      ORDER BY REPORT_DATE DESC
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<PendingOrdersRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get latest pending orders snapshot
 */
export async function getLatestPendingOrders(): Promise<PendingOrdersRecord | null> {
  // Optimized query - order by DESC and get first row (uses index)
  const sql = `
    SELECT * FROM (
      SELECT 
        REPORT_DATE,
        TOTAL_PENDING_ORDERS,
        AMD_NODE_ANU,
        AMD_NODE_DC,
        LLA_NODE_ANU,
        LLA_NODE_DC
      FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
      ORDER BY REPORT_DATE DESC
    ) WHERE ROWNUM = 1
  `;

  const { rows } = await executeQueryWithTimeout<PendingOrdersRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows[0] || null;
}

/**
 * Get pending orders for a specific date range
 */
export async function getPendingOrdersByDateRange(
  startDate: string,
  endDate: string
): Promise<PendingOrdersRecord[]> {
  const sql = `
    SELECT 
      REPORT_DATE,
      TOTAL_PENDING_ORDERS,
      AMD_NODE_ANU,
      AMD_NODE_DC,
      LLA_NODE_ANU,
      LLA_NODE_DC
    FROM CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS
    WHERE REPORT_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
    ORDER BY REPORT_DATE DESC
  `;

  const { rows } = await executeQueryWithTimeout<PendingOrdersRecord>(DB_ID, sql, { startDate, endDate }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Transform raw record to summary format
 */
export function transformToSummary(record: PendingOrdersRecord): PendingOrdersSummary {
  const amdocsTotal = record.AMD_NODE_ANU + record.AMD_NODE_DC;
  const llaTotal = record.LLA_NODE_ANU + record.LLA_NODE_DC;

  return {
    reportDate: record.REPORT_DATE,
    totalPending: record.TOTAL_PENDING_ORDERS,
    amdocs: {
      anu: record.AMD_NODE_ANU,
      dc: record.AMD_NODE_DC,
      total: amdocsTotal,
    },
    lla: {
      anu: record.LLA_NODE_ANU,
      dc: record.LLA_NODE_DC,
      total: llaTotal,
    },
    byBusinessUnit: {
      anu: record.AMD_NODE_ANU + record.LLA_NODE_ANU,
      dc: record.AMD_NODE_DC + record.LLA_NODE_DC,
    },
  };
}

/**
 * Transform records to trend data for charts
 */
export function transformToTrendData(records: PendingOrdersRecord[]): OrdersTrendData[] {
  return records.map(record => ({
    date: record.REPORT_DATE,
    total: record.TOTAL_PENDING_ORDERS,
    amdocsTotal: record.AMD_NODE_ANU + record.AMD_NODE_DC,
    llaTotal: record.LLA_NODE_ANU + record.LLA_NODE_DC,
    amdocsDC: record.AMD_NODE_DC,
    amdocsANU: record.AMD_NODE_ANU,
    llaDC: record.LLA_NODE_DC,
    llaANU: record.LLA_NODE_ANU,
  })).reverse(); // Reverse for chronological order in charts
}

/**
 * Calculate change from previous day
 */
export function calculateDailyChange(
  current: PendingOrdersRecord,
  previous: PendingOrdersRecord | null
): {
  totalChange: number;
  totalChangePercent: number;
  amdocsChange: number;
  llaChange: number;
} {
  if (!previous) {
    return {
      totalChange: 0,
      totalChangePercent: 0,
      amdocsChange: 0,
      llaChange: 0,
    };
  }

  const currentAmdocs = current.AMD_NODE_ANU + current.AMD_NODE_DC;
  const previousAmdocs = previous.AMD_NODE_ANU + previous.AMD_NODE_DC;
  const currentLla = current.LLA_NODE_ANU + current.LLA_NODE_DC;
  const previousLla = previous.LLA_NODE_ANU + previous.LLA_NODE_DC;

  const totalChange = current.TOTAL_PENDING_ORDERS - previous.TOTAL_PENDING_ORDERS;
  const totalChangePercent = previous.TOTAL_PENDING_ORDERS > 0
    ? ((totalChange / previous.TOTAL_PENDING_ORDERS) * 100)
    : 0;

  return {
    totalChange,
    totalChangePercent: Math.round(totalChangePercent * 100) / 100,
    amdocsChange: currentAmdocs - previousAmdocs,
    llaChange: currentLla - previousLla,
  };
}

/**
 * Get all ordering KPI data with summaries and trends
 */
export async function getAllOrderingKPIs(): Promise<{
  latest: PendingOrdersSummary | null;
  previous: PendingOrdersSummary | null;
  dailyChange: ReturnType<typeof calculateDailyChange>;
  trend: OrdersTrendData[];
  rawData: PendingOrdersRecord[];
}> {
  const records = await getPendingOrders(30);

  const latestRecord = records[0] || null;
  const previousRecord = records[1] || null;

  return {
    latest: latestRecord ? transformToSummary(latestRecord) : null,
    previous: previousRecord ? transformToSummary(previousRecord) : null,
    dailyChange: latestRecord ? calculateDailyChange(latestRecord, previousRecord) : {
      totalChange: 0,
      totalChangePercent: 0,
      amdocsChange: 0,
      llaChange: 0,
    },
    trend: transformToTrendData(records),
    rawData: records,
  };
}

// =====================================================
// Order Status by Market (TMP_ORDER_STATUS_BY_MKT)
// =====================================================

// Order Status by Market data interface
export interface OrderStatusByMarket {
  ORDER_DATE: string;
  MARKET: 'DC' | 'ANU';
  TOTAL_ORDERS: number;
  CLOSED_ORDERS: number;
  PENDING_ORDERS: number;
}

// Combined market data for a single date
export interface DailyOrderStatus {
  date: string;
  dc: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
  anu: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
  combined: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
}

// Trend data for order status charts
export interface OrderStatusTrendData {
  date: string;
  dcTotal: number;
  dcClosed: number;
  dcPending: number;
  anuTotal: number;
  anuClosed: number;
  anuPending: number;
  totalOrders: number;
  totalClosed: number;
  totalPending: number;
  overallClosureRate: number;
}

/**
 * Get order status by market data
 * @param limit Number of days to fetch (default: 30)
 */
export async function getOrderStatusByMarket(limit: number = 60): Promise<OrderStatusByMarket[]> {
  // Use subquery to ensure ORDER BY is applied before ROWNUM limit
  const sql = `
    SELECT * FROM (
      SELECT 
        ORDER_DATE,
        MARKET,
        TOTAL_ORDERS,
        CLOSED_ORDERS,
        PENDING_ORDERS
      FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
      ORDER BY ORDER_DATE DESC, MARKET
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<OrderStatusByMarket>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get latest order status by market
 */
export async function getLatestOrderStatusByMarket(): Promise<DailyOrderStatus | null> {
  // Get both DC and ANU records for the latest date using a single scan
  const sql = `
    SELECT ORDER_DATE, MARKET, TOTAL_ORDERS, CLOSED_ORDERS, PENDING_ORDERS
    FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
    WHERE ORDER_DATE = (
      SELECT MAX_DATE FROM (
        SELECT MAX(ORDER_DATE) AS MAX_DATE FROM CBS_OWNER.TMP_ORDER_STATUS_BY_MKT
      )
    )
    ORDER BY MARKET
  `;

  const { rows } = await executeQueryWithTimeout<OrderStatusByMarket>(DB_ID, sql, {}, QUERY_TIMEOUT);
  if (rows.length === 0) return null;

  return transformToDaily(rows);
}

/**
 * Transform raw records to daily order status
 */
function transformToDaily(records: OrderStatusByMarket[]): DailyOrderStatus {
  // All records are guaranteed to have the same date (latest) from the query
  const dcRecord = records.find(r => r.MARKET === 'DC');
  const anuRecord = records.find(r => r.MARKET === 'ANU');

  const dc = {
    total: dcRecord?.TOTAL_ORDERS || 0,
    closed: dcRecord?.CLOSED_ORDERS || 0,
    pending: dcRecord?.PENDING_ORDERS || 0,
    closureRate: dcRecord && dcRecord.TOTAL_ORDERS > 0 
      ? Math.round((dcRecord.CLOSED_ORDERS / dcRecord.TOTAL_ORDERS) * 10000) / 100 
      : 0,
  };

  const anu = {
    total: anuRecord?.TOTAL_ORDERS || 0,
    closed: anuRecord?.CLOSED_ORDERS || 0,
    pending: anuRecord?.PENDING_ORDERS || 0,
    closureRate: anuRecord && anuRecord.TOTAL_ORDERS > 0 
      ? Math.round((anuRecord.CLOSED_ORDERS / anuRecord.TOTAL_ORDERS) * 10000) / 100 
      : 0,
  };

  const combinedTotal = dc.total + anu.total;
  const combinedClosed = dc.closed + anu.closed;
  const combinedPending = dc.pending + anu.pending;

  return {
    date: records[0]?.ORDER_DATE || '',
    dc,
    anu,
    combined: {
      total: combinedTotal,
      closed: combinedClosed,
      pending: combinedPending,
      closureRate: combinedTotal > 0 
        ? Math.round((combinedClosed / combinedTotal) * 10000) / 100 
        : 0,
    },
  };
}

/**
 * Transform records to trend data for charts
 */
export function transformToOrderStatusTrend(records: OrderStatusByMarket[]): OrderStatusTrendData[] {
  // Group by date
  const grouped: Record<string, OrderStatusByMarket[]> = {};
  for (const record of records) {
    const dateKey = record.ORDER_DATE;
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(record);
  }

  // Transform each date group
  const trendData: OrderStatusTrendData[] = Object.entries(grouped).map(([date, dayRecords]) => {
    const dc = dayRecords.find(r => r.MARKET === 'DC');
    const anu = dayRecords.find(r => r.MARKET === 'ANU');

    const dcTotal = dc?.TOTAL_ORDERS || 0;
    const dcClosed = dc?.CLOSED_ORDERS || 0;
    const dcPending = dc?.PENDING_ORDERS || 0;
    const anuTotal = anu?.TOTAL_ORDERS || 0;
    const anuClosed = anu?.CLOSED_ORDERS || 0;
    const anuPending = anu?.PENDING_ORDERS || 0;

    const totalOrders = dcTotal + anuTotal;
    const totalClosed = dcClosed + anuClosed;
    const totalPending = dcPending + anuPending;

    return {
      date,
      dcTotal,
      dcClosed,
      dcPending,
      anuTotal,
      anuClosed,
      anuPending,
      totalOrders,
      totalClosed,
      totalPending,
      overallClosureRate: totalOrders > 0 
        ? Math.round((totalClosed / totalOrders) * 10000) / 100 
        : 0,
    };
  });

  // Sort by date ascending for charts
  return trendData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/**
 * Get all order status by market data with summaries and trends
 */
export async function getAllOrderStatusByMarket(): Promise<{
  latest: DailyOrderStatus | null;
  trend: OrderStatusTrendData[];
  rawData: OrderStatusByMarket[];
}> {
  const [records, latest] = await Promise.all([
    getOrderStatusByMarket(60), // 30 days x 2 markets
    getLatestOrderStatusByMarket(),
  ]);

  return {
    latest,
    trend: transformToOrderStatusTrend(records),
    rawData: records,
  };
}

// =====================================================
// Order Fallout Distribution (DASH_ORDER_FALLOUT)
// =====================================================

// Order Fallout data interface
export interface OrderFalloutRecord {
  MONTH_M: string;
  TOT_ORDER_CNT: number;
  TOT_ORD_PEN_WP1: number;
  AMD_NODE_ORD_WP1: number;
  LLA_NODE_ORD_WP1: number;
  TOT_ORD_PEN_WP2: number;
  AMD_NODE_ORD_WP2: number;
  LLA_NODE_ORD_WP2: number;
  TOT_ORD_PEN: number;
  TOT_AMD_NODE_ORD: number;
  TOT_LLA_NODE_ORD: number;
  TOT_PER_PEN_ORD: string;
  TOT_AMD_NODE_ORD_PER: string;
  TOT_LLA_NODE_ORD_PER: string;
  RUN_DATE: string;
  START_DATE: string;
  END_DATE: string;
}

// Transformed fallout data for frontend
export interface OrderFalloutData {
  month: string;
  monthLabel: string;
  totalOrders: number;
  totalPending: number;
  pendingWP1: number;
  pendingWP2: number;
  amdocsPending: number;
  llaPending: number;
  overallFalloutRate: number;
  amdocsFalloutRate: number;
  llaFalloutRate: number;
  successRate: number;
  startDate: string;
  endDate: string;
  runDate: string;
}

/**
 * Get order fallout data from DASH_ORDER_FALLOUT table
 * @param limit Number of months to fetch (default: 12)
 */
export async function getOrderFallout(limit: number = 24): Promise<OrderFalloutRecord[]> {
  const sql = `
    SELECT * FROM (
      SELECT 
        MONTH_M,
        TOT_ORDER_CNT,
        TOT_ORD_PEN_WP1,
        AMD_NODE_ORD_WP1,
        LLA_NODE_ORD_WP1,
        TOT_ORD_PEN_WP2,
        AMD_NODE_ORD_WP2,
        LLA_NODE_ORD_WP2,
        TOT_ORD_PEN,
        TOT_AMD_NODE_ORD,
        TOT_LLA_NODE_ORD,
        TOT_PER_PEN_ORD,
        TOT_AMD_NODE_ORD_PER,
        TOT_LLA_NODE_ORD_PER,
        RUN_DATE,
        START_DATE,
        END_DATE
      FROM CBS_OWNER.DASH_ORDER_FALLOUT
      ORDER BY START_DATE DESC
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<OrderFalloutRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get latest order fallout record
 */
export async function getLatestOrderFallout(): Promise<OrderFalloutRecord | null> {
  // Optimized query - order by START_DATE DESC and get first row (uses index)
  const sql = `
    SELECT * FROM (
      SELECT 
        MONTH_M,
        TOT_ORDER_CNT,
        TOT_ORD_PEN_WP1,
        AMD_NODE_ORD_WP1,
        LLA_NODE_ORD_WP1,
        TOT_ORD_PEN_WP2,
        AMD_NODE_ORD_WP2,
        LLA_NODE_ORD_WP2,
        TOT_ORD_PEN,
        TOT_AMD_NODE_ORD,
        TOT_LLA_NODE_ORD,
        TOT_PER_PEN_ORD,
        TOT_AMD_NODE_ORD_PER,
        TOT_LLA_NODE_ORD_PER,
        RUN_DATE,
        START_DATE,
        END_DATE
      FROM CBS_OWNER.DASH_ORDER_FALLOUT
      ORDER BY START_DATE DESC
    ) WHERE ROWNUM = 1
  `;

  const { rows } = await executeQueryWithTimeout<OrderFalloutRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows[0] || null;
}

/**
 * Transform raw fallout record to frontend format
 */
export function transformToFalloutData(record: OrderFalloutRecord): OrderFalloutData {
  const overallFalloutRate = parseFloat(record.TOT_PER_PEN_ORD) || 0;
  const amdocsFalloutRate = parseFloat(record.TOT_AMD_NODE_ORD_PER) || 0;
  const llaFalloutRate = parseFloat(record.TOT_LLA_NODE_ORD_PER) || 0;

  // Parse month (MM/YYYY) to readable format
  const [month, year] = record.MONTH_M.split('/');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = `${monthNames[parseInt(month) - 1]} ${year}`;

  return {
    month: record.MONTH_M,
    monthLabel,
    totalOrders: record.TOT_ORDER_CNT,
    totalPending: record.TOT_ORD_PEN,
    pendingWP1: record.TOT_ORD_PEN_WP1,
    pendingWP2: record.TOT_ORD_PEN_WP2,
    amdocsPending: record.TOT_AMD_NODE_ORD,
    llaPending: record.TOT_LLA_NODE_ORD,
    overallFalloutRate,
    amdocsFalloutRate,
    llaFalloutRate,
    successRate: Math.round((100 - overallFalloutRate) * 100) / 100,
    startDate: record.START_DATE,
    endDate: record.END_DATE,
    runDate: record.RUN_DATE,
  };
}

/**
 * Transform records to trend data for charts (sorted chronologically)
 */
export function transformToFalloutTrend(records: OrderFalloutRecord[]): OrderFalloutData[] {
  return records
    .map(transformToFalloutData)
    .sort((a, b) => {
      // Sort by start date ascending for chart display
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });
}

/**
 * Get all order fallout KPI data with summaries and trends
 * Performance: Runs queries in parallel
 */
export async function getAllOrderFallout(): Promise<{
  latest: OrderFalloutData | null;
  trend: OrderFalloutData[];
  rawData: OrderFalloutRecord[];
}> {
  // Run both queries in parallel for better performance
  const [records, latestRecord] = await Promise.all([
    getOrderFallout(24),
    getLatestOrderFallout(),
  ]);

  return {
    latest: latestRecord ? transformToFalloutData(latestRecord) : null,
    trend: transformToFalloutTrend(records),
    rawData: records,
  };
}

// ---------------------------------------------------------------------------
// Service Orders Fallout - TMP_WP_NODE_STATUS (DC and ANU market only)
// Simple: SELECT * from table, categorize by DC / ANU only.
// ---------------------------------------------------------------------------

export type WpNodeStatusRow = Record<string, unknown>;

export interface WpNodeStatusResult {
  columns: string[];
  allRows: WpNodeStatusRow[];
  dcRows: WpNodeStatusRow[];
  anuRows: WpNodeStatusRow[];
}

/** Format a cell value for JSON/display (dates to ISO string) */
function rowToSerializable(row: Record<string, unknown>): WpNodeStatusRow {
  const out: WpNodeStatusRow = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) out[k] = v.toISOString().slice(0, 19).replace('T', ' ');
    else if (v != null && typeof v === 'object' && typeof (v as { toISOString?: () => string }).toISOString === 'function')
      out[k] = (v as Date).toISOString().slice(0, 19).replace('T', ' ');
    else out[k] = v;
  }
  return out;
}

/**
 * Get Service Orders Fallout from TMP_WP_NODE_STATUS.
 * Fetches only the last day's data (rows where REPORT_DATE = max REPORT_DATE).
 * Categorizes rows by DC and ANU market only.
 */
export async function getWpNodeStatus(limit: number = 500): Promise<WpNodeStatusResult> {
  const sql = `
    SELECT * FROM (
      SELECT t.*
      FROM CBS_OWNER.TMP_WP_NODE_STATUS t
      WHERE t.REPORT_DATE = (
        SELECT MAX_DATE FROM (
          SELECT MAX(REPORT_DATE) AS MAX_DATE FROM CBS_OWNER.TMP_WP_NODE_STATUS
        )
      )
    ) WHERE ROWNUM <= :limit
  `;
  const { rows } = await executeQueryWithTimeout<Record<string, unknown>>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  const allRows = rows.map(rowToSerializable);
  const columns = allRows.length > 0 ? Object.keys(allRows[0]) : [];
  const marketCol = columns.find((c) => {
    const u = c.toUpperCase();
    return u === 'MARKET' || u === 'MKT' || u === 'MARKET_CODE' || u === 'BUSINESS_UNIT' || u === 'REGION';
  }) ?? null;
  const norm = (v: string) => String(v ?? '').trim().toUpperCase();
  const isDC = (v: string) => { const n = norm(v); return n === 'DC' || n.startsWith('DC') || n === 'DUTCH' || n.includes('CARIBBEAN'); };
  const isANU = (v: string) => { const n = norm(v); return n === 'ANU' || n.startsWith('ANU') || n === 'ANTIGUA' || n.includes('ANTIGUA'); };
  const dcRows = marketCol ? allRows.filter((r) => isDC(String(r[marketCol] ?? ''))) : [];
  const anuRows = marketCol ? allRows.filter((r) => isANU(String(r[marketCol] ?? ''))) : [];
  return { columns, allRows, dcRows, anuRows };
}

export { DB_ID };

