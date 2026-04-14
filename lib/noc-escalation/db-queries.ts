// NOC Escalation Database Queries
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team
// Oracle DB operations for KPI_NOC_ESCALATION_DATA table

import { executeQueryWithTimeout, getPool } from '../db/oracle-client';
import { NOCEscalationEntry, NOCEscalationSummary, EscalationKPIData, EscalationMonthlyData } from './types';
import oracledb from 'oracledb';

const DB_ID = 'DC-PROD-CUST';
const TABLE_NAME = 'CBS_OWNER.KPI_NOC_ESCALATION_DATA';
const QUERY_TIMEOUT = 10000; // 10 seconds max

// ============================================================
// DDL - Create Table SQL (run once manually or via API)
// ============================================================
export const CREATE_TABLE_SQL = `
CREATE TABLE ${TABLE_NAME} (
  ID VARCHAR2(100) PRIMARY KEY,
  ISSUE VARCHAR2(2000) NOT NULL,
  ENTRY_DATE DATE NOT NULL,
  ACCOUNT VARCHAR2(50) NOT NULL,
  RESPONSIBILITY VARCHAR2(50) NOT NULL,
  CAUGHT_BY VARCHAR2(100) NOT NULL,
  ALERT_TIME VARCHAR2(20),
  REPORTED_TIME VARCHAR2(20),
  REPORTED_BY VARCHAR2(100),
  COMMENTS VARCHAR2(2000),
  ACTIVITY_ON_LLA_SIDE VARCHAR2(2000),
  CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP,
  UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP
)
`;

// Indexes for efficient queries
export const CREATE_INDEX_SQL = `
CREATE INDEX IDX_NOC_ESC_DATE ON ${TABLE_NAME} (ENTRY_DATE)
`;

// Additional recommended indexes for query optimization (run once via SQL Developer)
export const ADDITIONAL_INDEXES_SQL = `
-- Index for account-based filtering
CREATE INDEX IDX_NOC_ESC_ACCOUNT ON ${TABLE_NAME} (ACCOUNT);

-- Composite index for common date+account queries
CREATE INDEX IDX_NOC_ESC_DATE_ACCT ON ${TABLE_NAME} (ENTRY_DATE, ACCOUNT);
`;

// ============================================================
// Helper Functions
// ============================================================

// Execute query with connection management
type NocOracleConnection = Awaited<
  ReturnType<Awaited<ReturnType<typeof getPool>>['getConnection']>
>;

async function executeNOCQuery(sql: string, params: Record<string, unknown> = {}, options: { autoCommit?: boolean } = {}): Promise<{ rows: unknown[]; rowsAffected?: number }> {
  let connection: NocOracleConnection | null = null;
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

// Generate unique ID
function generateId(): string {
  return `noc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Helper to format date as YYYY-MM-DD in local timezone (no UTC shift)
function formatDateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Transform DB row to TypeScript interface
function dbRowToEntry(row: Record<string, unknown>): NOCEscalationEntry {
  return {
    id: String(row.ID || ''),
    issue: String(row.ISSUE || ''),
    // Use local date format to avoid UTC timezone shift
    date: row.ENTRY_DATE instanceof Date 
      ? formatDateLocal(row.ENTRY_DATE)
      : String(row.ENTRY_DATE || '').split('T')[0],
    account: String(row.ACCOUNT || ''),
    responsibility: String(row.RESPONSIBILITY || ''),
    caughtBy: String(row.CAUGHT_BY || ''),
    alertTime: String(row.ALERT_TIME || ''),
    reportedTime: String(row.REPORTED_TIME || ''),
    reportedBy: String(row.REPORTED_BY || ''),
    comment: String(row.COMMENTS || ''),
    activityOnLLASide: String(row.ACTIVITY_ON_LLA_SIDE || ''),
    createdAt: row.CREATED_AT instanceof Date 
      ? row.CREATED_AT.toISOString() 
      : String(row.CREATED_AT || ''),
    updatedAt: row.UPDATED_AT instanceof Date 
      ? row.UPDATED_AT.toISOString() 
      : String(row.UPDATED_AT || ''),
  };
}

// ============================================================
// CRUD Operations
// ============================================================

// Check if table exists
export async function checkTableExists(): Promise<boolean> {
  const sql = `
    SELECT COUNT(*) as CNT FROM all_tables 
    WHERE OWNER = 'CBS_OWNER' AND TABLE_NAME = 'KPI_NOC_ESCALATION_DATA'
  `;
  
  try {
    const { rows } = await executeQueryWithTimeout(DB_ID, sql, {}, QUERY_TIMEOUT);
    return rows && rows.length > 0 && Number((rows[0] as Record<string, unknown>).CNT) > 0;
  } catch {
    return false;
  }
}

// Fetch all entries from DB
export async function fetchAllFromDB(filters?: { 
  startDate?: string; 
  endDate?: string; 
  account?: string;
  responsibility?: string;
}): Promise<NOCEscalationEntry[]> {
  let sql = `
    SELECT 
      ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
      ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE,
      CREATED_AT, UPDATED_AT
    FROM ${TABLE_NAME}
    WHERE 1=1
  `;
  
  const params: Record<string, unknown> = {};
  
  if (filters?.startDate) {
    sql += ` AND ENTRY_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')`;
    params.startDate = filters.startDate;
  }
  
  if (filters?.endDate) {
    sql += ` AND ENTRY_DATE <= TO_DATE(:endDate, 'YYYY-MM-DD')`;
    params.endDate = filters.endDate;
  }
  
  if (filters?.account) {
    sql += ` AND ACCOUNT = :account`;
    params.account = filters.account;
  }
  
  if (filters?.responsibility) {
    sql += ` AND RESPONSIBILITY = :responsibility`;
    params.responsibility = filters.responsibility;
  }
  
  sql += ` ORDER BY ENTRY_DATE DESC, ALERT_TIME DESC`;
  
  // Safety limit to prevent full table scans (max 2000 records for KPI calculation)
  sql = `SELECT * FROM (${sql}) WHERE ROWNUM <= 2000`;
  
  try {
    const { rows } = await executeQueryWithTimeout(DB_ID, sql, params, QUERY_TIMEOUT);
    return (rows || []).map((row) => dbRowToEntry(row as Record<string, unknown>));
  } catch (error: unknown) {
    const err = error as Error;
    // Table might not exist yet
    if (err.message?.includes('ORA-00942')) {
      console.log('📋 KPI_NOC_ESCALATION_DATA table does not exist yet');
      return [];
    }
    console.error('Failed to fetch NOC Escalation entries from DB:', err);
    return [];
  }
}

