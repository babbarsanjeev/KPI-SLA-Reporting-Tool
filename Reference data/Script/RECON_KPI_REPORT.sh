#!/bin/ksh

. /home/billing/envSetting.env

dbUsr=cbs_owner
dbServ=cust1
dbpwdUtilPasswd=`/home/jboss/bin/dbpwdutil.pl cbs_owner CBS cust1`
instance=CBS

dt=`(date +%y%m%d%H%M%S)`

SUBJECT_MAIL="BizKPIPlatform 1211 report"
MAIL_TO="BizKPIDatapointsCollection@amdocs.com,nagendra.raushan@amdocs.com,Avnish.Avnish@amdocs.com,Sanjeev.Babbar@amdocs.com,Swadhin.Routray@amdocs.com,Annarajamrithakulandai.Nadar@amdocs.com,samratt@amdocs.com"

#MAIL_TO="nagendra.raushan@amdocs.com"


cd /staging/billing/scripts/UTS_BILL_AUTO/auto_bill

echo "==================================`date`============================" > /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REP.txt

sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REP.txt

--set feedback off
set verify off
set heading off
set linesize 200
set echo off

drop table tmp_cure_gt_15days;

create table tmp_cure_gt_15days as
select ah.* from arm_history ah,ARM_CLCTBL_MASTER acm 
where ah.account_no =acm.account_no
and ah.ENTRY_DATE between  sysdate-30 and sysdate-15
and ah.MILESTONE in (12,13,16,34)
and ah.account_no not in 
(
select  ah.account_no from arm_history ah,ARM_CLCTBL_MASTER acm 
where ah.account_no =acm.account_no
and ah.ENTRY_DATE >= sysdate-15
and ah.MILESTONE in (12,13,16,34)
);

delete from ARM_CLCTBL_MASTER where account_no in
(
select account_no from tmp_cure_gt_15days
);

commit;

insert into   ARM_CLCTBL_MASTER  acm
select  sysdate instert_date ,ac.*from arm_collectable ac where ac.account_no  not in (select account_no from ARM_CLCTBL_MASTER);
commit;

drop table tmp_pay_tot_data;

create table tmp_pay_tot_data as
 select  b.account_no,b.TRANS_AMT,ltrim(b.TRANS_AMT,0) trans_amt1,b.PAYMENT_DATE,b.BMF_TRANS_TYPE
from uts_cbol_files@ctlg a , uts_cbol_data@ctlg b
where trunc(a.create_dt)  between trunc(sysdate-7) and trunc(sysdate-1)
and a.file_id = b.file_id  
and b.status_msg not in ('Recharge success!','Recharge failed!')
and b.account_no in (select account_no from ARM_CLCTBL_MASTER);

drop table tmp_cbol_payment_failure;

create table tmp_cbol_payment_failure as
select  b.account_no,b.TRANS_AMT,ltrim(b.TRANS_AMT,0) trans_amt1,b.PAYMENT_DATE,b.BMF_TRANS_TYPE
from uts_cbol_files@ctlg a , uts_cbol_data@ctlg b
where trunc(a.create_dt)   between trunc(sysdate-7) and trunc(sysdate-1)
and a.file_id = b.file_id  and b.status  != 0
and b.status_msg in ('Payment failed!','Valid CBS account. check liability redirection rules')
and b.account_no in (select account_no from ARM_CLCTBL_MASTER);

drop table tmp_actual_failure_acct;

create table tmp_actual_failure_acct as
select c.EXTERNAL_ID,c.	ACCOUNT_NO,t.TRANS_AMT1 TRANS_AMT,	t.BMF_TRANS_TYPE,to_date(t.PAYMENT_DATE,'yyyymmdd') TRANS_DATE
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
);

delete from tmp_pay_tot_data 
where (ACCOUNT_NO, TRANS_AMT1,  PAYMENT_DATE, BMF_TRANS_TYPE) in
(
select ACCOUNT_NO, TRANS_AMT,to_char(TRANS_DATE,'yyyymmdd'),BMF_TRANS_TYPE from tmp_actual_failure_acct
);
commit;

drop table tmp_cb_elig_acct;

create table tmp_cb_elig_acct  as
select account_no,sum(balance_due)/100  balance_due from cmf_balance where account_no in
(
select distinct account_no from tmp_pay_tot_data
)
group by account_no
having sum(balance_due)/100 <10
;


----------------------------------Dash Queries ----------------

insert into RECON_KPI_DASH 
select  trunc(sysdate-7),trunc(sysdate-1),count(*) ,0,0,0,0,null
from tmp_cb_elig_acct ;
commit;

update RECON_KPI_DASH set FAILURE_CNT=
(  select count(*) from cmf where account_no in
 ( select account_no from tmp_cb_elig_acct  ) and collection_indicator=1
 ) 
 where trunc(from_date)=trunc(sysdate-7);
commit;

update RECON_KPI_DASH set SUCCESS_CNT=TOT_COUNT-FAILURE_CNT
 where trunc(from_date)=trunc(sysdate-7);

update RECON_KPI_DASH set SUCCESS_PER=trunc(SUCCESS_CNT*100/TOT_COUNT,2)
 where trunc(from_date)=trunc(sysdate-7);

update RECON_KPI_DASH set FAIL_PER=trunc(FAILURE_CNT*100/TOT_COUNT,2)
 where trunc(from_date)=trunc(sysdate-7);

commit;

SQLEND


p_count=`sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND
set feedback off
set verify off
set heading off
set linesize 200
set echo off
select count(*) from RECON_KPI_DASH where REPORT_RUN_DATE is null;
quit;
SQLEND`

s_count=`sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND
set feedback off
set verify off
set heading off
set linesize 200
set echo off
select ceil(SUCCESS_PER) from RECON_KPI_DASH where REPORT_RUN_DATE is null;
quit;
SQLEND`

#exit

if [ $p_count -gt 0 -a $s_count -gt 99 ]
then

sqlplus $dbUsr/$dbpwdUtilPasswd@$dbServ @/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REPORT.sql $dt >>/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REP.txt


(cat /home/cbsuser/scripts/BILL_KPI_MAIL.txt ; uuencode BizKPIPlatform_1211_report_$dt.csv  BizKPIPlatform_1211_report_$dt.csv ) | mail -s "${SUBJECT_MAIL}" ${MAIL_TO} -- -f Amdbilling@cwc.com




echo "==================================`date`===Completed===================" >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REP.txt 

else

echo " No KPI Data Available , so exiting " >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/RECON_KPI_REP.txt
exit

fi

