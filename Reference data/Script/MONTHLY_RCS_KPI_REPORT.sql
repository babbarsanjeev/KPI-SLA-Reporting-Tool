SET UNDERLINE OFF
SET ECHO OFF
SET WRAP OFF
SET PAGESIZE 0
SET LINES 2500
SET TRIM ON
set trimout on
set verify OFF
set trimspool on
set feedback off
SET TERM off
set heading off

update MON_RCS_KPI_DASH set REPORT_RUN_DATE=sysdate where REPORT_RUN_DATE is null;
commit;


column tm new_value dt3 noprint
select to_char(sysdate,'YYMMDDHH24MISS') tm from dual;
prompt &dt3

spool /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/BizKPIPlatform_1211_report_&1..csv

select 'ACCOUNT_KPI_ID,RESULT_TYPE,VALUE,START_DATE,END_DATE,REPORT_RUN_DATE'
from dual;

select ACCOUNT_KPI_ID||','||RESULT_TYPE||','||VALUES_1||','||START_DATE||','||END_DATE||','||to_char(REPORT_RUN_DATE ,'DD-MON-YY HH24:MI:SS')
from MON_RCS_KPI_DASH where trunc(REPORT_RUN_DATE)=trunc(sysdate);

spool off;

exit;