// Insert single entry to DB
export async function insertToDB(entry: Omit<NOCEscalationEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<NOCEscalationEntry | null> {
  const id = generateId();
  const now = new Date().toISOString();
  
  const sql = `
    INSERT INTO ${TABLE_NAME} (
      ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY,
      ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE,
      CREATED_AT, UPDATED_AT
    ) VALUES (
      :id, :issue, TO_DATE(:entryDate, 'YYYY-MM-DD'), :account, :responsibility, :caughtBy,
      :alertTime, :reportedTime, :reportedBy, :comments, :activityOnLLASide,
      SYSTIMESTAMP, SYSTIMESTAMP
    )
  `;
  
  try {
    await executeNOCQuery(sql, {
      id,
      issue: entry.issue.substring(0, 2000),
      entryDate: entry.date,
      account: entry.account.substring(0, 50),
      responsibility: entry.responsibility.substring(0, 50),
      caughtBy: entry.caughtBy.substring(0, 100),
      alertTime: (entry.alertTime || '').substring(0, 20),
      reportedTime: (entry.reportedTime || '').substring(0, 20),
      reportedBy: (entry.reportedBy || '').substring(0, 100),
      comments: (entry.comment || '').substring(0, 2000),
      activityOnLLASide: (entry.activityOnLLASide || '').substring(0, 2000),
    }, { autoCommit: true });
    
    console.log(`✅ NOC Escalation entry ${id} saved to DB`);
    
    return {
      id,
      ...entry,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message?.includes('ORA-00942')) {
      console.log('📋 KPI_NOC_ESCALATION_DATA table does not exist - skipping DB insert');
      return null;
    }
    console.error('Failed to insert NOC Escalation entry to DB:', err);
    return null;
  }
}

// Update existing entry in DB
export async function updateInDB(entry: NOCEscalationEntry): Promise<boolean> {
  const sql = `
    UPDATE ${TABLE_NAME}
    SET ISSUE = :issue,
        ENTRY_DATE = TO_DATE(:entryDate, 'YYYY-MM-DD'),
        ACCOUNT = :account,
        RESPONSIBILITY = :responsibility,
        CAUGHT_BY = :caughtBy,
        ALERT_TIME = :alertTime,
        REPORTED_TIME = :reportedTime,
        REPORTED_BY = :reportedBy,
        COMMENTS = :comments,
        ACTIVITY_ON_LLA_SIDE = :activityOnLLASide,
        UPDATED_AT = SYSTIMESTAMP
    WHERE ID = :id
  `;
  
  try {
    const { rowsAffected } = await executeNOCQuery(sql, {
      id: entry.id,
      issue: entry.issue.substring(0, 2000),
      entryDate: entry.date,
      account: entry.account.substring(0, 50),
      responsibility: entry.responsibility.substring(0, 50),
      caughtBy: entry.caughtBy.substring(0, 100),
      alertTime: (entry.alertTime || '').substring(0, 20),
      reportedTime: (entry.reportedTime || '').substring(0, 20),
      reportedBy: (entry.reportedBy || '').substring(0, 100),
      comments: (entry.comment || '').substring(0, 2000),
      activityOnLLASide: (entry.activityOnLLASide || '').substring(0, 2000),
    }, { autoCommit: true });
    
    console.log(`✅ NOC Escalation entry ${entry.id} updated in DB`);
    return (rowsAffected ?? 0) > 0;
  } catch (error) {
    console.error('Failed to update NOC Escalation entry in DB:', error);
    return false;
  }
}

// Delete entry from DB
export async function deleteFromDB(id: string): Promise<boolean> {
  const sql = `DELETE FROM ${TABLE_NAME} WHERE ID = :id`;
  
  try {
    const { rowsAffected } = await executeNOCQuery(sql, { id }, { autoCommit: true });
    console.log(`✅ NOC Escalation entry ${id} deleted from DB`);
    return (rowsAffected ?? 0) > 0;
  } catch (error) {
    console.error('Failed to delete NOC Escalation entry from DB:', error);
    return false;
  }
}

// Bulk insert entries (for initial data load)
export async function bulkInsertToDB(entries: Omit<NOCEscalationEntry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;
  
  for (const entry of entries) {
    const result = await insertToDB(entry);
    if (result) success++;
    else failed++;
  }
  
  return { success, failed };
}

// Get summary statistics
export async function getSummary(filters?: { startDate?: string; endDate?: string }): Promise<NOCEscalationSummary | null> {
  const entries = await fetchAllFromDB(filters);
  
  if (entries.length === 0) {
    return null;
  }
  
  const byAccount: Record<string, number> = {};
  const byResponsibility: Record<string, number> = {};
  const byCaughtBy: Record<string, number> = {};
  const byReportedBy: Record<string, number> = {};
  let minDate = entries[0].date;
  let maxDate = entries[0].date;
  
  for (const entry of entries) {
    // Count by account
    byAccount[entry.account] = (byAccount[entry.account] || 0) + 1;
    
    // Count by responsibility
    byResponsibility[entry.responsibility] = (byResponsibility[entry.responsibility] || 0) + 1;
    
    // Count by caught by
    byCaughtBy[entry.caughtBy] = (byCaughtBy[entry.caughtBy] || 0) + 1;
    
    // Count by reported by
    if (entry.reportedBy) {
      byReportedBy[entry.reportedBy] = (byReportedBy[entry.reportedBy] || 0) + 1;
    }
    
    // Track date range
    if (entry.date < minDate) minDate = entry.date;
    if (entry.date > maxDate) maxDate = entry.date;
  }
  
  return {
    totalEntries: entries.length,
    byAccount,
    byResponsibility,
    byCaughtBy,
    byReportedBy,
    dateRange: {
      start: minDate,
      end: maxDate,
    },
  };
}

// ============================================================
// Escalation KPI Calculation
// ============================================================

// Parse time string (e.g., "8:20 PM", "11:30 AM", "21:02 PM") to minutes from midnight
function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr || timeStr.trim() === '') return null;
  
  const cleaned = timeStr.trim().toUpperCase();
  
  // Try parsing 12-hour format (e.g., "8:20 PM", "11:30 AM")
  const match12 = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3]?.toUpperCase();
    
    // Handle AM/PM conversion
    if (period === 'PM' && hours !== 12) {
      hours += 12;
    } else if (period === 'AM' && hours === 12) {
      hours = 0;
    }
    
    // Handle 24-hour format times like "21:02 PM" (treat as 24-hour)
    if (hours > 23) {
      hours = hours % 24;
    }
    
    return hours * 60 + minutes;
  }
  
  // Try parsing 24-hour format (e.g., "21:02", "15:05")
  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      return hours * 60 + minutes;
    }
  }
  
  return null;
}

