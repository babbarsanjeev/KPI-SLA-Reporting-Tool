/**
 * SYSTEM AVAILABILITY - DATABASE QUERIES
 * Purpose: Query functions for System Availability data from Oracle
 * Database: DC-PROD-CUST
 * Schema: CBS_OWNER
 * Table: SYSTEM_AVAILABILITY_WEEKLY
 * Updated: February 18, 2026 - Database migration complete
 * Creator: Digital COE Gen AI Team - Amdocs
 */

import { executeQueryWithTimeout } from './oracle-client';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface SystemAvailabilityRecord {
  id: number;
  siteCode: string;
  siteName: string;
  siteVersion: string;
  componentId: string;
  componentName: string;
  componentCategory: string;
  componentType: 'INFRASTRUCTURE' | 'APPLICATION';
  reportDate: Date;
  reportMonth: string;
  reportWeek?: string;
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  weekNumber?: number;
  availabilityPct: number;
  downtimeMinutes: number;
  totalMinutes: number;
  uptimeMinutes?: number;
  incidentCount: number;
  slaTarget: number;
  slaStatus: 'MET' | 'BREACHED' | 'WARNING' | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteSummary {
  siteCode: string;
  siteName: string;
  siteVersion: string;
  availabilityPct: number;
  incidentCount: number;
  componentCount: number;
  slaBreaches: number;
}

export interface ComponentAvailability {
  componentId: string;
  componentName: string;
  componentCategory: string;
  componentType: string;
  availabilityPct: number;
  incidentCount: number;
  slaStatus: string | null;
}

export interface MonthlyHistory {
  month: string;
  monthLabel: string;
  availability: number;
  incidents: number;
  slaBreaches: number;
}

export interface ComponentMonthlyHistory {
  componentId: string;
  componentName: string;
  monthlyData: Array<{
    month: string;
    availability: number;
  }>;
}

// ============================================================================
// QUERY FUNCTIONS
// ============================================================================

/**
 * Get summary data for all sites for a specific month
 * @param month - Month in YYYY-MM format (e.g., '2026-02')
 * @param periodType - Not used (kept for compatibility)
 */
export async function getSiteSummary(
  month: string,
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
): Promise<SiteSummary[]> {
  const sql = `
    SELECT 
      SITE_CODE,
      SITE_NAME,
      SITE_VERSION,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY_PCT,
      SUM(INCIDENT_COUNT) AS INCIDENT_COUNT,
      COUNT(DISTINCT COMPONENT_ID) AS COMPONENT_COUNT,
      SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE REPORT_MONTH = :month
    GROUP BY SITE_CODE, SITE_NAME, SITE_VERSION
    ORDER BY SITE_CODE
  `;

  const result = await executeQueryWithTimeout('DC-PROD-CUST', sql, {
    month
  });

  return result.rows.map((row: any) => ({
    siteCode: row.SITE_CODE,
    siteName: row.SITE_NAME,
    siteVersion: row.SITE_VERSION,
    availabilityPct: row.AVAILABILITY_PCT,
    incidentCount: row.INCIDENT_COUNT,
    componentCount: row.COMPONENT_COUNT,
    slaBreaches: row.SLA_BREACHES
  }));
}

/**
 * Get component availability for a specific site and month
 * @param siteCode - Site code (DC, JAM, BAR, ANU)
 * @param month - Month in YYYY-MM format
 * @param componentType - 'INFRASTRUCTURE' or 'APPLICATION'
 * @param periodType - Not used (kept for compatibility)
 */
export async function getComponentAvailability(
  siteCode: string,
  month: string,
  componentType: 'INFRASTRUCTURE' | 'APPLICATION',
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
): Promise<ComponentAvailability[]> {
  const sql = `
    SELECT 
      COMPONENT_ID,
      COMPONENT_NAME,
      COMPONENT_CATEGORY,
      COMPONENT_TYPE,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY_PCT,
      SUM(INCIDENT_COUNT) AS INCIDENT_COUNT,
      MAX(SLA_STATUS) KEEP (DENSE_RANK FIRST ORDER BY WEEK_START_DATE DESC) AS SLA_STATUS
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = :siteCode
      AND REPORT_MONTH = :month
      AND COMPONENT_TYPE = :componentType
    GROUP BY COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE
    ORDER BY COMPONENT_NAME
  `;

  const result = await executeQueryWithTimeout(
    'DC-PROD-CUST',
    sql, 
    {
      siteCode,
      month,
      componentType
    }
  );

  return result.rows.map((row: any) => ({
    componentId: row.COMPONENT_ID,
    componentName: row.COMPONENT_NAME,
    componentCategory: row.COMPONENT_CATEGORY,
    componentType: row.COMPONENT_TYPE,
    availabilityPct: row.AVAILABILITY_PCT,
    incidentCount: row.INCIDENT_COUNT,
    slaStatus: row.SLA_STATUS
  }));
}

/**
 * Get monthly history for a specific site (aggregates weekly data)
 * @param siteCode - Site code (DC, JAM, BAR, ANU)
 * @param startMonth - Start month in YYYY-MM format
 * @param endMonth - End month in YYYY-MM format
 * @param periodType - Not used (kept for compatibility)
 */
export async function getSiteMonthlyHistory(
  siteCode: string,
  startMonth: string,
  endMonth: string,
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
): Promise<MonthlyHistory[]> {
  const sql = `
    SELECT 
      REPORT_MONTH AS MONTH,
      TO_CHAR(TO_DATE(REPORT_MONTH, 'YYYY-MM'), 'Mon YYYY') AS MONTH_LABEL,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY,
      SUM(INCIDENT_COUNT) AS INCIDENTS,
      SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = :siteCode
      AND REPORT_MONTH BETWEEN :startMonth AND :endMonth
    GROUP BY REPORT_MONTH
    ORDER BY REPORT_MONTH
  `;

  const result = await executeQueryWithTimeout(
    'DC-PROD-CUST',
    sql, 
    {
      siteCode,
      startMonth,
      endMonth
    }
  );

  return result.rows.map((row: any) => ({
    month: row.MONTH,
    monthLabel: row.MONTH_LABEL,
    availability: row.AVAILABILITY,
    incidents: row.INCIDENTS,
    slaBreaches: row.SLA_BREACHES
  }));
}

/**
 * Get monthly history for specific components (aggregates weekly data)
 * @param siteCode - Site code (DC, JAM, BAR, ANU)
 * @param componentIds - Array of component IDs
 * @param startMonth - Start month in YYYY-MM format
 * @param endMonth - End month in YYYY-MM format
 * @param periodType - Not used (kept for compatibility)
 */
export async function getComponentMonthlyHistory(
  siteCode: string,
  componentIds: string[],
  startMonth: string,
  endMonth: string,
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
): Promise<ComponentMonthlyHistory[]> {
  // Create bind parameter placeholders for IN clause
  const placeholders = componentIds.map((_, index) => `:comp${index}`).join(', ');
  
  // Build bind parameters object
  const bindParams: any = {
    siteCode,
    startMonth,
    endMonth
  };
  
  componentIds.forEach((id, index) => {
    bindParams[`comp${index}`] = id;
  });

  const sql = `
    SELECT 
      COMPONENT_ID,
      COMPONENT_NAME,
      REPORT_MONTH AS MONTH,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = :siteCode
      AND COMPONENT_ID IN (${placeholders})
      AND REPORT_MONTH BETWEEN :startMonth AND :endMonth
    GROUP BY COMPONENT_ID, COMPONENT_NAME, REPORT_MONTH
    ORDER BY COMPONENT_ID, REPORT_MONTH
  `;

  const result = await executeQueryWithTimeout('DC-PROD-CUST', sql, bindParams);

  // Group results by component
  const grouped = new Map<string, ComponentMonthlyHistory>();
  
  result.rows.forEach((row: any) => {
    const componentId = row.COMPONENT_ID;
    
    if (!grouped.has(componentId)) {
      grouped.set(componentId, {
        componentId: row.COMPONENT_ID,
        componentName: row.COMPONENT_NAME,
        monthlyData: []
      });
    }
    
    grouped.get(componentId)!.monthlyData.push({
      month: row.MONTH,
      availability: row.AVAILABILITY
    });
  });

  return Array.from(grouped.values());
}

/**
 * Get availability data for a specific date range
 * @param siteCode - Site code (DC, JAM, BAR, ANU)
 * @param startDate - Start date (ISO string or Date)
 * @param endDate - End date (ISO string or Date)
 * @param componentType - 'INFRASTRUCTURE', 'APPLICATION', or null for both
 */
export async function getAvailabilityByDateRange(
  siteCode: string,
  startDate: string | Date,
  endDate: string | Date,
  componentType?: 'INFRASTRUCTURE' | 'APPLICATION'
): Promise<SystemAvailabilityRecord[]> {
  const componentTypeFilter = componentType 
    ? `AND COMPONENT_TYPE = :componentType` 
    : '';

  const sql = `
    SELECT 
      ID,
      SITE_CODE,
      SITE_NAME,
      SITE_VERSION,
      COMPONENT_ID,
      COMPONENT_NAME,
      COMPONENT_CATEGORY,
      COMPONENT_TYPE,
      WEEK_START_DATE AS REPORT_DATE,
      REPORT_MONTH,
      WEEK_LABEL AS REPORT_WEEK,
      'WEEKLY' AS PERIOD_TYPE,
      WEEK_NUMBER,
      AVAILABILITY_PCT,
      DOWNTIME_MINUTES,
      TOTAL_MINUTES,
      (TOTAL_MINUTES - DOWNTIME_MINUTES) AS UPTIME_MINUTES,
      INCIDENT_COUNT,
      SLA_TARGET,
      SLA_STATUS,
      CREATED_AT,
      UPDATED_AT
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = :siteCode
      AND WEEK_START_DATE BETWEEN TO_DATE(:startDate, 'YYYY-MM-DD') 
                              AND TO_DATE(:endDate, 'YYYY-MM-DD')
      ${componentTypeFilter}
    ORDER BY WEEK_START_DATE DESC, COMPONENT_NAME
  `;

  const bindParams: any = {
    siteCode,
    startDate: typeof startDate === 'string' ? startDate : startDate.toISOString().split('T')[0],
    endDate: typeof endDate === 'string' ? endDate : endDate.toISOString().split('T')[0]
  };

  if (componentType) {
    bindParams.componentType = componentType;
  }

  const result = await executeQueryWithTimeout('DC-PROD-CUST', sql, bindParams);

  return result.rows.map((row: any) => ({
    id: row.ID,
    siteCode: row.SITE_CODE,
    siteName: row.SITE_NAME,
    siteVersion: row.SITE_VERSION,
    componentId: row.COMPONENT_ID,
    componentName: row.COMPONENT_NAME,
    componentCategory: row.COMPONENT_CATEGORY,
    componentType: row.COMPONENT_TYPE,
    reportDate: row.REPORT_DATE,
    reportMonth: row.REPORT_MONTH,
    reportWeek: row.REPORT_WEEK,
    periodType: row.PERIOD_TYPE as any,
    weekNumber: row.WEEK_NUMBER,
    availabilityPct: row.AVAILABILITY_PCT,
    downtimeMinutes: row.DOWNTIME_MINUTES,
    totalMinutes: row.TOTAL_MINUTES,
    uptimeMinutes: row.UPTIME_MINUTES,
    incidentCount: row.INCIDENT_COUNT,
    slaTarget: row.SLA_TARGET,
    slaStatus: row.SLA_STATUS,
    createdAt: row.CREATED_AT,
    updatedAt: row.UPDATED_AT
  }));
}

/**
 * Get SLA breach summary for a date range
 * @param startMonth - Start month in YYYY-MM format
 * @param endMonth - End month in YYYY-MM format
 */
export async function getSLABreachSummary(
  startMonth: string,
  endMonth: string
): Promise<Array<{
  siteCode: string;
  siteName: string;
  componentName: string;
  reportMonth: string;
  availabilityPct: number;
  slaTarget: number;
  slaStatus: string;
  incidentCount: number;
}>> {
  const sql = `
    SELECT 
      SITE_CODE,
      SITE_NAME,
      COMPONENT_NAME,
      REPORT_MONTH,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY_PCT,
      MAX(SLA_TARGET) AS SLA_TARGET,
      MAX(SLA_STATUS) AS SLA_STATUS,
      SUM(INCIDENT_COUNT) AS INCIDENT_COUNT
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE REPORT_MONTH BETWEEN :startMonth AND :endMonth
      AND SLA_STATUS IN ('BREACHED', 'WARNING')
    GROUP BY SITE_CODE, SITE_NAME, COMPONENT_NAME, REPORT_MONTH
    ORDER BY REPORT_MONTH DESC, SITE_CODE, COMPONENT_NAME
  `;

  const result = await executeQueryWithTimeout(
    'DC-PROD-CUST',
    sql, 
    {
      startMonth,
      endMonth
    }
  );

  return result.rows.map((row: any) => ({
    siteCode: row.SITE_CODE,
    siteName: row.SITE_NAME,
    componentName: row.COMPONENT_NAME,
    reportMonth: row.REPORT_MONTH,
    availabilityPct: row.AVAILABILITY_PCT,
    slaTarget: row.SLA_TARGET,
    slaStatus: row.SLA_STATUS,
    incidentCount: row.INCIDENT_COUNT
  }));
}

/**
 * Get overall availability statistics
 * @param month - Month in YYYY-MM format
 * @param periodType - Not used (kept for compatibility)
 */
export async function getOverallStatistics(
  month: string,
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
): Promise<{
  totalComponents: number;
  avgAvailability: number;
  totalIncidents: number;
  slaBreaches: number;
  slaCompliance: number;
}> {
  const sql = `
    SELECT 
      COUNT(DISTINCT COMPONENT_ID) AS TOTAL_COMPONENTS,
      ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
      SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
      SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES,
      ROUND(
        100 * (1 - SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) / 
        NULLIF(COUNT(DISTINCT COMPONENT_ID), 0)), 
        2
      ) AS SLA_COMPLIANCE
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE REPORT_MONTH = :month
  `;

  const result = await executeQueryWithTimeout(
    'DC-PROD-CUST',
    sql, 
    { month }
  );

  const row = result.rows[0] as {
    TOTAL_COMPONENTS: number;
    AVG_AVAILABILITY: number;
    TOTAL_INCIDENTS: number;
    SLA_BREACHES: number;
    SLA_COMPLIANCE: number;
  };

  return {
    totalComponents: row.TOTAL_COMPONENTS,
    avgAvailability: row.AVG_AVAILABILITY,
    totalIncidents: row.TOTAL_INCIDENTS,
    slaBreaches: row.SLA_BREACHES,
    slaCompliance: row.SLA_COMPLIANCE,
  };
}

/**
 * Get list of all sites
 */
export async function getAllSites(): Promise<Array<{
  siteCode: string;
  siteName: string;
  siteVersion: string;
}>> {
  const sql = `
    SELECT DISTINCT
      SITE_CODE,
      SITE_NAME,
      SITE_VERSION
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    ORDER BY SITE_CODE
  `;

  const result = await executeQueryWithTimeout('DC-PROD-CUST', sql, {});

  return result.rows.map((row: any) => ({
    siteCode: row.SITE_CODE,
    siteName: row.SITE_NAME,
    siteVersion: row.SITE_VERSION
  }));
}

/**
 * Get available date range in the database
 */
export async function getAvailableDateRange(): Promise<{
  minDate: Date;
  maxDate: Date;
  minMonth: string;
  maxMonth: string;
}> {
  const sql = `
    SELECT 
      MIN(WEEK_START_DATE) AS MIN_DATE,
      MAX(WEEK_END_DATE) AS MAX_DATE,
      MIN(REPORT_MONTH) AS MIN_MONTH,
      MAX(REPORT_MONTH) AS MAX_MONTH
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
  `;

  const result = await executeQueryWithTimeout('DC-PROD-CUST', sql, {});
  const row = result.rows[0] as {
    MIN_DATE: string | Date;
    MAX_DATE: string | Date;
    MIN_MONTH: string;
    MAX_MONTH: string;
  };

  return {
    minDate: new Date(row.MIN_DATE),
    maxDate: new Date(row.MAX_DATE),
    minMonth: row.MIN_MONTH,
    maxMonth: row.MAX_MONTH,
  };
}

/**
 * Update component downtime (triggers auto-calculation of availability)
 * 
 * When downtime is updated, the database trigger automatically:
 * - Calculates AVAILABILITY_PCT from downtime
 * - Calculates UPTIME_MINUTES
 * - Updates SLA_STATUS (MET/WARNING/BREACHED)
 * - Updates timestamps and user tracking
 */
export async function updateComponentDowntime(params: {
  siteCode: string;
  componentId: string;
  weekStartDate: string;
  downtimeMinutes: number;
  incidentCount?: number;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  let connection: any = null;
  
  try {
    const oracledb = await import('oracledb');
    const { getPool } = await import('./oracle-client');
    
    const pool = await getPool('DC-PROD-CUST');
    connection = await pool.getConnection();
    
    // Update downtime (trigger will auto-calculate availability)
    const updateResult = await connection.execute(
      `UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
       SET DOWNTIME_MINUTES = :downtimeMinutes,
           INCIDENT_COUNT = :incidentCount
       WHERE SITE_CODE = :siteCode
         AND COMPONENT_ID = :componentId
         AND WEEK_START_DATE = TO_DATE(:weekStartDate, 'YYYY-MM-DD')`,
      {
        downtimeMinutes: params.downtimeMinutes,
        incidentCount: params.incidentCount || 0,
        siteCode: params.siteCode.toUpperCase(),
        componentId: params.componentId,
        weekStartDate: params.weekStartDate,
      },
      { autoCommit: true }
    );
    
    if (updateResult.rowsAffected === 0) {
      return {
        success: false,
        error: 'No matching record found to update',
      };
    }
    
    // Fetch updated record with auto-calculated values
    const selectResult = await executeQueryWithTimeout(
      'DC-PROD-CUST',
      `SELECT 
         COMPONENT_NAME,
         COMPONENT_TYPE,
         DOWNTIME_MINUTES,
         AVAILABILITY_PCT,
         UPTIME_MINUTES,
         SLA_STATUS,
         TO_CHAR(UPDATED_AT, 'YYYY-MM-DD HH24:MI:SS') AS UPDATED_AT
       FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
       WHERE SITE_CODE = :siteCode
         AND COMPONENT_ID = :componentId
         AND WEEK_START_DATE = TO_DATE(:weekStartDate, 'YYYY-MM-DD')`,
      {
        siteCode: params.siteCode.toUpperCase(),
        componentId: params.componentId,
        weekStartDate: params.weekStartDate,
      }
    );
    
    const updatedRecord = selectResult.rows[0];
    
    return {
      success: true,
      data: {
        rowsUpdated: updateResult.rowsAffected,
        component: {
          name: updatedRecord.COMPONENT_NAME,
          type: updatedRecord.COMPONENT_TYPE,
          downtimeMinutes: updatedRecord.DOWNTIME_MINUTES,
          availabilityPct: updatedRecord.AVAILABILITY_PCT,
          uptimeMinutes: updatedRecord.UPTIME_MINUTES,
          slaStatus: updatedRecord.SLA_STATUS,
          updatedAt: updatedRecord.UPDATED_AT,
        },
      },
    };
  } catch (error) {
    console.error('Error updating downtime:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing connection:', err);
      }
    }
  }
}

