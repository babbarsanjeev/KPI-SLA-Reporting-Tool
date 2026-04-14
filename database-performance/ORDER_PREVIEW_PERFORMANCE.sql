-- ============================================================================
-- ORDER-PREVIEW KPI - CRITICAL PERFORMANCE OPTIMIZATION
-- ============================================================================
-- Purpose: Improve query performance for Order-Preview KPI queries
-- Table: CBS_OWNER.ORD_SERVICE_ORDER
-- Issue: Queries timing out (60+ seconds) even for 1 day of data
-- Target: Reduce query time to under 10 seconds
-- ============================================================================

-- ============================================================================
-- SECTION 1: GATHER TABLE STATISTICS (RUN THIS FIRST!)
-- ============================================================================
-- Before creating indexes, gather fresh statistics to help Oracle optimizer

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname          => 'CBS_OWNER',
    tabname          => 'ORD_SERVICE_ORDER',
    estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
    method_opt       => 'FOR ALL COLUMNS SIZE AUTO',
    degree           => 4,
    cascade          => TRUE,
    no_invalidate    => FALSE
  );
END;
/

-- Verify statistics were gathered
SELECT 
  table_name,
  num_rows,
  blocks,
  last_analyzed,
  sample_size
FROM all_tables
WHERE owner = 'CBS_OWNER'
  AND table_name = 'ORD_SERVICE_ORDER';

-- ============================================================================
-- SECTION 2: CHECK EXISTING INDEXES
-- ============================================================================
-- Review what indexes already exist on this table

SELECT 
  index_name,
  index_type,
  uniqueness,
  status,
  last_analyzed,
  num_rows
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND table_name = 'ORD_SERVICE_ORDER'
ORDER BY index_name;

-- Check which columns are indexed
SELECT 
  i.index_name,
  ic.column_name,
  ic.column_position,
  i.index_type
FROM all_indexes i
JOIN all_ind_columns ic ON i.index_name = ic.index_name AND i.owner = ic.index_owner
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name = 'ORD_SERVICE_ORDER'
ORDER BY i.index_name, ic.column_position;

-- ============================================================================
-- SECTION 3: CRITICAL INDEX RECOMMENDATIONS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- INDEX 1: Composite Index for Mobile Prepaid Orders Query (MOST CRITICAL!)
-- ----------------------------------------------------------------------------
-- This index covers the most selective filters in the WHERE clause
-- Columns ordered by selectivity: SERVICE_ORDER_TYPE_ID -> CREATE_DT -> IS_SERVICE_LEVEL

CREATE INDEX CBS_OWNER.IDX_OSO_MOBILE_PREPAID
ON CBS_OWNER.ORD_SERVICE_ORDER (
  SERVICE_ORDER_TYPE_ID,
  CREATE_DT,
  IS_SERVICE_LEVEL,
  WP_PROCESS_ID
)
TABLESPACE USERS  -- Adjust tablespace as needed
PARALLEL 4
NOLOGGING;

-- Gather stats on new index
BEGIN
  DBMS_STATS.GATHER_INDEX_STATS(
    ownname => 'CBS_OWNER',
    indname => 'IDX_OSO_MOBILE_PREPAID',
    estimate_percent => 100
  );
END;
/

-- ----------------------------------------------------------------------------
-- INDEX 2: Function-Based Index on TRUNC(CREATE_DT) (RECOMMENDED)
-- ----------------------------------------------------------------------------
-- Optimizes date range queries using TRUNC function

CREATE INDEX CBS_OWNER.IDX_OSO_CREATE_DT_TRUNC
ON CBS_OWNER.ORD_SERVICE_ORDER (
  TRUNC(CREATE_DT)
)
TABLESPACE USERS
PARALLEL 4
NOLOGGING;

-- Gather stats on function-based index
BEGIN
  DBMS_STATS.GATHER_INDEX_STATS(
    ownname => 'CBS_OWNER',
    indname => 'IDX_OSO_CREATE_DT_TRUNC',
    estimate_percent => 100
  );
END;
/

-- ----------------------------------------------------------------------------
-- INDEX 3: Index on PRIMARY_OFFER_ID (RECOMMENDED)
-- ----------------------------------------------------------------------------
-- Speeds up filtering by PRIMARY_OFFER_ID (long IN list)

CREATE INDEX CBS_OWNER.IDX_OSO_PRIMARY_OFFER_ID
ON CBS_OWNER.ORD_SERVICE_ORDER (PRIMARY_OFFER_ID)
TABLESPACE USERS
PARALLEL 4
NOLOGGING;

-- Gather stats
BEGIN
  DBMS_STATS.GATHER_INDEX_STATS(
    ownname => 'CBS_OWNER',
    indname => 'IDX_OSO_PRIMARY_OFFER_ID',
    estimate_percent => 100
  );
END;
/

-- ============================================================================
-- SECTION 4: VERIFY INDEX CREATION
-- ============================================================================

-- Check all new indexes were created successfully
SELECT 
  index_name,
  status,
  last_analyzed,
  num_rows,
  leaf_blocks,
  clustering_factor
FROM all_indexes
WHERE owner = 'CBS_OWNER'
  AND table_name = 'ORD_SERVICE_ORDER'
  AND index_name IN (
    'IDX_OSO_MOBILE_PREPAID',
    'IDX_OSO_CREATE_DT_TRUNC',
    'IDX_OSO_PRIMARY_OFFER_ID'
  );

