-- ============================================================================
-- GATHER STATS ON ALL KPI TABLES – Improve query performance
-- ============================================================================
-- Purpose: Run DBMS_STATS.GATHER_TABLE_STATS on every table used for KPI
--          processing so the Oracle optimizer can choose better plans.
-- When:    Off-peak; after large loads or weekly.
-- DB:      DC-PROD-CUST (CBS_OWNER); CBOL may be on DC-PROD-CTLG.
-- ============================================================================

-- ============================================================================
-- LIST OF ALL TABLES USED FOR KPI PROCESSING
-- ============================================================================
--
-- | # | Owner     | Table Name                    | KPI / Feature              |
-- |---|------------|-------------------------------|-----------------------------|
-- | 1 | CBS_OWNER  | PAY_KPI_DASH                  | Payment KPI dashboard      |
-- | 2 | CBS_OWNER  | BMF                           | Payment Others (BMF)       |
-- | 3 | CBS_OWNER  | BMF_TRANS_DESCR               | Payment segments (BMF join)|
-- | 4 | CBS_OWNER  | TMP_OVERALL_PEND_SVC_ORDERS   | Ordering – Pending orders  |
-- | 5 | CBS_OWNER  | TMP_ORDER_STATUS_BY_MKT       | Ordering – Status by market |
-- | 6 | CBS_OWNER  | UTS_CBOL_FILES                | CBOL – file headers        |
-- | 7 | CBS_OWNER  | UTS_CBOL_DATA                 | CBOL – transaction data    |
-- | 8 | CBS_OWNER  | KPI_NOC_ESCALATION_DATA       | NOC Escalation              |
-- | 9 | CBS_OWNER  | SYSTEM_AVAILABILITY_WEEKLY    | System Availability         |
-- |10 | CBS_OWNER  | SYSTEM_AVAILABILITY_HIST      | System Availability history |
-- |11 | CBS_OWNER  | RECON_KPI_DASH                | Recon KPI                   |
--
-- If CBOL tables live in UTS_OWNER, run blocks 6–7 with ownname => 'UTS_OWNER'.
-- If RECON_KPI_DASH is in another schema, change ownname in block 11.
--
-- ============================================================================
-- GATHER STATS – RUN EACH BLOCK (e.g. in SQL*Plus / SQLcl)
-- ============================================================================

-- 1. PAY_KPI_DASH
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'PAY_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- 2. BMF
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

-- 3. BMF_TRANS_DESCR
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'BMF_TRANS_DESCR',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- 4. TMP_OVERALL_PEND_SVC_ORDERS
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

-- 5. TMP_ORDER_STATUS_BY_MKT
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

-- 6. UTS_CBOL_FILES  (use UTS_OWNER if your CBOL objects are there)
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

-- 7. UTS_CBOL_DATA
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

-- 8. KPI_NOC_ESCALATION_DATA
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'KPI_NOC_ESCALATION_DATA',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- 9. SYSTEM_AVAILABILITY_WEEKLY
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'SYSTEM_AVAILABILITY_WEEKLY',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- 10. SYSTEM_AVAILABILITY_HIST (if table exists)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'SYSTEM_AVAILABILITY_HIST',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- 11. RECON_KPI_DASH (change ownname if table is in another schema)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        ownname => 'CBS_OWNER',
        tabname => 'RECON_KPI_DASH',
        estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
        method_opt => 'FOR ALL COLUMNS SIZE AUTO',
        degree => 4,
        cascade => TRUE,
        granularity => 'ALL'
    );
END;
/

-- ============================================================================
-- OPTIONAL: GATHER ALL KPI TABLES IN ONE GO (same schema)
-- ============================================================================
/*
SET SERVEROUTPUT ON;
BEGIN
    FOR r IN (
        SELECT 'CBS_OWNER' AS owner, 'PAY_KPI_DASH'                 AS tname FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'BMF'                                   FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'BMF_TRANS_DESCR'                       FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'TMP_OVERALL_PEND_SVC_ORDERS'           FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'TMP_ORDER_STATUS_BY_MKT'               FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'UTS_CBOL_FILES'                        FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'UTS_CBOL_DATA'                         FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'KPI_NOC_ESCALATION_DATA'               FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'SYSTEM_AVAILABILITY_WEEKLY'            FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'SYSTEM_AVAILABILITY_HIST'              FROM DUAL UNION ALL
        SELECT 'CBS_OWNER', 'RECON_KPI_DASH'                       FROM DUAL
    ) LOOP
        BEGIN
            DBMS_STATS.GATHER_TABLE_STATS(r.owner, r.tname,
                estimate_percent => DBMS_STATS.AUTO_SAMPLE_SIZE,
                method_opt => 'FOR ALL COLUMNS SIZE AUTO',
                degree => 4, cascade => TRUE);
            DBMS_OUTPUT.PUT_LINE('OK: ' || r.owner || '.' || r.tname);
        EXCEPTION
            WHEN OTHERS THEN
                DBMS_OUTPUT.PUT_LINE('SKIP/ERR: ' || r.owner || '.' || r.tname || ' - ' || SQLERRM);
        END;
    END LOOP;
END;
/
*/
