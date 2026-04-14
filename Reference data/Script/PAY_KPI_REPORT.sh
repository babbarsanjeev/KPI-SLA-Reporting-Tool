#!/bin/ksh

. /home/billing/envSetting.env

dbUsr=cbs_owner
dbServ=cust1
dbpwdUtilPasswd=`/home/jboss/bin/dbpwdutil.pl cbs_owner CBS cust1`
instance=CBS

dt=`(date +%y%m%d%H%M%S)`

SUBJECT_MAIL="BizKPIPlatform 1211 report"
MAIL_TO="BizKPIDatapointsCollection@amdocs.com,nagendra.raushan@amdocs.com,Avnish.Avnish@amdocs.com,Sanjeev.Babbar@amdocs.com,Swadhin.Routray@amdocs.com,Annarajamrithakulandai.Nadar@amdocs.com,samratt@amdocs.com"

##MAIL_TO="nagendra.raushan@amdocs.com,Avnish.Avnish@amdocs.com"


cd /staging/billing/scripts/UTS_BILL_AUTO/auto_bill

echo "==================================`date`============================" > /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REP.txt

sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REP.txt

--set feedback off
set verify off
set heading off
set linesize 200
set echo off

insert into PAY_KPI_DASH 
select  trunc(sysdate-7),trunc(sysdate-1),count(*) ,0,0,0,0,null
from uts_cbol_files@ctlg a , uts_cbol_data@ctlg b  
where TRUNC(a.create_dt)  between trunc(sysdate-7) and trunc(sysdate-1)   
and a.file_id = b.file_id  
and b.status_msg not in ('Recharge success!','Recharge failed!');

commit;

drop table tmp_cbol_payment_failure;


create table tmp_cbol_payment_failure as
select  b.account_no,b.TRANS_AMT,ltrim(b.TRANS_AMT,0) trans_amt1,b.PAYMENT_DATE,b.BMF_TRANS_TYPE
from uts_cbol_files@ctlg a , uts_cbol_data@ctlg b  
where TRUNC(a.create_dt)  between trunc(sysdate-7) and trunc(sysdate-1)   
and a.file_id = b.file_id  and b.status  != 0   
and b.status_msg in ('Payment failed!','Valid CBS account. check liability redirection rules');

--- Actual failure
update PAY_KPI_DASH set FAILURE_CNT=
(
select count(*)
from tmp_cbol_payment_failure t,customer_id_acct_map c
where t.account_no=c.account_no
and c.external_id_type=11
and t.account_no not in
(
select t.account_no
from bmf b,tmp_cbol_payment_failure t
where b.account_no=t.account_no
and b.TRANS_AMOUNT=t.TRANS_AMT1
and b.BMF_TRANS_TYPE=t.BMF_TRANS_TYPE
and to_char(TRANS_DATE,'YYYYMMDD')=t.PAYMENT_DATE
))
where REPORT_RUN_DATE is null;
commit;

update PAY_KPI_DASH set SUCCESS_CNT=TOT_COUNT-FAILURE_CNT
where REPORT_RUN_DATE is null;

update PAY_KPI_DASH set SUCCESS_PER=trunc(SUCCESS_CNT*100/TOT_COUNT,2)
where REPORT_RUN_DATE is null;

update PAY_KPI_DASH set FAIL_PER=trunc(FAILURE_CNT*100/TOT_COUNT,2)
where REPORT_RUN_DATE is null;

commit;

SQLEND


p_count=`sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND
set feedback off
set verify off
set heading off
set linesize 200
set echo off
select count(*) from PAY_KPI_DASH where REPORT_RUN_DATE is null;
quit;
SQLEND`


if [ $p_count -gt 0 ]
then

sqlplus $dbUsr/$dbpwdUtilPasswd@$dbServ @/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REPORT.sql $dt >>/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REP.txt


(cat /home/cbsuser/scripts/BILL_KPI_MAIL.txt ; uuencode BizKPIPlatform_1211_report_$dt.csv  BizKPIPlatform_1211_report_$dt.csv ) | mail -s "${SUBJECT_MAIL}" ${MAIL_TO} -- -f Amdbilling@cwc.com




echo "==================================`date`===Completed===================" >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REP.txt 

else

echo " No KPI Data Available , so exiting " >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/PAY_KPI_REP.txt
exit

fi

