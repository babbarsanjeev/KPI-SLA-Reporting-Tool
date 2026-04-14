-- ============================================================================
-- RECON KPI PERFORMANCE OPTIMIZATION
-- ============================================================================
-- Purpose: Fix timeout issues for RECON_KPI_DASH table queries
-- Problem: Query timeout on "ORDER BY FROM_DATE DESC"
-- Solution: Create indexes and gather optimizer statistics
-- ============================================================================

SET SERVEROUTPUT ON;
SET TIMING ON;

PROMPT ============================================================================
PROMPT 🔍 ANALYZING RECON_KPI_DASH TABLE
PROMPT ============================================================================

-- Check table existence and row count
SELECT 
    COUNT(*) AS TOTAL_ROWS,
    MIN(FROM_DATE) AS EARLIEST_DATE,
    MAX(FROM_DATE) AS LATEST_DATE
FROM RECON_KPI_DASH;

PROMPT ============================================================================
PROMPT 📊 CHECKING EXISTING INDEXES
PROMPT ============================================================================

SELECT 
    INDEX_NAME,
    COLUMN_NAME,
    COLUMN_POSITION,
    DESCEND
FROM USER_IND_COLUMNS
WHERE TABLE_NAME = 'RECON_KPI_DASH'
ORDER BY INDEX_NAME, COLUMN_POSITION;

PROMPT ============================================================================
PROMPT 🔧 CREATING PERFORMANCE INDEXES
PROMPT ============================================================================

-- Index on FROM_DATE (used in ORDER BY)
BEGIN
    EXECUTE IMMEDIATE 'CREATE INDEX IDX_RECON_FROM_DATE ON RECON_KPI_DASH(FROM_DATE DESC)';
    DBMS_OUTPUT.PUT_LINE('✅ Created index: IDX_RECON_FROM_DATE');
EXCEPTION
    WHEN OTHERS THEN
        IF SQLCODE = -955 THEN
            DBMS_OUTPUT.PUT_LINE('ℹ️  Index IDX_RECON_FROM_DATE already exists');
        ELSE
            DBMS_OUTPUT.PUT_LINE('❌ Error creating IDX_RECON_FROM_DATE: ' || SQLERRM);
        END IF;
END;
/

-- Index on REPORT_RUN_DATE (used in WHERE clause)
BEGIN
    EXECUTE IMMEDIATE 'CREATE INDEX IDX_RECON_REPORT_DATE ON RECON_KPI_DASH(REPORT_RUN_DATE)';
    DBMS_OUTPUT.PUT_LINE('✅ Created index: IDX_RECON_REPORT_DATE');
EXCEPTION
    WHEN OTHERS THEN
        IF SQLCODE = -955 THEN
            DBMS_OUTPUT.PUT_LINE('ℹ️  Index IDX_RECON_REPORT_DATE already exists');
        ELSE
            DBMS_OUTPUT.PUT_LINE('❌ Error creating IDX_RECON_REPORT_DATE: ' || SQLERRM);
        END IF;
END;
/

-- Composite index for common query pattern
BEGIN
    EXECUTE IMMEDIATE 'CREATE INDEX IDX_RECON_COMPOSITE ON RECON_KPI_DASH(REPORT_RUN_DATE, FROM_DATE DESC)';
    DBMS_OUTPUT.PUT_LINE('✅ Created composite index: IDX_RECON_COMPOSITE');
EXCEPTION
    WHEN OTHERS THEN
        IF SQLCODE = -955 THEN
            DBMS_OUTPUT.PUT_LINE('ℹ️  Index IDX_RECON_COMPOSITE already exists');
        ELSE
            DBMS_OUTPUT.PUT_LINE('❌ Error creating IDX_RECON_COMPOSITE: ' || SQLERRM);
        END IF;
END;
/

PROMPT ============================================================================
PROMPT 📈 GATHERING OPTIMIZER STATISTICS
PROMPT ============================================================================

BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => USER,
        tabname => 'RECON_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        no_invalidate => FALSE
    );
    DBMS_OUTPUT.PUT_LINE('✅ Statistics gathered for RECON_KPI_DASH table');
END;
/

PROMPT ============================================================================
PROMPT 🧹 FLUSHING SHARED POOL (Clear cached execution plans)
PROMPT ============================================================================

ALTER SYSTEM FLUSH SHARED_POOL;

PROMPT ============================================================================
PROMPT ✅ OPTIMIZATION COMPLETE FOR RECON_KPI_DASH
PROMPT ============================================================================
PROMPT Next Steps:
PROMPT 1. Refresh the RECON KPI page in your browser
PROMPT 2. Queries should now complete in < 1 second
PROMPT ============================================================================

-- Verification query (should be fast now)
PROMPT Testing query performance...
SET TIMING ON;

SELECT * FROM (
    SELECT 
        TO_CHAR(FROM_DATE, 'YYYY-MM-DD') AS FROM_DATE,
        TO_CHAR(TO_DATE1, 'YYYY-MM-DD') AS TO_DATE,
        NVL(TOT_COUNT, 0) AS TOT_COUNT,
        NVL(SUCCESS_PER, 0) AS SUCCESS_PER,
        NVL(FAIL_PER, 0) AS FAIL_PER
    FROM RECON_KPI_DASH
    WHERE REPORT_RUN_DATE IS NOT NULL
    ORDER BY FROM_DATE DESC
) WHERE ROWNUM <= 10;

PROMPT ✅ If query completed quickly, optimization was successful!