-- ============================================================================
-- SECTION 5: TEST QUERY PERFORMANCE
-- ============================================================================

-- Enable timing
SET TIMING ON
SET AUTOTRACE ON EXPLAIN STATISTICS

-- Test the actual Mobile Prepaid query (1 day)
SELECT 
  ORDER_STATUS_ID,
  COUNT(*) as ORDER_COUNT
FROM CBS_OWNER.ORD_SERVICE_ORDER
WHERE SERVICE_ORDER_TYPE_ID = 10
  AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - 1)
  AND IS_SERVICE_LEVEL = 1
  AND WP_PROCESS_ID IN ('MobileFX2TP', 'UTS_MobConnect')
  AND PRIMARY_OFFER_ID IN (
    51000058,51000081,51000492,51000087,51008695,51009210,51013184,51011194,
    51000556,51005561,51013614,51015687,51015323,51015715,51015712,51002771,
    51000074,51000098,51000115,51000131,51002765,51011239,51000452,51000518,
    51000534,51015676,51015683,51015707,51015711,51015717,51005495,51000100,
    51000725,51012547,51015325,51015679,51015682,51015718,51002481,51005585,
    51000073,51000164,51002763,51003218,51013616,51015709,51015714,51000088,
    51000128,51013613,51015708,51015716,51001918,51001949,51000055,51000056,
    51000162,51002764,51000075,51013186,51012952,51003509,51015710,51001982,
    51013183,51005595,51013166,51000060,51000463,51013615,51000596,51000635,
    51000723,51008696,51015321,51015680,51015681,51001991,51005562,51005594,
    51013185,51000118,51016418,51007681
  )
GROUP BY ORDER_STATUS_ID
ORDER BY ORDER_STATUS_ID;

SET AUTOTRACE OFF

-- ============================================================================
-- SECTION 6: MONITORING QUERIES
-- ============================================================================

-- Check index usage
SELECT 
  i.index_name,
  i.num_rows as index_rows,
  t.num_rows as table_rows,
  ROUND((i.num_rows / NULLIF(t.num_rows, 0)) * 100, 2) as index_selectivity,
  i.clustering_factor,
  i.last_analyzed
FROM all_indexes i
JOIN all_tables t ON i.table_name = t.table_name AND i.owner = t.owner
WHERE i.owner = 'CBS_OWNER'
  AND i.table_name = 'ORD_SERVICE_ORDER'
ORDER BY i.index_name;

-- Check for missing statistics
SELECT 
  column_name,
  num_distinct,
  density,
  num_nulls,
  last_analyzed
FROM all_tab_col_statistics
WHERE owner = 'CBS_OWNER'
  AND table_name = 'ORD_SERVICE_ORDER'
  AND column_name IN (
    'SERVICE_ORDER_TYPE_ID',
    'CREATE_DT',
    'IS_SERVICE_LEVEL',
    'WP_PROCESS_ID',
    'PRIMARY_OFFER_ID',
    'ORDER_STATUS_ID'
  )
ORDER BY column_name;

-- ============================================================================
-- SECTION 7: ALTERNATIVE OPTIMIZATION - MATERIALIZED VIEW (OPTIONAL)
-- ============================================================================
-- If indexes don't provide enough performance, consider a materialized view

/*
CREATE MATERIALIZED VIEW CBS_OWNER.MV_MOBILE_ORDERS_DAILY
BUILD IMMEDIATE
REFRESH FAST ON COMMIT
ENABLE QUERY REWRITE
AS
SELECT 
  TRUNC(CREATE_DT) as ORDER_DATE,
  SERVICE_ORDER_TYPE_ID,
  ORDER_STATUS_ID,
  IS_SERVICE_LEVEL,
  WP_PROCESS_ID,
  PRIMARY_OFFER_ID,
  COUNT(*) as ORDER_COUNT
FROM CBS_OWNER.ORD_SERVICE_ORDER
WHERE SERVICE_ORDER_TYPE_ID IN (10, 11)  -- Mobile order types
  AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - 60)  -- Last 60 days
GROUP BY 
  TRUNC(CREATE_DT),
  SERVICE_ORDER_TYPE_ID,
  ORDER_STATUS_ID,
  IS_SERVICE_LEVEL,
  WP_PROCESS_ID,
  PRIMARY_OFFER_ID;

-- Create index on materialized view
CREATE INDEX CBS_OWNER.IDX_MV_MOBILE_ORDERS_DATE
ON CBS_OWNER.MV_MOBILE_ORDERS_DAILY (ORDER_DATE, SERVICE_ORDER_TYPE_ID);

-- Gather stats on materialized view
BEGIN
  DBMS_STATS.GATHER_TABLE_STATS(
    ownname => 'CBS_OWNER',
    tabname => 'MV_MOBILE_ORDERS_DAILY',
    estimate_percent => 100,
    cascade => TRUE
  );
END;
/
*/

-- ============================================================================
-- EXECUTION SUMMARY
-- ============================================================================
-- 1. Run Section 1 (Gather Stats) - MANDATORY
-- 2. Check Section 2 (Existing Indexes) - Review first
-- 3. Run Section 3 (Create Indexes) - Index 1 is CRITICAL
-- 4. Run Section 4 (Verify) - Confirm creation
-- 5. Run Section 5 (Test) - Measure performance improvement
-- 6. Monitor with Section 6 queries
-- 
-- EXPECTED RESULT: Query time reduced from 60+ seconds to under 10 seconds
-- ============================================================================
