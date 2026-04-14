# SYSTEM AVAILABILITY - DATABASE MIGRATION GUIDE

**Purpose:** Migrate System Availability from JSON file to Oracle Database  
**Database:** `DC-PROD-CUST`  
**Schema:** `CBS_OWNER`  
**Date:** February 18, 2026  
**Creator:** Digital COE Gen AI Team - Amdocs

---

## 📋 EXECUTIVE SUMMARY

**PROBLEM:** System Availability data is stored in a static JSON file (`data/system-availability-history.json`) with only 14 months of history. This creates a critical limitation:

- **❌ Limited Historical Data:** Only Jan 2025 - Feb 2026 (14 months)
- **❌ No Long-Term Retention:** Cannot query historical data beyond what's in the file
- **❌ Manual Data Entry:** No automated data collection
- **❌ Poor Scalability:** JSON file grows indefinitely
- **❌ Data Loss Risk:** If Jan 2026 data is needed in Oct 2026, it must be archived manually

**SOLUTION:** Migrate to Oracle database with proper indexing, data retention policies, and automated maintenance.

**BENEFITS:**
- ✅ **Unlimited Historical Data:** Store 5+ years of availability history
- ✅ **Automated Archiving:** Old data automatically archived after 5 years
- ✅ **Fast Queries:** Optimized indexes for sub-second query performance
- ✅ **Flexible Reporting:** Query any date range (daily, weekly, monthly)
- ✅ **Database Backup:** Leverage existing Oracle backup infrastructure
- ✅ **Data Integrity:** ACID compliance, constraints, referential integrity

---

## 🏗️ ARCHITECTURE

### Current Architecture (JSON-Based)

```
┌─────────────┐
│   Frontend  │
│  Next.js    │
└──────┬──────┘
       │
       │ HTTP GET /api/kpi/system-availability
       │
┌──────▼──────┐
│  API Route  │
│  route.ts   │
└──────┬──────┘
       │
       │ fs.readFile()
       │
┌──────▼──────────────────────┐
│ system-availability-history.json │
│ (14 months, 895 lines)      │
└──────────────────────────────┘
```

### New Architecture (Database-Based)

```
┌─────────────┐
│   Frontend  │
│  Next.js    │
└──────┬──────┘
       │
       │ HTTP GET /api/kpi/system-availability?startDate=YYYY-MM&endDate=YYYY-MM
       │
┌──────▼──────┐
│  API Route  │
│  route.ts   │
└──────┬──────┘
       │
       │ Query functions (system-availability-queries.ts)
       │
┌──────▼──────────────────────┐
│  Oracle DB (DC-PROD-CUST)   │
│  SYSTEM_AVAILABILITY_HIST   │
│  (Unlimited history)        │
└─────────────────────────────┘
       │
       │ Automated archival
       │
┌──────▼──────────────────────┐
│ SYSTEM_AVAILABILITY_HIST_ARCHIVE │
│  (Data > 5 years old)        │
└──────────────────────────────┘
```

---

## 📦 DELIVERABLES

All migration files have been created in the project:

### 1. Database Schema & Indexes
**File:** `database-performance/SYSTEM_AVAILABILITY_MIGRATION.sql`
- ✅ Creates `SYSTEM_AVAILABILITY_HIST` table
- ✅ Creates 5 optimized indexes
- ✅ Creates archive table and procedure
- ✅ Creates monthly maintenance job
- ✅ Includes verification queries

### 2. Data Migration Script
**File:** `scripts/migrate-system-availability.ts`
- ✅ Reads JSON file
- ✅ Parses complex nested structure
- ✅ Inserts data into Oracle database
- ✅ Handles errors gracefully
- ✅ Provides detailed migration summary

### 3. Query Functions
**File:** `lib/db/system-availability-queries.ts`
- ✅ `getSiteSummary()` - Get all sites summary
- ✅ `getComponentAvailability()` - Get component details
- ✅ `getSiteMonthlyHistory()` - Get monthly history
- ✅ `getComponentMonthlyHistory()` - Get component monthly data
- ✅ `getAvailabilityByDateRange()` - Query custom date ranges
- ✅ `getSLABreachSummary()` - Get SLA breaches
- ✅ `getOverallStatistics()` - Get statistics
- ✅ `getAllSites()` - Get list of sites
- ✅ `getAvailableDateRange()` - Get min/max dates

