-- ============================================================================
-- COMPREHENSIVE STATISTICS GATHERING FOR KPI TOOL
-- ============================================================================
-- Purpose: Improve query performance by gathering fresh statistics
-- Database: DC-PROD-CUST, DC-PROD-CTLG
-- Recommendation: Run during off-peak hours
-- Estimated Time: 10-30 minutes depending on table sizes
-- ============================================================================

-- ============================================================================
-- SECTION 1: CHECK CURRENT STATISTICS STATUS
-- ============================================================================

-- Check when tables were last analyzed
SELECT 
    owner,
    table_name,
    num_rows,
    blocks,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed), 2) as days_since_analyzed,
    partitioned,
    stale_stats
FROM all_tables
WHERE owner IN ('CBS_OWNER', 'UTS_OWNER')
  AND table_name IN (
    'PAY_KPI_DASH',
    'BMF',
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT'
  )
ORDER BY last_analyzed NULLS FIRST, owner, table_name;

-- Check index statistics
SELECT 
    owner,
    index_name,
    table_name,
    num_rows,
    distinct_keys,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed), 2) as days_since_analyzed,
    status
FROM all_indexes
WHERE owner IN ('CBS_OWNER', 'UTS_OWNER')
  AND table_name IN (
    'PAY_KPI_DASH',
    'BMF',
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT'
  )
ORDER BY last_analyzed NULLS FIRST, owner, table_name;

-- ============================================================================
-- SECTION 2: GATHER STATS ON SPECIFIC KPI TABLES (DC-PROD-CUST)
-- ============================================================================

-- TABLE 1: PAY_KPI_DASH (Payment Dashboard data)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'PAY_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,  -- Also gather index stats
        granularity => 'ALL'
    );
END;
/

-- TABLE 2: BMF (Payment Others - Critical for new KPI)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'BMF',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- TABLE 3: TMP_OVERALL_PEND_SVC_ORDERS (Ordering KPI - Top Cards)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'TMP_OVERALL_PEND_SVC_ORDERS',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- TABLE 4: TMP_ORDER_STATUS_BY_MKT (Ordering KPI - Daily Table)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'TMP_ORDER_STATUS_BY_MKT',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- ============================================================================
-- SECTION 3: GATHER STATS ON CBOL TABLES (DC-PROD-CUST)
-- ============================================================================

-- TABLE 5: UTS_CBOL_FILES (CBOL Files)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'UTS_CBOL_FILES',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- TABLE 6: UTS_CBOL_DATA (CBOL Data - Large table)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'UTS_CBOL_DATA',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- ============================================================================
-- SECTION 4: GATHER STATS ON ALL TABLES IN CBS_OWNER SCHEMA
-- ============================================================================

-- Option A: Gather stats on ALL tables in CBS_OWNER (Use with caution!)
-- This will take longer but ensures all tables have fresh stats
BEGIN
    DBMS_STATS.GATHER_SCHEMA_STATS(
        ownname => 'CBS_OWNER',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        options => 'GATHER AUTO'  -- Only gather stale/missing stats
    );
END;
/

-- Option B: Gather stats on all STALE tables only (Faster, recommended)
BEGIN
    DBMS_STATS.GATHER_SCHEMA_STATS(
        ownname => 'CBS_OWNER',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        options => 'GATHER STALE'
    );
END;
/

-- ============================================================================
-- SECTION 5: GATHER STATS ON SPECIFIC INDEXES (If they exist)
-- ============================================================================

-- Check for BMF indexes and gather stats
DECLARE
    v_count NUMBER;
BEGIN
    -- Check if BMF_TRANS_DATE_SUBMITTER_IDX exists
    SELECT COUNT(*) INTO v_count
    FROM all_indexes
    WHERE owner = 'CBS_OWNER'
      AND index_name = 'BMF_TRANS_DATE_SUBMITTER_IDX';
    
    IF v_count > 0 THEN
        DBMS_STATS.GATHER_INDEX_STATS(
            ownname => 'CBS_OWNER',
            indname => 'BMF_TRANS_DATE_SUBMITTER_IDX',
            estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
            degree => 4
        );
        DBMS_OUTPUT.PUT_LINE('Stats gathered for BMF_TRANS_DATE_SUBMITTER_IDX');
    ELSE
        DBMS_OUTPUT.PUT_LINE('Index BMF_TRANS_DATE_SUBMITTER_IDX does not exist');
    END IF;
END;
/

-- Check for BMF function-based index
DECLARE
    v_count NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM all_indexes
    WHERE owner = 'CBS_OWNER'
      AND index_name = 'BMF_TRUNC_DATE_SUBMITTER_IDX';
    
    IF v_count > 0 THEN
        DBMS_STATS.GATHER_INDEX_STATS(
            ownname => 'CBS_OWNER',
            indname => 'BMF_TRUNC_DATE_SUBMITTER_IDX',
            estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
            degree => 4
        );
        DBMS_OUTPUT.PUT_LINE('Stats gathered for BMF_TRUNC_DATE_SUBMITTER_IDX');
    ELSE
        DBMS_OUTPUT.PUT_LINE('Index BMF_TRUNC_DATE_SUBMITTER_IDX does not exist');
    END IF;
END;
/

-- ============================================================================
-- SECTION 6: GATHER STATS ON ALL INDEXES IN SCHEMA
-- ============================================================================

