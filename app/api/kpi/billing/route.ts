// Billing KPI API
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import { getAllBillingKPIs, getM20DCBillingKPI, getM01ANUBillingKPI } from '@/lib/db/billing-queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const billCycle = searchParams.get('billCycle'); // 'dc', 'anu', or null for both

    let data;

    if (billCycle === 'dc') {
      const dcData = await getM20DCBillingKPI();
      data = { dc: dcData };
    } else if (billCycle === 'anu') {
      const anuData = await getM01ANUBillingKPI();
      data = { anu: anuData };
    } else {
      data = await getAllBillingKPIs();
    }

    return NextResponse.json({
      success: true,
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Billing KPI API Error:', error);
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