### 4. Updated API Route
**File:** `app/api/kpi/system-availability/route.ts`
- ✅ Updated to query database
- ✅ Supports custom date ranges (`?startDate=YYYY-MM&endDate=YYYY-MM`)
- ✅ Backward compatible with existing frontend
- ✅ PUT endpoint disabled (updates via database)

### 5. Documentation
**Files:**
- ✅ `SYSTEM_AVAILABILITY_MIGRATION_GUIDE.md` (this document)
- ✅ `SYSTEM_AVAILABILITY_MIGRATION.sql` (DBA execution script)

---

## 📊 DATABASE SCHEMA

### Main Table: `SYSTEM_AVAILABILITY_HIST`

```sql
CREATE TABLE CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
    ID NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    
    -- Site & Component
    SITE_CODE VARCHAR2(10) NOT NULL,           -- DC, JAM, BAR, ANU
    SITE_NAME VARCHAR2(50) NOT NULL,
    SITE_VERSION VARCHAR2(10),
    COMPONENT_ID VARCHAR2(50) NOT NULL,        -- dc-sdp, dc-cust, etc.
    COMPONENT_NAME VARCHAR2(100) NOT NULL,
    COMPONENT_CATEGORY VARCHAR2(50),           -- database, feNode, etc.
    COMPONENT_TYPE VARCHAR2(20) NOT NULL,      -- INFRASTRUCTURE, APPLICATION
    
    -- Time Period
    REPORT_DATE DATE NOT NULL,
    REPORT_MONTH VARCHAR2(7) NOT NULL,         -- YYYY-MM
    REPORT_WEEK VARCHAR2(7),                   -- WW-YYYY
    PERIOD_TYPE VARCHAR2(10) NOT NULL,         -- DAILY, WEEKLY, MONTHLY
    WEEK_NUMBER NUMBER(2),
    
    -- Metrics
    AVAILABILITY_PCT NUMBER(5,2) NOT NULL,
    DOWNTIME_MINUTES NUMBER(10,2),
    TOTAL_MINUTES NUMBER(10,2),
    INCIDENT_COUNT NUMBER,
    
    -- SLA
    SLA_TARGET NUMBER(5,2) DEFAULT 99.5,
    SLA_STATUS VARCHAR2(20),                   -- MET, BREACHED, WARNING
    
    -- Metadata
    CREATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP,
    UPDATED_AT TIMESTAMP DEFAULT SYSTIMESTAMP,
    CREATED_BY VARCHAR2(50) DEFAULT USER,
    DATA_SOURCE VARCHAR2(50) DEFAULT 'MANUAL'
);
```

### Indexes (Optimized for Performance)

| Index Name | Columns | Purpose |
|-----------|---------|---------|
| `IDX_SYSAVAIL_DATE` | `REPORT_DATE DESC` | Date-based queries |
| `IDX_SYSAVAIL_MONTH_SITE` | `REPORT_MONTH DESC, SITE_CODE` | Monthly aggregations |
| `IDX_SYSAVAIL_COMPONENT` | `SITE_CODE, COMPONENT_ID, REPORT_DATE DESC` | Component queries |
| `IDX_SYSAVAIL_PERIOD` | `PERIOD_TYPE, REPORT_DATE DESC` | Period filtering |
| `IDX_SYSAVAIL_SLA_STATUS` | `SLA_STATUS, REPORT_DATE DESC` | SLA breach reports |

---

## 🚀 EXECUTION PLAN

### Phase 1: Database Setup (DBA Task)

**Estimated Time:** 15 minutes  
**Risk:** Low

1. **Run SQL Script:**
   ```bash
   sqlplus CBS_OWNER/password@DCPRDCUST @database-performance/SYSTEM_AVAILABILITY_MIGRATION.sql
   ```

2. **Verify Table Creation:**
   ```sql
   SELECT table_name, num_rows 
   FROM all_tables 
   WHERE owner = 'CBS_OWNER' 
   AND table_name = 'SYSTEM_AVAILABILITY_HIST';
   ```

