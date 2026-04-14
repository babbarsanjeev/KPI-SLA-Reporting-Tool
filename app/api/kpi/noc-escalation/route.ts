// NOC Escalation Data API
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

import { NextRequest, NextResponse } from 'next/server';
import {
  fetchAllFromDB,
  insertToDB,
  updateInDB,
  deleteFromDB,
  bulkInsertToDB,
  getSummary,
  getEscalationKPI,
  checkTableExists,
  CREATE_TABLE_SQL,
  CREATE_INDEX_SQL,
} from '@/lib/noc-escalation/db-queries';
import { NOCEscalationEntry } from '@/lib/noc-escalation/types';

// GET - Fetch all NOC Escalation entries with optional filters
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const account = searchParams.get('account') || undefined;
    const responsibility = searchParams.get('responsibility') || undefined;
    const summary = searchParams.get('summary') === 'true';
    const kpi = searchParams.get('kpi') === 'true';
    const slaMinutes = searchParams.get('slaMinutes') ? parseInt(searchParams.get('slaMinutes')!) : undefined;
    const checkTable = searchParams.get('checkTable') === 'true';
    
    // Check if table exists
    if (checkTable) {
      const exists = await checkTableExists();
      return NextResponse.json({
        success: true,
        tableExists: exists,
        ddl: exists ? null : { createTable: CREATE_TABLE_SQL, createIndex: CREATE_INDEX_SQL },
      });
    }
    
    // Get escalation KPI data
    if (kpi) {
      const escalationKPI = await getEscalationKPI({ startDate, endDate, slaMinutes });
      return NextResponse.json({
        success: true,
        escalationKPI,
      });
    }
    
    // Get summary only
    if (summary) {
      const summaryData = await getSummary({ startDate, endDate });
      return NextResponse.json({
        success: true,
        summary: summaryData,
      });
    }
    
    // Fetch entries
    const entries = await fetchAllFromDB({ startDate, endDate, account, responsibility });
    
    return NextResponse.json({
      success: true,
      data: entries,
      count: entries.length,
    });
  } catch (error) {
    console.error('❌ NOC Escalation GET Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// POST - Create new NOC Escalation entry or bulk insert
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if bulk insert
    if (Array.isArray(body.entries)) {
      const result = await bulkInsertToDB(body.entries);
      return NextResponse.json({
        success: true,
        message: `Bulk insert completed: ${result.success} succeeded, ${result.failed} failed`,
        result,
      });
    }
    
    // Single entry insert
    const { issue, date, account, responsibility, caughtBy, alertTime, reportedTime, reportedBy, comment, activityOnLLASide } = body;
    
    // Validate required fields
    if (!issue || !date || !account || !responsibility || !caughtBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: issue, date, account, responsibility, caughtBy' },
        { status: 400 }
      );
    }
    
    const entry = await insertToDB({
      issue,
      date,
      account,
      responsibility,
      caughtBy,
      alertTime: alertTime || '',
      reportedTime: reportedTime || '',
      reportedBy: reportedBy || '',
      comment: comment || '',
      activityOnLLASide: activityOnLLASide || '',
    });
    
    if (!entry) {
      return NextResponse.json(
        { success: false, error: 'Failed to insert entry. Table may not exist.' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: entry,
      message: 'Entry created successfully',
    });
  } catch (error) {
    console.error('❌ NOC Escalation POST Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// PUT - Update existing NOC Escalation entry
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, issue, date, account, responsibility, caughtBy, alertTime, reportedTime, reportedBy, comment, activityOnLLASide } = body;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: id' },
        { status: 400 }
      );
    }
    
    const entry: NOCEscalationEntry = {
      id,
      issue: issue || '',
      date: date || '',
      account: account || '',
      responsibility: responsibility || '',
      caughtBy: caughtBy || '',
      alertTime: alertTime || '',
      reportedTime: reportedTime || '',
      reportedBy: reportedBy || '',
      comment: comment || '',
      activityOnLLASide: activityOnLLASide || '',
      createdAt: '',
      updatedAt: new Date().toISOString(),
    };
    
    const success = await updateInDB(entry);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to update entry' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Entry updated successfully',
    });
  } catch (error) {
    console.error('❌ NOC Escalation PUT Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete NOC Escalation entry
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameter: id' },
        { status: 400 }
      );
    }
    
    const success = await deleteFromDB(id);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete entry or entry not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Entry deleted successfully',
    });
  } catch (error) {
    console.error('❌ NOC Escalation DELETE Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

