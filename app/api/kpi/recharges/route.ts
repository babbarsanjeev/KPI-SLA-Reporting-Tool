// Recharges KPI API Endpoint
// Sanjeev Babbar - Amdocs
// Serves daily recharge data by channel for DC (and other BUs when available)

import { NextRequest, NextResponse } from 'next/server';
import { getAllRechargesKPI } from '@/lib/db/recharges-queries';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const periodParam = searchParams.get('period');
    const daysParam = searchParams.get('days');
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    let days = 30; // default
    let startDate: string | undefined;
    let endDate: string | undefined;

    // If custom date range is provided
    if (startDateParam && endDateParam) {
      startDate = startDateParam;
      endDate = endDateParam;
      days = parseInt(daysParam || '30');
      console.log(`📊 Fetching Recharges KPI data for custom range: ${startDate} to ${endDate} (${days} days)...`);
    }
    // Otherwise parse period parameter (e.g., "7d", "14d", "1m", "2m")
    else if (periodParam) {
      if (periodParam.endsWith('d')) {
        days = parseInt(periodParam.replace('d', '')) || 30;
      } else if (periodParam.endsWith('m')) {
        const months = parseInt(periodParam.replace('m', '')) || 1;
        days = months * 30;
      }
      console.log(`📊 Fetching Recharges KPI data for ${days} days...`);
    }

    // Cap at 90 days for performance
    days = Math.min(days, 90);

    const startTime = Date.now();

    const data = await getAllRechargesKPI(days, startDate, endDate);

    const endTime = Date.now();
    console.log(`✅ Recharges KPI data fetched in ${endTime - startTime}ms`);

    return NextResponse.json({
      success: true,
      period: periodParam || `${days}d`,
      days,
      startDate,
      endDate,
      timestamp: new Date().toISOString(),
      data,
    });
  } catch (error) {
    console.error('❌ Recharges KPI API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