// Calculate escalation time in minutes (handles day boundary)
function calculateEscalationMinutes(alertTime: string, reportedTime: string): number | null {
  const alertMinutes = parseTimeToMinutes(alertTime);
  const reportedMinutes = parseTimeToMinutes(reportedTime);
  
  if (alertMinutes === null || reportedMinutes === null) return null;
  
  let diff = reportedMinutes - alertMinutes;
  
  // If negative, assume it crossed midnight (e.g., alert at 11:50 PM, reported at 12:05 AM)
  if (diff < 0) {
    diff += 24 * 60; // Add 24 hours in minutes
  }
  
  return diff;
}

// Account name mappings (DB value -> Display name)
// Note: LLA 5.0 / LLA5.0 are mapped to Jamaica as per business requirement
// ANU/DC (Antigua etc.) maps to DC so Amdocs-related issues under that account appear in On-time escalation dashboard
const ACCOUNT_NAME_MAP: Record<string, string> = {
  'LLA 5.0': 'Jamaica',
  'LLA5.0': 'Jamaica',
  'Barbados': 'Barbados',
  'BARBADOS': 'Barbados',
  'BAR': 'Barbados',
  'DC': 'DC',
  'ANU/DC': 'DC',
  'Jamaica': 'Jamaica',
  'JAM/CAY': 'Jamaica',
  'UTS/Jamaica': 'Jamaica',
};

