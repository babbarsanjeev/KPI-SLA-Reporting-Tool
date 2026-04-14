// RCA Database Queries - Oracle DB Storage
// Sanjeev Babbar - Amdocs
// Table: KPI_RCA_ENTRIES in CUST DB

import { getPool } from '@/lib/db/oracle-client';
import { RCAEntry, calculateTargetDeliveryDate } from './types';
import oracledb from 'oracledb';

const DB_ID = 'DC-PROD-CUST';
const TABLE_NAME = 'CBS_OWNER.KPI_RCA_ENTRIES';

type RcaOracleConnection = Awaited<
  ReturnType<Awaited<ReturnType<typeof getPool>>['getConnection']>
>;

// Simple query execution for RCA (no timeout complexity)
async function executeRCAQuery(sql: string, params: Record<string, any> = {}, options: { autoCommit?: boolean } = {}): Promise<any> {
  let connection: RcaOracleConnection | null = null;
  try {
    const pool = await getPool(DB_ID);
    connection = await pool.getConnection();
    
    const result = await connection.execute(sql, params, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: options.autoCommit ?? false,
    });
    
    return { rows: result.rows || [], rowsAffected: result.rowsAffected };
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) { /* ignore */ }
    }
  }
}

// SQL to create table (run once manually or via API)
export const CREATE_TABLE_SQL = `
CREATE TABLE ${TABLE_NAME} (
  ID VARCHAR2(100) PRIMARY KEY,
  ISSUE_ID VARCHAR2(50) NOT NULL,
  SUMMARY VARCHAR2(500) NOT NULL,
  SEVERITY VARCHAR2(10) NOT NULL,
  BUSINESS_UNIT VARCHAR2(10) NOT NULL,
  ISSUE_DATETIME TIMESTAMP NOT NULL,
  RCA_DELIVERY_DATETIME TIMESTAMP NOT NULL,
  HOURS_TO_DELIVER NUMBER(10,1) NOT NULL,
  SLA_STATUS VARCHAR2(20) NOT NULL,
  NOTES VARCHAR2(1000),
  CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP,
  UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP
)
`;

// Transform DB row to RCAEntry
function dbRowToEntry(row: any): RCAEntry {
  const issueDateTime =
    row.ISSUE_DATETIME instanceof Date
      ? row.ISSUE_DATETIME.toISOString()
      : row.ISSUE_DATETIME;
  return {
    id: row.ID,
    issueId: row.ISSUE_ID,
    summary: row.SUMMARY,
    severity: row.SEVERITY as 'S1' | 'S2',
    businessUnit: row.BUSINESS_UNIT as 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU',
    issueDateTime,
    rcaDeliveryDateTime: row.RCA_DELIVERY_DATETIME instanceof Date 
      ? row.RCA_DELIVERY_DATETIME.toISOString() 
      : row.RCA_DELIVERY_DATETIME,
    targetDeliveryDate: calculateTargetDeliveryDate(issueDateTime),
    hoursToDeliver: row.HOURS_TO_DELIVER,
    slaStatus: row.SLA_STATUS as 'met' | 'breached',
    notes: row.NOTES || '',
    createdAt: row.CREATED_AT instanceof Date 
      ? row.CREATED_AT.toISOString() 
      : row.CREATED_AT,
    updatedAt: row.UPDATED_AT instanceof Date 
      ? row.UPDATED_AT.toISOString() 
      : row.UPDATED_AT,
  };
}

// Fetch all entries from DB
export async function fetchAllFromDB(): Promise<RCAEntry[]> {
  try {
    const sql = `
      SELECT ID, ISSUE_ID, SUMMARY, SEVERITY, BUSINESS_UNIT,
             ISSUE_DATETIME, RCA_DELIVERY_DATETIME, HOURS_TO_DELIVER,
             SLA_STATUS, NOTES, CREATED_AT, UPDATED_AT
      FROM ${TABLE_NAME}
      ORDER BY ISSUE_DATETIME DESC
    `;
    
    const { rows } = await executeRCAQuery(sql);
    return rows.map(dbRowToEntry);
  } catch (error: any) {
    // Table might not exist yet
    if (error.message?.includes('ORA-00942')) {
      console.log('📋 KPI_RCA_ENTRIES table does not exist yet');
      return [];
    }
    console.error('Failed to fetch RCA entries from DB:', error);
    return [];
  }
}

// Helper to format datetime for Oracle
function formatDateTimeForOracle(dt: string): string {
  // Handle various formats: "2026-01-02T13:42", "2026-01-02T13:42:00", "2026-01-02T13:42:00.000Z"
  let formatted = dt.replace('T', ' ').replace('Z', '');
  // Remove milliseconds if present
  formatted = formatted.split('.')[0];
  // Ensure we have seconds
  if (formatted.split(':').length === 2) {
    formatted += ':00';
  }
  // Return format: "2026-01-02 13:42:00"
  return formatted.substring(0, 19);
}

