'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';
import {
  ArrowLeft,
  RefreshCw,
  Calendar,
  PieChart as PieIcon,
  LineChart,
  Sparkles,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart,
  Bar,
  Line,
  BarChart,
  LabelList,
} from 'recharts';

type Market = 'curacao' | 'dc';
type PeriodType = '1d' | '3d' | '1w' | '1m' | 'custom';
type TabType = 'consolidated' | 'individual' | 'weekly' | 'insights';
type IndividualType = 'micr' | 'kiosk' | 'cash';

interface SegmentRow {
  COUNT: number;
  MICR_BANK_ID?: string | number;
  DESCRIPTION_TEXT?: string;
  TRANS_SUBMITTER?: string;
}

interface ConsolidatedTrendPoint {
  period: string;
  micr: number;
  kiosk: number;
  cash: number;
  total: number;
}

interface SegmentsResponse {
  success: boolean;
  error?: string;
  market: Market;
  dateRange: { startDate: string; endDate: string };
  micr: SegmentRow[];
  kiosk: SegmentRow[];
  cash: SegmentRow[];
  summary: {
    micrTotal: number;
    kioskTotal: number;
    cashTotal: number;
    grandTotal: number;
  };
  consolidated?: {
    summary: {
      micrTotal: number;
      kioskTotal: number;
      cashTotal: number;
      grandTotal: number;
    };
    trend: ConsolidatedTrendPoint[];
  } | null;
}

const PERIOD_OPTIONS: { value: PeriodType; label: string }[] = [
  { value: '1d', label: '1 Day' },
  { value: '3d', label: '3 Days' },
  { value: '1w', label: '1 Week' },
  { value: '1m', label: '1 Month' },
  { value: 'custom', label: 'Custom' },
];

const ANALYSIS_TABS: { id: TabType; label: string; icon: typeof PieIcon }[] = [
  { id: 'consolidated', label: 'Consolidated', icon: PieIcon },
  { id: 'individual', label: 'Individual Trends', icon: LineChart },
  { id: 'weekly', label: 'Weekly Trends', icon: LineChart },
  { id: 'insights', label: 'Insights', icon: Sparkles },
];

const COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#3b82f6'];

function formatDateForDisplay(iso: string) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getDateRange(period: PeriodType, customStart?: string, customEnd?: string): { startDate: string; endDate: string } {
  const now = new Date();
  if (period === 'custom' && customStart && customEnd) {
    return { startDate: customStart, endDate: customEnd };
  }
  const endDate = now.toISOString().split('T')[0];
  const start = new Date(now);
  if (period === '1d') start.setDate(now.getDate());
  else if (period === '3d') start.setDate(now.getDate() - 2);
  else if (period === '1w') start.setDate(now.getDate() - 6);
  else if (period === '1m') start.setDate(now.getDate() - 29);
  return { startDate: start.toISOString().split('T')[0], endDate };
}

function weekStartFromIso(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  const day = (d.getDay() + 6) % 7; // Monday=0
  d.setDate(d.getDate() - day);
  return d.toISOString().split('T')[0];
}

function sumCounts(rows: SegmentRow[]) {
  return rows.reduce((s, r) => s + (r.COUNT || 0), 0);
}

function cleanLabel(value: string | number | undefined | null) {
  if (value === null || value === undefined) return 'Unknown';
  return String(value).trim() || 'Unknown';
}