-- Gather stats on all indexes in CBS_OWNER schema
BEGIN
    FOR idx_rec IN (
        SELECT index_name
        FROM all_indexes
        WHERE owner = 'CBS_OWNER'
          AND table_name IN (
            'PAY_KPI_DASH',
            'BMF',
            'UTS_CBOL_FILES',
            'UTS_CBOL_DATA',
            'TMP_OVERALL_PEND_SVC_ORDERS',
            'TMP_ORDER_STATUS_BY_MKT'
          )
    ) LOOP
        BEGIN
            DBMS_STATS.GATHER_INDEX_STATS(
                ownname => 'CBS_OWNER',
                indname => idx_rec.index_name,
                estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
                degree => 4
            );
            DBMS_OUTPUT.PUT_LINE('Stats gathered for index: ' || idx_rec.index_name);
        EXCEPTION
            WHEN OTHERS THEN
                DBMS_OUTPUT.PUT_LINE('Error gathering stats for ' || idx_rec.index_name || ': ' || SQLERRM);
        END;
    END LOOP;
END;
/

-- ============================================================================
-- SECTION 7: VERIFY STATISTICS WERE GATHERED
-- ============================================================================

-- Check updated statistics
SELECT 
    owner,
    table_name,
    num_rows,
    blocks,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed) * 24, 1) as hours_since_analyzed,
    stale_stats,
    CASE 
        WHEN last_analyzed >= TRUNC(SYSDATE) THEN '✓ Fresh'
        WHEN last_analyzed >= TRUNC(SYSDATE) - 7 THEN 'OK'
        ELSE '✗ Old'
    END as status
FROM all_tables
WHERE owner IN ('CBS_OWNER', 'UTS_OWNER')
  AND table_name IN (
    'PAY_KPI_DASH',
    'BMF',
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT'
  )
ORDER BY last_analyzed DESC, owner, table_name;

-- Verify index statistics
SELECT 
    owner,
    index_name,
    table_name,
    num_rows,
    distinct_keys,
    last_analyzed,
    ROUND((SYSDATE - last_analyzed) * 24, 1) as hours_since_analyzed,
    status,
    CASE 
        WHEN last_analyzed >= TRUNC(SYSDATE) THEN '✓ Fresh'
        WHEN last_analyzed >= TRUNC(SYSDATE) - 7 THEN 'OK'
        ELSE '✗ Old'
    END as stats_status
FROM all_indexes
WHERE owner IN ('CBS_OWNER', 'UTS_OWNER')
  AND table_name IN (
    'PAY_KPI_DASH',
    'BMF',
    'UTS_CBOL_FILES',
    'UTS_CBOL_DATA',
    'TMP_OVERALL_PEND_SVC_ORDERS',
    'TMP_ORDER_STATUS_BY_MKT'
  )
ORDER BY last_analyzed DESC, owner, table_name;

-- ============================================================================
-- SECTION 8: QUICK COMMANDS FOR INDIVIDUAL TABLES
-- ============================================================================

-- Quick template for gathering stats on ANY table:
/*
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'SCHEMA_NAME',
        tabname => 'TABLE_NAME',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE
    );
END;
/
*/

-- ============================================================================
-- SECTION 9: AUTOMATED MAINTENANCE SCRIPT
-- ============================================================================

-- Create a procedure for regular maintenance (Run weekly)
CREATE OR REPLACE PROCEDURE MAINTAIN_KPI_STATS AS
BEGIN
    -- Gather stats on all KPI-related tables
    FOR tbl_rec IN (
        SELECT 'CBS_OWNER' as owner, 'PAY_KPI_DASH' as table_name FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'BMF' FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'UTS_CBOL_FILES' FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'UTS_CBOL_DATA' FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS' FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT' FROM DUAL
    ) LOOP
        BEGIN
            DBMS_STATS.GATHER_TABLE_STATS(
                ownname => tbl_rec.owner,
                tabname => tbl_rec.table_name,
                estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
                method_opt => 'FOR ALL COLUMNS SIZE AUTO',
                degree => 4,
                cascade => TRUE
            );
            DBMS_OUTPUT.PUT_LINE('✓ Stats gathered for ' || tbl_rec.owner || '.' || tbl_rec.table_name);
        EXCEPTION
            WHEN OTHERS THEN
                DBMS_OUTPUT.PUT_LINE('✗ Error for ' || tbl_rec.owner || '.' || tbl_rec.table_name || ': ' || SQLERRM);
        END;
    END LOOP;
END;
/

-- Execute the maintenance procedure
BEGIN
    MAINTAIN_KPI_STATS;
END;
/

-- ============================================================================
-- RECOMMENDED EXECUTION ORDER
-- ============================================================================
/*
STEP 1: Check current statistics (Section 1)
STEP 2: Gather stats on critical tables first (Section 2 - BMF, PAY_KPI_DASH)
STEP 3: Gather stats on other tables (Section 2 & 3 - remaining tables)
STEP 4: Gather stats on indexes (Section 5 & 6)
STEP 5: Verify everything updated (Section 7)

TOTAL ESTIMATED TIME: 10-30 minutes
RECOMMENDED FREQUENCY: Weekly or when performance degrades
*/

-- ============================================================================
-- PERFORMANCE IMPACT NOTES
-- ============================================================================
/*
1. Run during off-peak hours if possible
2. Using degree => 4 enables parallel processing (faster)
3. AUTO_SAMPLE_SIZE is intelligent and usually sufficient
4. CASCADE => TRUE gathers both table and index stats together
5. GATHER STALE option only updates tables that need it (faster)

EXPECTED IMPROVEMENTS:
- BMF queries: 30s → 2-5s (with index)
- CBOL queries: May see 20-30% improvement
- Ordering queries: Already optimized, minor improvements
- Overall dashboard load: 10-20% faster
*/