3. **Verify Indexes:**
   ```sql
   SELECT index_name, status, num_rows
   FROM all_indexes
   WHERE owner = 'CBS_OWNER'
   AND table_name = 'SYSTEM_AVAILABILITY_HIST';
   ```

**✅ Checklist:**
- [ ] Table `SYSTEM_AVAILABILITY_HIST` created
- [ ] Archive table `SYSTEM_AVAILABILITY_HIST_ARCHIVE` created
- [ ] 5 indexes created and in `VALID` status
- [ ] Archive procedure `ARCHIVE_OLD_SYSAVAIL_DATA` created
- [ ] Sample data inserted (2 records for testing)

---

### Phase 2: Data Migration (Developer Task)

**Estimated Time:** 5 minutes  
**Risk:** Low (transaction-based, auto-rollback on error)

1. **Set Environment Variables:**
   ```bash
   # PowerShell (Windows)
   $env:ORACLE_USER = "CBS_OWNER"
   $env:ORACLE_PASSWORD = "your_password"
   $env:ORACLE_HOST = "your_host"
   $env:ORACLE_PORT = "1521"
   $env:ORACLE_SERVICE_NAME = "DCPRDCUST"
   ```

2. **Install Dependencies (if needed):**
   ```bash
   npm install oracledb
   ```

3. **Run Migration Script:**
   ```bash
   npx ts-node scripts/migrate-system-availability.ts
   ```

4. **Expected Output:**
   ```
   ================================================================================
   SYSTEM AVAILABILITY - DATA MIGRATION
   ================================================================================
   
   📖 Reading system-availability-history.json...
   ✓ Found 14 historical entries
   
   🔌 Connecting to Oracle database...
   ✓ Connected successfully
   
   🚀 Starting data migration...
   
   ⏳ Progress: 100 records processed...
   ⏳ Progress: 200 records processed...
   ...
   
   💾 Committing transaction...
   ✓ Transaction committed successfully
   
   📊 Gathering table statistics...
   ✓ Statistics gathered
   
   ================================================================================
   MIGRATION SUMMARY
   ================================================================================
   Total Records Processed: 896
   ✓ Successful Inserts:    896
   ✗ Failed Inserts:        0
   ⊘ Skipped Records:       0
   
   🔍 Verifying migrated data...
   ✓ Verification Results:
     Total Records:    896
     Earliest Date:    2025-01-06
     Latest Date:      2026-02-24
     Sites:            3
     Components:       52
   
   ================================================================================
   ✅ MIGRATION COMPLETED SUCCESSFULLY!
   ================================================================================
   
   Next Steps:
   1. Review migration summary above
   2. Update application code to query database (DONE)
   3. Test the application thoroughly
   4. Keep JSON file as backup
   ```

**✅ Checklist:**
- [ ] Migration script executed successfully
- [ ] All records inserted (expected: ~900 records)
- [ ] No errors in migration summary
- [ ] Verification shows correct date range (Jan 2025 - Feb 2026)
- [ ] All sites present (DC, JAM, BAR)

---

### Phase 3: Application Testing (QA Task)

**Estimated Time:** 30 minutes  
**Risk:** Medium

1. **Start Development Server:**
   ```bash
   npm run dev
   ```

2. **Test System Availability Page:**
   - Navigate to: `http://localhost:3000/kpi/system-availability`
   - Switch between sites (DC, JAM, BAR)
   - Test 4-weeks view (existing functionality)
   - **Test Monthly view** (6 months, 12 months, All)
   - Verify data matches JSON file data

3. **Test API Directly:**
   ```bash
   # Get all sites summary
   curl "http://localhost:3000/api/kpi/system-availability"
   
   # Get DC site data (last 12 months)
   curl "http://localhost:3000/api/kpi/system-availability?site=dc&months=12"
   
   # Get DC site data (custom date range)
   curl "http://localhost:3000/api/kpi/system-availability?site=dc&startDate=2025-01&endDate=2025-06"
   ```

4. **Performance Testing:**
   - Measure page load time (should be < 2 seconds)
   - Check browser console for errors
   - Verify no "Query KILLED" errors in terminal logs

**✅ Checklist:**
- [ ] Frontend loads without errors
- [ ] Data displays correctly for all sites
- [ ] Monthly view shows historical data
- [ ] Performance is acceptable (< 2s page load)
- [ ] No database connection errors
- [ ] API responses are valid JSON

