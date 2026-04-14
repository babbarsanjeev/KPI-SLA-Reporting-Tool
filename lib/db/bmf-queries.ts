// BMF Payment Analytics Database Queries
// Sanjeev Babbar - Amdocs
//
// Provides BMF payment transaction analytics from DC-PROD-CUST database
// Query tracks payment submissions excluding BIP-related transactions

import { executeQueryWithTimeout } from './oracle-client';

export interface BMFTransaction {
  TRANS_SUBMITTER: string;
  TRANSACTION_COUNT: number;
  TRANS_DATE?: string;
  TOTAL_AMOUNT?: number;
  SUCCESS_COUNT?: number;
  FAILURE_COUNT?: number;
  SUCCESS_RATE?: number;
}

export interface BMFSummary {
  totalTransactions: number;
  uniqueSubmitters: number;
  topSubmitter: string;
  topSubmitterCount: number;
  totalAmount: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  avgTransactionsPerDay: number;
  dateRange: {
    start: string;
    end: string;
  };
}

export interface BMFAnalytics {
  success: boolean;
  summary: BMFSummary;
  bySubmitter: BMFTransaction[];
  dailyTrend: Array<{
    date: string;
    count: number;
    submitters: number;
    amount?: number;
    success?: number;
    failure?: number;
    successRate?: number;
  }>;
  rawData: any[];
  queryTime: number;
}

/**
 * Convert period string to date range
 * Supports: 1d, 3d, 5d, 7d, 14d, 30d, 1w, 2w, 1m, 2m
 */
export function periodToDays(period: string): number {
  const match = period.match(/^(\d+)([dwm])$/);
  if (!match) return 7; // default 7 days
  
  const [, num, unit] = match;
  const n = parseInt(num);
  
  switch (unit) {
    case 'd': return n;
    case 'w': return n * 7;
    case 'm': return n * 30;
    default: return 7;
  }
}

/**
 * Get all BMF transactions for a specific period with enhanced analytics
 * @param days Number of days to fetch (from today backwards)
 */
export async function getBMFAnalyticsByPeriod(days: number = 1): Promise<BMFAnalytics> {
  const queryStart = Date.now();
  
  // Calculate date range for 1 day or 3 days
  const today = new Date();
  const endDate = today.toISOString().split('T')[0]; // YYYY-MM-DD
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);
  const startDateStr = startDate.toISOString().split('T')[0];
  
  const sql = `
    SELECT TRANS_SUBMITTER, COUNT(*) as TRANSACTION_COUNT
    FROM CBS_OWNER.BMF
    WHERE TRANS_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
      AND ACTION_CODE = 'APP'
      AND TRANS_SUBMITTER NOT LIKE '%bip%'
      AND TRANS_SUBMITTER NOT LIKE '%BOL%'
    GROUP BY TRANS_SUBMITTER
    ORDER BY COUNT(*) DESC
  `;

  try {
    console.log(`📊 BMF Query: Fetching ${days} day(s) - ${startDateStr} to ${endDate}`);
    const execStart = Date.now();

    const { rows } = await executeQueryWithTimeout<{
      TRANS_SUBMITTER: string;
      TRANSACTION_COUNT: number;
    }>('DC-PROD-CUST', sql, { startDate: startDateStr, endDate }, 30000);
    
    const fetchTime = Date.now() - execStart;

    const rawData = rows || [];
    console.log(`✅ BMF Query: Retrieved ${rawData.length} records in ${fetchTime}ms (${rawData.length > 0 ? 'SUCCESS' : 'NO DATA'})`);

    // Transform submitter names: Bulk Tool (ex-ESB), Iactual/SAPI (ex-Recharge), CASH/CSM
    const transformedData = rawData.map(row => {
      let submitter = row.TRANS_SUBMITTER;
      
      if (submitter.toUpperCase().includes('ESBUTSEM') || submitter.toUpperCase().includes('ESURUTSEM')) {
        submitter = 'Bulk Tool';
      }
      else if (submitter.toUpperCase().includes('RECHARGE')) {
        submitter = 'Iactual/SAPI';
      }
      else {
        submitter = 'CASH/CSM';
      }
      
      return {
        ...row,
        TRANS_SUBMITTER: submitter,
      };
    });

    // Calculate summary statistics
    const summary = calculateSummary(transformedData, days);
    
    // Aggregate by submitter (overall) - will now group CASH/CSM together
    const bySubmitter = aggregateBySubmitter(transformedData);
    
    // Calculate daily trend
    const dailyTrend = calculateDailyTrend(rawData);

    return {
      success: true,
      summary,
      bySubmitter,
      dailyTrend,
      rawData,
      queryTime: Date.now() - queryStart,
    };
  } catch (error) {
    console.error('❌ BMF Query Error:', error);
    throw error;
  }
}

/**
 * Get BMF transactions for a specific date range with enhanced analytics
 * @param startDate Start date in YYYY-MM-DD format
 * @param endDate End date in YYYY-MM-DD format
 */
