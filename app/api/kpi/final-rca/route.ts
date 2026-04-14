// Final RCA API Route
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import {
  loadFinalRCAEntries,
  createFinalRCAEntry,
  deliverFinalRCA,
  updateFinalRCAEntry,
  deleteFinalRCAEntry,
  getThisWeekFinalRCAEntries,
  getThisMonthFinalRCAEntries,
  getAllFinalRCAEntries,
  getFinalRCAEntriesByDateRange,
  getPendingFinalRCAs,
  getFinalRCAByPreliminaryId,
} from '@/lib/final-rca/storage';
import { calculateFinalRCASummary } from '@/lib/final-rca/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const view = searchParams.get('view') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const preliminaryId = searchParams.get('preliminaryId');

    // Get Final RCA by Preliminary RCA ID
    if (preliminaryId) {
      const entry = await getFinalRCAByPreliminaryId(preliminaryId);
      return NextResponse.json({
        success: true,
        data: entry,
        timestamp: new Date().toISOString(),
      });
    }

    let result;

    switch (view) {
      case 'week':
        result = await getThisWeekFinalRCAEntries();
        break;
      case 'month':
        result = await getThisMonthFinalRCAEntries();
        break;
      case 'pending':
        const pendingEntries = await getPendingFinalRCAs();
        const pendingSummary = calculateFinalRCASummary(
          pendingEntries,
          new Date().toISOString(),
          new Date().toISOString()
        );
        result = { entries: pendingEntries, summary: pendingSummary };
        break;
      case 'range':
        if (startDate && endDate) {
          const entries = await getFinalRCAEntriesByDateRange(startDate, endDate);
          const summary = calculateFinalRCASummary(entries, startDate, endDate);
          result = { entries, summary };
        } else {
          return NextResponse.json({ error: 'startDate and endDate required for range view' }, { status: 400 });
        }
        break;
      case 'all':
      default:
        result = await getAllFinalRCAEntries();
        break;
    }

    return NextResponse.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Final RCA API GET error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch Final RCA data',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if this is a "create from preliminary RCA" request
    if (body.fromPreliminary) {
      // Create Final RCA from Preliminary RCA data
      const requiredFields = ['id', 'issueId', 'summary', 'severity', 'businessUnit', 'issueDateTime', 'rcaDeliveryDateTime'];
      for (const field of requiredFields) {
        if (!body[field]) {
          return NextResponse.json({
            success: false,
            error: `Missing required field: ${field}`,
          }, { status: 400 });
        }
      }

      const newEntry = await createFinalRCAEntry({
        id: body.id,
        issueId: body.issueId,
        summary: body.summary,
        severity: body.severity,
        businessUnit: body.businessUnit,
        issueDateTime: body.issueDateTime,
        rcaDeliveryDateTime: body.rcaDeliveryDateTime,
      });

      return NextResponse.json({
        success: true,
        data: newEntry,
        message: 'Final RCA entry created from Preliminary RCA',
      }, { status: 201 });
    }

    return NextResponse.json({
      success: false,
      error: 'Final RCA entries must be created from Preliminary RCA. Set fromPreliminary: true',
    }, { status: 400 });
  } catch (error) {
    console.error('Final RCA API POST error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Final RCA entry',
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    if (!body.id) {
      return NextResponse.json({
        success: false,
        error: 'Missing required field: id',
      }, { status: 400 });
    }

    let updatedEntry;

    // If finalRCADateTime is provided, this is a "deliver" operation
    if (body.finalRCADateTime && body.deliver) {
      updatedEntry = await deliverFinalRCA(body.id, body.finalRCADateTime, body.notes);
    } else {
      // General update
      updatedEntry = await updateFinalRCAEntry(body.id, {
        issueId: body.issueId,
        summary: body.summary,
        severity: body.severity,
        businessUnit: body.businessUnit,
        issueDateTime: body.issueDateTime,
        preliminaryRCADateTime: body.preliminaryRCADateTime,
        finalRCADateTime: body.finalRCADateTime,
        status: body.status,
        notes: body.notes,
      });
    }

    if (!updatedEntry) {
      return NextResponse.json({
        success: false,
        error: 'Final RCA entry not found',
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: updatedEntry,
      message: body.deliver ? 'Final RCA marked as delivered' : 'Final RCA entry updated successfully',
    });
  } catch (error) {
    console.error('Final RCA API PUT error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update Final RCA entry',
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Missing required parameter: id',
      }, { status: 400 });
    }

    const deleted = await deleteFinalRCAEntry(id);

    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: 'Final RCA entry not found',
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Final RCA entry deleted successfully',
    });
  } catch (error) {
    console.error('Final RCA API DELETE error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete Final RCA entry',
    }, { status: 500 });
  }
}

