'use client';

import { useState, useEffect, useMemo, type ComponentProps } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { ArrowLeft, RefreshCw, Calendar, TrendingUp, TrendingDown, Building2, AlertTriangle, Percent, Hash, CheckCircle, XCircle } from 'lucide-react';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  LabelList,
} from 'recharts';

type Period = '1d' | '3d' | '1w' | '1m' | 'custom';
type TabId = 'overview' | 'analytics';

interface CBOLAnalyticsData {
  success: boolean;
  fileStats: { latestFileDate: string | null; totalFiles: number; totalBanks: number } | null;
  transactionStats: { totalTransactions: number; successCount: number; failureCount: number } | null;
  last7DaysByBank: { processDate: string; bank: string; transactionCount: number; success: number; failures: number; successRate: number }[];
  banksList: { bankName: string; fileCount: number; firstFile: string | null; latestFile: string | null }[];
  effectivePayments: {
    rows: { accountNo: string; transAmt: string; transAmt1: string; paymentDate: string; bmfTransType: string; sender: string }[];
    bySender: { sender: string; count: number; totalAmt: number }[];
    byTransType: { bmfTransType: string; count: number; totalAmt: number }[];
    byPaymentDate: { paymentDate: string; count: number; totalAmt: number }[];
  };
  error?: string;
}

interface CBOLWeeklySummary {
  weekStart: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
}

interface CBOLBankSummary {
  bank: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
  totalAmountANG: number;
}

interface CBOLFailureReason {
  status: number;
  statusMsg: string;
  count: number;
  percentage?: number;
}

interface CBOLDailySummary {
  processDate: string;
  successCount: number;
  failureCount: number;
  totalCount: number;
  successRate: number;
  totalAmountANG: number;
}

interface CBOLOverallSummary {
  totalTransactions: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  totalAmountANG: number;
  periodStart: string;
  periodEnd: string;
}

/** PAY_KPI_DASH (CBS_OWNER.PAY_KPI_DASH, DC-PROD-CUST) – weekly success/fallout */
interface PayKpiDashLatest {
  periodStart: string;
  periodEnd: string;
  totalTransactions: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  failureRate: number;
  reportDate: string;
}

interface PayKpiDashTrendItem {
  period: string;
  periodStart: string;
  periodEnd: string;
  total: number;
  success: number;
  failure: number;
  successRate: number;
  failureRate: number;
}

interface CBOLData {
  success: boolean;
  overall: CBOLOverallSummary;
  weekly: CBOLWeeklySummary[];
  banks: CBOLBankSummary[];
  failures: CBOLFailureReason[];
  daily: CBOLDailySummary[];
  /** PAY_KPI_DASH fallout data from CUST (only on DC-CBOL-PAYMENT) */
  payKpiDash?: {
    latest: PayKpiDashLatest | null;
    trend: PayKpiDashTrendItem[];
  } | null;
  error?: string;
}

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: '1d', label: '1 Day' },
  { value: '3d', label: '3 Days' },
  { value: '1w', label: '1 Week' },
  { value: '1m', label: '1 Month' },
  { value: 'custom', label: 'Custom' },
];

