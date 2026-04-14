// Ordering KPI API Route
// Sanjeev Babbar - Amdocs
//
// Endpoint: /api/kpi/ordering
// Data Sources: 
//   - CBS_OWNER.TMP_OVERALL_PEND_SVC_ORDERS (Pending orders by responsibility)
//   - CBS_OWNER.TMP_ORDER_STATUS_BY_MKT (Daily order status by market)
//   - CBS_OWNER.DASH_ORDER_FALLOUT (Monthly order fallout distribution)

import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllOrderingKPIs,
  getPendingOrdersByDateRange,
  transformToSummary,
  transformToTrendData,
  calculateDailyChange,
  getAllOrderStatusByMarket,
  getAllOrderFallout,
  getWpNodeStatus,
} from '@/lib/db/ordering-queries';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  try {
    // If date range provided, fetch specific range
    if (startDate && endDate) {
      const records = await getPendingOrdersByDateRange(startDate, endDate);
      
      const latestRecord = records[0] || null;
      const previousRecord = records[1] || null;

      return NextResponse.json({
        success: true,
        dateRange: { startDate, endDate },
        latest: latestRecord ? transformToSummary(latestRecord) : null,
        previous: previousRecord ? transformToSummary(previousRecord) : null,
        dailyChange: latestRecord 
          ? calculateDailyChange(latestRecord, previousRecord)
          : { totalChange: 0, totalChangePercent: 0, amdocsChange: 0, llaChange: 0 },
        trend: transformToTrendData(records),
        recordCount: records.length,
      });
    }

    // Resilient fetch: each query is independently fault-tolerant so one slow/failing query doesn't block the page
    type Outcome<T> = { ok: true; data: T } | { ok: false; error: string };
    const safe = <T>(p: Promise<T>, label: string): Promise<Outcome<T>> =>
      p.then(
        (data) => ({ ok: true as const, data }),
        (err) => {
          console.error(`Ordering KPI [${label}] failed:`, err instanceof Error ? err.message : err);
          return { ok: false as const, error: err instanceof Error ? err.message : String(err) };
        }
      );

    const [pendingResult, falloutResult, statusResult, wpResult] = await Promise.all([
      safe(getAllOrderingKPIs(), 'pendingOrders'),
      safe(getAllOrderFallout(), 'orderFallout'),
      safe(getAllOrderStatusByMarket(), 'orderStatus'),
      safe(getWpNodeStatus(500), 'wpNodeStatus'),
    ]);

    const errors: Record<string, string> = {};
    if (!pendingResult.ok) errors.pendingOrders = pendingResult.error;
    if (!falloutResult.ok) errors.orderFallout = falloutResult.error;
    if (!statusResult.ok) errors.orderStatus = statusResult.error;
    if (!wpResult.ok) errors.wpNodeStatus = wpResult.error;

    const pendingOrdersData = pendingResult.ok ? pendingResult.data : null;
    const orderFalloutData = falloutResult.ok ? falloutResult.data : null;
    const orderStatusData = statusResult.ok ? statusResult.data : null;
    const wpNodeStatus = wpResult.ok ? wpResult.data : null;

    return NextResponse.json({
      success: true,
      // Pending orders by responsibility (Amdocs/LLA)
      ...(pendingOrdersData
        ? { ...pendingOrdersData, recordCount: pendingOrdersData.rawData.length }
        : { latest: null, previous: null, dailyChange: { totalChange: 0, totalChangePercent: 0, amdocsChange: 0, llaChange: 0 }, trend: [], rawData: [], recordCount: 0 }),
      // Order status by market (DC/ANU)
      orderStatus: orderStatusData
        ? { latest: orderStatusData.latest, trend: orderStatusData.trend, recordCount: orderStatusData.rawData.length }
        : { latest: null, trend: [], recordCount: 0 },
      // Order fallout distribution (monthly)
      orderFallout: orderFalloutData
        ? { latest: orderFalloutData.latest, trend: orderFalloutData.trend, recordCount: orderFalloutData.rawData.length }
        : { latest: null, trend: [], recordCount: 0 },
      // Service orders fallout from TMP_WP_NODE_STATUS (DC / ANU only)
      wpNodeStatus: wpNodeStatus ?? { columns: [], allRows: [], dcRows: [], anuRows: [] },
      ...(Object.keys(errors).length > 0 && { queryErrors: errors }),
    });

  } catch (error) {
    console.error('Ordering KPI API Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch ordering KPI data' 
      },
      { status: 500 }
    );
  }
}

