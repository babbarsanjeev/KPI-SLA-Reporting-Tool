// Billing KPI Queries for DC PROD CUST
// Sanjeev Babbar - Amdocs
//
// Database: DC-PROD-CUST
// Host: 192.168.247.59
// Port: 1521
// Service: CUST1
// User: cbs_owner

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 60000; // 60 seconds max

// KPI ID mappings
export const DC_KPI_IDS = {
  PRE_BILL_AMD: 1119,
  PRE_BILL_LLA: 1141,
  AMD_BILLING_EXECUTION: 1142,
};

export const ANU_KPI_IDS = {
  PRE_BILL_AMD: 1180,
  PRE_BILL_LLA: 1181,
  AMD_BILLING_EXECUTION: 1182,
};

// Billing KPI data interface
export interface BillingKPIRecord {
  ACCOUNT_KPI_ID: number;
  RESULT_TYPE: string;
  VALUES_1: number;
  START_DATE: string;
  END_DATE: string;
  REPORT_RUN_DATE: string;
}

export interface BillingKPISummary {
  billCycle: string;
  kpiId: number;
  kpiName: string;
  value: number;
  startDate: string;
  endDate: string;
  reportRunDate: string;
}

/**
 * Get M20 DC Bill Cycle KPI data
 */
export async function getM20DCBillingKPI(limit: number = 50): Promise<BillingKPIRecord[]> {
  // Use subquery to ensure ORDER BY is applied before ROWNUM limit
  const sql = `
    SELECT * FROM (
      SELECT 
        ACCOUNT_KPI_ID,
        RESULT_TYPE,
        VALUES_1,
        START_DATE,
        END_DATE,
        REPORT_RUN_DATE
      FROM M20_DC_BILL_KPI
      ORDER BY START_DATE DESC, ACCOUNT_KPI_ID
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<BillingKPIRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get M01 ANU Bill Cycle KPI data
 */
export async function getM01ANUBillingKPI(limit: number = 50): Promise<BillingKPIRecord[]> {
  // Use subquery to ensure ORDER BY is applied before ROWNUM limit
  const sql = `
    SELECT * FROM (
      SELECT 
        ACCOUNT_KPI_ID,
        RESULT_TYPE,
        VALUES_1,
        START_DATE,
        END_DATE,
        REPORT_RUN_DATE
      FROM M01_ANU_BILL_KPI
      ORDER BY START_DATE DESC, ACCOUNT_KPI_ID
    ) WHERE ROWNUM <= :limit
  `;

  const { rows } = await executeQueryWithTimeout<BillingKPIRecord>(DB_ID, sql, { limit }, QUERY_TIMEOUT);
  return rows;
}

/**
 * Get latest billing KPI for a specific bill cycle
 */
export async function getLatestBillingKPI(tableName: 'M20_DC_BILL_KPI' | 'M01_ANU_BILL_KPI'): Promise<BillingKPIRecord[]> {
  const sql = `
    SELECT 
      ACCOUNT_KPI_ID,
      RESULT_TYPE,
      VALUES_1,
      START_DATE,
      END_DATE,
      REPORT_RUN_DATE
    FROM ${tableName}
    WHERE START_DATE = (SELECT MAX(START_DATE) FROM ${tableName})
    ORDER BY ACCOUNT_KPI_ID
  `;

  const { rows } = await executeQueryWithTimeout<BillingKPIRecord>(DB_ID, sql, {}, QUERY_TIMEOUT);
  return rows;
}

/**
 * Transform raw KPI data to summary format
 */
export function transformToSummary(
  records: BillingKPIRecord[],
  billCycle: 'M20-DC' | 'M01-ANU'
): BillingKPISummary[] {
  const kpiNames = billCycle === 'M20-DC' ? {
    [DC_KPI_IDS.PRE_BILL_AMD]: 'Pre Bill AMD',
    [DC_KPI_IDS.PRE_BILL_LLA]: 'Pre Bill LLA',
    [DC_KPI_IDS.AMD_BILLING_EXECUTION]: 'AMD Billing Execution',
  } : {
    [ANU_KPI_IDS.PRE_BILL_AMD]: 'Pre Bill AMD',
    [ANU_KPI_IDS.PRE_BILL_LLA]: 'Pre Bill LLA',
    [ANU_KPI_IDS.AMD_BILLING_EXECUTION]: 'AMD Billing Execution',
  };

  return records.map(record => ({
    billCycle,
    kpiId: record.ACCOUNT_KPI_ID,
    kpiName: kpiNames[record.ACCOUNT_KPI_ID] || `KPI ${record.ACCOUNT_KPI_ID}`,
    value: record.VALUES_1,
    startDate: record.START_DATE,
    endDate: record.END_DATE,
    reportRunDate: record.REPORT_RUN_DATE,
  }));
}

/**
 * Get all billing KPI data for both bill cycles
 */
export async function getAllBillingKPIs(): Promise<{
  dc: BillingKPISummary[];
  anu: BillingKPISummary[];
  latestDC: BillingKPISummary[];
  latestANU: BillingKPISummary[];
}> {
  const [dcData, anuData, latestDC, latestANU] = await Promise.all([
    getM20DCBillingKPI(),
    getM01ANUBillingKPI(),
    getLatestBillingKPI('M20_DC_BILL_KPI'),
    getLatestBillingKPI('M01_ANU_BILL_KPI'),
  ]);

  return {
    dc: transformToSummary(dcData, 'M20-DC'),
    anu: transformToSummary(anuData, 'M01-ANU'),
    latestDC: transformToSummary(latestDC, 'M20-DC'),
    latestANU: transformToSummary(latestANU, 'M01-ANU'),
  };
}

export { DB_ID };