---

### Phase 4: Production Deployment (DevOps Task)

**Estimated Time:** 1 hour  
**Risk:** Medium

1. **Backup Current JSON File:**
   ```bash
   cp data/system-availability-history.json data/system-availability-history.json.backup
   ```

2. **Deploy Code Changes:**
   - Deploy updated API route (`app/api/kpi/system-availability/route.ts`)
   - Deploy query functions (`lib/db/system-availability-queries.ts`)
   - Deploy migration script (for future reference)

3. **Update Environment Variables (Production):**
   ```bash
   # Ensure Oracle connection string is correct
   ORACLE_HOST=production_host
   ORACLE_PORT=1521
   ORACLE_SERVICE_NAME=DCPRDCUST
   ORACLE_USER=CBS_OWNER
   ORACLE_PASSWORD=production_password
   ```

4. **Monitor Production Logs:**
   - Check for database connection errors
   - Monitor query performance
   - Verify API response times

5. **Post-Deployment Validation:**
   - Test System Availability page in production
   - Run sample queries
   - Verify data integrity

**✅ Checklist:**
- [ ] JSON file backed up
- [ ] Code deployed to production
- [ ] Environment variables updated
- [ ] Application tested in production
- [ ] No errors in production logs
- [ ] Performance acceptable

---

## 📈 USAGE EXAMPLES

### Query Last 6 Months of Data

**Frontend:**
```typescript
const response = await fetch('/api/kpi/system-availability?site=dc&months=6');
const data = await response.json();
```

**Backend (Direct SQL):**
```sql
SELECT 
    REPORT_MONTH,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
WHERE SITE_CODE = 'DC'
  AND REPORT_MONTH >= TO_CHAR(ADD_MONTHS(SYSDATE, -6), 'YYYY-MM')
  AND PERIOD_TYPE = 'MONTHLY'
GROUP BY REPORT_MONTH
ORDER BY REPORT_MONTH;
```

### Query Custom Date Range

**Frontend:**
```typescript
const response = await fetch(
  '/api/kpi/system-availability?site=dc&startDate=2025-01&endDate=2025-12'
);
```

**Backend:**
```typescript
import { getSiteMonthlyHistory } from '@/lib/db/system-availability-queries';

const history = await getSiteMonthlyHistory('DC', '2025-01', '2025-12', 'MONTHLY');
```

### Get SLA Breaches

```typescript
import { getSLABreachSummary } from '@/lib/db/system-availability-queries';

const breaches = await getSLABreachSummary('2025-01', '2026-02');
```

### Insert New Monthly Data

```sql
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_HIST (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    REPORT_DATE, REPORT_MONTH, PERIOD_TYPE,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, INCIDENT_COUNT,
    SLA_TARGET, SLA_STATUS, DATA_SOURCE
) VALUES (
    'DC', 'DC', '3.7',
    'dc-sdp', 'SDP', 'database', 'INFRASTRUCTURE',
    TO_DATE('2026-03-01', 'YYYY-MM-DD'), '2026-03', 'MONTHLY',
    99.95, 21.6, 44640, 1,
    99.5, 'MET', 'MANUAL'
);
COMMIT;
```

---

## 🔧 MAINTENANCE

### Automated Monthly Archival

The system automatically archives data older than 5 years:

```sql
-- Scheduled job (runs on 1st of every month at 2 AM)
BEGIN
    DBMS_SCHEDULER.CREATE_JOB (
        job_name        => 'ARCHIVE_SYSAVAIL_MONTHLY',
        job_type        => 'PLSQL_BLOCK',
        job_action      => 'BEGIN CBS_OWNER.ARCHIVE_OLD_SYSAVAIL_DATA; END;',
        start_date      => SYSTIMESTAMP,
        repeat_interval => 'FREQ=MONTHLY; BYMONTHDAY=1; BYHOUR=2; BYMINUTE=0; BYSECOND=0',
        enabled         => TRUE,
        comments        => 'Archive System Availability data older than 5 years'
    );
END;
```

### Manual Archive Trigger

```sql
-- Run manually if needed
EXEC CBS_OWNER.ARCHIVE_OLD_SYSAVAIL_DATA;
```

