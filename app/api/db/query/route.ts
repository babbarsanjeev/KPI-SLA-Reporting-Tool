// Database Query API - Independent GUI
// Sanjeev Babbar - Amdocs
// DO NOT USE MCP - Uses application's own Oracle connection

import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db/oracle-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sql, dbId = 'DC-PROD-CUST' } = body;

    if (!sql) {
      return NextResponse.json(
        { success: false, error: 'SQL query is required' },
        { status: 400 }
      );
    }

    console.log(`Executing query on ${dbId}:`, sql);
    
    const { rows, columns } = await executeQuery(dbId, sql);

    return NextResponse.json({
      success: true,
      columns,
      rows,
      rowCount: rows.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Query API Error:', error);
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

