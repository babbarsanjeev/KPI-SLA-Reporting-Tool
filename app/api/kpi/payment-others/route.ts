// DC-Payment-Others (BMF) Analytics API
// Sanjeev Babbar - Amdocs
//
// Provides detailed BMF payment transaction analytics from DC-PROD-CUST database
// Tracks non-BIP payment submissions with flexible time period support

import { NextRequest, NextResponse } from 'next/server';
import { getBMFAnalyticsByPeriod, getBMFAnalyticsByDateRange, periodToDays } from '@/lib/db/bmf-queries';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const period = searchParams.get('period') || '1d'; // Default: 1 day (simplified for performance)
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  
  let days = searchParams.has('days') 
    ? parseInt(searchParams.get('days') || '7')
    : periodToDays(period);

  // Cap maximum days to prevent extremely long-running queries
  const safeDays = Math.min(days, 60); // Max 60 days (2 months)

  try {
    let data;
    
    // If specific date range is provided, use date range query
    if (startDate && endDate) {
      console.log(`📊 BMF API: Fetching data for date range ${startDate} to ${endDate}`);
      data = await getBMFAnalyticsByDateRange(startDate, endDate);
    } else {
      console.log(`📊 BMF API: Fetching data for period ${period} (${safeDays} days)`);
      data = await getBMFAnalyticsByPeriod(safeDays);
    }

    return NextResponse.json({
      ...data,
      period: startDate && endDate ? 'custom' : period,
      days: safeDays,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error('Unknown error');
    console.error('❌ BMF API Error:', err);

    // Return 200 so client can parse body and show error message (no generic "Internal Server Error")
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch BMF payment analytics',
      details: err.message,
      bySubmitter: [],
      summary: {
        totalTransactions: 0,
        uniqueSubmitters: 0,
        topSubmitter: 'N/A',
        topSubmitterCount: 0,
        totalAmount: 0,
        successCount: 0,
        failureCount: 0,
        successRate: 0,
        avgTransactionsPerDay: 0,
        dateRange: { start: startDate ?? '', end: endDate ?? '' },
      },
      dailyTrend: [],
      rawData: [],
      queryTime: 0,
    });
  }
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;
