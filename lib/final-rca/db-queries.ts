// Final RCA Database Queries
// Sanjeev Babbar - Amdocs
// Oracle DB operations for KPI_FINAL_RCA_ENTRIES table

import { executeQuery } from '../db/oracle-client';
import {
  FinalRCAEntry,
  Severity,
  BusinessUnit,
  SLAStatus,
  FinalRCAStatus,
  calculateTargetDeliveryDate,
} from './types';

const DB_ID = 'DC-PROD-CUST';
const TABLE_NAME = 'CBS_OWNER.KPI_FINAL_RCA_ENTRIES';

// Insert a single entry to DB
export async function insertToDB(entry: FinalRCAEntry): Promise<boolean> {
  const sql = `
    INSERT INTO ${TABLE_NAME} (
      ID, PRELIMINARY_RCA_ID, ISSUE_ID, SUMMARY, SEVERITY, BUSINESS_UNIT,
      ISSUE_DATETIME, PRELIMINARY_RCA_DATETIME, FINAL_RCA_DATETIME,
      BUSINESS_DAYS_TO_DELIVER, SLA_STATUS, STATUS, NOTES, CREATED_AT, UPDATED_AT
    ) VALUES (
      :id, :preliminaryRCAId, :issueId, :summary, :severity, :businessUnit,
      TO_TIMESTAMP(:issueDateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"'),
      TO_TIMESTAMP(:preliminaryRCADateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"'),
      ${entry.finalRCADateTime ? `TO_TIMESTAMP(:finalRCADateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')` : 'NULL'},
      :businessDaysToDeliver, :slaStatus, :status, :notes,
      TO_TIMESTAMP(:createdAt, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"'),
      TO_TIMESTAMP(:updatedAt, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')
    )
  `;
  
  const binds: Record<string, unknown> = {
    id: entry.id,
    preliminaryRCAId: entry.preliminaryRCAId,
    issueId: entry.issueId,
    summary: entry.summary,
    severity: entry.severity,
    businessUnit: entry.businessUnit,
    issueDateTime: entry.issueDateTime,
    preliminaryRCADateTime: entry.preliminaryRCADateTime,
    businessDaysToDeliver: entry.businessDaysToDeliver,
    slaStatus: entry.slaStatus,
    status: entry.status,
    notes: entry.notes || null,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };

  if (entry.finalRCADateTime) {
    binds.finalRCADateTime = entry.finalRCADateTime;
  }

  try {
    const { rowsAffected } = await executeQuery(DB_ID, sql, binds);
    return (rowsAffected ?? 0) > 0;
  } catch (error) {
    console.error('Failed to insert Final RCA to DB:', error);
    throw error;
  }
}

// Update an existing entry in DB
export async function updateInDB(entry: FinalRCAEntry): Promise<boolean> {
  const sql = `
    UPDATE ${TABLE_NAME} SET
      ISSUE_ID = :issueId,
      SUMMARY = :summary,
      SEVERITY = :severity,
      BUSINESS_UNIT = :businessUnit,
      ISSUE_DATETIME = TO_TIMESTAMP(:issueDateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"'),
      PRELIMINARY_RCA_DATETIME = TO_TIMESTAMP(:preliminaryRCADateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"'),
      FINAL_RCA_DATETIME = ${entry.finalRCADateTime ? `TO_TIMESTAMP(:finalRCADateTime, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')` : 'NULL'},
      BUSINESS_DAYS_TO_DELIVER = :businessDaysToDeliver,
      SLA_STATUS = :slaStatus,
      STATUS = :status,
      NOTES = :notes,
      UPDATED_AT = TO_TIMESTAMP(:updatedAt, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')
    WHERE ID = :id
  `;
  
  const binds: Record<string, unknown> = {
    id: entry.id,
    issueId: entry.issueId,
    summary: entry.summary,
    severity: entry.severity,
    businessUnit: entry.businessUnit,
    issueDateTime: entry.issueDateTime,
    preliminaryRCADateTime: entry.preliminaryRCADateTime,
    businessDaysToDeliver: entry.businessDaysToDeliver,
    slaStatus: entry.slaStatus,
    status: entry.status,
    notes: entry.notes || null,
    updatedAt: entry.updatedAt,
  };

  if (entry.finalRCADateTime) {
    binds.finalRCADateTime = entry.finalRCADateTime;
  }

  try {
    const { rowsAffected } = await executeQuery(DB_ID, sql, binds);
    return (rowsAffected ?? 0) > 0;
  } catch (error) {
    console.error('Failed to update Final RCA in DB:', error);
    throw error;
  }
}

// Delete an entry from DB
export async function deleteFromDB(id: string): Promise<boolean> {
  const sql = `DELETE FROM ${TABLE_NAME} WHERE ID = :id`;
  
  try {
    const { rowsAffected } = await executeQuery(DB_ID, sql, { id });
    return (rowsAffected ?? 0) > 0;
  } catch (error) {
    console.error('Failed to delete Final RCA from DB:', error);
    throw error;
  }
}

// Fetch all entries from DB
export async function fetchAllFromDB(): Promise<FinalRCAEntry[]> {
  const sql = `
    SELECT 
      ID, PRELIMINARY_RCA_ID, ISSUE_ID, SUMMARY, SEVERITY, BUSINESS_UNIT,
      TO_CHAR(ISSUE_DATETIME, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') as ISSUE_DATETIME,
      TO_CHAR(PRELIMINARY_RCA_DATETIME, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') as PRELIMINARY_RCA_DATETIME,
      TO_CHAR(FINAL_RCA_DATETIME, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') as FINAL_RCA_DATETIME,
      BUSINESS_DAYS_TO_DELIVER, SLA_STATUS, STATUS, NOTES,
      TO_CHAR(CREATED_AT, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') as CREATED_AT,
      TO_CHAR(UPDATED_AT, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') as UPDATED_AT
    FROM ${TABLE_NAME}
    ORDER BY ISSUE_DATETIME DESC
  `;
  
  try {
    const { rows } = await executeQuery(DB_ID, sql);
    
    if (!rows || rows.length === 0) {
      return [];
    }
    
    return rows.map((row: Record<string, unknown>) => {
      const preliminaryRCADateTime = String(row.PRELIMINARY_RCA_DATETIME || '');
      return {
      id: String(row.ID || ''),
      preliminaryRCAId: String(row.PRELIMINARY_RCA_ID || ''),
      issueId: String(row.ISSUE_ID || ''),
      summary: String(row.SUMMARY || ''),
      severity: String(row.SEVERITY || 'S2') as Severity,
      businessUnit: String(row.BUSINESS_UNIT || 'DC') as BusinessUnit,
      issueDateTime: String(row.ISSUE_DATETIME || ''),
      preliminaryRCADateTime,
      targetDeliveryDate: calculateTargetDeliveryDate(preliminaryRCADateTime),
      finalRCADateTime: row.FINAL_RCA_DATETIME ? String(row.FINAL_RCA_DATETIME) : null,
      businessDaysToDeliver: row.BUSINESS_DAYS_TO_DELIVER !== null ? Number(row.BUSINESS_DAYS_TO_DELIVER) : null,
      slaStatus: row.SLA_STATUS ? String(row.SLA_STATUS) as SLAStatus : null,
      status: String(row.STATUS || 'pending') as FinalRCAStatus,
      notes: row.NOTES ? String(row.NOTES) : undefined,
      createdAt: String(row.CREATED_AT || ''),
      updatedAt: String(row.UPDATED_AT || ''),
    };
    });
  } catch (error: unknown) {
    const err = error as { code?: string; errorNum?: number };
    if (err.code === 'ORA-00942' || err.errorNum === 942) {
      // Table not created yet; return empty instead of failing (reduces log noise and connection pressure)
      return [];
    }
    console.error('Failed to fetch Final RCA entries from DB:', error);
    throw error;
  }
}

// Check if table exists
export async function checkTableExists(): Promise<boolean> {
  const sql = `
    SELECT COUNT(*) as CNT FROM all_tables 
    WHERE OWNER = 'CBS_OWNER' AND TABLE_NAME = 'KPI_FINAL_RCA_ENTRIES'
  `;
  
  try {
    const { rows } = await executeQuery(DB_ID, sql);
    return rows && rows.length > 0 && Number(rows[0].CNT) > 0;
  } catch {
    return false;
  }
}

// Bulk sync entries to DB
export async function syncToDB(entries: FinalRCAEntry[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;
  
  for (const entry of entries) {
    try {
      // Try to insert, if it fails due to duplicate, try update
      const sql = `SELECT COUNT(*) as CNT FROM ${TABLE_NAME} WHERE ID = :id`;
      const { rows } = await executeQuery(DB_ID, sql, { id: entry.id });
      const exists = rows && rows.length > 0 && Number(rows[0].CNT) > 0;
      
      if (exists) {
        await updateInDB(entry);
      } else {
        await insertToDB(entry);
      }
      success++;
    } catch (error) {
      console.error(`Failed to sync entry ${entry.id}:`, error);
      failed++;
    }
  }
  
  return { success, failed };
}

