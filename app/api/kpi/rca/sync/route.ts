// RCA Sync API - Sync between JSON and DB
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import { 
  syncJSONToDB, 
  forceRefreshFromDB, 
  getStorageStatus 
} from '@/lib/rca/storage';
import { CREATE_TABLE_SQL, checkTableExists } from '@/lib/rca/db-queries';

// GET - Check storage status
export async function GET() {
  try {
    const status = await getStorageStatus();
    
    return NextResponse.json({
      success: true,
      status,
      createTableSQL: !status.dbAvailable ? CREATE_TABLE_SQL : undefined,
      message: status.dbAvailable 
        ? `JSON: ${status.jsonCount} entries, DB: ${status.dbCount} entries`
        : `JSON: ${status.jsonCount} entries, DB table not available`,
    });
  } catch (error) {
    console.error('RCA Sync GET error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get storage status',
    }, { status: 500 });
  }
}

// POST - Perform sync operation
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action; // 'sync-to-db' or 'refresh-from-db'
    
    if (action === 'sync-to-db') {
      // Sync JSON entries to DB
      const result = await syncJSONToDB();
      return NextResponse.json({
        ...result,
        success: result.failed === 0,
        action,
      });
    }
    
    if (action === 'refresh-from-db') {
      // Force refresh JSON from DB
      const result = await forceRefreshFromDB();
      return NextResponse.json({
        success: true,
        action,
        ...result,
      });
    }
    
    return NextResponse.json({
      success: false,
      error: 'Invalid action. Use "sync-to-db" or "refresh-from-db"',
    }, { status: 400 });
    
  } catch (error) {
    console.error('RCA Sync POST error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Sync operation failed',
    }, { status: 500 });
  }
}

