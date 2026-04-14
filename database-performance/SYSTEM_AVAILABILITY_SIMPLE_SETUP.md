# SYSTEM AVAILABILITY - SIMPLIFIED DATABASE SETUP

**Purpose:** Create database tables for System Availability - Weekly Data  
**Database:** `DC-PROD-CUST`  
**Schema:** `CBS_OWNER`  
**Start Date:** Week 1 of January 2026  
**Default:** 100% availability for all components  
**Creator:** Digital COE Gen AI Team - Amdocs  
**Date:** February 18, 2026

---

## 🎯 APPROACH

**SIMPLIFIED SOLUTION:**
- ✅ Create database tables only (no migration from JSON)
- ✅ Start fresh with Week 1 of January 2026
- ✅ All components default to 100% availability
- ✅ Weekly data structure
- ✅ Easy to maintain going forward

**NO MIGRATION NEEDED:**
- ❌ No need to migrate historical JSON data
- ❌ No complex data transformation
- ❌ No risk of migration errors
- ✅ Clean start with current data

---

## 📦 DELIVERABLES

### 1️⃣ **Table Creation Script**
**File:** `database-performance/SYSTEM_AVAILABILITY_CREATE_TABLES.sql`

**What it creates:**
- ✅ Main table: `SYSTEM_AVAILABILITY_WEEKLY`
- ✅ 5 optimized indexes
- ✅ Auto-update trigger (timestamps, SLA status)
- ✅ Helper view for monthly summaries
- ✅ Statistics gathering

**Table Structure:**
```sql
SYSTEM_AVAILABILITY_WEEKLY
├── ID (Auto-increment Primary Key)
├── SITE_CODE (DC, JAM, BAR, ANU)
├── COMPONENT_ID (dc-sdp, dc-cust, etc.)
├── COMPONENT_NAME (SDP, CUST, etc.)
├── COMPONENT_TYPE (INFRASTRUCTURE, APPLICATION)
├── WEEK_START_DATE (Monday)
├── WEEK_END_DATE (Sunday)
├── WEEK_NUMBER (1-4)
├── WEEK_LABEL (W1-Jan, W2-Jan, etc.)
├── AVAILABILITY_PCT (Default: 100.00)
├── DOWNTIME_MINUTES (Default: 0)
├── TOTAL_MINUTES (Always: 10080)
├── SLA_STATUS (Auto: MET, WARNING, BREACHED)
└── ... (timestamps, metadata)
```

---

### 2️⃣ **Week 1 Initialization Script**
**File:** `database-performance/SYSTEM_AVAILABILITY_INITIALIZE_WEEK1.sql`

**What it does:**
- ✅ Inserts Week 1 of January 2026 (Jan 6-12, 2026)
- ✅ All DC components (Infrastructure + Applications)
- ✅ All set to 100% availability
- ✅ 0 incidents, 0 downtime

**Components Initialized:**
- **Infrastructure:** SDP, CUST, CTLG, BLUS, SAPI, RHT, Billing, URE's, Notif, etc.
- **Applications:** CSM, Voucher GUI, PCAT, Recharges, Payments, Voice, SMS, Data, USSD

---

### 3️⃣ **Weekly Insertion Template**
**File:** `database-performance/SYSTEM_AVAILABILITY_INSERT_TEMPLATE.sql`

**What it provides:**
- ✅ Template for adding new weeks
- ✅ Examples for 100% and < 100% availability
- ✅ Bulk insert template (all components at 100%)
- ✅ Update template (modify existing week data)
- ✅ Availability calculation formulas
- ✅ Verification queries

---

## 🚀 EXECUTION (2 Simple Steps)

### **Step 1: Create Tables** (5 minutes)

```bash
# Connect to Oracle
sqlplus CBS_OWNER/password@DCPRDCUST

# Run table creation script
@database-performance/SYSTEM_AVAILABILITY_CREATE_TABLES.sql
```

**Expected Output:**
```
✓ Table SYSTEM_AVAILABILITY_WEEKLY created successfully
✓ Index IDX_SYSAVAIL_WEEK_DATE created
✓ Index IDX_SYSAVAIL_SITE_WEEK created
✓ Index IDX_SYSAVAIL_COMPONENT_WEEK created
✓ Index IDX_SYSAVAIL_MONTH created
✓ Index IDX_SYSAVAIL_SLA created
✓ All indexes converted to LOGGING mode
✓ Trigger TRG_SYSAVAIL_UPDATE_TIME created
✓ View V_SYSAVAIL_MONTHLY_SUMMARY created
✓ Statistics gathered successfully
```

---

### **Step 2: Initialize Week 1** (2 minutes)

```bash
# Still in sqlplus
@database-performance/SYSTEM_AVAILABILITY_INITIALIZE_WEEK1.sql
```

