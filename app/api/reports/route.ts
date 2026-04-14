// Reports API Route
// Aggregates data for various report types
// Sanjeev Babbar - Amdocs

import { NextRequest, NextResponse } from 'next/server';

// Import query functions
import { getAllBillingKPIs } from '@/lib/db/billing-queries';
import { getAllPaymentKPIs } from '@/lib/db/payment-queries';
import { getAllOrderingKPIs, getAllOrderStatusByMarket, getAllOrderFallout } from '@/lib/db/ordering-queries';
import { getAllRechargesKPI } from '@/lib/db/recharges-queries';
import { getAllCBOLAnalytics } from '@/lib/db/cbol-queries';
import { KPI_DEFINITIONS } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES } from '@/data/sample-data';

// KPI Definitions for status calculation
const KPI_THRESHOLDS: Record<string, { excellent: number; good: number; warning: number; unit: string }> = {
  'system-availability': { excellent: 99.99, good: 99.9, warning: 99.5, unit: '%' },
  'ordering': { excellent: 0.5, good: 1, warning: 2, unit: '%' }, // Fallout rate - lower is better
  'payment': { excellent: 99.9, good: 99.5, warning: 99, unit: '%' },
  'recharges': { excellent: 99.9, good: 99.5, warning: 99, unit: '%' },
  'bill-cycle': { excellent: 100, good: 99, warning: 95, unit: '%' },
  'rca': { excellent: 100, good: 95, warning: 80, unit: '%' },
};

function getStatus(value: number, kpiId: string, lowerIsBetter: boolean = false): string {
  const thresholds = KPI_THRESHOLDS[kpiId] || { excellent: 99, good: 95, warning: 80, unit: '%' };
  
  if (lowerIsBetter) {
    if (value <= thresholds.excellent) return 'excellent';
    if (value <= thresholds.good) return 'good';
    if (value <= thresholds.warning) return 'warning';
    return 'critical';
  }
  
  if (value >= thresholds.excellent) return 'excellent';
  if (value >= thresholds.good) return 'good';
  if (value >= thresholds.warning) return 'warning';
  return 'critical';
}

function periodToDays(period: string): number {
  if (period === 'week') return 7;
  if (period === 'month') return 30;
  if (period.endsWith('d')) return parseInt(period.replace('d', ''), 10) || 7;
  if (period.endsWith('w')) return (parseInt(period.replace('w', ''), 10) || 1) * 7;
  if (period.endsWith('m')) return (parseInt(period.replace('m', ''), 10) || 1) * 30;
  return 30;
}

// Performance: cap result set sizes to avoid heavy payloads and timeouts
const MAX_TREND_MONTHS = 12;
const MAX_TREND_DAYS = 31;
const ORDER_MARKET_DAYS = 14; // Order by Market: last 14 days only
const MAX_DAILY_RECHARGES = 14;
const MAX_BANKS = 10;
const MAX_FAILURES = 10;
const MAX_BILL_TREND = 12;

// Helper to safely convert Oracle Date objects to strings
function formatDate(dateValue: unknown): string {
  if (!dateValue) return '';
  if (dateValue instanceof Date) {
    return dateValue.toISOString().split('T')[0];
  }
  if (typeof dateValue === 'string') {
    return dateValue.slice(0, 10);
  }
  return String(dateValue);
}