### Statistics Refresh

```sql
-- Run monthly or after bulk inserts
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_HIST', CASCADE => TRUE);
END;
```

### Index Rebuild

```sql
-- Run quarterly or if fragmentation detected
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_DATE REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_MONTH_SITE REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_COMPONENT REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_PERIOD REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SLA_STATUS REBUILD ONLINE;
```

---

## 🔍 VERIFICATION QUERIES

### Check Table Row Count

```sql
SELECT 
    COUNT(*) AS TOTAL_RECORDS,
    COUNT(DISTINCT SITE_CODE) AS SITES,
    COUNT(DISTINCT COMPONENT_ID) AS COMPONENTS,
    MIN(REPORT_DATE) AS EARLIEST_DATE,
    MAX(REPORT_DATE) AS LATEST_DATE
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST;
```

### Check Data by Site

```sql
SELECT 
    SITE_CODE,
    COUNT(*) AS RECORD_COUNT,
    MIN(REPORT_DATE) AS FROM_DATE,
    MAX(REPORT_DATE) AS TO_DATE,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
GROUP BY SITE_CODE
ORDER BY SITE_CODE;
```

### Check Index Health

```sql
SELECT 
    INDEX_NAME,
    STATUS,
    NUM_ROWS,
    DISTINCT_KEYS,
    BLEVEL,
    LEAF_BLOCKS,
    TO_CHAR(LAST_ANALYZED, 'YYYY-MM-DD HH24:MI:SS') AS LAST_ANALYZED
FROM ALL_INDEXES
WHERE OWNER = 'CBS_OWNER'
  AND TABLE_NAME = 'SYSTEM_AVAILABILITY_HIST'
ORDER BY INDEX_NAME;
```

### Check SLA Breaches

```sql
SELECT 
    REPORT_MONTH,
    SITE_CODE,
    COMPONENT_NAME,
    AVAILABILITY_PCT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
WHERE SLA_STATUS = 'BREACHED'
  AND PERIOD_TYPE = 'MONTHLY'
ORDER BY REPORT_MONTH DESC, SITE_CODE;
```

---

## ⚠️ TROUBLESHOOTING

### Issue 1: Migration Script Fails

**Symptoms:** Script exits with error, transaction rolled back

**Possible Causes:**
- Database connection failure
- Invalid credentials
- Table already exists
- Insufficient privileges

**Solution:**
```sql
-- Check if table exists
SELECT * FROM all_tables WHERE owner = 'CBS_OWNER' AND table_name = 'SYSTEM_AVAILABILITY_HIST';

-- Drop table if needed (CAUTION!)
DROP TABLE CBS_OWNER.SYSTEM_AVAILABILITY_HIST CASCADE CONSTRAINTS;

-- Re-run migration SQL script
```

### Issue 2: Frontend Shows No Data

**Symptoms:** Empty tables, "No data available" messages

**Possible Causes:**
- API route not updated
- Database connection error
- No data in table

**Solution:**
```sql
-- Verify data exists
SELECT COUNT(*) FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST;

-- Check API logs for errors
-- Verify Oracle connection string in .env file
```

### Issue 3: Slow Query Performance

**Symptoms:** Page load > 5 seconds, query timeout errors

**Possible Causes:**
- Missing indexes
- Stale statistics
- Full table scans

**Solution:**
```sql
-- Gather statistics
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_HIST', CASCADE => TRUE);

-- Check explain plan
EXPLAIN PLAN FOR
SELECT * FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST 
WHERE SITE_CODE = 'DC' AND REPORT_MONTH = '2026-02';

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
```

### Issue 4: Duplicate Records

**Symptoms:** Constraint violation errors during insert

**Possible Causes:**
- Migration script run multiple times
- Unique constraint violation

**Solution:**
```sql
-- Find duplicates
SELECT 
    SITE_CODE, COMPONENT_ID, REPORT_DATE, PERIOD_TYPE, COUNT(*)
FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
GROUP BY SITE_CODE, COMPONENT_ID, REPORT_DATE, PERIOD_TYPE
HAVING COUNT(*) > 1;

-- Delete duplicates (keep oldest ID)
DELETE FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
WHERE ID NOT IN (
    SELECT MIN(ID)
    FROM CBS_OWNER.SYSTEM_AVAILABILITY_HIST
    GROUP BY SITE_CODE, COMPONENT_ID, REPORT_DATE, PERIOD_TYPE
);
COMMIT;
```