**Expected Output:**
```
✓ DC Infrastructure components inserted
✓ DC Application components inserted
✓ Week 1 data inserted successfully

Verification Results:
- SITE_CODE: DC
- INFRASTRUCTURE: ~35 components
- APPLICATION: ~16 components
- AVG_AVAILABILITY: 100.00%
- WEEK_START: 2026-01-06
- WEEK_END: 2026-01-12
```

---

## ✅ VERIFICATION

After running both scripts, verify the setup:

```sql
-- Check table exists
SELECT COUNT(*) AS TOTAL_RECORDS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY;
-- Expected: ~51 records (DC site only)

-- Check Week 1 data
SELECT 
    WEEK_LABEL,
    COMPONENT_TYPE,
    COUNT(*) AS COMPONENT_COUNT,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
GROUP BY WEEK_LABEL, COMPONENT_TYPE;
-- Expected: W1-Jan, 100.00% for all

-- Check indexes
SELECT index_name, status
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND table_name = 'SYSTEM_AVAILABILITY_WEEKLY';
-- Expected: 5 indexes, all VALID
```

---

## 📅 ADDING NEW WEEKS

### Option A: All Components at 100% (Easiest)

Use the bulk insert template from `SYSTEM_AVAILABILITY_INSERT_TEMPLATE.sql`:

```sql
-- Week 2 of January (Jan 13-19, 2026)
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY 
(SITE_CODE, SITE_NAME, SITE_VERSION, COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
 WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL, REPORT_MONTH, REPORT_YEAR,
 AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES, INCIDENT_COUNT, SLA_TARGET, SLA_STATUS)
SELECT 
    'DC', 'DC', '3.7',
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    TO_DATE('2026-01-13', 'YYYY-MM-DD'), TO_DATE('2026-01-19', 'YYYY-MM-DD'),
    2, 'W2-Jan', '2026-01', 2026,
    100.00, 0, 10080, 10080, 0, 99.5, 'MET'
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD')
AND SITE_CODE = 'DC';

COMMIT;
```

---

### Option B: Some Components with Downtime

Insert individual records with updated availability:

```sql
-- DC-SDP with 99.90% availability (10.08 minutes downtime, 1 incident)
INSERT INTO CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY (
    SITE_CODE, SITE_NAME, SITE_VERSION,
    COMPONENT_ID, COMPONENT_NAME, COMPONENT_CATEGORY, COMPONENT_TYPE,
    WEEK_START_DATE, WEEK_END_DATE, WEEK_NUMBER, WEEK_LABEL,
    REPORT_MONTH, REPORT_YEAR,
    AVAILABILITY_PCT, DOWNTIME_MINUTES, TOTAL_MINUTES, UPTIME_MINUTES,
    INCIDENT_COUNT, SLA_TARGET, SLA_STATUS
) VALUES (
    'DC', 'DC', '3.7',
    'dc-sdp', 'SDP', 'database', 'INFRASTRUCTURE',
    TO_DATE('2026-01-13', 'YYYY-MM-DD'), TO_DATE('2026-01-19', 'YYYY-MM-DD'),
    2, 'W2-Jan', '2026-01', 2026,
    99.90, 10.08, 10080, 10069.92,
    1, 99.5, 'MET'
);

COMMIT;
```

---

### Option C: Update Existing Week Data

```sql
-- Update DC-SDP for Week 1 if downtime occurred later
UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
SET 
    AVAILABILITY_PCT = 99.85,
    DOWNTIME_MINUTES = 10080 * (1 - 99.85/100),
    UPTIME_MINUTES = 10080 - (10080 * (1 - 99.85/100)),
    INCIDENT_COUNT = 2
WHERE SITE_CODE = 'DC'
  AND COMPONENT_ID = 'dc-sdp'
  AND WEEK_START_DATE = TO_DATE('2026-01-06', 'YYYY-MM-DD');

COMMIT;
```

---

## 📊 AVAILABILITY CALCULATIONS

### Downtime to Availability

Total minutes in a week: **10,080 minutes** (7 days × 24 hours × 60 minutes)

```
AVAILABILITY_PCT = 100 × (1 - DOWNTIME_MINUTES / 10080)
```

**Examples:**
| Downtime (minutes) | Availability (%) |
|--------------------|------------------|
| 0 | 100.00% |
| 10 | 99.90% |
| 50 | 99.50% |
| 101 | 99.00% |
| 504 (8.4 hrs) | 95.00% |

---

### Availability to Downtime

```
DOWNTIME_MINUTES = 10080 × (1 - AVAILABILITY_PCT / 100)
```

