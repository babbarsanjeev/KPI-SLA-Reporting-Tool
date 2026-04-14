#!/bin/ksh

. /home/billing/envSetting.env

dbUsr=cbs_owner
dbServ=cust1
dbpwdUtilPasswd=`/home/jboss/bin/dbpwdutil.pl cbs_owner CBS cust1`
instance=CBS

dt=`(date +%y%m%d%H%M%S)`

SUBJECT_MAIL="BizKPIPlatform 1211 report"
#MAIL_TO="BizKPIDatapointsCollection@amdocs.com,nagendra.raushan@amdocs.com,Avnish.Avnish@amdocs.com,Sanjeev.Babbar@amdocs.com,Swadhin.Routray@amdocs.com,Annarajamrithakulandai.Nadar@amdocs.com,samratt@amdocs.com"

MAIL_TO="BizKPIDatapointsCollection@amdocs.com,nagendra.raushan@amdocs.com,Avnish.Avnish@amdocs.com"


cd /staging/billing/scripts/UTS_BILL_AUTO/auto_bill

echo "==================================`date`============================" > /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/MONTH_RCS_KPI_REP.txt

p_count=`sqlplus -s $dbUsr/$dbpwdUtilPasswd@$dbServ << SQLEND
set feedback off
set verify off
set heading off
set linesize 200
set echo off
select count(*) from MON_RCS_KPI_DASH where REPORT_RUN_DATE is null;
quit;
SQLEND`


if [ $p_count -gt 0 ]
then

sqlplus $dbUsr/$dbpwdUtilPasswd@$dbServ @/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/MONTHLY_RCS_KPI_REPORT.sql $dt >>/staging/billing/scripts/UTS_BILL_AUTO/auto_bill/MONTH_RCS_KPI_REP.txt


(cat /home/cbsuser/scripts/BILL_KPI_MAIL.txt ; uuencode BizKPIPlatform_1211_report_$dt.csv  BizKPIPlatform_1211_report_$dt.csv ) | mail -s "${SUBJECT_MAIL}" ${MAIL_TO} -- -f Amdbilling@cwc.com




echo "==================================`date`===Completed===================" >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/MONTH_RCS_KPI_REP.txt 

else

echo " No KPI Data Available , so exiting " >> /staging/billing/scripts/UTS_BILL_AUTO/auto_bill/MONTH_RCS_KPI_REP.txt
exit

fi