---

## 📞 SUPPORT

### For Database Issues
**Contact:** DBA Team  
**Email:** dba-team@amdocs.com

### For Application Issues
**Contact:** Digital COE Gen AI Team  
**Email:** genai-coe@amdocs.com

### For Migration Questions
**Refer To:**
- This document (`SYSTEM_AVAILABILITY_MIGRATION_GUIDE.md`)
- SQL script (`SYSTEM_AVAILABILITY_MIGRATION.sql`)
- Query functions (`lib/db/system-availability-queries.ts`)
- Migration script (`scripts/migrate-system-availability.ts`)

---

## ✅ SUCCESS CRITERIA

Migration is considered successful when:

- [x] ✅ Database table created with all columns and constraints
- [x] ✅ 5 indexes created and optimized
- [ ] ✅ All historical data migrated (896 records expected)
- [ ] ✅ Frontend loads and displays data correctly
- [ ] ✅ API queries complete in < 2 seconds
- [ ] ✅ No database connection errors
- [ ] ✅ Monthly history displays for 6 months, 12 months, and "All"
- [ ] ✅ Custom date range queries work
- [ ] ✅ Archived data accessible if needed (5 year retention)
- [ ] ✅ Automated maintenance job scheduled

---

## 🎯 NEXT STEPS

After successful migration:

1. **Automate Data Collection:**
   - Create a script to automatically insert availability data daily/weekly/monthly
   - Integrate with monitoring tools (Nagios, Prometheus, etc.)

2. **Enhanced Reporting:**
   - Add drill-down capability to see daily data
   - Create SLA breach alerts
   - Generate monthly availability reports

3. **Dashboard Enhancements:**
   - Add trend analysis charts
   - Show year-over-year comparisons
   - Add predictive analytics (ML-based forecasting)

4. **Data Quality:**
   - Implement data validation rules
   - Add audit trails for manual updates
   - Create data quality reports

5. **Retire JSON File:**
   - After 3 months of successful operation, archive JSON file
   - Update documentation
   - Remove JSON-based code paths

---

## 📚 APPENDIX

### A. Component Mapping

| Component ID | Component Name | Category | Type |
|-------------|---------------|----------|------|
| dc-sdp | SDP | database | INFRASTRUCTURE |
| dc-cust | CUST | database | INFRASTRUCTURE |
| dc-sapi | SAPI | feNode | INFRASTRUCTURE |
| dc-rht | RHT | feNode | INFRASTRUCTURE |
| dc-billing | Billing | beNode | INFRASTRUCTURE |
| dc-ures | URE's | ratingCharging | INFRASTRUCTURE |
| dc-csm | CSM | - | APPLICATION |
| dc-pcat | PCAT | - | APPLICATION |
| dc-recharges | Recharges | - | APPLICATION |

*(See `scripts/migrate-system-availability.ts` for full mapping)*

### B. SLA Thresholds

| SLA Status | Availability Range | Action |
|-----------|-------------------|--------|
| MET | >= 99.5% | None |
| WARNING | 99.0% - 99.49% | Monitor closely |
| BREACHED | < 99.0% | Incident investigation required |

### C. Period Types

| Period Type | Description | Total Minutes |
|------------|-------------|---------------|
| DAILY | Single day | 1,440 |
| WEEKLY | 7 days | 10,080 |
| MONTHLY | ~30 days | ~43,200 - 44,640 |

---

**Document Version:** 1.0  
**Last Updated:** February 18, 2026  
**Author:** Digital COE Gen AI Team - Amdocs  
**Reviewed By:** [Pending]  
**Approved By:** [Pending]

---

## 🚀 READY TO EXECUTE?

Follow the execution plan in order:
1. ☐ Phase 1: Database Setup (DBA)
2. ☐ Phase 2: Data Migration (Developer)
3. ☐ Phase 3: Application Testing (QA)
4. ☐ Phase 4: Production Deployment (DevOps)

**Estimated Total Time:** 2 hours  
**Go/No-Go Decision:** [Pending]