**Examples:**
| Availability (%) | Downtime (minutes) |
|------------------|-------------------|
| 100.00% | 0 |
| 99.90% | 10.08 |
| 99.50% | 50.4 |
| 99.00% | 100.8 |
| 95.00% | 504 |

---

## 🎨 SLA STATUS (Auto-Calculated)

The trigger automatically sets `SLA_STATUS` based on `AVAILABILITY_PCT`:

| Availability | SLA Status |
|-------------|-----------|
| ≥ 99.5% | **MET** ✅ |
| 99.0% - 99.49% | **WARNING** ⚠️ |
| < 99.0% | **BREACHED** ❌ |

You don't need to set `SLA_STATUS` manually - it's automatic!

---

## 📈 USEFUL QUERIES

### Weekly Summary

```sql
SELECT 
    WEEK_LABEL,
    WEEK_START_DATE,
    COUNT(*) AS TOTAL_COMPONENTS,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
    SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
    SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
  AND REPORT_MONTH = '2026-01'
GROUP BY WEEK_LABEL, WEEK_START_DATE
ORDER BY WEEK_START_DATE;
```

---

### Monthly Summary

```sql
SELECT 
    REPORT_MONTH,
    COMPONENT_TYPE,
    ROUND(AVG(AVAILABILITY_PCT), 2) AS AVG_AVAILABILITY,
    SUM(INCIDENT_COUNT) AS TOTAL_INCIDENTS,
    SUM(CASE WHEN SLA_STATUS = 'BREACHED' THEN 1 ELSE 0 END) AS SLA_BREACHES
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
GROUP BY REPORT_MONTH, COMPONENT_TYPE
ORDER BY REPORT_MONTH DESC, COMPONENT_TYPE;
```

---

### Components with Downtime

```sql
SELECT 
    WEEK_LABEL,
    COMPONENT_NAME,
    AVAILABILITY_PCT,
    DOWNTIME_MINUTES,
    INCIDENT_COUNT,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC'
  AND AVAILABILITY_PCT < 100
ORDER BY WEEK_START_DATE DESC, AVAILABILITY_PCT;
```

---

### SLA Breaches

```sql
SELECT 
    WEEK_LABEL,
    COMPONENT_NAME,
    COMPONENT_TYPE,
    AVAILABILITY_PCT,
    SLA_STATUS,
    INCIDENT_COUNT
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SLA_STATUS IN ('BREACHED', 'WARNING')
ORDER BY WEEK_START_DATE DESC, AVAILABILITY_PCT;
```

---

## 🔧 MAINTENANCE

### Gather Statistics (Monthly)

```sql
EXEC DBMS_STATS.GATHER_TABLE_STATS('CBS_OWNER', 'SYSTEM_AVAILABILITY_WEEKLY', CASCADE => TRUE);
```

### Rebuild Indexes (Quarterly)

```sql
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_WEEK_DATE REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SITE_WEEK REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_COMPONENT_WEEK REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_MONTH REBUILD ONLINE;
ALTER INDEX CBS_OWNER.IDX_SYSAVAIL_SLA REBUILD ONLINE;
```

---

## 🎉 SUMMARY

### What You Have Now:
- ✅ **Database Table:** `SYSTEM_AVAILABILITY_WEEKLY` (ready to use)
- ✅ **Week 1 Data:** January 6-12, 2026 (all at 100%)
- ✅ **5 Indexes:** Optimized for fast queries
- ✅ **Auto-Trigger:** Updates timestamps and SLA status automatically
- ✅ **Template:** Easy to add new weeks

### Next Steps:
1. **Update API Route:** Modify `app/api/kpi/system-availability/route.ts` to query the new table
2. **Add Week 2:** Use the template to add January 13-19, 2026
3. **Continue Weekly:** Add new weeks as they complete
4. **Monitor:** Check for SLA breaches weekly

---

## 📂 FILE SUMMARY

All files are in `database-performance/`:

```
📁 database-performance/
├── ✅ SYSTEM_AVAILABILITY_CREATE_TABLES.sql (Table creation - 250 lines)
├── ✅ SYSTEM_AVAILABILITY_INITIALIZE_WEEK1.sql (Week 1 data - 300 lines)
├── ✅ SYSTEM_AVAILABILITY_INSERT_TEMPLATE.sql (Weekly template - 200 lines)
└── ✅ SYSTEM_AVAILABILITY_SIMPLE_SETUP.md (This guide)
```

---

## 🚀 READY TO GO!

**Total Time:** 7 minutes  
**Risk:** Very low  
**Benefit:** Clean, simple, maintainable system

Execute Step 1 and Step 2 above to get started!

---

**Status:** ✅ **READY FOR EXECUTION**  
**Created:** February 18, 2026  
**By:** Digital COE Gen AI Team - Amdocs
