/**
 * SYSTEM AVAILABILITY - DATA MIGRATION SCRIPT
 * Purpose: Migrate historical data from JSON to Oracle Database
 * Database: DC-PROD-CUST
 * Schema: CBS_OWNER
 * Date: February 18, 2026
 * Creator: Digital COE Gen AI Team - Amdocs
 */

import oracledb from 'oracledb';
import * as fs from 'fs';
import * as path from 'path';

// Oracle configuration — credentials from vault/environment only
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
      `Run vault\\vault-init.ps1 to configure credentials, then launch via start-kpi.cmd.`
    );
  }
  return value;
}

const dbConfig = {
  user: requireEnv('DC_PROD_CUST_USER'),
  password: requireEnv('DC_PROD_CUST_PASSWORD'),
  connectString: `${requireEnv('DC_PROD_CUST_HOST')}:${process.env.DC_PROD_CUST_PORT || '1521'}/${requireEnv('DC_PROD_CUST_SERVICE')}`
};

interface SystemAvailabilityEntry {
  date: string;
  week: string;
  infrastructure: {
    dc: { [key: string]: number };
    jam: { [key: string]: number };
    bar: { [key: string]: number };
    anu: { [key: string]: number };
  };
  applications: {
    dc: { [key: string]: number };
    jam: { [key: string]: number };
    bar: { [key: string]: number };
    anu: { [key: string]: number };
  };
}

interface MigrationStats {
  totalRecords: number;
  successfulInserts: number;
  failedInserts: number;
  skippedRecords: number;
  errors: string[];
}

// Component name mapping
const COMPONENT_MAPPING: { [key: string]: { name: string; category: string } } = {
  // Infrastructure
  'dc-sdp': { name: 'SDP', category: 'database' },
  'dc-cust': { name: 'CUST', category: 'database' },
  'dc-befeNode1': { name: 'BE/FE Node 1', category: 'feNode' },
  'dc-befeNode2': { name: 'BE/FE Node 2', category: 'feNode' },
  'dc-ure': { name: 'URE', category: 'ure' },
  'dc-ccs': { name: 'CCS/IVR', category: 'ccsIvr' },
  'dc-dcNode': { name: 'DC Node', category: 'beNode' },
  'dc-ews': { name: 'EWS', category: 'beNode' },
  
  // JAM
  'jam-sdp': { name: 'SDP', category: 'database' },
  'jam-cust': { name: 'CUST', category: 'database' },
  'jam-befeNode': { name: 'BE/FE Node', category: 'feNode' },
  
  // BAR
  'bar-sdp': { name: 'SDP', category: 'database' },
  'bar-cust': { name: 'CUST', category: 'database' },
  'bar-befeNode': { name: 'BE/FE Node', category: 'feNode' },
  
  // ANU
  'anu-sdp': { name: 'SDP', category: 'database' },
  'anu-cust': { name: 'CUST', category: 'database' },
  'anu-befeNode': { name: 'BE/FE Node', category: 'feNode' },
  
  // Applications
  'dc-app1': { name: 'Application 1', category: 'application' },
  'dc-app2': { name: 'Application 2', category: 'application' },
  'dc-app3': { name: 'Application 3', category: 'application' },
  'jam-app1': { name: 'Application 1', category: 'application' },
  'jam-app2': { name: 'Application 2', category: 'application' },
  'bar-app1': { name: 'Application 1', category: 'application' },
  'anu-app1': { name: 'Application 1', category: 'application' },
};

// Site versions (you can update these based on actual data)
const SITE_VERSIONS: { [key: string]: string } = {
  'DC': '3.7',
  'JAM': '5.0',
  'BAR': '5.0',
  'ANU': '5.0'
};

/**
 * Parse date from JSON format (YYYY-MM-DD)
 */
function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Get report month in YYYY-MM format
 */
