-- ============================================================
-- KPI_NOC_ESCALATION_DATA Table DDL
-- Sanjeev Babbar - Amdocs Digital COE Gen AI Team
-- Created: February 2026
-- Data Source: 27th Jan to 01st Feb 2026.csv
-- ============================================================

-- Drop existing table (if needed - uncomment to use)
-- DROP TABLE CBS_OWNER.KPI_NOC_ESCALATION_DATA;

-- Create Table
CREATE TABLE CBS_OWNER.KPI_NOC_ESCALATION_DATA (
  ID                    VARCHAR2(100) PRIMARY KEY,
  ISSUE                 VARCHAR2(2000) NOT NULL,       -- Issue description
  ENTRY_DATE            DATE NOT NULL,                  -- Date of the escalation
  ACCOUNT               VARCHAR2(50) NOT NULL,          -- e.g., 'LLA 5.0'
  RESPONSIBILITY        VARCHAR2(50) NOT NULL,          -- e.g., 'NAR'
  CAUGHT_BY             VARCHAR2(100) NOT NULL,         -- e.g., 'Monitoring'
  ALERT_TIME            VARCHAR2(20),                   -- Time string e.g., '11:30 PM'
  REPORTED_TIME         VARCHAR2(20),                   -- Time string e.g., '11:38 PM'
  REPORTED_BY           VARCHAR2(100),                  -- Person name e.g., 'Pranav'
  COMMENTS              VARCHAR2(2000),                 -- Additional comments
  ACTIVITY_ON_LLA_SIDE  VARCHAR2(2000),                 -- Activity description
  CREATED_AT            TIMESTAMP DEFAULT SYSTIMESTAMP,
  UPDATED_AT            TIMESTAMP DEFAULT SYSTIMESTAMP
);

-- Create indexes for efficient querying
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_DATE ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ENTRY_DATE);
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_ACCOUNT ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (ACCOUNT);
CREATE INDEX CBS_OWNER.IDX_NOC_ESC_RESP ON CBS_OWNER.KPI_NOC_ESCALATION_DATA (RESPONSIBILITY);

-- ============================================================
-- Data Insert with Duplicate Prevention
-- Source: 27th Jan to 01st Feb 2026.csv (31 records)
-- Uses MERGE to avoid duplicate entries based on ISSUE + ENTRY_DATE + ALERT_TIME
-- ============================================================

