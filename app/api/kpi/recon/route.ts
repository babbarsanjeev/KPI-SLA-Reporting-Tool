/**
 * API Route: /api/kpi/recon
 * Collection Reconciliation KPI Data API
 * 
 * Query Parameters:
 * - action: 'all' | 'summary' | 'weekly' | 'monthly' | 'recent'
 * - weeks: number (for weekly trend, default 12)
 * - months: number (for monthly trend, default 12)
 * - limit: number (for recent records, default 50)
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getRECONKPIData,
  getRECONKPISummary,
  getRECONKPIWeeklyTrend,
  getRECONKPIMonthlyTrend,
  getRECONKPIRecent,
  getRECONKPIByDateRange
} from '@/lib/db/recon-queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action') || 'all';
    const weeks = parseInt(searchParams.get('weeks') || '12');
    const months = parseInt(searchParams.get('months') || '12');
    const limit = parseInt(searchParams.get('limit') || '50');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let data: any;

    switch (action) {
      case 'all':
        // Get all data + summary + trends
        const [allData, summary, weeklyTrend, monthlyTrend] = await Promise.all([
          getRECONKPIRecent(limit),
          getRECONKPISummary(),
          getRECONKPIWeeklyTrend(weeks),
          getRECONKPIMonthlyTrend(months)
        ]);
        data = {
          records: allData,
          summary,
          weeklyTrend,
          monthlyTrend
        };
        break;

      case 'summary':
        data = await getRECONKPISummary();
        break;

      case 'weekly':
        data = await getRECONKPIWeeklyTrend(weeks);
        break;

      case 'monthly':
        data = await getRECONKPIMonthlyTrend(months);
        break;

      case 'recent':
        data = await getRECONKPIRecent(limit);
        break;

      case 'dateRange':
        if (!startDate || !endDate) {
          return NextResponse.json(
            { error: 'startDate and endDate are required for dateRange action' },
            { status: 400 }
          );
        }
        data = await getRECONKPIByDateRange(new Date(startDate), new Date(endDate));
        break;

      default:
        return NextResponse.json(
          { error: `Invalid action: ${action}` },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      action,
      data,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('RECON KPI API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

