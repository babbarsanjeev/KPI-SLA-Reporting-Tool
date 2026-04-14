-- ============================================================
-- KPI_NOC_ESCALATION_DATA - INSERT statements from attached data
-- Table: CBS_OWNER.KPI_NOC_ESCALATION_DATA
-- Source: Attached KPI_NOC_ESCALATION_DATA (12 rows, Feb 2026)
-- ============================================================

-- Row 1: 16-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260216-0940-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Health of Clear Cause D7 Compar', TO_DATE('2026-02-16', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '9:40 AM', '9:50 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 2: 17-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260217-0353-001', 'External | Flow - LLA 5.0 | Observing less calls for INCOMING_TPPS_CALL_Nor', TO_DATE('2026-02-17', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:53 AM', '4:00 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 3: 18-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260218-0930-001', 'SR12881117 || External | Flow - LLA 5.0 Jamaica | Critical | Health of Clear Ca', TO_DATE('2026-02-18', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '9:30 AM', '9:40 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 4: 18-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260218-1020-001', 'External | Flow - Barbados | Rise in Other Calls & High Data Traffic', TO_DATE('2026-02-18', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '10:20 AM', '10:40 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 5: No date/account in source - using ENTRY_DATE 2026-02-22, ACCOUNT LLA 5.0, NAR, Monitoring to satisfy NOT NULL
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1200-001', 'External | LLA 5.0 | Health of Clear Cause D7 Comparison is critical', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', NULL, NULL, NULL, NULL);

-- Row 6: No date/account in source - using ENTRY_DATE 2026-02-22, ACCOUNT LLA 5.0 (Jamaica), NAR, Monitoring to satisfy NOT NULL
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1201-001', 'NETWORK_FWD_OPPS/TPPS_Recovery_timer_expired_Jamaica', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', NULL, NULL, NULL, NULL);

-- Row 7: 20-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260220-1001-001', 'OUTGOING_OPPS_CALL_Recovery_timer_expired_Jamaica', TO_DATE('2026-02-20', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '10:01 AM', '10:13 AM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 8: 20-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260220-2320-001', 'External | Flow - Barbados | Observing less data and sms as compared to last', TO_DATE('2026-02-20', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '11:20 PM', '11:25 PM', 'Pinky', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 9: 22-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1739-001', 'External | LLA 5.0 | Observed drop in Network Call forwarding/Volte-Call/Caym', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '5:39 PM', '5:42 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 10: 22-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1600-001', 'External | Flow - LLA 5.0 | network call forwarding', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '4:00 PM', '4:05 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 11: 22-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1634-001', 'External | Flow - LLA 5.0 | outgoing call', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '4:34 PM', '4:44 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

-- Row 12: 22-Feb-2026
INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260222-1900-001', 'External | Flow - Barbados | voice call discrepancy', TO_DATE('2026-02-22', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '7:00 PM', '7:34 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

COMMIT;
