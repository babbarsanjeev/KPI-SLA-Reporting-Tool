// Journals Delivery KPI API Route
// Sanjeev Babbar - Amdocs
// File vs DB reconciliation and revenue tracking

import { NextRequest, NextResponse } from 'next/server';
import { getAllJournalsKPI, getJournalSummary, getDailyComparisons, getMonthlyComparisons } from '@/lib/db/journals-queries';

function periodToDays(period: string): number {
  if (period.endsWith('d')) return parseInt(period.replace('d', ''));
  if (period.endsWith('w')) return parseInt(period.replace('w', '')) * 7;
  if (period.endsWith('m')) return parseInt(period.replace('m', '')) * 30;
  return 7; // Default to 7 days
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const view = searchParams.get('view') || 'all';
  const period = searchParams.get('period') || '7d'; // Default to 7 days
  const days = searchParams.has('days') ? parseInt(searchParams.get('days')!) : periodToDays(period);

  try {
    let data: any = {};

    switch (view) {
      case 'summary':
        data = await getJournalSummary(days);
        break;

      case 'daily-comparison':
        data = {
          comparisons: await getDailyComparisons(),
        };
        break;

      case 'monthly-comparison':
        data = {
          comparisons: await getMonthlyComparisons(),
        };
        break;

      case 'all':
      default:
        data = await getAllJournalsKPI(days);
        break;
    }

    return NextResponse.json({
      success: true,
      view,
      period,
      days,
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Journals KPI API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch journals KPI data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