export async function getBMFAnalyticsByDateRange(
  startDate: string,
  endDate: string
): Promise<BMFAnalytics> {
  const queryStart = Date.now();
  
  const sql = `
    SELECT TRANS_SUBMITTER, COUNT(*) as TRANSACTION_COUNT
    FROM CBS_OWNER.BMF
    WHERE TRANS_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') AND TO_DATE(:endDate, 'YYYY-MM-DD')
      AND ACTION_CODE = 'APP'
      AND TRANS_SUBMITTER NOT LIKE '%bip%'
      AND TRANS_SUBMITTER NOT LIKE '%BOL%'
    GROUP BY TRANS_SUBMITTER
    ORDER BY COUNT(*) DESC
  `;

  try {
    console.log(`📊 BMF Query: Date range ${startDate} to ${endDate}...`);
    const queryStart = Date.now();

    const { rows } = await executeQueryWithTimeout<{
      TRANS_SUBMITTER: string;
      TRANSACTION_COUNT: number;
    }>('DC-PROD-CUST', sql, { startDate, endDate }, 30000);
    
    const fetchTime = Date.now() - queryStart;
    const rawData = rows || [];
    console.log(`✅ BMF Query: Retrieved ${rawData.length} records in ${fetchTime}ms (${rawData.length > 0 ? 'SUCCESS' : 'NO DATA'})`);

    // Transform submitter names: Bulk Tool (ex-ESB), Iactual/SAPI (ex-Recharge), CASH/CSM
    const transformedData = rawData.map(row => {
      let submitter = row.TRANS_SUBMITTER;
      
      if (submitter.toUpperCase().includes('ESBUTSEM') || submitter.toUpperCase().includes('ESURUTSEM')) {
        submitter = 'Bulk Tool';
      }
      else if (submitter.toUpperCase().includes('RECHARGE')) {
        submitter = 'Iactual/SAPI';
      }
      else {
        submitter = 'CASH/CSM';
      }
      
      return {
        ...row,
        TRANS_SUBMITTER: submitter,
      };
    });

    // Calculate days in range
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Calculate summary statistics
    const summary = calculateSummary(transformedData, days);
    
    // Aggregate by submitter (overall)
    const bySubmitter = aggregateBySubmitter(transformedData);
    
    // Daily trend not applicable for date range without date grouping
    const dailyTrend: BMFAnalytics['dailyTrend'] = [];

    return {
      success: true,
      summary,
      bySubmitter,
      dailyTrend,
      rawData: transformedData,
      queryTime: Date.now() - queryStart,
    };
  } catch (error) {
    console.error('❌ BMF Query Error:', error);
    throw error;
  }
}

/**
 * Calculate summary statistics from raw data (simplified)
 */
function calculateSummary(rawData: any[], days: number): BMFSummary {
  const totalTransactions = rawData.reduce((sum, row) => sum + row.TRANSACTION_COUNT, 0);
  const uniqueSubmitters = new Set(rawData.map(row => row.TRANS_SUBMITTER)).size;
  const totalAmount = 0; // Not fetched in simplified query
  const successCount = totalTransactions; // Assume all APP transactions are successful
  const failureCount = 0;
  const successRate = 100; // All APP code transactions
  const avgTransactionsPerDay = days > 0 ? totalTransactions / days : 0;
  
  // Find top submitter
  const submitterTotals = new Map<string, number>();
  rawData.forEach(row => {
    const current = submitterTotals.get(row.TRANS_SUBMITTER) || 0;
    submitterTotals.set(row.TRANS_SUBMITTER, current + row.TRANSACTION_COUNT);
  });
  
  let topSubmitter = 'N/A';
  let topSubmitterCount = 0;
  submitterTotals.forEach((count, submitter) => {
    if (count > topSubmitterCount) {
      topSubmitter = submitter;
      topSubmitterCount = count;
    }
  });
  
  // Get date range
  const dates = rawData.map(row => row.TRANS_DATE).sort();
  const dateRange = {
    start: dates[dates.length - 1] || new Date().toISOString().split('T')[0],
    end: dates[0] || new Date().toISOString().split('T')[0],
  };
  
  return {
    totalTransactions,
    uniqueSubmitters,
    topSubmitter,
    topSubmitterCount,
    totalAmount,
    successCount,
    failureCount,
    successRate,
    avgTransactionsPerDay,
    dateRange,
  };
}

/**
 * Aggregate transactions by submitter (simplified)
 */
function aggregateBySubmitter(rawData: any[]): BMFTransaction[] {
  const submitterMap = new Map<string, number>();
  
  rawData.forEach(row => {
    const current = submitterMap.get(row.TRANS_SUBMITTER) || 0;
    submitterMap.set(row.TRANS_SUBMITTER, current + row.TRANSACTION_COUNT);
  });
  
  const result: BMFTransaction[] = [];
  submitterMap.forEach((count, submitter) => {
    result.push({
      TRANS_SUBMITTER: submitter,
      TRANSACTION_COUNT: count,
      TOTAL_AMOUNT: 0,
      SUCCESS_COUNT: count,
      FAILURE_COUNT: 0,
      SUCCESS_RATE: 100,
    });
  });
  
  return result.sort((a, b) => b.TRANSACTION_COUNT - a.TRANSACTION_COUNT);
}

/**
 * Calculate daily trend (simplified)
 */
function calculateDailyTrend(rawData: any[]): Array<{
  date: string;
  count: number;
  submitters: number;
  amount?: number;
  success?: number;
  failure?: number;
  successRate?: number;
}> {
  const dailyMap = new Map<string, { 
    count: number; 
    submitters: Set<string>;
  }>();
  
  rawData.forEach(row => {
    const existing = dailyMap.get(row.TRANS_DATE) || { 
      count: 0, 
      submitters: new Set<string>(),
    };
    
    existing.count += row.TRANSACTION_COUNT;
    existing.submitters.add(row.TRANS_SUBMITTER);
    
    dailyMap.set(row.TRANS_DATE, existing);
  });
  
  const result: Array<{ 
    date: string; 
    count: number; 
    submitters: number;
    amount?: number;
    success?: number;
    failure?: number;
    successRate?: number;
  }> = [];
  
  dailyMap.forEach((value, date) => {
    result.push({
      date,
      count: value.count,
      submitters: value.submitters.size,
      amount: 0,
      success: value.count,
      failure: 0,
      successRate: 100,
    });
  });
  
  return result.sort((a, b) => a.date.localeCompare(b.date));
}
