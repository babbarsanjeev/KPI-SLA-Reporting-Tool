// Final RCA Sync API Route
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import { syncJSONToDB, forceRefreshFromDB, getStorageStatus } from '@/lib/final-rca/storage';

export async function GET() {
  try {
    const status = await getStorageStatus();
    
    return NextResponse.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Final RCA Sync API GET error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get storage status',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;

    if (action === 'sync-to-db') {
      const result = await syncJSONToDB();
      return NextResponse.json({
        ...result,
        success: result.failed === 0,
        action: 'sync-to-db',
      });
    }

    if (action === 'refresh-from-db') {
      const result = await forceRefreshFromDB();
      return NextResponse.json({
        success: true,
        ...result,
        action: 'refresh-from-db',
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action. Use "sync-to-db" or "refresh-from-db"',
    }, { status: 400 });
  } catch (error) {
    console.error('Final RCA Sync API POST error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Sync operation failed',
    }, { status: 500 });
  }
}