function getReportMonth(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Get week number of month (1-4)
 */
function getWeekOfMonth(date: Date): number {
  const dayOfMonth = date.getDate();
  return Math.ceil(dayOfMonth / 7);
}

/**
 * Calculate SLA status
 */
function calculateSLAStatus(availabilityPct: number, target: number = 99.5): string {
  if (availabilityPct >= target) return 'MET';
  if (availabilityPct >= target - 0.5) return 'WARNING';
  return 'BREACHED';
}

/**
 * Main migration function
 */
async function migrateData(): Promise<void> {
  let connection: Awaited<ReturnType<typeof oracledb.getConnection>> | null = null;
  const stats: MigrationStats = {
    totalRecords: 0,
    successfulInserts: 0,
    failedInserts: 0,
    skippedRecords: 0,
    errors: []
  };

  try {
    console.log('='.repeat(80));
    console.log('SYSTEM AVAILABILITY - DATA MIGRATION');
    console.log('='.repeat(80));
    console.log('');

    // Read JSON file
    console.log('📖 Reading system-availability-history.json...');
    const jsonPath = path.join(__dirname, '../data/system-availability-history.json');
    const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    console.log(`✓ Found ${jsonData.length} historical entries`);
    console.log('');

    // Connect to Oracle
    console.log('🔌 Connecting to Oracle database...');
    connection = await oracledb.getConnection(dbConfig);
    console.log('✓ Connected successfully');
    console.log('');

    // Prepare insert statement
    const insertSQL = `
      INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
        SITE_CODE, SITE_NAME, SITE_VERSION,
        COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
        REPORT_DATE, REPORT_MONTH, REPORT_WEEK, PERIOD_TYPE, WEEK_NUMBER,
        AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, INCIDENT_COUNT,
        SLA_TARGET, SLA_STATUS, DATA_SOURCE
      ) VALUES (
        :siteCode, :siteName, :siteVersion,
        :componentId, :componentName, :componentCategory, :componentType,
        :reportDate, :reportMonth, :reportWeek, :periodType, :weekNumber,
        :availabilityPct, :downtimeMinutes, :totalMinutes, :incidentCount,
        :slaTarget, :slaStatus, :dataSource
      )
    `;

    console.log('🚀 Starting data migration...');
    console.log('');

    // Process each entry from JSON
    for (const entry of jsonData) {
      const reportDate = parseDate(entry.date);
      const reportMonth = getReportMonth(reportDate);
      const reportWeek = entry.week; // e.g., "W1-Jan"
      const weekNumber = getWeekOfMonth(reportDate);
      const totalMinutes = 7 * 24 * 60; // Weekly data = 10080 minutes

      // Process Infrastructure components
      for (const [siteCode, components] of Object.entries(entry.infrastructure)) {
        const siteName = siteCode.toUpperCase();
        const siteVersion = SITE_VERSIONS[siteName] || '3.7';

        for (const [componentId, availabilityPct] of Object.entries(components as { [key: string]: number })) {
          const fullComponentId = `${siteCode}-${componentId}`;
          const componentInfo = COMPONENT_MAPPING[fullComponentId] || { name: componentId, category: 'unknown' };
          
          const downtimeMinutes = totalMinutes * (1 - availabilityPct / 100);
          const slaStatus = calculateSLAStatus(availabilityPct);

          try {
            await connection.execute(insertSQL, {
              siteCode: siteName,
              siteName: siteName,
              siteVersion: siteVersion,
              componentId: fullComponentId,
              componentName: componentInfo.name,
              componentCategory: componentInfo.category,
              componentType: 'INFRASTRUCTURE',
              reportDate: reportDate,
              reportMonth: reportMonth,
              reportWeek: reportWeek,
              periodType: 'WEEKLY',
              weekNumber: weekNumber,
              availabilityPct: availabilityPct,
              downtimeMinutes: downtimeMinutes,
              totalMinutes: totalMinutes,
              incidentCount: 0,
              slaTarget: 99.5,
              slaStatus: slaStatus,
              dataSource: 'MIGRATED'
            }, { autoCommit: false });

            stats.successfulInserts++;
            stats.totalRecords++;
          } catch (err) {
            stats.failedInserts++;
            stats.totalRecords++;
            const error = err as Error;
            stats.errors.push(`Failed to insert ${fullComponentId} for ${entry.date}: ${error.message}`);
          }
        }
      }

      // Process Application components
      for (const [siteCode, components] of Object.entries(entry.applications)) {
        const siteName = siteCode.toUpperCase();
        const siteVersion = SITE_VERSIONS[siteName] || '3.7';

        for (const [componentId, availabilityPct] of Object.entries(components as { [key: string]: number })) {
          const fullComponentId = `${siteCode}-${componentId}`;
          const componentInfo = COMPONENT_MAPPING[fullComponentId] || { name: componentId, category: 'application' };
          
          const downtimeMinutes = totalMinutes * (1 - availabilityPct / 100);
          const slaStatus = calculateSLAStatus(availabilityPct);

          try {
            await connection.execute(insertSQL, {
              siteCode: siteName,
              siteName: siteName,
              siteVersion: siteVersion,
              componentId: fullComponentId,
              componentName: componentInfo.name,
              componentCategory: componentInfo.category,
              componentType: 'APPLICATION',
              reportDate: reportDate,
              reportMonth: reportMonth,
              reportWeek: reportWeek,
              periodType: 'WEEKLY',
              weekNumber: weekNumber,
              availabilityPct: availabilityPct,
              downtimeMinutes: downtimeMinutes,
              totalMinutes: totalMinutes,
              incidentCount: 0,
              slaTarget: 99.5,
              slaStatus: slaStatus,
              dataSource: 'MIGRATED'
            }, { autoCommit: false });

            stats.successfulInserts++;
            stats.totalRecords++;
          } catch (err) {
            stats.failedInserts++;
            stats.totalRecords++;
            const error = err as Error;
            stats.errors.push(`Failed to insert ${fullComponentId} for ${entry.date}: ${error.message}`);
          }
        }
      }

      // Progress update
      if (stats.totalRecords % 100 === 0) {
        console.log(`⏳ Progress: ${stats.totalRecords} records processed...`);
      }
    }

    // Commit all inserts
    console.log('');
    console.log('💾 Committing transaction...');
    await connection.commit();
    console.log('✓ Transaction committed successfully');
    console.log('');

    // Gather statistics
    console.log('📊 Gathering table statistics...');
    await connection.execute(
      `BEGIN DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_HIST', CASCADE => TRUE); END;`,
      {},
      {}
    );
    console.log('✓ Statistics gathered');
    console.log('');

    // Print summary
    console.log('='.repeat(80));
    console.log('MIGRATION SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total Records Processed: ${stats.totalRecords}`);
    console.log(`✓ Successful Inserts:    ${stats.successfulInserts}`);
    console.log(`✗ Failed Inserts:        ${stats.failedInserts}`);
    console.log(`⊘ Skipped Records:       ${stats.skippedRecords}`);
    console.log('');

    if (stats.errors.length > 0) {
      console.log('ERRORS:');
      stats.errors.slice(0, 10).forEach(err => console.log(`  - ${err}`));
      if (stats.errors.length > 10) {
        console.log(`  ... and ${stats.errors.length - 10} more errors`);
      }
      console.log('');
    }

    // Verify data
    console.log('🔍 Verifying migrated data...');
    const result = await connection.execute(
      `SELECT 
        COUNT(*) AS total_records,
        MIN(REPORT_DATE) AS earliest_date,
        MAX(REPORT_DATE) AS latest_date,
        COUNT(DISTINCT SITE_CODE) AS site_count,
        COUNT(DISTINCT COMPONENT_ID) AS component_count
      FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST`,
      {},
      {}
    );

    if (result.rows && result.rows.length > 0) {
      const row = result.rows[0] as Record<string, unknown>;
      console.log('✓ Verification Results:');
      console.log(`  Total Records:    ${row.TOTAL_RECORDS}`);
      console.log(`  Earliest Date:    ${row.EARLIEST_DATE}`);
      console.log(`  Latest Date:      ${row.LATEST_DATE}`);
      console.log(`  Sites:            ${row.SITE_COUNT}`);
      console.log(`  Components:       ${row.COMPONENT_COUNT}`);
    }
    console.log('');

    console.log('='.repeat(80));
    console.log('✅ MIGRATION COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(80));
    console.log('');
    console.log('Next Steps:');
    console.log('1. Review migration summary above');
    console.log('2. Update application code to query database');
    console.log('3. Test the application thoroughly');
    console.log('4. Keep JSON file as backup');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('='.repeat(80));
    console.error('❌ MIGRATION FAILED');
    console.error('='.repeat(80));
    console.error('Error:', error);
    console.error('');
    
    if (connection) {
      console.log('⏪ Rolling back transaction...');
      await connection.rollback();
      console.log('✓ Rollback complete');
    }
    
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
        console.log('🔌 Database connection closed');
      } catch (err) {
        console.error('Error closing connection:', err);
      }
    }
  }
}

// Run migration
if (require.main === module) {
  migrateData()
    .then(() => {
      console.log('');
      console.log('Script execution completed successfully.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('');
      console.error('Script execution failed:', error);
      process.exit(1);
    });
}

export { migrateData };