-- Record 1: 2nd Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260102-2330-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260102-2330-001', 'External | LLA 5.0 | Critical | Health of Clear Cause D7 Comparison (Script Monitor) is critical.', TO_DATE('2026-01-02', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '11:30 PM', '11:38 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 2: 3rd Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260103-1810-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260103-1810-001', 'External | LLA 5.0 | Critical | Health of Clear Cause D7 Comparison (Script Monitor) is critical.', TO_DATE('2026-01-03', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '6:10 PM', '6:20 PM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 3: 3rd Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260103-2120-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260103-2120-001', 'External | Flow Barbados | Critical | Unable to connect Barbados ME', TO_DATE('2026-01-03', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '9:20 PM', '9:25 PM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 4: 5th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260105-0057-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260105-0057-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Observing less calls as compared to last week', TO_DATE('2026-01-05', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '12:57 AM', '1:00 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 5: 8th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260108-0900-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260108-0900-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Health of Clear Cause D7 Comparison (Script Monitor) is critical.', TO_DATE('2026-01-08', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '9:00 AM', '9:10 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 6: 9th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260109-0200-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260109-0200-001', 'External | Critical | Flow - Barbados | Observing drop in SMS count', TO_DATE('2026-01-09', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '2:00 AM', '2:10 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 7: 9th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260109-0340-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260109-0340-001', 'External | LLA 5.0 -- Jamaica | Observed SGU and DTR fluctuation', TO_DATE('2026-01-09', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:40 AM', '3:50 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 8: 9th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260109-1245-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260109-1245-001', 'External | Critical | Flow - Barbados | Not Observing Recharges for Scotia Bank', TO_DATE('2026-01-09', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '12:45 PM', '1:00 PM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 9: 9th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260109-2345-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260109-2345-001', 'External | LLA 5.0 | Critical | Not Observing Recharges for scotiaBank', TO_DATE('2026-01-09', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '11:45 PM', '11:50 PM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 10: 13th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260113-1957-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260113-1957-001', 'External | LLA 5.0 -- Jamaica | Observed SGU and DTR fluctuation', TO_DATE('2026-01-13', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '7:57 PM', '8:10 PM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 11: 15th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260115-0330-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260115-0330-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Observing high count of SMS as compared to last week', TO_DATE('2026-01-15', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:30 AM', '4:00 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 12: 16th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260116-1243-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260116-1243-001', 'External | Flow- Barbados | Observing spike in Voice Calls Others', TO_DATE('2026-01-16', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '12:43 PM', '12:47 PM', 'Saikat', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 13: 16th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260116-1133-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260116-1133-001', 'External | LLA 5.0 | Critical | Less Recharges for scotia Bank', TO_DATE('2026-01-16', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '11:33 AM', '12:30 PM', 'Saikat', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 14: 17th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260117-1400-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260117-1400-001', 'External | LLA 5.0 | Critical | Less Recharges for scotia Bank', TO_DATE('2026-01-17', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '2:00 PM', '2:30 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 15: 17th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260117-1445-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260117-1445-001', 'EXTERNAL | Flow- Barbados | Not observing Scotia Bank Recharges', TO_DATE('2026-01-17', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '2:45 PM', '3:30 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 16: 16th Jan 2026 (another entry)
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260116-1540-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260116-1540-001', 'EXTERNAL | Flow- Barbados | Observing drop in Recharges for EAPlatformMarket', TO_DATE('2026-01-16', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '3:40 PM', '3:50 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 17: 19th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260119-1540-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260119-1540-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Observing High Error Count for Calls', TO_DATE('2026-01-19', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:40 PM', '3:45 PM', 'Zain', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 18: 20th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260120-0230-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260120-0230-001', 'External | Flow - Barbados | Observing less SMS as compared to last week', TO_DATE('2026-01-20', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '2:30 AM', '2:45 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 19: 20th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260120-0420-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260120-0420-001', 'External | Flow - Dutch Caribbean | Critical | Not Observing BOL Recharges', TO_DATE('2026-01-20', 'YYYY-MM-DD'), 'DC', 'NAR', 'Monitoring', '4:20 AM', '4:20 AM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 20: 20th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260120-1430-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260120-1430-001', 'External | Flow - Barbados | High Traffic for Data & SMS', TO_DATE('2026-01-20', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '2:30 PM', '2:40 PM', 'Zain', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 21: 21st Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260121-0345-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260121-0345-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Observing sudden increase in SMS count', TO_DATE('2026-01-21', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:45 AM', '3:55 AM', 'Anuj', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 22: 22nd Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260122-1724-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260122-1724-001', 'External | LLA 5.0 | Observed DTR and SGU Fluctuation', TO_DATE('2026-01-22', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '5:24 PM', '5:25 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 23: 22nd Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260122-2040-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260122-2040-001', 'External | Barbados | Observed drop in Data', TO_DATE('2026-01-22', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '8:40 PM', '8:50 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 24: 24th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260124-1531-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260124-1531-001', 'External | LLA 5.0 | Observed DTR and SGU Fluctuation', TO_DATE('2026-01-24', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '3:31 PM', '3:35 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 25: 25th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260125-1045-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260125-1045-001', 'External | Flow - Barbados | Low Traffic for SMS', TO_DATE('2026-01-25', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '10:45 AM', '10:50 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 26: 29th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260129-1530-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260129-1530-001', 'External | Flow - Barbados | Low Count for SMS and Data', TO_DATE('2026-01-29', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '3:30 PM', '3:40 PM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 27: 29th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260129-2040-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260129-2040-001', 'External | Flow-Dutch Caribbean | Critical | Not observing recharges for BOL', TO_DATE('2026-01-29', 'YYYY-MM-DD'), 'DC', 'NAR', 'Monitoring', '8:40 PM', '8:50 PM', 'Pranav', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 28: 30th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260130-0500-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260130-0500-001', 'External | LLA 5.0 | Critical | Not observing Scotia Bank Recharges', TO_DATE('2026-01-30', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '5:00 AM', '5:10 AM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 29: 30th Jan 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260130-0745-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260130-0745-001', 'External | Flow - Barbados | Observing Low Data | Rise in other calls', TO_DATE('2026-01-30', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '7:45 AM', '7:55 AM', 'Abdul', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 30: 2nd Feb 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260202-1040-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260202-1040-001', 'External | Flow - Barbados | High Traffic for Data & SMS', TO_DATE('2026-02-02', 'YYYY-MM-DD'), 'Barbados', 'NAR', 'Monitoring', '10:40 AM', '11:00 AM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

-- Record 31: 2nd Feb 2026
MERGE INTO CBS_OWNER.KPI_NOC_ESCALATION_DATA t
USING (SELECT 'noc-20260202-1220-001' AS ID FROM DUAL) s ON (t.ID = s.ID)
WHEN NOT MATCHED THEN INSERT (ID, ISSUE, ENTRY_DATE, ACCOUNT, RESPONSIBILITY, CAUGHT_BY, ALERT_TIME, REPORTED_TIME, REPORTED_BY, COMMENTS, ACTIVITY_ON_LLA_SIDE)
VALUES ('noc-20260202-1220-001', 'External | Flow - LLA 5.0 Jamaica | Critical | Health of Clear Cause D7 Comparison (Script Monitor) is critical.', TO_DATE('2026-02-02', 'YYYY-MM-DD'), 'LLA 5.0', 'NAR', 'Monitoring', '12:20 PM', '12:30 PM', 'Aryan', 'Reported mgs, and also dropped mail to LLA after confirmation with Mgs', NULL);

COMMIT;

-- ============================================================
-- Verification Queries
-- ============================================================

-- Total record count
SELECT COUNT(*) as TOTAL_RECORDS FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA;

-- Summary by Account
SELECT ACCOUNT, COUNT(*) as COUNT 
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA 
GROUP BY ACCOUNT 
ORDER BY COUNT DESC;

-- Summary by Reported By
SELECT REPORTED_BY, COUNT(*) as COUNT 
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA 
GROUP BY REPORTED_BY 
ORDER BY COUNT DESC;

-- Date range
SELECT 
  TO_CHAR(MIN(ENTRY_DATE), 'DD-Mon-YYYY') as EARLIEST_DATE,
  TO_CHAR(MAX(ENTRY_DATE), 'DD-Mon-YYYY') as LATEST_DATE
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA;

-- View all data
SELECT 
  ID,
  SUBSTR(ISSUE, 1, 60) as ISSUE_SHORT,
  TO_CHAR(ENTRY_DATE, 'DD-Mon-YYYY') as DATE_FORMATTED,
  ACCOUNT,
  CAUGHT_BY,
  ALERT_TIME,
  REPORTED_TIME,
  REPORTED_BY
FROM CBS_OWNER.KPI_NOC_ESCALATION_DATA
ORDER BY ENTRY_DATE, ALERT_TIME;