/**
 * Get last 4 weeks of availability data for a specific site
 * Returns weekly breakdown for all components (infrastructure + applications)
 * Week data is ordered DESC (most recent first)
 * 
 * @param siteCode - Site code (DC, JAM, BAR)
 * @returns Structured weekly data grouped by component type
 */
export async function getSiteWeeklyData(siteCode: string): Promise<{
  siteName: string;
  siteVersion: string;
  infrastructure: Array<{
    componentId: string;
    componentName: string;
    componentCategory: string;
    weeklyData: Array<{
      weekStartDate: string;
      weekEndDate: string;
      weekLabel: string;
      availabilityPct: number;
      downtimeMinutes: number;
      uptimeMinutes: number;
      incidentCount: number;
      slaStatus: string | null;
    }>;
  }>;
  applications: Array<{
    componentId: string;
    componentName: string;
    weeklyData: Array<{
      weekStartDate: string;
      weekEndDate: string;
      weekLabel: string;
      availabilityPct: number;
      downtimeMinutes: number;
      uptimeMinutes: number;
      incidentCount: number;
      slaStatus: string | null;
    }>;
  }>;
}> {
  // Get last 4 weeks of data
  const sql = `
    SELECT 
      SITE_NAME,
      SITE_VERSION,
      COMPONENT_ID,
      COMPONENT_NAME,
      COMPONENT_CATEGORY,
      COMPONENT_TYPE,
      TO_CHAR(WEEK_START_DATE, 'YYYY-MM-DD') AS WEEK_START_DATE,
      TO_CHAR(WEEK_END_DATE, 'YYYY-MM-DD') AS WEEK_END_DATE,
      WEEK_LABEL,
      AVAILABILITY_PCT,
      DOWNTIME_MINUTES,
      UPTIME_MINUTES,
      INCIDENT_COUNT,
      SLA_STATUS
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
    WHERE SITE_CODE = :siteCode
      AND WEEK_START_DATE >= (
        SELECT MAX(WEEK_START_DATE) - INTERVAL '27' DAY
        FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
        WHERE SITE_CODE = :siteCode
      )
    ORDER BY COMPONENT_TYPE, COMPONENT_NAME, WEEK_START_DATE DESC
  `;

  const result = await executeQueryWithTimeout(
    'DC-PROD-CUST',
    sql, 
    { siteCode: siteCode.toUpperCase() }
  );

  if (result.rows.length === 0) {
    throw new Error(`No weekly data found for site ${siteCode}`);
  }

  // Get site info from first row
  const firstRow = result.rows[0] as { SITE_NAME: string; SITE_VERSION: string };
  const siteName = firstRow.SITE_NAME;
  const siteVersion = firstRow.SITE_VERSION;

  // Group by component type and component
  const infraMap = new Map<string, any>();
  const appMap = new Map<string, any>();

  result.rows.forEach((row: any) => {
    const componentId = row.COMPONENT_ID;
    const weekData = {
      weekStartDate: row.WEEK_START_DATE,
      weekEndDate: row.WEEK_END_DATE,
      weekLabel: row.WEEK_LABEL,
      availabilityPct: row.AVAILABILITY_PCT,
      downtimeMinutes: row.DOWNTIME_MINUTES,
      uptimeMinutes: row.UPTIME_MINUTES,
      incidentCount: row.INCIDENT_COUNT,
      slaStatus: row.SLA_STATUS,
    };

    if (row.COMPONENT_TYPE === 'INFRASTRUCTURE') {
      if (!infraMap.has(componentId)) {
        infraMap.set(componentId, {
          componentId: row.COMPONENT_ID,
          componentName: row.COMPONENT_NAME,
          componentCategory: row.COMPONENT_CATEGORY,
          weeklyData: []
        });
      }
      infraMap.get(componentId).weeklyData.push(weekData);
    } else if (row.COMPONENT_TYPE === 'APPLICATION') {
      if (!appMap.has(componentId)) {
        appMap.set(componentId, {
          componentId: row.COMPONENT_ID,
          componentName: row.COMPONENT_NAME,
          weeklyData: []
        });
      }
      appMap.get(componentId).weeklyData.push(weekData);
    }
  });

  return {
    siteName,
    siteVersion,
    infrastructure: Array.from(infraMap.values()),
    applications: Array.from(appMap.values())
  };
}
