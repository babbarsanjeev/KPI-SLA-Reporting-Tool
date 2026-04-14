// Governance API - Reports & Deliveries
// GET: Fetch reports, deliveries, and summaries
// POST: Add new report or delivery

import { NextRequest, NextResponse } from 'next/server';
import {
  getAllReports,
  getActiveReports,
  addReport,
  getAllDeliveries,
  getWeeklyDeliveries,
  getMonthlyDeliveries,
  addDelivery,
  getWeeklySummary,
  getMonthlySummary,
  getGovernanceKPI,
  getGovernanceKPIDetails,
  getWeeklyDeliveriesWithGeneration,
  getMonthlyDeliveriesWithGeneration,
  getDeliveredReports,
  updateDeliveryStatus,
} from '@/lib/governance/storage';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get('type') || 'reports';
  const period = searchParams.get('period');
  const activeOnly = searchParams.get('activeOnly') === 'true';

  try {
    switch (type) {
      case 'reports':
        const reports = activeOnly ? await getActiveReports() : await getAllReports();
        return NextResponse.json({ success: true, data: reports });

      case 'deliveries':
        let deliveries;
        if (period === 'weekly') {
          deliveries = await getWeeklyDeliveriesWithGeneration();
        } else if (period === 'monthly') {
          deliveries = await getMonthlyDeliveriesWithGeneration();
        } else if (period === 'delivered') {
          deliveries = await getDeliveredReports();
        } else if (period === 'all') {
          const all = await getAllDeliveries();
          deliveries = all.sort((a, b) =>
            new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
          );
        } else {
          deliveries = await getAllDeliveries();
        }
        return NextResponse.json({ success: true, data: deliveries });

      case 'summary':
        const weeklySummary = await getWeeklySummary();
        const monthlySummary = await getMonthlySummary();
        const kpiDetails = await getGovernanceKPIDetails();
        return NextResponse.json({
          success: true,
          data: {
            weekly: weeklySummary,
            monthly: monthlySummary,
            kpi: kpiDetails.kpiPercentage,
            kpiDetails: kpiDetails,
          },
        });

      case 'kpi':
        const governanceKpi = await getGovernanceKPI();
        return NextResponse.json({ success: true, data: { kpi: governanceKpi } });

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid type parameter' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Governance API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch data' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, data } = body;

    if (type === 'report') {
      const report = await addReport(data);
      return NextResponse.json({ success: true, data: report });
    } else if (type === 'delivery') {
      const delivery = await addDelivery(data);
      return NextResponse.json({ success: true, data: delivery });
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid type' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Governance API POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create record' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, deliveredBy, actualDeliveryDate, notes, comments } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: 'id and status are required' },
        { status: 400 }
      );
    }

    const delivery = await updateDeliveryStatus(id, status, deliveredBy, actualDeliveryDate, notes, comments);
    
    if (!delivery) {
      return NextResponse.json(
        { success: false, error: 'Delivery not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: delivery });
  } catch (error) {
    console.error('Governance API PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update delivery status' },
      { status: 500 }
    );
  }
}

