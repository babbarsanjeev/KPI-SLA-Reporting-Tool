// Database Exploration API
// Sanjeev Babbar - Amdocs
// For exploring ORD_* tables for Ordering KPI

import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db/oracle-client';

const DEFAULT_DB = 'DC-PROD-CUST';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action') || 'tables';
  const tableName = searchParams.get('table');
  const pattern = searchParams.get('pattern') || 'ORD_%';
  const dbId = searchParams.get('db') || DEFAULT_DB;

  try {
    switch (action) {
      case 'tables': {
        // List all tables matching pattern
        const sql = `
          SELECT table_name 
          FROM all_tables 
          WHERE UPPER(table_name) LIKE UPPER(:pattern)
          ORDER BY table_name
        `;
        const { rows } = await executeQuery<{ TABLE_NAME: string }>(dbId, sql, { pattern });
        return NextResponse.json({ 
          success: true, 
          action: 'tables',
          pattern,
          count: rows.length,
          tables: rows.map(r => r.TABLE_NAME)
        });
      }

      case 'describe': {
        // Describe table structure
        if (!tableName) {
          return NextResponse.json({ error: 'table parameter required' }, { status: 400 });
        }
        const sql = `
          SELECT 
            column_name,
            data_type,
            data_length,
            nullable,
            column_id
          FROM all_tab_columns
          WHERE UPPER(table_name) = UPPER(:tableName)
          ORDER BY column_id
        `;
        const { rows } = await executeQuery<{
          COLUMN_NAME: string;
          DATA_TYPE: string;
          DATA_LENGTH: number;
          NULLABLE: string;
          COLUMN_ID: number;
        }>(dbId, sql, { tableName });
        return NextResponse.json({ 
          success: true, 
          action: 'describe',
          table: tableName,
          columnCount: rows.length,
          columns: rows
        });
      }

      case 'sample': {
        // Get sample data from table
        if (!tableName) {
          return NextResponse.json({ error: 'table parameter required' }, { status: 400 });
        }
        const limit = parseInt(searchParams.get('limit') || '10');
        const sql = `SELECT * FROM ${tableName} WHERE ROWNUM <= :limit`;
        const { rows } = await executeQuery<Record<string, unknown>>(dbId, sql, { limit });
        return NextResponse.json({ 
          success: true, 
          action: 'sample',
          table: tableName,
          rowCount: rows.length,
          data: rows
        });
      }

      case 'count': {
        // Get row count for table
        if (!tableName) {
          return NextResponse.json({ error: 'table parameter required' }, { status: 400 });
        }
        const sql = `SELECT COUNT(*) as CNT FROM ${tableName}`;
        const { rows } = await executeQuery<{ CNT: number }>(dbId, sql);
        return NextResponse.json({ 
          success: true, 
          action: 'count',
          table: tableName,
          count: rows[0]?.CNT || 0
        });
      }

      case 'query': {
        // Execute custom query (read-only)
        const customSql = searchParams.get('sql');
        if (!customSql) {
          return NextResponse.json({ error: 'sql parameter required' }, { status: 400 });
        }
        // Safety check - only allow SELECT
        if (!customSql.trim().toUpperCase().startsWith('SELECT')) {
          return NextResponse.json({ error: 'Only SELECT queries allowed' }, { status: 400 });
        }
        const { rows } = await executeQuery<Record<string, unknown>>(dbId, customSql);
        return NextResponse.json({ 
          success: true, 
          action: 'query',
          rowCount: rows.length,
          data: rows
        });
      }

      default:
        return NextResponse.json({ 
          error: 'Invalid action',
          validActions: ['tables', 'describe', 'sample', 'count', 'query']
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Database exploration error:', error);
    return NextResponse.json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