// All business units that should always be shown
const ALL_BUSINESS_UNITS = ['Barbados', 'DC', 'Jamaica'];

// Get Escalation KPI data
export async function getEscalationKPI(filters?: { 
  startDate?: string; 
  endDate?: string;
  slaMinutes?: number;
}): Promise<EscalationKPIData | null> {
  const SLA_THRESHOLD_MINUTES = filters?.slaMinutes ?? 60; // Default 60 minutes SLA
  
  const entries = await fetchAllFromDB({
    startDate: filters?.startDate,
    endDate: filters?.endDate,
  });
  
  if (entries.length === 0) {
    return null;
  }
  
  let totalIncidents = 0;
  let onTimeEscalations = 0;
  let lateEscalations = 0;
  let totalEscalationMinutes = 0;
  let validEscalationCount = 0;
  
  const byMonth: Record<string, { total: number; onTime: number; late: number; totalMinutes: number; count: number }> = {};
  // Initialize all business units with 0 data
  const byAccount: Record<string, { total: number; onTime: number }> = {};
  for (const unit of ALL_BUSINESS_UNITS) {
    byAccount[unit] = { total: 0, onTime: 0 };
  }
  
  // Track by Responsibility and Identified By (Caught By)
  const byResponsibility: Record<string, { total: number; onTime: number }> = {};
  const byIdentifiedBy: Record<string, { total: number; onTime: number }> = {};
  
  // Track by Type (NAR = Non-Amdocs, others = Amdocs)
  let totalNonAmdocs = 0;
  let totalAmdocs = 0;
  
  // Track Type per account
  const accountTypeTracker: Record<string, { nonAmdocs: number; amdocs: number }> = {};
  for (const unit of ALL_BUSINESS_UNITS) {
    accountTypeTracker[unit] = { nonAmdocs: 0, amdocs: 0 };
  }
  
  let minDate = entries[0].date;
  let maxDate = entries[0].date;
  
  for (const entry of entries) {
    totalIncidents++;
    
    // Track date range
    if (entry.date < minDate) minDate = entry.date;
    if (entry.date > maxDate) maxDate = entry.date;
    
    // Get month key (YYYY-MM)
    const monthKey = entry.date.substring(0, 7);
    if (!byMonth[monthKey]) {
      byMonth[monthKey] = { total: 0, onTime: 0, late: 0, totalMinutes: 0, count: 0 };
    }
    byMonth[monthKey].total++;
    
    // Track by account - normalize the name to standard display name
    const rawAccount = entry.account || 'Unknown';
    const accountKey = ACCOUNT_NAME_MAP[rawAccount] || rawAccount;
    if (!byAccount[accountKey]) {
      byAccount[accountKey] = { total: 0, onTime: 0 }; // Handle unknown accounts
    }
    byAccount[accountKey].total++;
    
    // Track by Responsibility (normalize NAR/Nar to NAR)
    const rawResponsibility = entry.responsibility || 'Unknown';
    const responsibilityKey = rawResponsibility.toUpperCase() === 'NAR' ? 'NAR' : rawResponsibility;
    if (!byResponsibility[responsibilityKey]) {
      byResponsibility[responsibilityKey] = { total: 0, onTime: 0 };
    }
    byResponsibility[responsibilityKey].total++;
    
    // Track by Identified By (Caught By)
    const identifiedByKey = entry.caughtBy || 'Unknown';
    if (!byIdentifiedBy[identifiedByKey]) {
      byIdentifiedBy[identifiedByKey] = { total: 0, onTime: 0 };
    }
    byIdentifiedBy[identifiedByKey].total++;
    
    // Track by Type (NAR = Non-Amdocs, others = Amdocs)
    const isNonAmdocs = responsibilityKey.toUpperCase() === 'NAR';
    if (isNonAmdocs) {
      totalNonAmdocs++;
    } else {
      totalAmdocs++;
    }
    
    // Track Type per account
    if (!accountTypeTracker[accountKey]) {
      accountTypeTracker[accountKey] = { nonAmdocs: 0, amdocs: 0 };
    }
    if (isNonAmdocs) {
      accountTypeTracker[accountKey].nonAmdocs++;
    } else {
      accountTypeTracker[accountKey].amdocs++;
    }
    
    // Calculate escalation time
    const escalationMinutes = calculateEscalationMinutes(entry.alertTime, entry.reportedTime);
    
    if (escalationMinutes !== null) {
      totalEscalationMinutes += escalationMinutes;
      validEscalationCount++;
      byMonth[monthKey].totalMinutes += escalationMinutes;
      byMonth[monthKey].count++;
      
      if (escalationMinutes <= SLA_THRESHOLD_MINUTES) {
        onTimeEscalations++;
        byMonth[monthKey].onTime++;
        byAccount[accountKey].onTime++;
        byResponsibility[responsibilityKey].onTime++;
        byIdentifiedBy[identifiedByKey].onTime++;
      } else {
        lateEscalations++;
        byMonth[monthKey].late++;
      }
    } else {
      // If we can't parse times, count as on-time (benefit of doubt)
      onTimeEscalations++;
      byMonth[monthKey].onTime++;
      byAccount[accountKey].onTime++;
      byResponsibility[responsibilityKey].onTime++;
      byIdentifiedBy[identifiedByKey].onTime++;
    }
  }
  
  // Convert byMonth to sorted array
  const monthlyData: EscalationMonthlyData[] = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      total: data.total,
      onTime: data.onTime,
      late: data.late,
      percentage: data.total > 0 ? Math.round((data.onTime / data.total) * 100 * 100) / 100 : 100,
      avgMinutes: data.count > 0 ? Math.round((data.totalMinutes / data.count) * 10) / 10 : 0,
    }));
  
  // Convert byAccount to include percentage and type breakdown
  const accountData: Record<string, { total: number; onTime: number; percentage: number; nonAmdocs: number; amdocs: number }> = {};
  for (const [account, data] of Object.entries(byAccount)) {
    const typeData = accountTypeTracker[account] || { nonAmdocs: 0, amdocs: 0 };
    accountData[account] = {
      total: data.total,
      onTime: data.onTime,
      // If no data, show 0% (not applicable), otherwise calculate percentage
      percentage: data.total > 0 ? Math.round((data.onTime / data.total) * 100 * 100) / 100 : 0,
      nonAmdocs: typeData.nonAmdocs,
      amdocs: typeData.amdocs,
    };
  }
  
  // Convert byResponsibility to include percentage
  const responsibilityData: Record<string, { total: number; onTime: number; percentage: number }> = {};
  for (const [responsibility, data] of Object.entries(byResponsibility)) {
    responsibilityData[responsibility] = {
      total: data.total,
      onTime: data.onTime,
      percentage: data.total > 0 ? Math.round((data.onTime / data.total) * 100 * 100) / 100 : 0,
    };
  }
  
  // Convert byIdentifiedBy to include percentage
  const identifiedByData: Record<string, { total: number; onTime: number; percentage: number }> = {};
  for (const [identifiedBy, data] of Object.entries(byIdentifiedBy)) {
    identifiedByData[identifiedBy] = {
      total: data.total,
      onTime: data.onTime,
      percentage: data.total > 0 ? Math.round((data.onTime / data.total) * 100 * 100) / 100 : 0,
    };
  }
  
  return {
    totalIncidents,
    onTimeEscalations,
    lateEscalations,
    onTimePercentage: totalIncidents > 0 
      ? Math.round((onTimeEscalations / totalIncidents) * 100 * 100) / 100 
      : 100,
    avgEscalationTimeMinutes: validEscalationCount > 0 
      ? Math.round((totalEscalationMinutes / validEscalationCount) * 10) / 10 
      : 0,
    slaThresholdMinutes: SLA_THRESHOLD_MINUTES,
    byMonth: monthlyData,
    byAccount: accountData,
    byResponsibility: responsibilityData,
    byIdentifiedBy: identifiedByData,
    byType: { nonAmdocs: totalNonAmdocs, amdocs: totalAmdocs },
    periodStart: minDate,
    periodEnd: maxDate,
  };
}

