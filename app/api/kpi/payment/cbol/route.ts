// CBOL Payment Analytics API
// Sanjeev Babbar - Amdocs
//
// Provides detailed CBOL transaction analytics from CTLG database
// Also includes PAY_KPI_DASH (DC-PROD-CUST) fallout data for DC-CBOL-PAYMENT view
// DBA Optimized: All queries have 15s timeout and are run in parallel

import { NextRequest, NextResponse } from 'next/server';
import { getAllCBOLAnalytics, getCBOLAnalyticsByDateRange, periodToDays } from '@/lib/db/cbol-queries';
import {
  getPaymentKPIData,
  transformToSummary,
  transformToTrendData,
} from '@/lib/db/payment-queries';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const period = searchParams.get('period') || '7d'; // e.g., 7d, 14d, 21d, 30d, 1m, 2m, 3m
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  
  let days = searchParams.has('days') 
    ? parseInt(searchParams.get('days') || '7')
    : periodToDays(period);

  // Cap maximum days to prevent long-running queries
  const safeDays = Math.min(days, 180); // Max 6 months

  try {
    // Fetch CBOL analytics and PAY_KPI_DASH (CUST) in parallel – only DC-CBOL-PAYMENT uses both
    const [cbolResult, payKpiDashRows] = await Promise.all([
      startDate && endDate
        ? getCBOLAnalyticsByDateRange(startDate, endDate)
        : getAllCBOLAnalytics(safeDays),
      getPaymentKPIData(20).catch((err) => {
        console.error('CBOL API: PAY_KPI_DASH fetch failed:', err);
        return [] as Awaited<ReturnType<typeof getPaymentKPIData>>;
      }),
    ]);

    const data = cbolResult;

    // Build PAY_KPI_DASH payload for fallout views (source: CBS_OWNER.PAY_KPI_DASH, DC-PROD-CUST)
    let payKpiDash: {
      latest: ReturnType<typeof transformToSummary> | null;
      trend: ReturnType<typeof transformToTrendData>;
    } | null = null;
    if (payKpiDashRows.length > 0) {
      const latestRecord = payKpiDashRows[0];
      payKpiDash = {
        latest: transformToSummary(latestRecord),
        trend: transformToTrendData(payKpiDashRows),
      };
    }

    return NextResponse.json({
      success: true,
      period,
      days: safeDays,
      startDate,
      endDate,
      ...data,
      payKpiDash,
      fetchedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error('CBOL Analytics API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch CBOL analytics data',
      },
      { status: 500 }
    );
  }
}