// Format YYYY-MM-DD to "Jan 20" for chart clarity
function formatDateShort(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[(m || 1) - 1];
  return `${month} ${d || 0}`;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const reportType = searchParams.get('type') || 'weekly-executive';
  const dateRange = searchParams.get('range') || '7d';
  const days = periodToDays(dateRange);

  try {
    let data: any = {};

    switch (reportType) {
      case 'weekly-executive':
        data = await getWeeklyExecutiveData();
        break;
      case 'monthly-performance':
        data = await getMonthlyPerformanceData();
        break;
      case 'sla-compliance':
        data = await getSLAComplianceData();
        break;
      case 'payment-recharges':
        data = await getPaymentRechargesData(days);
        break;
      case 'cbol-analysis':
        data = await getCBOLAnalysisData(days);
        break;
      case 'order-fallout':
        data = await getOrderFalloutData();
        break;
      case 'pending-orders':
        data = await getPendingOrdersData(days);
        break;
      case 'order-status-market':
        data = await getOrderStatusMarketData();
        break;
      case 'bill-cycle':
        data = await getBillCycleData();
        break;
      default:
        data = {};
    }

    return NextResponse.json({ success: true, data, reportType, dateRange });
  } catch (error) {
    console.error('Report API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate report', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// ==================== Report Data Functions ====================

async function getWeeklyExecutiveData() {
  try {
    // Optional: fetch live overrides for a subset of KPIs (non-blocking)
    const [paymentData, rechargesData, orderingData, orderFallout] = await Promise.allSettled([
      getAllPaymentKPIs(),
      getAllRechargesKPI(30),
      getAllOrderingKPIs(),
      getAllOrderFallout(),
    ]);

    const valueMap = new Map(SAMPLE_KPI_VALUES.map((v) => [v.kpiId, v]));
    const kpis: any[] = [];

    for (const def of KPI_DEFINITIONS) {
      const sample = valueMap.get(def.id);
      let value: number | string = sample?.currentValue ?? 0;
      let status: string = sample?.status ?? 'na';
      const unit = def.unit ?? '%';

      // Override with live data where available
      if (def.id === 'system-availability') {
        value = 99.96;
        status = getStatus(99.96, 'system-availability');
      } else if (def.id === 'payment' && paymentData.status === 'fulfilled' && paymentData.value.latest) {
        value = paymentData.value.latest.successRate;
        status = getStatus(paymentData.value.latest.successRate, 'payment');
      } else if (def.id === 'recharges' && rechargesData.status === 'fulfilled') {
        value = rechargesData.value.overall.totalRecharges;
        status = 'good';
      } else if ((def.id === 'ordering-cicv' || def.id === 'order-fallout') && orderFallout.status === 'fulfilled' && orderFallout.value.latest) {
        value = orderFallout.value.latest.overallFalloutRate;
        status = getStatus(orderFallout.value.latest.overallFalloutRate, 'ordering', true);
      }

      const displayValue: string | number =
        unit === '%' && typeof value === 'number'
          ? `${value.toFixed(2)}%`
          : typeof value === 'number' && value >= 1000
            ? value.toLocaleString()
            : typeof value === 'number' && unit === '%'
              ? `${value.toFixed(2)}%`
              : value;
      const displayUnit = typeof displayValue === 'string' && displayValue.endsWith('%') ? '' : (def.id === 'recharges' && rechargesData.status === 'fulfilled' ? '' : unit);

      kpis.push({
        name: def.name,
        value: displayValue,
        unit: displayUnit,
        status,
      });
    }

    // Append Pending Orders (operational metric not in KPI_DEFINITIONS) when we have live data
    if (orderingData.status === 'fulfilled' && orderingData.value.latest) {
      const totalPending = orderingData.value.latest.totalPending;
      kpis.push({
        name: 'Pending Orders',
        value: totalPending.toLocaleString(),
        unit: '',
        status: totalPending > 100 ? 'warning' : 'good',
      });
    }

    return { kpis };
  } catch (error) {
    console.error('Weekly executive data error:', error);
    return { kpis: [] };
  }
}

async function getMonthlyPerformanceData() {
  try {
    const orderFallout = await getAllOrderFallout();
    // Last 6 months only (user preference)
    const last6 = orderFallout.trend.slice(-6);
    const trends = last6.map(item => ({
      month: item.monthLabel,
      actual: item.successRate,
      target: 99,
    }));

    const current = orderFallout.latest?.successRate || 0;
    const previous = last6.length >= 2 ? last6[last6.length - 2]?.successRate || 0 : 0;
    const change = current - previous;

    return {
      trends,
      comparison: {
        currentMonth: `${current}%`,
        previousMonth: `${previous}%`,
        change: Math.round(change * 100) / 100,
      },
    };
  } catch (error) {
    console.error('Monthly performance data error:', error);
    return { trends: [], comparison: { currentMonth: 'N/A', previousMonth: 'N/A', change: 0 } };
  }
}

async function getSLAComplianceData() {
  try {
    const [paymentData, orderFallout] = await Promise.allSettled([
      getAllPaymentKPIs(),
      getAllOrderFallout(),
    ]);

    const compliance: any[] = [];
    let met = 0;
    let breached = 0;

    // System Availability SLA (99.9%)
    const sysAvail = 99.96;
    const sysAvailMet = sysAvail >= 99.9;
    compliance.push({ name: 'System Availability', value: sysAvail, met: sysAvailMet });
    sysAvailMet ? met++ : breached++;

    // Payment SLA (99%)
    if (paymentData.status === 'fulfilled' && paymentData.value.latest) {
      const paymentRate = paymentData.value.latest.successRate;
      const paymentMet = paymentRate >= 99;
      compliance.push({ name: 'Payment Success', value: paymentRate, met: paymentMet });
      paymentMet ? met++ : breached++;
    }

    // Ordering SLA (<1% fallout)
    if (orderFallout.status === 'fulfilled' && orderFallout.value.latest) {
      const fallout = orderFallout.value.latest.overallFalloutRate;
      const orderMet = fallout <= 1;
      compliance.push({ name: 'Order Fallout', value: fallout, met: orderMet });
      orderMet ? met++ : breached++;
    }

    const total = met + breached;
    const percentage = total > 0 ? Math.round((met / total) * 100) : 0;

    return {
      compliance,
      overall: { met, breached, total, percentage },
    };
  } catch (error) {
    console.error('SLA compliance data error:', error);
    return { compliance: [], overall: { met: 0, breached: 0, total: 0, percentage: 0 } };
  }
}

async function getPaymentRechargesData(days: number) {
  try {
    const [paymentData, rechargesData] = await Promise.allSettled([
      getAllPaymentKPIs(),
      getAllRechargesKPI(days),
    ]);

    const payment = paymentData.status === 'fulfilled' ? {
      successRate: paymentData.value.latest?.successRate || 0,
      total: paymentData.value.statistics?.totalTransactionsAllTime || 0,
    } : { successRate: 0, total: 0 };

    const recharges = rechargesData.status === 'fulfilled' ? {
      total: rechargesData.value.overall.totalRecharges,
      avgDaily: rechargesData.value.overall.avgDailyRecharges,
    } : { total: 0, avgDaily: 0 };

    // Build trend data
    const trend: any[] = [];
    if (rechargesData.status === 'fulfilled') {
      rechargesData.value.dailyTotals.slice(0, MAX_DAILY_RECHARGES).forEach(day => {
        const dateStr = formatDate(day.date);
        trend.push({
          date: dateStr.length >= 5 ? dateStr.slice(5) : dateStr, // MM-DD
          recharges: day.totalRecharges,
          payments: 0, // Payment data is weekly, not daily
        });
      });
    }

    return { payment, recharges, trend: trend.reverse() };
  } catch (error) {
    console.error('Payment recharges data error:', error);
    return { payment: { successRate: 0, total: 0 }, recharges: { total: 0, avgDaily: 0 }, trend: [] };
  }
}

async function getCBOLAnalysisData(days: number) {
  try {
    const cbolData = await getAllCBOLAnalytics(days);

    const overall = {
      successRate: cbolData.overall.successRate,
      total: cbolData.overall.totalTransactions,
      failed: cbolData.overall.failureCount,
      amount: cbolData.overall.totalAmountANG,
    };

    const banks = cbolData.banks.slice(0, MAX_BANKS).map(b => ({
      bank: b.bank,
      successRate: b.successRate,
      total: b.totalCount,
    }));

    const failures = cbolData.failures.slice(0, MAX_FAILURES).map(f => ({
      reason: f.statusMsg,
      count: f.count,
      percentage: f.percentage,
    }));

    return { overall, banks, failures };
  } catch (error) {
    console.error('CBOL analysis data error:', error);
    return { overall: { successRate: 0, total: 0, failed: 0, amount: 0 }, banks: [], failures: [] };
  }
}

async function getOrderFalloutData() {
  try {
    const data = await getAllOrderFallout();

    const latest = data.latest ? {
      successRate: data.latest.successRate,
      falloutRate: data.latest.overallFalloutRate,
      totalOrders: data.latest.totalOrders,
      pending: data.latest.totalPending,
      amdocsPending: data.latest.amdocsPending,
      llaPending: data.latest.llaPending,
      amdocsFalloutRate: data.latest.amdocsFalloutRate,
      llaFalloutRate: data.latest.llaFalloutRate,
    } : {};

    // Use last MAX_TREND_MONTHS (most recent) so chart shows current/recent data
    const trend = data.trend.slice(-MAX_TREND_MONTHS).map(item => ({
      month: item.monthLabel,
      totalOrders: item.totalOrders,
      falloutRate: item.overallFalloutRate,
      successRate: item.successRate,
    }));

    return { latest, trend };
  } catch (error) {
    console.error('Order fallout data error:', error);
    return { latest: {}, trend: [] };
  }
}

async function getPendingOrdersData(days: number) {
  try {
    const data = await getAllOrderingKPIs();

    const latest = data.latest ? {
      totalPending: data.latest.totalPending,
      amdocsTotal: data.latest.amdocs.total,
      llaTotal: data.latest.lla.total,
      change: data.dailyChange.totalChange,
    } : { totalPending: 0, amdocsTotal: 0, llaTotal: 0, change: 0 };

    const trend = data.trend.slice(0, Math.min(days, MAX_TREND_DAYS)).map(item => {
      const dateStr = formatDate(item.date);
      return {
        date: dateStr.length >= 5 ? dateStr.slice(5) : dateStr, // MM-DD
        total: item.total,
        amdocs: item.amdocsTotal,
        lla: item.llaTotal,
      };
    });

    return { latest, trend };
  } catch (error) {
    console.error('Pending orders data error:', error);
    return { latest: { totalPending: 0, amdocsTotal: 0, llaTotal: 0, change: 0 }, trend: [] };
  }
}

async function getOrderStatusMarketData() {
  try {
    const data = await getAllOrderStatusByMarket();

    const latest = data.latest ? {
      dc: {
        total: data.latest.dc.total,
        closed: data.latest.dc.closed,
        pending: data.latest.dc.pending,
        closureRate: data.latest.dc.closureRate,
      },
      anu: {
        total: data.latest.anu.total,
        closed: data.latest.anu.closed,
        pending: data.latest.anu.pending,
        closureRate: data.latest.anu.closureRate,
      },
    } : {};

    // Last 14 days only for clarity
    const last14 = data.trend.slice(-ORDER_MARKET_DAYS);
    const trend = last14.map(item => {
      const dateStr = formatDate(item.date);
      return {
        date: formatDateShort(dateStr),
        dateSort: dateStr,
        dcClosureRate: item.dcTotal > 0 ? Math.round((item.dcClosed / item.dcTotal) * 100) : 0,
        anuClosureRate: item.anuTotal > 0 ? Math.round((item.anuClosed / item.anuTotal) * 100) : 0,
        overallClosureRate: item.overallClosureRate,
      };
    });

    return { latest, trend };
  } catch (error) {
    console.error('Order status market data error:', error);
    return { latest: {}, trend: [] };
  }
}

async function getBillCycleData() {
  try {
    const data = await getAllBillingKPIs();

    // Get latest DC values
    const latestDC = data.latestDC || [];
    const dcLatestRunDate = latestDC[0]?.reportRunDate;
    const dc = {
      preBillAmd: latestDC.find(k => k.kpiName === 'Pre Bill AMD')?.value || 0,
      preBillLla: latestDC.find(k => k.kpiName === 'Pre Bill LLA')?.value || 0,
      amdBillingExecution: latestDC.find(k => k.kpiName === 'AMD Billing Execution')?.value || 0,
      latestRun: dcLatestRunDate ? formatDate(dcLatestRunDate) : 'N/A',
    };

    // Get latest ANU values
    const latestANU = data.latestANU || [];
    const anuLatestRunDate = latestANU[0]?.reportRunDate;
    const anu = {
      preBillAmd: latestANU.find(k => k.kpiName === 'Pre Bill AMD')?.value || 0,
      preBillLla: latestANU.find(k => k.kpiName === 'Pre Bill LLA')?.value || 0,
      amdBillingExecution: latestANU.find(k => k.kpiName === 'AMD Billing Execution')?.value || 0,
      latestRun: anuLatestRunDate ? formatDate(anuLatestRunDate) : 'N/A',
    };

    // Build trend data from historical records
    const dcRecords = data.dc || [];
    const anuRecords = data.anu || [];
    
    // Group by date for trend
    const trendMap = new Map<string, { dcTotal: number; anuTotal: number }>();
    
    dcRecords.forEach(record => {
      const key = formatDate(record.startDate);
      if (!key || !trendMap.has(key)) {
        trendMap.set(key || 'unknown', { dcTotal: 0, anuTotal: 0 });
      }
      const entry = trendMap.get(key || 'unknown')!;
      entry.dcTotal += record.value || 0;
    });

    anuRecords.forEach(record => {
      const key = formatDate(record.startDate);
      if (!key || !trendMap.has(key)) {
        trendMap.set(key || 'unknown', { dcTotal: 0, anuTotal: 0 });
      }
      const entry = trendMap.get(key || 'unknown')!;
      entry.anuTotal += record.value || 0;
    });

    const trend = Array.from(trendMap.entries())
      .filter(([period]) => period && period !== 'unknown')
      .map(([period, values]) => ({ period: period.length >= 5 ? period.slice(5) : period, ...values }))
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-MAX_BILL_TREND);

    return { dc, anu, trend };
  } catch (error) {
    console.error('Bill cycle data error:', error);
    return { dc: {}, anu: {}, trend: [] };
  }
}
