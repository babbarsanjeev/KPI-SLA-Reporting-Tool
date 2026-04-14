// App Config KPI API Route
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

import { NextRequest, NextResponse } from 'next/server';
import { getAllAppConfigAnalytics } from '@/lib/db/appconfig-queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get('period') || '90d';
    
    console.log(`📊 Fetching App Config KPI data for period: ${period}`);
    const startTime = Date.now();
    
    const analytics = await getAllAppConfigAnalytics(period);
    
    const duration = Date.now() - startTime;
    console.log(`✅ App Config KPI data fetched in ${duration}ms`);
    
    return NextResponse.json({
      success: true,
      data: analytics,
      period,
      fetchedAt: new Date().toISOString(),
      queryDuration: `${duration}ms`,
    });
  } catch (error) {
    console.error('❌ App Config KPI API error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch App Config KPI data',
    }, { status: 500 });
  }
}