function formatDateLabel(iso: string) {
  if (!iso) return '—';
  const datePart = typeof iso === 'string' && iso.includes('T') ? iso.slice(0, 10) : iso;
  const d = new Date(datePart + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Short date for chart Y-axis: "13 Mar" */
function formatChartDate(iso: string) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Format large numbers for bar labels: 1150000 → "1.15M", 450000 → "450K" */
function formatCountLabel(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

function toDays(period: Period): number {
  if (period === '1d') return 1;
  if (period === '3d') return 3;
  if (period === '1w') return 7;
  if (period === '1m') return 30;
  return 3;
}

export default function PaymentKPIPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<CBOLData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('3d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [analyticsData, setAnalyticsData] = useState<CBOLAnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const fetchData = async (nextPeriod: Period = period, startDate?: string, endDate?: string) => {
    setLoading(true);
    setError(null);
    try {
      let url = `/api/kpi/payment/cbol?period=${nextPeriod}`;
      if (nextPeriod === 'custom' && startDate && endDate) {
        const s = new Date(startDate);
        const e = new Date(endDate);
        const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        url = `/api/kpi/payment/cbol?days=${days}&startDate=${startDate}&endDate=${endDate}`;
      } else if (nextPeriod !== 'custom') {
        url = `/api/kpi/payment/cbol?days=${toDays(nextPeriod)}`;
      }

      const result = await fetchJson<CBOLData>(url);
      if (!result.success) {
        throw new Error(result.error || 'Failed to load CBOL data');
      }
      setData(result);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData('3d');
  }, []);

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const json = await fetchJson<CBOLAnalyticsData>('/api/kpi/payment/cbol/analytics');
      if (json.success) {
        setAnalyticsData(json);
      } else {
        setAnalyticsData((prev) => prev ? { ...prev, success: false, error: json.error } : null);
      }
    } catch (err) {
      setAnalyticsData(null);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'analytics') {
      fetchAnalytics();
    }
  }, [activeTab]);

  const handlePeriodChange = (value: Period) => {
    setPeriod(value);
    if (value !== 'custom') {
      fetchData(value);
    }
  };

  const applyCustom = () => {
    if (!customStart || !customEnd) return;
    if (new Date(customEnd) < new Date(customStart)) {
      setError('End date must be on or after start date');
      return;
    }
    setPeriod('custom');
    fetchData('custom', customStart, customEnd);
  };

  const topBank = useMemo(() => {
    if (!data?.banks?.length) return null;
    return [...data.banks].sort((a, b) => b.totalCount - a.totalCount)[0];
  }, [data]);

  // For summary cards & Success Rate Performance: latest week = first (weekly sorted desc), previous = second
  const thisWeek = useMemo(() => data?.weekly?.[0] ?? null, [data?.weekly]);
  const lastWeek = useMemo(() => data?.weekly?.[1] ?? null, [data?.weekly]);
  const avgSuccessRate20 = useMemo(() => {
    if (!data?.weekly?.length) return 0;
    const slice = data.weekly.slice(0, 20);
    const sum = slice.reduce((a, w) => a + w.successRate, 0);
    return Math.round((sum / slice.length) * 100) / 100;
  }, [data?.weekly]);

  const successRatePerformanceData = useMemo(() => {
    const thisVal = thisWeek?.successRate ?? data?.overall?.successRate ?? 0;
    const lastVal = lastWeek?.successRate ?? thisVal;
    return [
      { name: 'This Week', value: thisVal, fill: '#10b981' },
      { name: 'Last Week', value: lastVal, fill: '#38bdf8' },
      { name: `Average (${Math.min(data?.weekly?.length ?? 0, 20)} weeks)`, value: avgSuccessRate20, fill: '#8b5cf6' },
    ].filter((d) => d.value > 0);
  }, [thisWeek, lastWeek, avgSuccessRate20, data?.overall?.successRate, data?.weekly?.length]);

  const weeklyVolumeChartData = useMemo(() => {
    if (!data?.weekly?.length) return [];
    return [...data.weekly].reverse().map((w) => {
      const [y, m, d] = w.weekStart.split('-').map(Number);
      const start = new Date(y, m - 1, d);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const weekLabel = start.getMonth() === end.getMonth()
        ? `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${end.getDate()}`
        : `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      return {
        weekStart: w.weekStart,
        weekLabel,
        successCount: w.successCount,
        failureCount: w.failureCount,
        totalCount: w.totalCount,
      };
    });
  }, [data?.weekly]);

  return (
    <>
      <PageHeader
        title="Payment KPI - DC CBOL Channel"
        subtitle="Weekly transaction success metrics, bank-wise performance, and failure trends"
      />

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'overview' ? 'bg-violet-500 text-white' : 'bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'analytics' ? 'bg-violet-500 text-white' : 'bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Query Analytics
            </button>
            {activeTab === 'overview' && (
              <button
                onClick={() => (period === 'custom' ? fetchData('custom', customStart, customEnd) : fetchData(period))}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-control-border)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            {activeTab === 'analytics' && (
              <button
                onClick={() => fetchAnalytics()}
                disabled={analyticsLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-control-border)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${analyticsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>
        </div>

        {activeTab === 'overview' && (
        <>
        <div className="p-4 rounded-xl bg-surface-muted border border-[var(--color-border-subtle)] space-y-4">
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <Calendar className="w-4 h-4" />
            <span>Period:</span>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Source: UTS_CBOL_FILES × UTS_CBOL_DATA (DC-PROD-CTLG). Filter: last N days, BMF_TRACKING_ID ≠ 0.
          </p>
          <div className="flex flex-wrap gap-2">
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p.value}
                onClick={() => handlePeriodChange(p.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  period === p.value
                    ? 'bg-violet-500 text-white'
                    : 'bg-[var(--color-control-bg)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)]'
                }`}
              >
                {p.label}
              </button>
            ))}
              </div>

          {period === 'custom' && (
            <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-[var(--color-border-subtle)]">
              <span className="text-sm text-[var(--color-text-secondary)]">From</span>
                <input
                  type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-primary)] text-sm"
              />
              <span className="text-sm text-[var(--color-text-secondary)]">to</span>
                <input
                  type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-primary)] text-sm"
              />
              <button
                onClick={applyCustom}
                disabled={!customStart || !customEnd}
                className="px-4 py-2 rounded-lg bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-sm font-medium"
              >
                Apply
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-between flex-wrap gap-2">
            <span>{error}</span>
            <button
              onClick={() => (period === 'custom' ? fetchData('custom', customStart, customEnd) : fetchData(period))}
              className="text-sm underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <RefreshCw className="w-8 h-8 text-violet-500 animate-spin" />
          </div>
        )}

        {!loading && data && (
          <>
            {data.overall.totalTransactions === 0 && data.banks.length === 0 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>No CBOL data for the selected period. Check that DC-PROD-CTLG is connected and UTS_CBOL_FILES / UTS_CBOL_DATA have data for the chosen date range.</span>
              </div>
            )}

            {/* Primary KPI cards – single row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/20">
                  <Percent className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-emerald-900 dark:text-emerald-100">Success Rate</p>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">{(thisWeek?.successRate ?? data.overall.successRate).toFixed(2)}%</p>
                  {lastWeek != null && (
                    <p className={`text-sm mt-1 font-semibold inline-flex items-center gap-0.5 ${((thisWeek?.successRate ?? 0) - lastWeek.successRate) >= 0 ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                      {((thisWeek?.successRate ?? 0) - lastWeek.successRate) >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {Math.abs(((thisWeek?.successRate ?? 0) - lastWeek.successRate)).toFixed(2)}% from last week
                    </p>
                  )}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-violet-500/20">
                  <Hash className="w-5 h-5 text-violet-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-violet-900 dark:text-violet-100">Total Transactions</p>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">{(thisWeek?.totalCount ?? data.overall.totalTransactions).toLocaleString()}</p>
                  {lastWeek != null && thisWeek != null && (
                    <p className="text-sm mt-1 font-semibold inline-flex items-center gap-0.5 text-violet-800 dark:text-violet-200">
                      <TrendingUp className="w-3 h-3" />
                      {lastWeek.totalCount > 0
                        ? `${(((thisWeek.totalCount - lastWeek.totalCount) / lastWeek.totalCount) * 100).toFixed(2)}% (+${(thisWeek.totalCount - lastWeek.totalCount).toLocaleString()})`
                        : `+${thisWeek.totalCount.toLocaleString()}`}{' '}
                      from last week
                    </p>
                  )}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/20">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-emerald-900 dark:text-emerald-100">Successful</p>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">{(thisWeek?.successCount ?? data.overall.successCount).toLocaleString()}</p>
                  <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100 mt-1">
                    {((thisWeek?.totalCount ?? data.overall.totalTransactions) > 0
                      ? (((thisWeek?.successCount ?? data.overall.successCount) / (thisWeek?.totalCount ?? data.overall.totalTransactions)) * 100).toFixed(2)
                      : 0)}% of total
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-red-500/20">
                  <XCircle className="w-5 h-5 text-red-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-red-800 dark:text-red-200">Failed</p>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">{(thisWeek?.failureCount ?? data.overall.failureCount).toLocaleString()}</p>
                  {lastWeek != null && thisWeek != null && (
                    <p className="text-sm mt-1 font-semibold inline-flex items-center gap-0.5 text-red-800 dark:text-red-200">
                      <TrendingUp className="w-3 h-3" />
                      {(thisWeek.failureCount - lastWeek.failureCount) > 0
                        ? `${thisWeek.failureCount - lastWeek.failureCount} from last week`
                        : '0 from last week'}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] -mt-2">
              Period: {formatDateLabel(data.overall.periodStart)} – {formatDateLabel(data.overall.periodEnd)}
            </p>

            {/* Success Rate Performance – only when we have meaningful values */}
            {successRatePerformanceData.length > 0 && successRatePerformanceData.some((d) => d.value > 0) && (
              <ChartDownloadWrapper filename="cbol-success-rate-performance" title="Success Rate Performance" downloadOptions={{ scale: 3 }}>
                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Success Rate Performance</h3>
                    <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" /> Meeting SLA target (≥ 99.5%)
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart layout="vertical" data={successRatePerformanceData} margin={{ left: 95, right: 56 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis type="number" domain={[99, 100]} stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis type="category" dataKey="name" width={90} stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip formatter={(value: number) => [value.toFixed(2) + '%', 'Success Rate']} />
                      <Bar dataKey="value" name="Success Rate %" radius={[0, 4, 4, 0]} barSize={22}>
                        {successRatePerformanceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                        <LabelList dataKey="value" position="right" fill={ch.barTopLabel} fontSize={12} fontWeight={600} formatter={(v: number) => v.toFixed(2) + '%'} />
                      </Bar>
                      <ReferenceLine x={99.5} stroke="#0284c7" strokeDasharray="5 5" label={{ value: 'SLA ≥99.5%', position: 'insideTopRight', fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            )}

            {/* Weekly Transaction Volume */}
            <ChartDownloadWrapper filename="cbol-weekly-volume" title="Weekly Transaction Volume" downloadOptions={{ scale: 3 }}>
              <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Transaction Volume</h3>
                {weeklyVolumeChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={weeklyVolumeChartData} margin={{ right: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="weekLabel" stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip formatter={(v: number) => [v >= 1000 ? `${(v/1000).toFixed(1)}K` : v, undefined]} />
                      <Legend wrapperStyle={chartLegendStyle(ch)} />
                      <Bar dataKey="successCount" fill="#10b981" name="Success" radius={[4, 4, 0, 0]} barSize={28}>
                        <LabelList dataKey="successCount" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : v} />
                      </Bar>
                      <Bar dataKey="failureCount" fill="#ef4444" name="Failure" radius={[4, 4, 0, 0]} barSize={28}>
                        <LabelList dataKey="failureCount" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : v} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[320px] flex items-center justify-center text-[var(--color-text-muted)] text-sm border border-dashed border-[var(--color-control-border)] rounded-lg">
                    No weekly data for selected period
                  </div>
                )}
              </div>
            </ChartDownloadWrapper>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ChartDownloadWrapper filename="cbol-bank-wise-performance" title="Bank-wise Performance" downloadOptions={{ scale: 3 }}>
                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
                  <div className="p-4 border-b border-[var(--color-border-subtle)] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-violet-400" />
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Bank-wise Performance</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                      <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-primary)]">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold">Bank</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Total</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Success</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Fail</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Rate</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
                    </tr>
                  </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {data.banks.length === 0 ? (
                      <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-[var(--color-text-muted)] text-sm">No bank data for selected period</td>
                      </tr>
                    ) : (
                          data.banks.map((b, idx) => (
                            <tr key={`${b.bank}-${idx}`} className="hover:bg-[var(--color-control-bg)]">
                              <td className="px-4 py-2 text-[var(--color-text-primary)] font-medium">{b.bank}</td>
                              <td className="px-4 py-2 text-right text-[var(--color-text-tertiary)]">{b.totalCount.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right text-emerald-800 dark:text-emerald-300 font-semibold tabular-nums">{b.successCount.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right text-red-700 dark:text-red-300 font-semibold tabular-nums">{b.failureCount.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right text-sky-900 dark:text-sky-200 font-semibold tabular-nums">{b.successRate}%</td>
                              <td className="px-4 py-2 text-right text-[var(--color-text-secondary)]">{b.totalAmountANG.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                    </table>
                  </div>
                </div>
              </ChartDownloadWrapper>

              <ChartDownloadWrapper filename="cbol-weekly-transactions" title="Weekly Transaction Volume & Success Rate" downloadOptions={{ scale: 3 }}>
                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Volume & Success Rate</h3>
                  {data.weekly.length > 0 ? (
                    <ResponsiveContainer width="100%" height={320}>
                      <ComposedChart data={[...data.weekly].reverse()} margin={{ right: 48 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="weekStart" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis yAxisId="left" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis yAxisId="right" orientation="right" stroke="#10b981" domain={[99, 100]} tick={chartTickProps(ch)} />
                        <Tooltip formatter={(v: number, name: string) => [name === 'successRate' ? v.toFixed(2) + '%' : (v >= 1000 ? `${(v/1000).toFixed(1)}K` : v), name === 'successRate' ? 'Success Rate %' : 'Total Transactions']} />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Bar yAxisId="left" dataKey="totalCount" fill="#8b5cf6" name="Total Transactions" radius={[4, 4, 0, 0]} barSize={28}>
                          <LabelList dataKey="totalCount" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : v} />
                        </Bar>
                        <Line yAxisId="right" type="monotone" dataKey="successRate" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name="Success Rate %">
                          <LabelList dataKey="successRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v.toFixed(2) + '%'} />
                        </Line>
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[320px] flex items-center justify-center text-[var(--color-text-muted)] text-sm border border-dashed border-[var(--color-control-border)] rounded-lg">
                      No weekly data
                    </div>
                  )}
                </div>
              </ChartDownloadWrapper>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ChartDownloadWrapper filename="cbol-daily-trend" title="Daily Transaction Trend" downloadOptions={{ scale: 3 }}>
                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Daily Transaction Trend</h3>
                  {data.daily.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={[...data.daily].reverse()} margin={{ right: 24 }} barCategoryGap="12%">
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="processDate" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                        <Tooltip formatter={(v: number, name: string) => [v >= 1000 ? `${(v/1000).toFixed(1)}K` : v, name === 'successCount' ? 'Success' : 'Failure']} />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Bar dataKey="successCount" fill="#10b981" name="Success" radius={[4, 4, 0, 0]} barSize={28}>
                          <LabelList dataKey="successCount" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => (v >= 1000 ? `${(v/1000).toFixed(1)}K` : v)} />
                        </Bar>
                        <Bar dataKey="failureCount" fill="#ef4444" name="Failure" radius={[4, 4, 0, 0]} barSize={28}>
                          <LabelList dataKey="failureCount" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => (v >= 1000 ? `${(v/1000).toFixed(1)}K` : v)} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-[var(--color-text-muted)] text-sm border border-dashed border-[var(--color-control-border)] rounded-lg">
                      No daily data
                    </div>
                  )}
              </div>
              </ChartDownloadWrapper>

              <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
                <div className="p-4 border-b border-[var(--color-border-subtle)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Top Failure Reasons</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-primary)]">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Message</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold">Count</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold">% of Failures</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-subtle)]">
                      {data.failures.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-[var(--color-text-muted)]">No failures in selected period</td>
                        </tr>
                      ) : (
                        data.failures.map((f, idx) => (
                          <tr key={`${f.status}-${idx}`} className="hover:bg-[var(--color-control-bg)]">
                            <td className="px-4 py-2 text-red-300">{f.status}</td>
                            <td className="px-4 py-2 text-[var(--color-text-primary)]">{f.statusMsg}</td>
                            <td className="px-4 py-2 text-right text-[var(--color-text-tertiary)]">{f.count.toLocaleString()}</td>
                            <td className="px-4 py-2 text-right text-amber-300">{(f.percentage || 0).toFixed(1)}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* PAY_KPI_DASH (CBS_OWNER, DC-PROD-CUST) – Fallout by period */}
            {data.payKpiDash != null && (data.payKpiDash.latest || (data.payKpiDash.trend && data.payKpiDash.trend.length > 0)) && (
              <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden space-y-4">
                <div className="p-4 border-b border-[var(--color-border-subtle)]">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Payment Dashboard (PAY_KPI_DASH) – CUST</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                    Source: CBS_OWNER.PAY_KPI_DASH (DC-PROD-CUST). Weekly success/fallout metrics.
                  </p>
                </div>
                {data.payKpiDash.latest && (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 px-4">
                    <div className="p-3 rounded-lg bg-[var(--color-control-bg)]">
                      <p className="text-xs text-[var(--color-text-secondary)]">Period</p>
                      <p className="text-sm font-medium text-[var(--color-text-primary)]">{formatDateLabel(data.payKpiDash.latest.periodStart)} – {formatDateLabel(data.payKpiDash.latest.periodEnd)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--color-control-bg)]">
                      <p className="text-xs text-[var(--color-text-secondary)]">Total</p>
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">{data.payKpiDash.latest.totalTransactions.toLocaleString()}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                      <p className="text-xs text-emerald-300">Success</p>
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">{data.payKpiDash.latest.successCount.toLocaleString()} ({data.payKpiDash.latest.successRate}%)</p>
                    </div>
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                      <p className="text-xs text-red-300">Failure</p>
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">{data.payKpiDash.latest.failureCount.toLocaleString()}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                      <p className="text-xs text-amber-300">Fallout %</p>
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">{data.payKpiDash.latest.failureRate}%</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--color-control-bg)]">
                      <p className="text-xs text-[var(--color-text-secondary)]">Report run</p>
                      <p className="text-sm text-[var(--color-text-tertiary)]">{data.payKpiDash.latest.reportDate ? formatDateLabel(String(data.payKpiDash.latest.reportDate).slice(0, 10)) : '—'}</p>
                    </div>
                  </div>
                )}
                {data.payKpiDash.trend && data.payKpiDash.trend.length > 0 && (
                  <>
                    <div className="px-4">
                      <ChartDownloadWrapper filename="cbol-pay-kpi-dash-fallout" title="PAY_KPI_DASH Fallout % by period" downloadOptions={{ scale: 3 }}>
                        <div>
                          <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-2">Fallout % by period</h4>
                          <ResponsiveContainer width="100%" height={240}>
                            <ComposedChart data={[...(data.payKpiDash.trend ?? [])]} margin={{ right: 32 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                              <XAxis dataKey="period" stroke={ch.axis} tick={chartTickProps(ch)} />
                              <YAxis stroke={ch.axis} tickFormatter={(v) => `${v}%`} domain={[0, (dataMax: number) => Math.max(dataMax * 1.1, 0.5)]} tick={chartTickProps(ch)} />
                              <Tooltip formatter={(value: number) => [value.toFixed(2) + '%', 'Fallout %']} />
                              <Line type="monotone" dataKey="failureRate" stroke="#f59e0b" strokeWidth={2} dot={{ r: 5, fill: '#f59e0b', stroke: '#fff', strokeWidth: 1 }} name="Fallout %">
                                <LabelList dataKey="failureRate" position="top" fill="#f59e0b" fontSize={10} fontWeight={600} formatter={(v: number) => (v != null ? v.toFixed(2) + '%' : '')} />
                              </Line>
                            </ComposedChart>
                          </ResponsiveContainer>
                        </div>
                      </ChartDownloadWrapper>
                    </div>
                    <div className="overflow-x-auto px-4 pb-4">
                      <table className="w-full text-sm">
                        <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-secondary)]">
                          <tr>
                            <th className="px-3 py-2 text-left">Period</th>
                            <th className="px-3 py-2 text-right">Total</th>
                            <th className="px-3 py-2 text-right">Success</th>
                            <th className="px-3 py-2 text-right">Failure</th>
                            <th className="px-3 py-2 text-right">Success %</th>
                            <th className="px-3 py-2 text-right">Fallout %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border-subtle)]">
                          {data.payKpiDash.trend.map((row, idx) => (
                            <tr key={`${row.periodStart}-${idx}`} className="hover:bg-[var(--color-control-bg)]">
                              <td className="px-3 py-2 text-[var(--color-text-primary)]">{row.period}</td>
                              <td className="px-3 py-2 text-right text-[var(--color-text-tertiary)]">{row.total.toLocaleString()}</td>
                              <td className="px-3 py-2 text-right text-emerald-400">{row.success.toLocaleString()}</td>
                              <td className="px-3 py-2 text-right text-red-400">{row.failure.toLocaleString()}</td>
                              <td className="px-3 py-2 text-right text-cyan-300">{row.successRate}%</td>
                              <td className="px-3 py-2 text-right text-amber-300">{row.failureRate}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            {topBank && (
              <div className="text-sm text-[var(--color-text-secondary)]">
                Top Bank: <span className="text-white font-medium">{topBank.bank}</span> with{' '}
                <span className="text-[var(--color-text-secondary)]">{topBank.totalCount.toLocaleString()}</span> transactions and{' '}
                <span className="text-emerald-300">{topBank.successRate}%</span> success.
              </div>
            )}
          </>
        )}
        </>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab
            data={analyticsData}
            loading={analyticsLoading}
            onRefresh={fetchAnalytics}
            formatDateLabel={formatDateLabel}
          />
        )}
      </div>
    </>
  );
}

const COLORS = ['#8b5cf6', '#10b981', '#38bdf8', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];

/** Bank code → display name for Query Analytics charts (DC CBOL Payment) */
const BANK_DISPLAY_NAMES: Record<string, string> = {
  ALP: 'Alpinvest (ALP)',
  BDC: 'BDC (Barbados)',
  MBO: 'MBO',
  MCB: "Maduro & Curiel's Bank (MCB)",
  MCBP: 'MCB Plus (MCBP)',
  WIB: 'Windward Islands Bank (WIB)',
  GIRO: 'GIRO',
  EPMS: 'EPMS',
};

function bankDisplayName(code: string): string {
  return BANK_DISPLAY_NAMES[code?.trim()?.toUpperCase()] ?? (code ? `${code} (bank)` : '');
}

function AnalyticsTab({
  data,
  loading,
  onRefresh,
  formatDateLabel,
}: {
  data: CBOLAnalyticsData | null;
  loading: boolean;
  onRefresh: () => void;
  formatDateLabel: (iso: string) => string;
}) {
  const ch = useChartPalette();
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="w-10 h-10 text-violet-500 animate-spin" />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="p-6 rounded-xl bg-surface-muted border border-[var(--color-control-border)] text-[var(--color-text-secondary)] text-center">
        Failed to load analytics. Check console or try again.
      </div>
    );
  }

  const { fileStats, last7DaysByBank, banksList, effectivePayments } = data;
  const hasEffective = effectivePayments.rows.length > 0;

  return (
    <div className="space-y-6">
      <p className="text-sm text-[var(--color-text-secondary)]">
        Data from <strong className="text-[var(--color-text-tertiary)]">CBOL_PAYMENT_QUERY.sql</strong> (verification queries) and effective-payments query (successful, non-Recharge, last 5 days). Source: UTS_CBOL_FILES × UTS_CBOL_DATA (DC-PROD-CTLG).
      </p>

      {/* Last 7 days: one section per bank (full name as heading) + heatmap */}
      {last7DaysByBank.length > 0 && (() => {
        const maxCount = Math.max(...last7DaysByBank.map((r) => r.transactionCount), 1);
        const heatmapRows = Array.from(new Set(last7DaysByBank.map((r) => r.bank))).sort();
        const heatmapDates = Array.from(new Set(last7DaysByBank.map((r) => r.processDate))).sort();
        const getHeatmapValue = (bank: string, date: string) =>
          last7DaysByBank.find((r) => r.bank === bank && r.processDate === date)?.transactionCount ?? 0;

        // Group by bank; sort banks by total volume (desc) then name
        const byBank = new Map<string, typeof last7DaysByBank>();
        last7DaysByBank.forEach((r) => {
          const list = byBank.get(r.bank) ?? [];
          list.push(r);
          byBank.set(r.bank, list);
        });
        const banksOrdered = Array.from(byBank.entries())
          .sort(([, a], [, b]) => {
            const sumA = a.reduce((s, x) => s + x.transactionCount, 0);
            const sumB = b.reduce((s, x) => s + x.transactionCount, 0);
            return sumB - sumA;
          })
          .map(([bank]) => bank);

        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">Last 7 days – Success vs Failed by date and bank</h3>
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">One chart per bank so every bank name is fully visible. Green = success, red = failed.</p>
            </div>
            {banksOrdered.map((bank) => {
              const rows = (byBank.get(bank) ?? []).sort((a, b) => a.processDate.localeCompare(b.processDate));
              const chartData = rows.map((r) => ({
                ...r,
                dateLabel: formatChartDate(r.processDate),
                successRateLabel: `${r.successRate.toFixed(1)}%`,
              }));
              const displayName = bankDisplayName(bank) || bank;
              return (
                <ChartDownloadWrapper key={bank} filename={`cbol-last7days-${bank.toLowerCase()}`} title={`Last 7 days – ${displayName}`} downloadOptions={{ scale: 3 }}>
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
                    <h4 className="text-base font-semibold text-[var(--color-text-primary)] mb-3 border-b border-[var(--color-control-border)] pb-2">{displayName}</h4>
                    <ResponsiveContainer width="100%" height={Math.min(320, 80 + chartData.length * 36)}>
                      <BarChart data={chartData} layout="vertical" margin={{ left: 56, right: 56 }} barCategoryGap={8}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis type="number" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis type="category" dataKey="dateLabel" width={52} stroke={ch.axis} tick={chartTickProps(ch)} />
                        <Tooltip
                          formatter={(value, name) => [
                            value,
                            name === 'success' || name === 'Success' ? 'Success' : 'Failed',
                          ]}
                          content={(({ payload }: { payload?: Array<{ payload: (typeof chartData)[number] }> }) =>
                            payload?.[0] ? (
                            <div className="rounded-lg bg-[var(--color-bg-hover)] border border-[var(--color-control-border)] p-3 shadow-xl text-sm">
                              <p className="text-[var(--color-text-primary)] font-medium">{displayName} · {payload[0].payload.dateLabel}</p>
                              <p className="text-emerald-400 mt-1">Success: {payload[0].payload.success}</p>
                              <p className="text-red-400">Failed: {payload[0].payload.failures}</p>
                              <p className="text-cyan-300 mt-1">Success rate: {payload[0].payload.successRateLabel}</p>
                            </div>
                          ) : null) as ComponentProps<typeof Tooltip>['content']}
                        />
                        <Legend wrapperStyle={{ ...chartLegendStyle(ch), paddingTop: 4 }} />
                        <Bar dataKey="success" stackId="a" fill="#10b981" name="Success" radius={[0, 0, 0, 0]} barSize={20}>
                          <LabelList dataKey="success" position="center" fill={ch.barInsideLabel} fontSize={10} fontWeight={600} formatter={(v: number) => (v > 0 ? v : '')} />
                        </Bar>
                        <Bar dataKey="failures" stackId="a" fill="#ef4444" name="Failed" radius={[0, 4, 4, 0]} barSize={20}>
                          <LabelList dataKey="failures" position="center" fill={ch.barInsideLabel} fontSize={10} fontWeight={600} formatter={(v: number) => (v > 0 ? v : '')} />
                          <LabelList dataKey="transactionCount" position="right" fill={ch.barTopLabel} fontSize={11} fontWeight={600} formatter={(v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : v} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>
              );
            })}

            {/* Heatmap: date × bank for quick scan – full width */}
            <ChartDownloadWrapper filename="cbol-last7days-heatmap" title="Last 7 days – volume heatmap" downloadOptions={{ scale: 3 }}>
              <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4 w-full">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">Last 7 days – volume heatmap</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">Darker purple = higher transaction count. Hover for exact value.</p>
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-full text-sm border-collapse table-fixed">
                    <colgroup>
                      <col style={{ width: '7rem' }} />
                      {heatmapDates.map((d) => (
                        <col key={d} />
                      ))}
                    </colgroup>
                    <thead>
                      <tr>
                        <th className="px-2 py-2 text-left text-[var(--color-text-secondary)] font-medium border-b border-[var(--color-control-border)]">Bank</th>
                        {heatmapDates.map((d) => (
                          <th key={d} className="px-1 py-2 text-center text-[var(--color-text-secondary)] font-medium border-b border-[var(--color-control-border)] truncate" title={formatChartDate(d)}>
                            {formatChartDate(d)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {heatmapRows.map((bank) => (
                        <tr key={bank} className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]">
                          <td className="py-1.5 px-2 text-[var(--color-text-primary)] font-medium sticky left-0 bg-[var(--color-bg-card)] z-10" title={bankDisplayName(bank) || bank}>
                            {bankDisplayName(bank) || bank}
                          </td>
                          {heatmapDates.map((date) => {
                            const v = getHeatmapValue(bank, date);
                            const pct = maxCount > 0 ? Math.min(100, (v / maxCount) * 100) : 0;
                            const intensity = Math.round(20 + (pct / 100) * 80);
                            return (
                              <td key={`${bank}-${date}`} className="px-1 py-1.5 text-center align-middle" title={`${bankDisplayName(bank) || bank} · ${formatChartDate(date)}: ${v} txns`}>
                                <span className="block w-full min-h-[1.75rem] rounded px-1 py-0.5 text-xs font-semibold flex items-center justify-center" style={{ backgroundColor: `rgba(139, 92, 246, ${intensity / 100})`, color: intensity > 50 ? '#fff' : '#18181b' }}>
                                  {v > 0 ? v : '–'}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                </table>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] mt-2">Same data as above: PROCESS_DATE × BANK.</p>
              </div>
            </ChartDownloadWrapper>
          </div>
        );
      })()}

      {/* Banks (senders) with file count */}
      {banksList.length > 0 && (
        <ChartDownloadWrapper filename="cbol-banks-list" title="Banks (senders) – file count" downloadOptions={{ scale: 3 }}>
          <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">Banks (senders) – file count</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Cumulative count of distinct files in UTS_CBOL_FILES (all time).
              {fileStats?.latestFileDate ? ` Latest file date: ${formatDateLabel(String(fileStats.latestFileDate).slice(0, 10))}.` : ''}
            </p>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={banksList.slice(0, 20)} margin={{ left: 24, right: 48 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                <XAxis dataKey="bankName" stroke={ch.axis} tick={chartTickProps(ch)} />
                <YAxis stroke={ch.axis} tick={chartTickProps(ch)} tickFormatter={(v) => formatCountLabel(v)} />
                <Tooltip formatter={(value: number) => [formatCountLabel(value), 'File count']} />
                <Bar dataKey="fileCount" fill="#38bdf8" name="File count" radius={[4, 4, 0, 0]} barSize={36}>
                  <LabelList dataKey="fileCount" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={600} formatter={(v: number) => formatCountLabel(v)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>
      )}

      {/* Effective payments: successful, non-Recharge, last 5 days */}
      <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
        <div className="p-4 border-b border-[var(--color-border-subtle)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Effective payments (successful, non-Recharge)</h3>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            Query: UTS_CBOL_FILES × UTS_CBOL_DATA, TRUNC(CREATE_DT) between SYSDATE-5 and SYSDATE-1, STATUS=0, STATUS_MSG NOT LIKE &apos;%Recharge%&apos;. By SENDER, BMF_TRANS_TYPE, PAYMENT_DATE.
          </p>
        </div>
        {!hasEffective ? (
          <div className="p-8 text-center text-[var(--color-text-muted)]">No effective payment rows in the last 5 days.</div>
        ) : (
          <div className="p-4 space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ChartDownloadWrapper filename="cbol-effective-by-sender" title="Effective payments by SENDER" downloadOptions={{ scale: 3 }}>
                <div>
                  <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-3">By SENDER (bank)</h4>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={effectivePayments.bySender.slice(0, 15)} margin={{ left: 20, right: 44 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="sender" stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip formatter={(v: number, name: string) => [name === 'totalAmt' ? 'ANG ' + v : (v >= 1000 ? formatCountLabel(v) : v), name === 'totalAmt' ? 'Total amount' : 'Count']} />
                      <Bar dataKey="count" fill="#10b981" name="Count" radius={[4, 4, 0, 0]} barSize={24}>
                        <LabelList dataKey="count" position="top" fill={ch.barTopLabel} fontSize={11} fontWeight={600} formatter={(v: number) => v >= 1000 ? formatCountLabel(v) : v} />
                      </Bar>
                      <Bar dataKey="totalAmt" fill="#8b5cf6" name="Total amount (ANG)" radius={[4, 4, 0, 0]} barSize={24}>
                        <LabelList dataKey="totalAmt" position="top" fill={ch.barTopLabel} fontSize={10} fontWeight={600} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
              <ChartDownloadWrapper filename="cbol-effective-by-trans-type" title="Effective payments by BMF_TRANS_TYPE" downloadOptions={{ scale: 3 }}>
                <div>
                  <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-3">By BMF_TRANS_TYPE</h4>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={effectivePayments.byTransType.slice(0, 10)}
                        dataKey="count"
                        nameKey="bmfTransType"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ bmfTransType, count }) => `${bmfTransType}: ${count >= 1000 ? formatCountLabel(count) : count}`}
                      >
                        {effectivePayments.byTransType.slice(0, 10).map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [value >= 1000 ? formatCountLabel(value) : value, 'Count']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            </div>
            <ChartDownloadWrapper filename="cbol-effective-by-payment-date" title="Effective payments by PAYMENT_DATE" downloadOptions={{ scale: 3 }}>
              <div>
                <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-3">By PAYMENT_DATE</h4>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={effectivePayments.byPaymentDate} margin={{ right: 44 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                    <XAxis dataKey="paymentDate" stroke={ch.axis} tick={chartTickProps(ch)} />
                    <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                    <Tooltip formatter={(v: number, name: string) => [name === 'totalAmt' ? 'ANG ' + v : (v >= 1000 ? formatCountLabel(v) : v), name === 'totalAmt' ? 'Total amount' : 'Count']} />
                    <Bar dataKey="count" fill="#06b6d4" name="Count" radius={[4, 4, 0, 0]} barSize={28}>
                      <LabelList dataKey="count" position="top" fill={ch.barTopLabel} fontSize={11} fontWeight={600} formatter={(v: number) => v >= 1000 ? formatCountLabel(v) : v} />
                    </Bar>
                    <Bar dataKey="totalAmt" fill="#f59e0b" name="Total amount (ANG)" radius={[4, 4, 0, 0]} barSize={28}>
                      <LabelList dataKey="totalAmt" position="top" fill={ch.barTopLabel} fontSize={10} fontWeight={600} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>
            <div>
              <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-3">Sample rows (up to 5000)</h4>
              <div className="overflow-x-auto rounded-lg border border-[var(--color-control-border)]">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-secondary)]">
                    <tr>
                      <th className="px-3 py-2 text-left">Account</th>
                      <th className="px-3 py-2 text-right">TRANS_AMT</th>
                      <th className="px-3 py-2 text-right">Trans amt (trim)</th>
                      <th className="px-3 py-2 text-left">Payment date</th>
                      <th className="px-3 py-2 text-left">BMF_TRANS_TYPE</th>
                      <th className="px-3 py-2 text-left">SENDER</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {effectivePayments.rows.slice(0, 100).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[var(--color-control-bg)]">
                        <td className="px-3 py-2 text-[var(--color-text-primary)] font-mono">{row.accountNo}</td>
                        <td className="px-3 py-2 text-right text-[var(--color-text-tertiary)]">{row.transAmt}</td>
                        <td className="px-3 py-2 text-right text-cyan-300">{row.transAmt1}</td>
                        <td className="px-3 py-2 text-[var(--color-text-tertiary)]">{row.paymentDate}</td>
                        <td className="px-3 py-2 text-[var(--color-text-secondary)]">{row.bmfTransType}</td>
                        <td className="px-3 py-2 text-emerald-300">{row.sender}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-2">Showing first 100 of {effectivePayments.rows.length} rows.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
