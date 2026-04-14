// App Config (PCAT) KPI API Route
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllAppConfigKPIs, 
  getPCATRequests, 
  getPCATSummary,
  getPCATMonthlyTrends 
} from '@/lib/db/app-config-queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const view = searchParams.get('view') || 'all';
    const limit = parseInt(searchParams.get('limit') || '50');
    const status = searchParams.get('status') || undefined;
    const requestType = searchParams.get('requestType') || undefined;
    const priority = searchParams.get('priority') || undefined;
    const fromDate = searchParams.get('fromDate') || undefined;
    const toDate = searchParams.get('toDate') || undefined;
    const months = parseInt(searchParams.get('months') || '6');

    let result;

    switch (view) {
      case 'summary':
        result = await getPCATSummary({ fromDate, toDate });
        break;
        
      case 'requests':
        result = await getPCATRequests({ 
          limit, 
          status, 
          requestType, 
          priority, 
          fromDate, 
          toDate 
        });
        break;
        
      case 'trends':
        result = await getPCATMonthlyTrends(months, { fromDate, toDate });
        break;
        
      case 'all':
      default:
        result = await getAllAppConfigKPIs({ fromDate, toDate });
        break;
    }

    return NextResponse.json({
      success: true,
      data: result,
      view,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('App Config KPI API error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch App Config KPI data',
    }, { status: 500 });
  }
}


