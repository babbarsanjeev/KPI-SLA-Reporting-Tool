// RCA API Route
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import {
  loadRCAEntries,
  addRCAEntry,
  updateRCAEntry,
  deleteRCAEntry,
  getThisWeekRCAEntries,
  getThisMonthRCAEntries,
  getAllRCAEntries,
  getRCAEntriesByDateRange,
} from '@/lib/rca/storage';
import { RCAEntry } from '@/lib/rca/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const view = searchParams.get('view') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let result;

    switch (view) {
      case 'week':
        result = await getThisWeekRCAEntries();
        break;
      case 'month':
        result = await getThisMonthRCAEntries();
        break;
      case 'range':
        if (startDate && endDate) {
          const entries = await getRCAEntriesByDateRange(startDate, endDate);
          const summary = {
            totalRCAs: entries.length,
            withinSLA: entries.filter(e => e.slaStatus === 'met').length,
            breachedSLA: entries.filter(e => e.slaStatus === 'breached').length,
            compliancePercent: entries.length > 0 
              ? Math.round((entries.filter(e => e.slaStatus === 'met').length / entries.length) * 1000) / 10 
              : 100,
            avgHoursToDeliver: entries.length > 0 
              ? Math.round((entries.reduce((sum, e) => sum + e.hoursToDeliver, 0) / entries.length) * 10) / 10
              : 0,
            periodStart: startDate,
            periodEnd: endDate,
          };
          result = { entries, summary };
        } else {
          return NextResponse.json({ error: 'startDate and endDate required for range view' }, { status: 400 });
        }
        break;
      case 'all':
      default:
        result = await getAllRCAEntries();
        break;
    }

    return NextResponse.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('RCA API GET error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch RCA data',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['issueId', 'summary', 'severity', 'businessUnit', 'issueDateTime', 'rcaDeliveryDateTime'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json({
          success: false,
          error: `Missing required field: ${field}`,
        }, { status: 400 });
      }
    }

    // Validate severity
    if (!['S1', 'S2'].includes(body.severity)) {
      return NextResponse.json({
        success: false,
        error: 'Severity must be S1 or S2',
      }, { status: 400 });
    }

    // Validate business unit
    if (!['DC', 'JAM', 'CAY', 'BAR', 'ANU'].includes(body.businessUnit)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid business unit',
      }, { status: 400 });
    }

    const newEntry = await addRCAEntry({
      issueId: body.issueId,
      summary: body.summary,
      severity: body.severity,
      businessUnit: body.businessUnit,
      issueDateTime: body.issueDateTime,
      rcaDeliveryDateTime: body.rcaDeliveryDateTime,
      notes: body.notes || '',
    });

    return NextResponse.json({
      success: true,
      data: newEntry,
      message: 'RCA entry created successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('RCA API POST error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create RCA entry',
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

    const updatedEntry = await updateRCAEntry(body.id, {
      issueId: body.issueId,
      summary: body.summary,
      severity: body.severity,
      businessUnit: body.businessUnit,
      issueDateTime: body.issueDateTime,
      rcaDeliveryDateTime: body.rcaDeliveryDateTime,
      notes: body.notes,
    });

    if (!updatedEntry) {
      return NextResponse.json({
        success: false,
        error: 'RCA entry not found',
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: updatedEntry,
      message: 'RCA entry updated successfully',
    });
  } catch (error) {
    console.error('RCA API PUT error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update RCA entry',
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

    const deleted = await deleteRCAEntry(id);

    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: 'RCA entry not found',
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'RCA entry deleted successfully',
    });
  } catch (error) {
    console.error('RCA API DELETE error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete RCA entry',
    }, { status: 500 });
  }
}