export default function PaymentOthersPage() {
  const ch = useChartPalette();
  const [market, setMarket] = useState<Market>('curacao');
  const [period, setPeriod] = useState<PeriodType>('3d');
  const [tab, setTab] = useState<TabType>('consolidated');
  const [individualType, setIndividualType] = useState<IndividualType>('micr');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState<SegmentsResponse | null>(null);
  const [compareData, setCompareData] = useState<SegmentsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(
    () => getDateRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );

  const fetchMain = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        market,
        startDate: range.startDate,
        endDate: range.endDate,
      });
      const result = await fetchJson<SegmentsResponse>(`/api/kpi/payment/segments?${params}`);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch consolidated payment data');
      }
      setData(result);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Failed to fetch consolidated payment data');
    } finally {
      setLoading(false);
    }
  };

  const fetchComparison = async () => {
    const opposite: Market = market === 'curacao' ? 'dc' : 'curacao';
    setCompareLoading(true);
    try {
      const params = new URLSearchParams({
        market: opposite,
        startDate: range.startDate,
        endDate: range.endDate,
      });
      const result = await fetchJson<SegmentsResponse>(`/api/kpi/payment/segments?${params}`);
      if (!result.success) {
        throw new Error(result.error || 'Failed to load market comparison');
      }
      setCompareData(result);
    } catch {
      setCompareData(null);
    } finally {
      setCompareLoading(false);
    }
  };

  useEffect(() => {
    if (period === 'custom' && (!customStart || !customEnd)) return;
    fetchMain();
  }, [market, period, range.startDate, range.endDate]);

  useEffect(() => {
    if (tab === 'insights' && data) {
      fetchComparison();
    }
  }, [tab, data, market, range.startDate, range.endDate]);

  const consolidatedSummary = data?.consolidated?.summary || data?.summary;
  const consolidatedTrend = data?.consolidated?.trend || [];

  const mixData = useMemo(() => {
    if (!consolidatedSummary) return [];
    return [
      { name: 'MICR', value: consolidatedSummary.micrTotal },
      { name: 'Kiosk', value: consolidatedSummary.kioskTotal },
      { name: 'CASH/CSM', value: consolidatedSummary.cashTotal },
    ];
  }, [consolidatedSummary]);

  const renderMixPieLabel = useCallback(
    (props: {
      cx: number;
      cy: number;
      midAngle: number;
      innerRadius: number;
      outerRadius: number;
      name: string;
      value: number;
      percent: number;
    }) => {
      if (props.value === 0) return null;
      const RADIAN = Math.PI / 180;
      const { cx, cy, midAngle, outerRadius, name, value, percent } = props;
      const radius = outerRadius + 28;
      const x = cx + radius * Math.cos(-midAngle * RADIAN);
      const y = cy + radius * Math.sin(-midAngle * RADIAN);
      return (
        <text
          x={x}
          y={y}
          fill="#e5e7eb"
          textAnchor={x > cx ? 'start' : 'end'}
          dominantBaseline="central"
          style={{ fontSize: 14, fontWeight: 700 }}
        >
          {`${name}: ${value.toLocaleString()} (${(percent * 100).toFixed(1)}%)`}
        </text>
      );
    },
    []
  );

  const weeklyData = useMemo(() => {
    const map = new Map<string, { week: string; micr: number; kiosk: number; cash: number; total: number }>();
    for (const row of consolidatedTrend) {
      const week = weekStartFromIso(row.period);
      const current = map.get(week) || { week, micr: 0, kiosk: 0, cash: 0, total: 0 };
      current.micr += row.micr;
      current.kiosk += row.kiosk;
      current.cash += row.cash;
      current.total += row.total;
      map.set(week, current);
    }
    return Array.from(map.values()).sort((a, b) => a.week.localeCompare(b.week));
  }, [consolidatedTrend]);

  const anomalyFlags = useMemo(() => {
    if (weeklyData.length < 2) return [] as string[];
    const prev = weeklyData[weeklyData.length - 2];
    const curr = weeklyData[weeklyData.length - 1];
    const flags: string[] = [];
    const check = (label: string, a: number, b: number) => {
      if (a <= 0) return;
      const pct = ((b - a) / a) * 100;
      if (pct >= 20) flags.push(`${label}: spike ${pct.toFixed(1)}% WoW`);
      else if (pct <= -20) flags.push(`${label}: drop ${Math.abs(pct).toFixed(1)}% WoW`);
    };
    check('Total', prev.total, curr.total);
    check('MICR', prev.micr, curr.micr);
    check('Kiosk', prev.kiosk, curr.kiosk);
    check('CASH/CSM', prev.cash, curr.cash);
    return flags;
  }, [weeklyData]);

  const individualRows = useMemo(() => {
    if (!data) return [] as SegmentRow[];
    if (individualType === 'micr') return data.micr;
    if (individualType === 'kiosk') return data.kiosk;
    return data.cash;
  }, [data, individualType]);

  const individualTotal = useMemo(() => {
    if (individualType === 'micr') return consolidatedSummary?.micrTotal || 0;
    if (individualType === 'kiosk') return consolidatedSummary?.kioskTotal || 0;
    return consolidatedSummary?.cashTotal || 0;
  }, [individualType, consolidatedSummary]);

  const individualTrend = useMemo(() => {
    return consolidatedTrend.map((r) => ({
      period: r.period,
      count: individualType === 'micr' ? r.micr : individualType === 'kiosk' ? r.kiosk : r.cash,
    }));
  }, [consolidatedTrend, individualType]);

  const applyCustomRange = () => {
    if (!customStart || !customEnd) return;
    if (new Date(customEnd) < new Date(customStart)) {
      setError('End date must be on or after start date');
      return;
    }
    setPeriod('custom');
  };

  const refresh = () => {
    fetchMain();
    if (tab === 'insights') fetchComparison();
  };

  return (
    <>
      <PageHeader
        title="DC-Payment-Others"
        subtitle="Single consolidated analytics for MICR, Kiosk, and CASH/CSM with weekly anomalies and market comparison"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-all border border-[var(--color-control-border)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </PageHeader>

      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[var(--color-text-secondary)]">Market:</span>
            <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
              <button
                onClick={() => setMarket('curacao')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${market === 'curacao' ? 'bg-emerald-500 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'}`}
              >
                Curacao (currency 105)
              </button>
              <button
                onClick={() => setMarket('dc')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${market === 'dc' ? 'bg-emerald-500 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'}`}
              >
                DC
              </button>
            </div>
          </div>

          <button
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)] disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="p-4 rounded-xl bg-surface-muted border border-[var(--color-border-subtle)] space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
              <Calendar className="w-4 h-4" />
              <span>Period:</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {PERIOD_OPTIONS.filter((x) => x.value !== 'custom').map((x) => (
                <button
                  key={x.value}
                  onClick={() => setPeriod(x.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${period === x.value ? 'bg-violet-500 text-white' : 'bg-[var(--color-control-bg)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)]'}`}
                >
                  {x.label}
                </button>
              ))}
              <button
                onClick={() => setPeriod('custom')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${period === 'custom' ? 'bg-violet-500 text-white' : 'bg-[var(--color-control-bg)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)]'}`}
              >
                Custom
              </button>
            </div>
          </div>

          {period === 'custom' && (
            <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-[var(--color-border-subtle)]">
              <span className="text-sm text-[var(--color-text-secondary)]">From</span>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-3 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-primary)] text-sm" />
              <span className="text-sm text-[var(--color-text-secondary)]">to</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-3 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-primary)] text-sm" />
              <button onClick={applyCustomRange} disabled={!customStart || !customEnd} className="px-4 py-2 rounded-lg bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-sm font-medium">
                Apply
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ANALYSIS_TABS.map((x) => {
            const Icon = x.icon;
            return (
              <button
                key={x.id}
                onClick={() => setTab(x.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold border transition-all ${tab === x.id ? 'bg-sky-600 text-white border-sky-700 shadow-sm' : 'bg-[var(--color-control-bg)] text-[var(--color-text-primary)] border-[var(--color-control-border)] hover:bg-[var(--color-control-hover)]'}`}
              >
                <Icon className="w-4 h-4" />
                {x.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-between flex-wrap gap-2">
            <span>{error}</span>
            <button onClick={refresh} className="text-sm underline hover:no-underline">Retry</button>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <RefreshCw className="w-8 h-8 text-violet-500 animate-spin" />
          </div>
        )}

        {!loading && data && consolidatedSummary && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)]">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">MICR</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{consolidatedSummary.micrTotal.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)]">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">Kiosk</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{consolidatedSummary.kioskTotal.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)]">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">CASH/CSM</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{consolidatedSummary.cashTotal.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Grand Total</p>
                <p className="text-2xl font-bold text-emerald-950 dark:text-emerald-50">{consolidatedSummary.grandTotal.toLocaleString()}</p>
                <p className="text-sm font-medium text-emerald-900/90 dark:text-emerald-100 mt-1">{formatDateForDisplay(data.dateRange.startDate)} - {formatDateForDisplay(data.dateRange.endDate)}</p>
              </div>
            </div>

            {tab === 'consolidated' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartDownloadWrapper filename="payment-types-mix" title="Payment Types Mix">
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Consolidated Payment Mix</h3>
                    <ResponsiveContainer width="100%" height={360}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'MICR', value: consolidatedSummary.micrTotal },
                            { name: 'Kiosk', value: consolidatedSummary.kioskTotal },
                            { name: 'CASH/CSM', value: consolidatedSummary.cashTotal },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="45%"
                          outerRadius={110}
                          dataKey="value"
                          label={renderMixPieLabel}
                          labelLine={{ stroke: '#9ca3af', strokeWidth: 1.5 }}
                          paddingAngle={2}
                          strokeWidth={2}
                          stroke="#1e293b"
                        >
                          {[
                            { name: 'MICR', value: consolidatedSummary.micrTotal },
                            { name: 'Kiosk', value: consolidatedSummary.kioskTotal },
                            { name: 'CASH/CSM', value: consolidatedSummary.cashTotal },
                          ].filter(d => d.value > 0).map((entry, idx) => {
                            const colorMap: Record<string, string> = { MICR: COLORS[0], Kiosk: COLORS[1], 'CASH/CSM': COLORS[2] };
                            return <Cell key={idx} fill={colorMap[entry.name] || COLORS[idx]} />;
                          })}
                        </Pie>
                        <Tooltip formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        <Legend
                          wrapperStyle={chartLegendStyle(ch)}
                          payload={[
                            { value: `MICR: ${consolidatedSummary.micrTotal.toLocaleString()}`, type: 'square', color: COLORS[0] },
                            { value: `Kiosk: ${consolidatedSummary.kioskTotal.toLocaleString()}`, type: 'square', color: COLORS[1] },
                            { value: `CASH/CSM: ${consolidatedSummary.cashTotal.toLocaleString()}`, type: 'square', color: COLORS[2] },
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                <ChartDownloadWrapper filename="payment-daily-by-type" title="Daily Payment Trend by Type">
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Daily Trend by Payment Type</h3>
                    <ResponsiveContainer width="100%" height={420}>
                      <BarChart data={consolidatedTrend} margin={{ top: 20, right: 20, bottom: 30 }} barCategoryGap="12%">
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} vertical={false} />
                        <XAxis
                          dataKey="period"
                          stroke={ch.axis}
                          tick={{ fill: ch.axis, fontSize: 11, fontWeight: 600 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                          tickFormatter={(v: string) => { const p = v.split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : v; }}
                        />
                        <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '10px 14px' }}
                          labelStyle={{ color: '#94a3b8', fontWeight: 700, marginBottom: 6, fontSize: 13 }}
                          itemStyle={{ padding: '2px 0' }}
                          formatter={(v: number, name: string) => [v.toLocaleString(), name]}
                          labelFormatter={(label: string) => {
                            const d = new Date(label + 'T00:00:00');
                            return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
                          }}
                        />
                        <Legend wrapperStyle={{ ...chartLegendStyle(ch), fontSize: 13, paddingTop: 8 }} />
                        <Bar dataKey="micr" name="MICR" fill={COLORS[0]} stackId="stack" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="kiosk" name="Kiosk" fill={COLORS[1]} stackId="stack" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="cash" name="CASH/CSM" fill={COLORS[2]} stackId="stack" radius={[3, 3, 0, 0]}>
                          <LabelList
                            dataKey="total"
                            position="top"
                            fill={ch.barTopLabel}
                            fontSize={11}
                            fontWeight={700}
                            offset={4}
                            formatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                <div className="lg:col-span-2 rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
                  <div className="p-4 border-b border-[var(--color-border-subtle)]">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Consolidated Table</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-primary)]">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold">Payment Type</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Count</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold">Share</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold">Top Contributor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        <tr>
                          <td className="px-4 py-2 text-[var(--color-text-primary)]">MICR</td>
                          <td className="px-4 py-2 text-right text-[var(--color-text-primary)]">{consolidatedSummary.micrTotal.toLocaleString()}</td>
                          <td className="px-4 py-2 text-right text-sky-900 dark:text-sky-200 font-semibold tabular-nums">{((consolidatedSummary.micrTotal / Math.max(consolidatedSummary.grandTotal, 1)) * 100).toFixed(2)}%</td>
                          <td className="px-4 py-2 text-[var(--color-text-tertiary)]">{cleanLabel(data.micr[0]?.MICR_BANK_ID)}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 text-[var(--color-text-primary)]">Kiosk</td>
                          <td className="px-4 py-2 text-right text-[var(--color-text-primary)]">{consolidatedSummary.kioskTotal.toLocaleString()}</td>
                          <td className="px-4 py-2 text-right text-sky-900 dark:text-sky-200 font-semibold tabular-nums">{((consolidatedSummary.kioskTotal / Math.max(consolidatedSummary.grandTotal, 1)) * 100).toFixed(2)}%</td>
                          <td className="px-4 py-2 text-[var(--color-text-tertiary)]">{cleanLabel(data.kiosk[0]?.DESCRIPTION_TEXT)}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 text-[var(--color-text-primary)]">CASH/CSM</td>
                          <td className="px-4 py-2 text-right text-[var(--color-text-primary)]">{consolidatedSummary.cashTotal.toLocaleString()}</td>
                          <td className="px-4 py-2 text-right text-sky-900 dark:text-sky-200 font-semibold tabular-nums">{((consolidatedSummary.cashTotal / Math.max(consolidatedSummary.grandTotal, 1)) * 100).toFixed(2)}%</td>
                          <td className="px-4 py-2 text-[var(--color-text-tertiary)]">{cleanLabel(data.cash[0]?.TRANS_SUBMITTER)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'weekly' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartDownloadWrapper filename="weekly-payment-trends" title="Weekly Payment Trends">
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Consolidated Trends</h3>
                    <ResponsiveContainer width="100%" height={350}>
                      <ComposedChart data={weeklyData} margin={{ top: 30, right: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} vertical={false} />
                        <XAxis dataKey="week" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis yAxisId="left" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis yAxisId="right" orientation="right" stroke="#06b6d4" tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                          labelStyle={{ color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}
                          formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)}
                        />
                        <Legend wrapperStyle={{ ...chartLegendStyle(ch), fontSize: 13 }} />
                        <Bar yAxisId="left" dataKey="total" fill={COLORS[0]} name="Total" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="total" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} offset={8} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        </Bar>
                        <Line yAxisId="right" type="monotone" dataKey="micr" stroke={COLORS[1]} name="MICR" strokeWidth={2} dot={{ r: 4 }} />
                        <Line yAxisId="right" type="monotone" dataKey="kiosk" stroke={COLORS[2]} name="Kiosk" strokeWidth={2} dot={{ r: 4 }} />
                        <Line yAxisId="right" type="monotone" dataKey="cash" stroke={COLORS[3]} name="CASH/CSM" strokeWidth={2} dot={{ r: 4 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                <ChartDownloadWrapper filename="weekly-total-bars" title="Weekly Total Volume">
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Total Volume</h3>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={weeklyData} margin={{ top: 30, right: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} vertical={false} />
                        <XAxis dataKey="week" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                          labelStyle={{ color: '#94a3b8', fontWeight: 700 }}
                          formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)}
                        />
                        <Bar dataKey="total" fill="#8b5cf6" radius={[8, 8, 0, 0]}>
                          <LabelList dataKey="total" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} offset={8} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>
              </div>
            )}

            {tab === 'individual' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="lg:col-span-2 flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-secondary)] mr-2">Payment Type:</span>
                  <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                    <button
                      onClick={() => setIndividualType('micr')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${individualType === 'micr' ? 'bg-violet-500 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'}`}
                    >
                      MICR
                    </button>
                    <button
                      onClick={() => setIndividualType('kiosk')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${individualType === 'kiosk' ? 'bg-violet-500 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'}`}
                    >
                      Kiosk
                    </button>
                    <button
                      onClick={() => setIndividualType('cash')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${individualType === 'cash' ? 'bg-violet-500 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'}`}
                    >
                      CASH/CSM
                    </button>
                  </div>
                </div>

                <ChartDownloadWrapper filename={`individual-trend-${individualType}`} title={`Individual Trend ${individualType.toUpperCase()}`}>
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">{individualType.toUpperCase()} Daily Trend</h3>
                    <ResponsiveContainer width="100%" height={320}>
                      <ComposedChart data={individualTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="period" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <Tooltip formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        <Legend />
                        <Bar dataKey="count" fill="#8b5cf6" name="Count">
                          <LabelList dataKey="count" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        </Bar>
                        <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Trend">
                          <LabelList dataKey="count" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        </Line>
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                <ChartDownloadWrapper filename={`individual-share-${individualType}`} title={`Individual Share ${individualType.toUpperCase()}`}>
                  <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">{individualType.toUpperCase()} Share by Contributor</h3>
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart
                        data={individualRows.slice(0, 10).map((r) => ({
                          name:
                            individualType === 'micr'
                              ? cleanLabel(r.MICR_BANK_ID)
                              : individualType === 'kiosk'
                              ? cleanLabel(r.DESCRIPTION_TEXT)
                              : cleanLabel(r.TRANS_SUBMITTER),
                          count: r.COUNT,
                          share: individualTotal > 0 ? Number(((r.COUNT / individualTotal) * 100).toFixed(2)) : 0,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="name" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <Tooltip formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        <Legend />
                        <Bar dataKey="count" fill="#3b82f6" name="Count">
                          <LabelList dataKey="count" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                <div className="lg:col-span-2 rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
                  <div className="p-4 border-b border-[var(--color-border-subtle)]">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{individualType.toUpperCase()} Detailed Breakdown</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[var(--color-control-bg)] text-[var(--color-text-secondary)]">
                        <tr>
                          <th className="px-4 py-3 text-left">#</th>
                          <th className="px-4 py-3 text-left">Label</th>
                          <th className="px-4 py-3 text-right">Count</th>
                          <th className="px-4 py-3 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {individualRows.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-[var(--color-text-muted)]">No data for selected period</td>
                          </tr>
                        ) : (
                          individualRows.map((r, idx) => (
                            <tr key={idx} className="hover:bg-[var(--color-control-bg)]">
                              <td className="px-4 py-2 text-[var(--color-text-secondary)]">{idx + 1}</td>
                              <td className="px-4 py-2 text-[var(--color-text-primary)]">
                                {individualType === 'micr'
                                  ? cleanLabel(r.MICR_BANK_ID)
                                  : individualType === 'kiosk'
                                  ? cleanLabel(r.DESCRIPTION_TEXT)
                                  : cleanLabel(r.TRANS_SUBMITTER)}
                              </td>
                              <td className="px-4 py-2 text-right text-[var(--color-text-primary)]">{r.COUNT.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right text-sky-900 dark:text-sky-200 font-semibold tabular-nums">
                                {individualTotal > 0 ? ((r.COUNT / individualTotal) * 100).toFixed(2) : '0.00'}%
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'insights' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Anomaly Flags</h3>
                  {anomalyFlags.length === 0 ? (
                    <p className="text-[var(--color-text-secondary)] text-sm">No major weekly spikes/drops detected (threshold +/-20%).</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {anomalyFlags.map((flag, i) => (
                        <li key={i} className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300">
                          {flag}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] p-6">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Market Comparison (Side by Side)</h3>
                  {compareLoading && <p className="text-[var(--color-text-secondary)] text-sm">Loading comparison market...</p>}
                  {!compareLoading && compareData && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="p-3 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)]">
                          <p className="text-xs text-[var(--color-text-secondary)]">{market.toUpperCase()}</p>
                          <p className="text-xl font-bold text-[var(--color-text-primary)]">{(data.summary.grandTotal || sumCounts(data.micr) + sumCounts(data.kiosk) + sumCounts(data.cash)).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)]">
                          <p className="text-xs text-[var(--color-text-secondary)]">{(market === 'curacao' ? 'DC' : 'CURACAO')}</p>
                          <p className="text-xl font-bold text-[var(--color-text-primary)]">{(compareData.summary.grandTotal || sumCounts(compareData.micr) + sumCounts(compareData.kiosk) + sumCounts(compareData.cash)).toLocaleString()}</p>
                        </div>
                      </div>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                          data={[
                            { type: 'MICR', current: data.summary.micrTotal, compare: compareData.summary.micrTotal },
                            { type: 'Kiosk', current: data.summary.kioskTotal, compare: compareData.summary.kioskTotal },
                            { type: 'CASH', current: data.summary.cashTotal, compare: compareData.summary.cashTotal },
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis dataKey="type" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                          <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                          <Tooltip formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                          <Legend />
                          <Bar dataKey="current" fill="#8b5cf6" name={market.toUpperCase()}>
                            <LabelList dataKey="current" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                          </Bar>
                          <Bar dataKey="compare" fill="#10b981" name={market === 'curacao' ? 'DC' : 'CURACAO'}>
                            <LabelList dataKey="compare" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} formatter={(v: number) => (typeof v === 'number' ? v.toLocaleString() : v)} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </>
                  )}
                  {!compareLoading && !compareData && (
                    <p className="text-[var(--color-text-secondary)] text-sm">Comparison data unavailable for selected period.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
