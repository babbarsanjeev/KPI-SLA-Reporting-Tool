// Database Connection Test API
// Sanjeev Babbar - Amdocs

import { NextResponse } from 'next/server';
import { testConnection } from '@/lib/db/oracle-client';

export async function GET() {
  try {
    const result = await testConnection('DC-PROD-CUST');
    
    return NextResponse.json({
      success: result.success,
      message: result.message,
      database: 'DC-PROD-CUST',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        database: 'DC-PROD-CUST',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

