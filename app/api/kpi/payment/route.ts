import { NextRequest, NextResponse } from 'next/server';
import {
  getAllPaymentKPIs,
  getPaymentKPIByDateRange,
  transformToSummary,
  transformToTrendData,
  calculateStatistics,
  calculateWeeklyChange,
} from '@/lib/db/payment-queries';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  try {
    // If date range provided, fetch specific range
    if (startDate && endDate) {
      const records = await getPaymentKPIByDateRange(startDate, endDate);

      const latestRecord = records[0] || null;
      const previousRecord = records[1] || null;

      return NextResponse.json({
        success: true,
        dateRange: { startDate, endDate },
        latest: latestRecord ? transformToSummary(latestRecord) : null,
        previous: previousRecord ? transformToSummary(previousRecord) : null,
        weeklyChange: latestRecord
          ? calculateWeeklyChange(latestRecord, previousRecord)
          : { transactionChange: 0, transactionChangePercent: 0, successRateChange: 0, failureChange: 0 },
        trend: transformToTrendData(records),
        statistics: calculateStatistics(records),
        recordCount: records.length,
      });
    }

    // Default: Get all payment KPI data (last 20 weeks)
    const data = await getAllPaymentKPIs();

    return NextResponse.json({
      success: true,
      ...data,
      recordCount: data.rawData.length,
    });

  } catch (error) {
    console.error('Payment KPI API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch payment KPI data'
      },
      { status: 500 }
    );
  }
}

