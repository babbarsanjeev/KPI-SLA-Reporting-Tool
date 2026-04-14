'use client';

import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { fetchJson } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, ComposedChart, Cell, LabelList, ReferenceLine,
  PieChart as RechartsPieChart, Pie
} from 'recharts';
import {
  TrendingUp, TrendingDown, Activity, CheckCircle2, XCircle, AlertTriangle,
  BarChart3, LineChart as LineChartIcon, PieChart, Info, Hash, Calendar,
  ArrowUpRight, ArrowDownRight, Percent, RefreshCw, Table, Target, Users,
  CheckCircle, AlertCircle
} from 'lucide-react';

// Color palette - consistent with other KPIs
const COLORS = {
  success: '#22c55e',     // Green for success
  failure: '#ef4444',     // Red for failure
  primary: '#a78bfa',     // Purple
  secondary: '#22d3ee',   // Cyan
  accent: '#f59e0b',      // Orange/Amber
  neutral: '#6b7280',     // Gray
};

interface RECONRecord {
  from_date: string;
  to_date: string;
  tot_count: number;
  failure_cnt: number;
  success_cnt: number;
  success_per: number;
  fail_per: number;
  report_run_date: string;
}

interface RECONSummary {
  latest_success_per: number;
  latest_fail_per: number;
  avg_success_per: number;
  avg_fail_per: number;
  total_records: number;
  latest_tot_count: number;
  latest_success_cnt: number;
  latest_failure_cnt: number;
  min_success_per: number;
  max_success_per: number;
  last_report_date: string | null;
}

interface TrendRecord {
  month_label: string;
  from_date: string;
  to_date: string;
  success_per: number;
  fail_per: number;
  tot_count: number;
  success_cnt: number;
  failure_cnt: number;
}