// Insert entry to DB
export async function insertToDB(entry: RCAEntry): Promise<boolean> {
  try {
    const sql = `
      INSERT INTO ${TABLE_NAME} 
      (ID, ISSUE_ID, SUMMARY, SEVERITY, BUSINESS_UNIT, 
       ISSUE_DATETIME, RCA_DELIVERY_DATETIME, HOURS_TO_DELIVER, 
       SLA_STATUS, NOTES, CREATED_AT, UPDATED_AT)
      VALUES 
      (:id, :issueId, :summary, :severity, :businessUnit,
       TO_TIMESTAMP(:issueDateTime, 'YYYY-MM-DD HH24:MI:SS'),
       TO_TIMESTAMP(:rcaDeliveryDateTime, 'YYYY-MM-DD HH24:MI:SS'),
       :hoursToDeliver, :slaStatus, :notes,
       TO_TIMESTAMP(:createdAt, 'YYYY-MM-DD HH24:MI:SS'),
       TO_TIMESTAMP(:updatedAt, 'YYYY-MM-DD HH24:MI:SS'))
    `;
    
    await executeRCAQuery(sql, {
      id: entry.id,
      issueId: entry.issueId,
      summary: entry.summary.substring(0, 500),
      severity: entry.severity,
      businessUnit: entry.businessUnit,
      issueDateTime: formatDateTimeForOracle(entry.issueDateTime),
      rcaDeliveryDateTime: formatDateTimeForOracle(entry.rcaDeliveryDateTime),
      hoursToDeliver: entry.hoursToDeliver,
      slaStatus: entry.slaStatus,
      notes: (entry.notes || '').substring(0, 1000),
      createdAt: formatDateTimeForOracle(entry.createdAt),
      updatedAt: formatDateTimeForOracle(entry.updatedAt),
    }, { autoCommit: true });
    
    console.log(`✅ RCA entry ${entry.id} saved to DB`);
    return true;
  } catch (error: any) {
    if (error.message?.includes('ORA-00942')) {
      console.log('📋 KPI_RCA_ENTRIES table does not exist - skipping DB insert');
      return false;
    }
    console.error('Failed to insert RCA entry to DB:', error);
    return false;
  }
}

// Update entry in DB
export async function updateInDB(entry: RCAEntry): Promise<boolean> {
  try {
    const sql = `
      UPDATE ${TABLE_NAME}
      SET ISSUE_ID = :issueId,
          SUMMARY = :summary,
          SEVERITY = :severity,
          BUSINESS_UNIT = :businessUnit,
          ISSUE_DATETIME = TO_TIMESTAMP(:issueDateTime, 'YYYY-MM-DD HH24:MI:SS'),
          RCA_DELIVERY_DATETIME = TO_TIMESTAMP(:rcaDeliveryDateTime, 'YYYY-MM-DD HH24:MI:SS'),
          HOURS_TO_DELIVER = :hoursToDeliver,
          SLA_STATUS = :slaStatus,
          NOTES = :notes,
          UPDATED_AT = SYSTIMESTAMP
      WHERE ID = :id
    `;
    
    await executeRCAQuery(sql, {
      id: entry.id,
      issueId: entry.issueId,
      summary: entry.summary.substring(0, 500),
      severity: entry.severity,
      businessUnit: entry.businessUnit,
      issueDateTime: formatDateTimeForOracle(entry.issueDateTime),
      rcaDeliveryDateTime: formatDateTimeForOracle(entry.rcaDeliveryDateTime),
      hoursToDeliver: entry.hoursToDeliver,
      slaStatus: entry.slaStatus,
      notes: (entry.notes || '').substring(0, 1000),
    }, { autoCommit: true });
    
    console.log(`✅ RCA entry ${entry.id} updated in DB`);
    return true;
  } catch (error) {
    console.error('Failed to update RCA entry in DB:', error);
    return false;
  }
}

// Delete entry from DB
export async function deleteFromDB(id: string): Promise<boolean> {
  try {
    const sql = `DELETE FROM ${TABLE_NAME} WHERE ID = :id`;
    await executeRCAQuery(sql, { id }, { autoCommit: true });
    console.log(`✅ RCA entry ${id} deleted from DB`);
    return true;
  } catch (error) {
    console.error('Failed to delete RCA entry from DB:', error);
    return false;
  }
}

// Sync all entries from JSON to DB (bulk insert)
export async function syncToDB(entries: RCAEntry[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;
  
  for (const entry of entries) {
    const result = await insertToDB(entry);
    if (result) success++;
    else failed++;
  }
  
  return { success, failed };
}

// Check if table exists
export async function checkTableExists(): Promise<boolean> {
  try {
    const sql = `SELECT COUNT(*) as CNT FROM ${TABLE_NAME} WHERE ROWNUM = 1`;
    await executeRCAQuery(sql);
    return true;
  } catch (error: any) {
    if (error.message?.includes('ORA-00942')) {
      return false;
    }
    throw error;
  }
}

