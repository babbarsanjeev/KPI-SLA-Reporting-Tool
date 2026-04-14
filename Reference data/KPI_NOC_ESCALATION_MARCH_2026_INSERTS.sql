-- ============================================================
-- KPI_NOC_ESCALATION_DATA - Simple INSERT statements
-- Table: CBS_OWNER.KPI_NOC_ESCALATION_DATA
-- Source: Attached data (10 rows, 2nd–9th Mar 2026)
-- Digital COE Gen AI Team - Amdocs
-- ============================================================
-- Run in Oracle SQL Developer or sqlplus. COMMIT after review.
-- ============================================================

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260302-0015-001', 'External | Flow - Barbados | Observing high count of Data and SMS as co', TO_DATE('2026-03-02', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '12:15 AM', '12:30 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260302-0940-001', 'External | Flow - Barbados | Observing high count for OTHERS in Voice ca', TO_DATE('2026-03-02', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '9:40 AM', '9:55 AM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260302-0750-001', 'External | LLA 5.0 | Observed drop in OCS data', TO_DATE('2026-03-02', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '7:50 AM', '8:00 AM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260302-1220-001', 'External | LLA 5.0 | Observed drop in JScotiaBankNonVoucher, Jea PlatformInMarket JrdOnlineInMarket, JrdOnlineDiaspora, Jea RetailIntraCarib, Jea RetailDiaspora', TO_DATE('2026-03-02', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '12:20 PM', '12:30 PM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260303-0730-001', 'External | LLA 5.0 | Health of Clear Cause D7 Comparison (Script Monitor)', TO_DATE('2026-03-03', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '7:30 AM', '7:50 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260303-1140-001', 'External Flow - Barbados | Observing rise in count of other calls and Le', TO_DATE('2026-03-03', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '11:40 AM', '11:50 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260304-0640-001', 'External Flow - Barbados | High SMS count', TO_DATE('2026-03-04', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '6:40 AM', '6:55 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260307-1258-001', 'External | Flow - Barbados | Observing Drop for SMS', TO_DATE('2026-03-07', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '12:58 PM', '1:05 PM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260308-0837-001', 'External LLA 5.0 | Observed SGU Fluctuation', TO_DATE('2026-03-08', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '8:37 AM', '9:00 AM', 'Saikat', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

INSERT INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS)
VALUES ('noc-20260309-0900-001', 'External | Flow - Barbados | Observing low count for SMS', TO_DATE('2026-03-09', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '9:00 AM', '9:30 AM', 'Pushpendra', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs');

COMMIT;