export default function RECONKPIPage() {
  const [records, setRecords] = useState<RECONRecord[]>([]);
  const [summary, setSummary] = useState<RECONSummary | null>(null);
  const [weeklyTrend, setWeeklyTrend] = useState<TrendRecord[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<TrendRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'trends' | 'analysis'>('overview');
  const [showRawData, setShowRawData] = useState(false);

  // Fetch data
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const result = await fetchJson<{ success: boolean; data?: { records: any[]; summary: any; weeklyTrend: any[]; monthlyTrend: any[] }; error?: string }>('/api/kpi/recon?action=all&weeks=16&months=12&limit=100');

        if (!result.success) {
          throw new Error(result.error || 'Failed to fetch RECON KPI data');
        }

        setRecords(result.data.records || []);
        setSummary(result.data.summary || null);
        setWeeklyTrend(result.data.weeklyTrend || []);
        setMonthlyTrend(result.data.monthlyTrend || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Format number with K/M suffix
  const formatValue = (value: number): string => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toFixed(value % 1 === 0 ? 0 : 2);
  };

  // Format date
  const formatDate = (dateStr: string): string => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 bg-surface-strong backdrop-blur-sm border border-[var(--color-control-border)] rounded-lg shadow-xl text-[var(--color-text-primary)] text-xs">
          <p className="font-bold mb-2 text-[var(--color-text-tertiary)]">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={`item-${index}`} className="flex items-center gap-2 py-0.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></span>
              <span className="text-[var(--color-text-secondary)]">{entry.name}:</span>
              <span className="font-semibold">{typeof entry.value === 'number' ? formatValue(entry.value) : entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Calculate week-over-week change
  const wowChange = useMemo(() => {
    if (weeklyTrend.length < 2) return 0;
    const latest = weeklyTrend[weeklyTrend.length - 1]?.success_per || 0;
    const previous = weeklyTrend[weeklyTrend.length - 2]?.success_per || 0;
    return latest - previous;
  }, [weeklyTrend]);

  // Generate observations
  const observations = useMemo(() => {
    if (!summary || weeklyTrend.length === 0) return [];

    const obs: { type: 'success' | 'warning' | 'info'; message: string }[] = [];

    // Success rate observation
    if (summary.latest_success_per >= 99) {
      obs.push({ type: 'success', message: `Excellent collection success rate at ${summary.latest_success_per}%` });
    } else if (summary.latest_success_per >= 95) {
      obs.push({ type: 'info', message: `Good collection success rate at ${summary.latest_success_per}%` });
    } else {
      obs.push({ type: 'warning', message: `Collection success rate needs attention at ${summary.latest_success_per}%` });
    }

    // WoW trend
    if (wowChange > 0) {
      obs.push({ type: 'success', message: `Success rate improved by ${wowChange.toFixed(2)}% from last week` });
    } else if (wowChange < 0) {
      obs.push({ type: 'warning', message: `Success rate declined by ${Math.abs(wowChange).toFixed(2)}% from last week` });
    }

    // Failure count
    if (summary.latest_failure_cnt > 0) {
      obs.push({ type: 'info', message: `${formatValue(summary.latest_failure_cnt)} accounts remain in collection status` });
    }

    // Average vs latest
    if (summary.latest_success_per > summary.avg_success_per) {
      obs.push({ type: 'success', message: `Current performance above historical average (${summary.avg_success_per}%)` });
    }

    return obs;
  }, [summary, wowChange, weeklyTrend]);

  // Distribution data for pie chart
  const distributionData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Success', value: summary.latest_success_cnt, fill: COLORS.success },
      { name: 'Failure', value: summary.latest_failure_cnt, fill: COLORS.failure },
    ];
  }, [summary]);

  // Week-over-week change data
  const wowData = useMemo(() => {
    if (weeklyTrend.length < 2) return [];
    return weeklyTrend.slice(1).map((item, index) => {
      const prev = weeklyTrend[index];
      const change = item.success_per - prev.success_per;
      return {
        week: item.month_label,
        change: parseFloat(change.toFixed(2)),
      };
    });
  }, [weeklyTrend]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <RefreshCw className="w-12 h-12 text-violet-400 animate-spin mx-auto mb-4" />
            <p className="text-[var(--color-text-secondary)]">Loading RECON KPI data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center bg-red-500/10 border border-red-500/20 rounded-xl p-8">
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-medium mb-2">Error Loading Data</p>
            <p className="text-[var(--color-text-muted)] text-sm">{error}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-violet-500/20 to-cyan-500/20 rounded-lg">
                <Target className="w-6 h-6 text-violet-400" />
              </div>
              Collection Reconciliation KPI
            </h1>
            <p className="text-[var(--color-text-secondary)] mt-1">
              Weekly collection success rate analysis • KPI ID: 1368
            </p>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 bg-[var(--color-control-bg)] rounded-lg p-1">
            {(['overview', 'trends', 'analysis'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  viewMode === mode
                    ? 'bg-violet-500 text-white'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'
                }`}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {/* Success Rate */}
            <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 rounded-xl p-4 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">Success Rate</span>
              </div>
              <p className="text-2xl font-bold text-emerald-400">{summary.latest_success_per}%</p>
              <div className="flex items-center gap-1 mt-1">
                {wowChange >= 0 ? (
                  <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3 h-3 text-red-400" />
                )}
                <span className={`text-xs ${wowChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {wowChange >= 0 ? '+' : ''}{wowChange.toFixed(2)}% WoW
                </span>
              </div>
            </div>

            {/* Failure Rate */}
            <div className="bg-gradient-to-br from-red-500/10 to-red-500/5 rounded-xl p-4 border border-red-500/20">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">Failure Rate</span>
              </div>
              <p className="text-2xl font-bold text-red-400">{summary.latest_fail_per}%</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Still in collection</p>
            </div>

            {/* Total Accounts */}
            <div className="bg-gradient-to-br from-violet-500/10 to-violet-500/5 rounded-xl p-4 border border-violet-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-violet-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">Total Accounts</span>
              </div>
              <p className="text-2xl font-bold text-violet-400">{formatValue(summary.latest_tot_count)}</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">This period</p>
            </div>

            {/* Success Count */}
            <div className="bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 rounded-xl p-4 border border-cyan-500/20">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">Cleared</span>
              </div>
              <p className="text-2xl font-bold text-cyan-400">{formatValue(summary.latest_success_cnt)}</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Accounts cleared</p>
            </div>

            {/* Failure Count */}
            <div className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 rounded-xl p-4 border border-amber-500/20">
              <div className="flex items-center gap-2 mb-2">
                <XCircle className="w-4 h-4 text-amber-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">In Collection</span>
              </div>
              <p className="text-2xl font-bold text-amber-400">{formatValue(summary.latest_failure_cnt)}</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Still pending</p>
            </div>

            {/* Average Success */}
            <div className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 rounded-xl p-4 border border-blue-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-[var(--color-text-secondary)]">Avg Success</span>
              </div>
              <p className="text-2xl font-bold text-blue-400">{summary.avg_success_per}%</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">{summary.total_records} weeks data</p>
            </div>
          </div>
        )}

        {/* ===== OVERVIEW VIEW ===== */}
        {viewMode === 'overview' && (
          <div className="space-y-6">
            {/* Main Chart - Success Rate Trend */}
            <ChartDownloadWrapper filename="recon-success-rate-trend">
              <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-violet-400" />
                  Weekly Success Rate Trend
                </h2>
                <ResponsiveContainer width="100%" height={420}>
                  <ComposedChart data={weeklyTrend} margin={{ top: 50, right: 50, left: 30, bottom: 90 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.4} />
                    <XAxis 
                      dataKey="month_label" 
                      stroke="#e5e7eb" 
                      fontSize={9} 
                      fontWeight={600}
                      tickLine={{ stroke: '#6b7280' }}
                      axisLine={{ stroke: '#6b7280', strokeWidth: 2 }}
                      angle={-55}
                      textAnchor="end"
                      height={90}
                      interval={0}
                      tick={{ fill: '#d1d5db' }}
                    />
                    <YAxis 
                      yAxisId="left"
                      stroke="#e5e7eb" 
                      fontSize={12} 
                      fontWeight={700}
                      tickFormatter={(v) => `${v}%`}
                      domain={[95, 101]}
                      axisLine={{ stroke: '#22c55e', strokeWidth: 2 }}
                      tickLine={{ stroke: '#22c55e' }}
                      tick={{ fill: '#22c55e' }}
                      label={{ value: 'Success %', angle: -90, position: 'insideLeft', fill: '#22c55e', fontWeight: 700, fontSize: 11 }}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="#e5e7eb" 
                      fontSize={12} 
                      fontWeight={700}
                      tickFormatter={formatValue}
                      axisLine={{ stroke: '#a78bfa', strokeWidth: 2 }}
                      tickLine={{ stroke: '#a78bfa' }}
                      tick={{ fill: '#a78bfa' }}
                      label={{ value: 'Accounts', angle: 90, position: 'insideRight', fill: '#a78bfa', fontWeight: 700, fontSize: 11 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ paddingTop: 10, fontWeight: 600 }} />
                    <Bar yAxisId="right" dataKey="tot_count" fill={COLORS.primary} name="Total Accounts" radius={[4, 4, 0, 0]} opacity={0.85}>
                      <LabelList 
                        dataKey="tot_count" 
                        position="inside" 
                        fontSize={10} 
                        fontWeight={700}
                        fill="#ffffff" 
                        formatter={formatValue} 
                      />
                    </Bar>
                    <Line 
                      yAxisId="left" 
                      type="monotone" 
                      dataKey="success_per" 
                      stroke={COLORS.success} 
                      strokeWidth={4} 
                      dot={{ fill: COLORS.success, r: 8, strokeWidth: 3, stroke: '#064e3b' }} 
                      activeDot={{ r: 10, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                      name="Success Rate %"
                    >
                      <LabelList 
                        dataKey="success_per" 
                        position="top" 
                        fontSize={11} 
                        fontWeight={800}
                        fill="#22c55e" 
                        formatter={(v: number) => `${v}%`}
                        offset={12}
                      />
                    </Line>
                    <ReferenceLine yAxisId="left" y={99} stroke="#facc15" strokeWidth={2} strokeDasharray="8 4" label={{ value: '⭐ Target 99%', position: 'right', fill: '#facc15', fontSize: 11, fontWeight: 700 }} />
                  </ComposedChart>
                </ResponsiveContainer>
                {/* Summary Row */}
                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-[var(--color-control-border)]">
                  <div className="text-center">
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Latest Success Rate</p>
                    <p className="text-xl font-bold text-emerald-400">{weeklyTrend[weeklyTrend.length - 1]?.success_per || 0}%</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Latest Total Accounts</p>
                    <p className="text-xl font-bold text-violet-400">{formatValue(weeklyTrend[weeklyTrend.length - 1]?.tot_count || 0)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Weeks Shown</p>
                    <p className="text-xl font-bold text-cyan-400">{weeklyTrend.length}</p>
                  </div>
                </div>
              </div>
            </ChartDownloadWrapper>

            {/* Split View - Success vs Failure */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Success Count Trend */}
              <ChartDownloadWrapper filename="recon-success-count-trend">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-sm font-semibold text-[var(--color-text-tertiary)] mb-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Accounts Cleared from Collection
                  </h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={weeklyTrend} margin={{ top: 30, right: 20, left: 10, bottom: 60 }}>
                      <defs>
                        <linearGradient id="successGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.5} />
                          <stop offset="95%" stopColor={COLORS.success} stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.4} />
                      <XAxis 
                        dataKey="month_label" 
                        fontSize={8} 
                        fontWeight={600}
                        stroke="#d1d5db" 
                        angle={-55} 
                        textAnchor="end" 
                        height={60} 
                        interval={1}
                        axisLine={{ stroke: '#6b7280', strokeWidth: 2 }}
                        tick={{ fill: '#9ca3af' }}
                      />
                      <YAxis 
                        fontSize={11} 
                        fontWeight={700}
                        stroke="#22c55e" 
                        tickFormatter={formatValue}
                        axisLine={{ stroke: '#22c55e', strokeWidth: 2 }}
                        tick={{ fill: '#22c55e' }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area 
                        type="monotone" 
                        dataKey="success_cnt" 
                        stroke={COLORS.success} 
                        strokeWidth={3} 
                        fill="url(#successGradient)" 
                        name="Cleared"
                        dot={{ fill: '#10b981', r: 5, strokeWidth: 2, stroke: '#064e3b' }}
                        activeDot={{ r: 8, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                      >
                        <LabelList 
                          dataKey="success_cnt" 
                          position="top" 
                          fontSize={10} 
                          fontWeight={700}
                          fill="#22c55e" 
                          formatter={formatValue}
                          offset={8}
                        />
                      </Area>
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="text-center mt-3 pt-3 border-t border-[var(--color-control-border)]">
                    <span className="text-sm text-[var(--color-text-secondary)] font-medium">Latest Cleared: </span>
                    <span className="text-lg font-bold text-emerald-400">{formatValue(weeklyTrend[weeklyTrend.length - 1]?.success_cnt || 0)}</span>
                  </div>
                </div>
              </ChartDownloadWrapper>

              {/* Failure Count Trend */}
              <ChartDownloadWrapper filename="recon-failure-count-trend">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-sm font-semibold text-[var(--color-text-tertiary)] mb-4 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    Accounts Still in Collection
                  </h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={weeklyTrend} margin={{ top: 30, right: 20, left: 10, bottom: 60 }}>
                      <defs>
                        <linearGradient id="failureGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={COLORS.failure} stopOpacity={0.5} />
                          <stop offset="95%" stopColor={COLORS.failure} stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.4} />
                      <XAxis 
                        dataKey="month_label" 
                        fontSize={8} 
                        fontWeight={600}
                        stroke="#d1d5db" 
                        angle={-55} 
                        textAnchor="end" 
                        height={60} 
                        interval={1}
                        axisLine={{ stroke: '#6b7280', strokeWidth: 2 }}
                        tick={{ fill: '#9ca3af' }}
                      />
                      <YAxis 
                        fontSize={11} 
                        fontWeight={700}
                        stroke="#ef4444" 
                        tickFormatter={formatValue}
                        axisLine={{ stroke: '#ef4444', strokeWidth: 2 }}
                        tick={{ fill: '#ef4444' }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area 
                        type="monotone" 
                        dataKey="failure_cnt" 
                        stroke={COLORS.failure} 
                        strokeWidth={3} 
                        fill="url(#failureGradient)" 
                        name="In Collection"
                        dot={{ fill: '#ef4444', r: 5, strokeWidth: 2, stroke: '#7f1d1d' }}
                        activeDot={{ r: 8, fill: '#ef4444', stroke: '#ffffff', strokeWidth: 2 }}
                      >
                        <LabelList 
                          dataKey="failure_cnt" 
                          position="top" 
                          fontSize={10} 
                          fontWeight={700}
                          fill="#ef4444" 
                          formatter={formatValue}
                          offset={8}
                        />
                      </Area>
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="text-center mt-3 pt-3 border-t border-[var(--color-control-border)]">
                    <span className="text-sm text-[var(--color-text-secondary)] font-medium">Latest In Collection: </span>
                    <span className="text-lg font-bold text-red-400">{formatValue(weeklyTrend[weeklyTrend.length - 1]?.failure_cnt || 0)}</span>
                  </div>
                </div>
              </ChartDownloadWrapper>
            </div>

            {/* Key Observations */}
            {observations.length > 0 && (
              <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <Info className="w-5 h-5 text-blue-400" />
                  Key Observations
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {observations.map((obs, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-3 rounded-lg ${
                        obs.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20' :
                        obs.type === 'warning' ? 'bg-amber-500/10 border border-amber-500/20' :
                        'bg-blue-500/10 border border-blue-500/20'
                      }`}
                    >
                      {obs.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : obs.type === 'warning' ? (
                        <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                      )}
                      <span className={`text-sm ${
                        obs.type === 'success' ? 'text-emerald-300' :
                        obs.type === 'warning' ? 'text-amber-300' :
                        'text-blue-300'
                      }`}>
                        {obs.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== TRENDS VIEW ===== */}
        {viewMode === 'trends' && (
          <div className="space-y-6">
            {/* Monthly Aggregated Trend */}
            <ChartDownloadWrapper filename="recon-monthly-trend">
              <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-violet-400" />
                  Monthly Performance Trend
                </h2>
                <ResponsiveContainer width="100%" height={350}>
                  <ComposedChart data={monthlyTrend} margin={{ top: 30, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month_label" stroke="#9ca3af" fontSize={11} />
                    <YAxis 
                      yAxisId="left"
                      stroke="#9ca3af" 
                      fontSize={11} 
                      tickFormatter={(v) => `${v}%`}
                      domain={[90, 100]}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="#9ca3af" 
                      fontSize={11} 
                      tickFormatter={formatValue}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar yAxisId="right" dataKey="tot_count" fill={COLORS.secondary} name="Total Accounts" radius={[4, 4, 0, 0]} opacity={0.6}>
                      <LabelList dataKey="tot_count" position="top" fontSize={9} fill={COLORS.secondary} formatter={formatValue} />
                    </Bar>
                    <Line 
                      yAxisId="left" 
                      type="monotone" 
                      dataKey="success_per" 
                      stroke={COLORS.success} 
                      strokeWidth={3} 
                      dot={{ fill: COLORS.success, r: 5 }} 
                      name="Avg Success %"
                    >
                      <LabelList dataKey="success_per" position="top" fontSize={10} fontWeight={600} fill={COLORS.success} formatter={(v: number) => `${v}%`} />
                    </Line>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* Success vs Failure Rate */}
            <ChartDownloadWrapper filename="recon-success-vs-failure">
              <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" />
                  Success vs Failure Rate (Weekly)
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={weeklyTrend} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
                    <defs>
                      <linearGradient id="successAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={COLORS.success} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="failAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.failure} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={COLORS.failure} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month_label" stroke="#9ca3af" fontSize={9} angle={-45} textAnchor="end" height={50} />
                    <YAxis stroke="#9ca3af" fontSize={11} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="success_per" stroke={COLORS.success} strokeWidth={2} fill="url(#successAreaGrad)" name="Success %" />
                    <Area type="monotone" dataKey="fail_per" stroke={COLORS.failure} strokeWidth={2} fill="url(#failAreaGrad)" name="Failure %" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* Week-over-Week Change */}
            {wowData.length > 0 && (
              <ChartDownloadWrapper filename="recon-wow-change">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Percent className="w-5 h-5 text-amber-400" />
                    Week-over-Week Change
                  </h2>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={wowData} margin={{ top: 25, right: 20, left: 20, bottom: 50 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="week" fontSize={8} stroke="#9ca3af" angle={-45} textAnchor="end" height={50} />
                      <YAxis fontSize={10} stroke="#9ca3af" tickFormatter={(v) => `${v}%`} />
                      <Tooltip formatter={(v: number) => [`${v}%`, 'Change']} contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      <ReferenceLine y={0} stroke="#6b7280" />
                      <Bar dataKey="change" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="change" position="top" fontSize={9} fontWeight={600} formatter={(v: number) => `${v > 0 ? '+' : ''}${v}%`} fill="#9ca3af" />
                        {wowData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.change >= 0 ? COLORS.success : COLORS.failure} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            )}
          </div>
        )}

        {/* ===== ANALYSIS VIEW ===== */}
        {viewMode === 'analysis' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Distribution Pie Chart */}
              <ChartDownloadWrapper filename="recon-distribution">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-violet-400" />
                    Latest Period Distribution
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={distributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      >
                        {distributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatValue(v)} contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.success }}></div>
                      <span className="text-sm text-[var(--color-text-secondary)]">Cleared: {formatValue(summary?.latest_success_cnt || 0)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.failure }}></div>
                      <span className="text-sm text-[var(--color-text-secondary)]">In Collection: {formatValue(summary?.latest_failure_cnt || 0)}</span>
                    </div>
                  </div>
                </div>
              </ChartDownloadWrapper>

              {/* Statistics Summary */}
              <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <Hash className="w-5 h-5 text-cyan-400" />
                  Statistics Summary
                </h2>
                {summary && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">Best Success Rate</p>
                        <p className="text-xl font-bold text-emerald-400">{summary.max_success_per}%</p>
                      </div>
                      <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">Lowest Success Rate</p>
                        <p className="text-xl font-bold text-red-400">{summary.min_success_per}%</p>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-violet-500/10 rounded-lg border border-violet-500/20">
                      <p className="text-xs text-[var(--color-text-secondary)] mb-1">Average Success Rate</p>
                      <p className="text-xl font-bold text-violet-400">{summary.avg_success_per}%</p>
                      <p className="text-xs text-[var(--color-text-muted)] mt-1">Based on {summary.total_records} weekly reports</p>
                    </div>

                    <div className="p-4 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
                      <p className="text-xs text-[var(--color-text-secondary)] mb-1">Last Report Date</p>
                      <p className="text-lg font-semibold text-cyan-400">
                        {summary.last_report_date ? formatDate(summary.last_report_date) : 'N/A'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Raw Data Toggle */}
            <div className="flex justify-end">
              <button
                onClick={() => setShowRawData(!showRawData)}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] rounded-lg text-sm text-[var(--color-text-tertiary)] transition-colors"
              >
                <Table className="w-4 h-4" />
                {showRawData ? 'Hide' : 'Show'} Raw Data
              </button>
            </div>

            {/* Raw Data Table */}
            {showRawData && (
              <div className="bg-[var(--color-control-bg)] rounded-xl border border-[var(--color-control-border)] overflow-hidden">
                <div className="p-4 border-b border-[var(--color-control-border)]">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-violet-400" />
                    Weekly Records ({records.length} entries)
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-control-bg)] sticky top-0">
                      <tr>
                        <th className="text-left p-3 text-[var(--color-text-secondary)] font-medium">Period</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Total</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Success</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Failure</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Success %</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Fail %</th>
                        <th className="text-right p-3 text-[var(--color-text-secondary)] font-medium">Report Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-subtle)]">
                      {records.map((record, index) => (
                        <tr key={index} className="hover:bg-[var(--color-control-bg)] transition-colors">
                          <td className="p-3 text-[var(--color-text-tertiary)]">
                            {formatDate(record.from_date)} - {formatDate(record.to_date)}
                          </td>
                          <td className="p-3 text-right text-[var(--color-text-tertiary)] font-medium">
                            {formatValue(record.tot_count)}
                          </td>
                          <td className="p-3 text-right text-emerald-400 font-medium">
                            {formatValue(record.success_cnt)}
                          </td>
                          <td className="p-3 text-right text-red-400 font-medium">
                            {formatValue(record.failure_cnt)}
                          </td>
                          <td className="p-3 text-right">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              record.success_per >= 99 ? 'bg-emerald-500/20 text-emerald-400' :
                              record.success_per >= 95 ? 'bg-amber-500/20 text-amber-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>
                              {record.success_per}%
                            </span>
                          </td>
                          <td className="p-3 text-right text-[var(--color-text-secondary)]">
                            {record.fail_per}%
                          </td>
                          <td className="p-3 text-right text-[var(--color-text-muted)] text-xs">
                            {formatDate(record.report_run_date)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

