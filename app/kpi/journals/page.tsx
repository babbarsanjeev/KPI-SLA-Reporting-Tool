'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { cn, fetchJson } from '@/lib/utils';
import {
  ArrowLeft,
  FileText,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  XCircle,
  Hash,
  Calendar,
  BarChart3,
  Activity,
  DollarSign,
  Clock,
  CalendarDays,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  CalendarRange,
  Download,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LabelList,
  Area,
  AreaChart,
  ComposedChart,
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';

// Types for Journals KPI data
interface JournalSummary {
  totalRecords: number;
  totalMatched: number;
  totalMismatched: number;
  matchRate: number;
  totalRevenue: number;
  avgDailyRevenue: number;
  periodStart: string;
  periodEnd: string;
  kpiStatus: number;
  yesterdayFeedExists: boolean;
  lastFeedDate: string | null;
  pendingSince: string | null;
}

interface JournalRecord {
  subcycleDate: string;
  completionDate: string;
  fileName: string | null;
  fileDetail: string | null;
  recordCountDb: number;
  feedFileAmount: number | null;
  dbAmount: number;
  absDbAmount: number;
  matchStatus: 'MATCH' | 'MISMATCH';
  feedType: 'DAILY' | 'MONTHLY';
}

interface DailyComparison {
  label: string;
  daysAgo: number;
  date: string;
  dateFormatted: string;
  dayName: string;
  recordCount: number;
  revenue: number;
  matchStatus: 'MATCH' | 'MISMATCH';
  fileName: string | null;
  changePercent: number | null;
}

interface MonthlyComparison {
  label: string;
  monthsAgo: number;
  month: string;
  monthName: string;
  recordCount: number;
  revenue: number;
  fileCount: number;
  changePercent: number | null;
}

interface JournalsData {
  summary: JournalSummary;
  latestRecords: JournalRecord[];
  dailyComparisons: DailyComparison[];
  monthlyComparisons: MonthlyComparison[];
  dailyTrend: { date: string; dateLabel: string; records: number; revenue: number }[];
  monthlyTrend: { month: string; monthName: string; records: number; revenue: number }[];
  queryStats: { totalTime: number; queriesRun: number };
}

type ViewMode = 'summary' | 'daily' | 'monthly' | 'records';
type FeedTypeFilter = 'all' | 'daily' | 'monthly';
type RecordsPeriodFilter = 'all' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'custom';

export default function JournalsKPIPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<JournalsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [period, setPeriod] = useState<string>('7d'); // Default to 7 days
  
  // Records view filters
  const [feedTypeFilter, setFeedTypeFilter] = useState<FeedTypeFilter>('all');
  const [recordsPeriodFilter, setRecordsPeriodFilter] = useState<RecordsPeriodFilter>('all');
  const [customDateFrom, setCustomDateFrom] = useState<string>('');
  const [customDateTo, setCustomDateTo] = useState<string>('');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson<{ success: boolean; data?: JournalsData; error?: string }>(
        `/api/kpi/journals?period=${period}`
      );
      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to fetch data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period]);

  // Format number with commas
  const formatNumber = (num: number) => num.toLocaleString();

  // Format currency in ANG
  const formatCurrency = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M ANG`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K ANG`;
    return `${num.toFixed(2)} ANG`;
  };

  // Format currency short (for charts)
  const formatCurrencyShort = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
    return num.toFixed(0);
  };

  // Prepare chart data
  const dailyChartData = useMemo(() => {
    if (!data?.dailyTrend) return [];
    return data.dailyTrend.map(d => ({
      ...d,
      revenueK: d.revenue / 1000,
      recordsK: d.records / 1000,
      revenueLabel: formatCurrencyShort(d.revenue),
    }));
  }, [data?.dailyTrend]);

  const monthlyChartData = useMemo(() => {
    if (!data?.monthlyTrend) return [];
    return data.monthlyTrend.map(d => ({
      ...d,
      revenueM: d.revenue / 1000000,
      recordsM: d.records / 1000000,
      revenueLabel: `${(d.revenue / 1000000).toFixed(1)}M`,
    }));
  }, [data?.monthlyTrend]);

  // Daily comparison chart data
  const dailyComparisonChartData = useMemo(() => {
    if (!data?.dailyComparisons) return [];
    return data.dailyComparisons.map(d => ({
      ...d,
      revenueK: d.revenue / 1000,
      revenueLabel: formatCurrencyShort(d.revenue),
    }));
  }, [data?.dailyComparisons]);

  // Monthly comparison chart data
  const monthlyComparisonChartData = useMemo(() => {
    if (!data?.monthlyComparisons) return [];
    return data.monthlyComparisons.map(d => ({
      ...d,
      revenueM: d.revenue / 1000000,
      revenueLabel: `${(d.revenue / 1000000).toFixed(1)}M`,
    }));
  }, [data?.monthlyComparisons]);

  // Get week/month date ranges
  const getDateRanges = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    
    // This week (Monday to Sunday)
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekStart.getDate() + 6);
    
    // Last week
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(thisWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(lastWeekStart);
    lastWeekEnd.setDate(lastWeekStart.getDate() + 6);
    
    // This month
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Last month
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    
    return {
      thisWeek: { start: thisWeekStart, end: thisWeekEnd },
      lastWeek: { start: lastWeekStart, end: lastWeekEnd },
      thisMonth: { start: thisMonthStart, end: thisMonthEnd },
      lastMonth: { start: lastMonthStart, end: lastMonthEnd },
    };
  };

  // Filtered records for Records view
  const filteredRecords = useMemo(() => {
    if (!data?.latestRecords) return [];
    
    let records = [...data.latestRecords];
    
    // Filter by feed type
    if (feedTypeFilter !== 'all') {
      records = records.filter(r => r.feedType.toLowerCase() === feedTypeFilter);
    }
    
    // Filter by date range
    if (recordsPeriodFilter !== 'all') {
      const dateRanges = getDateRanges();
      let startDate: Date | null = null;
      let endDate: Date | null = null;
      
      switch (recordsPeriodFilter) {
        case 'thisWeek':
          startDate = dateRanges.thisWeek.start;
          endDate = dateRanges.thisWeek.end;
          break;
        case 'lastWeek':
          startDate = dateRanges.lastWeek.start;
          endDate = dateRanges.lastWeek.end;
          break;
        case 'thisMonth':
          startDate = dateRanges.thisMonth.start;
          endDate = dateRanges.thisMonth.end;
          break;
        case 'lastMonth':
          startDate = dateRanges.lastMonth.start;
          endDate = dateRanges.lastMonth.end;
          break;
        case 'custom':
          if (customDateFrom) startDate = new Date(customDateFrom);
          if (customDateTo) endDate = new Date(customDateTo);
          break;
      }
      
      if (startDate || endDate) {
        records = records.filter(r => {
          const recordDate = new Date(r.subcycleDate);
          if (startDate && recordDate < startDate) return false;
          if (endDate && recordDate > endDate) return false;
          return true;
        });
      }
    }
    
    return records;
  }, [data?.latestRecords, feedTypeFilter, recordsPeriodFilter, customDateFrom, customDateTo]);

  // Calculate filtered stats
  const filteredStats = useMemo(() => {
    if (!filteredRecords.length) return { count: 0, totalRevenue: 0, totalRecords: 0 };
    return {
      count: filteredRecords.length,
      totalRevenue: filteredRecords.reduce((sum, r) => sum + r.absDbAmount, 0),
      totalRecords: filteredRecords.reduce((sum, r) => sum + r.recordCountDb, 0),
    };
  }, [filteredRecords]);

  // View mode options
  const viewModeOptions: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'summary', icon: <BarChart3 className="w-4 h-4" />, label: 'Summary' },
    { mode: 'daily', icon: <CalendarDays className="w-4 h-4" />, label: 'Daily' },
    { mode: 'monthly', icon: <Calendar className="w-4 h-4" />, label: 'Monthly' },
    { mode: 'records', icon: <FileText className="w-4 h-4" />, label: 'Records' },
  ];

  // Period options
  const periodOptions = [
    { value: '7d', label: '7D' },
    { value: '14d', label: '14D' },
    { value: '30d', label: '30D' },
    { value: '60d', label: '60D' },
    { value: '90d', label: '90D' },
  ];

  // Change percent badge
  const ChangePercentBadge = ({ value }: { value: number | null }) => {
    if (value === null) return null;
    const isPositive = value >= 0;
    return (
      <span className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
        isPositive ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
      )}>
        {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {isPositive ? '+' : ''}{value.toFixed(1)}%
      </span>
    );
  };

  return (
    <>
      <PageHeader
        title="Journals Delivery KPI"
        subtitle="DC-3.7.7 System | File vs DB Reconciliation & Revenue Tracking (ANG)"
      />

      <div className="p-6 space-y-6">
        {/* Back Link & Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <div className="flex items-center gap-4">
            {/* View Mode Toggle */}
            <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
              {viewModeOptions.map(({ mode, icon, label }) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                    viewMode === mode
                      ? "bg-emerald-500 text-white"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                  )}
                >
                  {icon}
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-light)] transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[var(--color-text-secondary)]" />
          <span className="text-sm text-[var(--color-text-secondary)]">Period:</span>
          <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
            {periodOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={cn(
                  "px-3 py-1 rounded-md text-sm font-medium transition-all",
                  period === opt.value
                    ? "bg-emerald-500 text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="flex items-center gap-3 text-emerald-400">
              <RefreshCw className="w-6 h-6 animate-spin" />
              <span>Loading Journals data...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
            <p className="font-semibold">Error loading data</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Data Content */}
        {!loading && !error && data && (
          <>
            {/* ===== SUMMARY VIEW ===== */}
            {viewMode === 'summary' && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <ChartDownloadWrapper filename="journals-summary-cards" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* KPI Status */}
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      data.summary.kpiStatus === 100
                        ? "bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border-emerald-500/20"
                        : "bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/20"
                    )}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={cn(
                          "p-2 rounded-lg",
                          data.summary.kpiStatus === 100 ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                        )}>
                          {data.summary.kpiStatus === 100 ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">KPI Status</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{data.summary.kpiStatus}%</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2">
                        {data.summary.yesterdayFeedExists ? "Yesterday's feed ✓" : "Yesterday's feed missing"}
                      </p>
                      {!data.summary.yesterdayFeedExists && data.summary.pendingSince && (
                        <p className="text-sm text-red-800 dark:text-red-200 mt-1 font-semibold">
                          Pending since {data.summary.pendingSince}
                        </p>
                      )}
                      {data.summary.lastFeedDate && (
                        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mt-1">
                          Last feed: {data.summary.lastFeedDate}
                        </p>
                      )}
                    </div>

                    {/* Match Rate */}
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      data.summary.matchRate >= 99 
                        ? "bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border-emerald-500/20"
                        : "bg-gradient-to-br from-amber-500/20 to-amber-600/10 border-amber-500/20"
                    )}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={cn(
                          "p-2 rounded-lg",
                          data.summary.matchRate >= 99 ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
                        )}>
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Match Rate</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{data.summary.matchRate}%</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2">
                        {data.summary.totalMatched} matched / {data.summary.totalMismatched} mismatched
                      </p>
                    </div>

                    {/* Total Records */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">
                          <Hash className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Total Records</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{formatNumber(data.summary.totalRecords)}</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2">
                        {data.summary.periodStart} to {data.summary.periodEnd}
                      </p>
                    </div>

                    {/* Total Revenue */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400">
                          <DollarSign className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Total Revenue</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{formatCurrency(data.summary.totalRevenue)}</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2">DB Amount (ANG)</p>
                    </div>

                    {/* Avg Daily Revenue */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                          <Activity className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Avg Daily</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{formatCurrency(data.summary.avgDailyRevenue)}</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2">Per day average</p>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Daily Revenue Trend Chart */}
                <ChartDownloadWrapper filename="journals-daily-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-emerald-400" />
                    Daily Feed Revenue (Last {dailyChartData.length} Days) - ANG
                  </h2>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={dailyChartData} margin={{ top: 40, right: 60, left: 20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="dateLabel" tick={chartTickProps(ch)} stroke={ch.axis} />
                        <YAxis 
                          yAxisId="left"
                          tick={chartTickProps(ch)} 
                          stroke={ch.axis}
                          tickFormatter={(v) => `${v.toFixed(0)}K`}
                        />
                        <YAxis 
                          yAxisId="right"
                          orientation="right"
                          tick={chartTickProps(ch)} 
                          stroke={ch.axis}
                          tickFormatter={(v) => `${v.toFixed(0)}K`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number, name: string) => {
                            if (name === 'revenueK') return [`${formatCurrencyShort(value * 1000)} ANG`, 'Revenue'];
                            return [`${formatNumber(value * 1000)}`, 'Records'];
                          }}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="revenueK"
                          name="Revenue (K ANG)"
                          stroke="#10B981"
                          strokeWidth={2}
                          fill="url(#revenueGradient)"
                        >
                          <LabelList 
                            dataKey="revenueLabel" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13}
                            fontWeight={700}
                          />
                        </Area>
                        <Bar
                          yAxisId="right"
                          dataKey="recordsK"
                          name="Records (K)"
                          fill="#8B5CF6"
                          opacity={0.6}
                          radius={[4, 4, 0, 0]}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Latest Records Preview */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-amber-400" />
                    Latest Journal Records
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="text-left py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Date</th>
                          <th className="text-left py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Type</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Records</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Revenue (ANG)</th>
                          <th className="text-center py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.latestRecords.slice(0, 10).map((record, idx) => (
                          <tr key={`${record.subcycleDate}-${idx}`} className={cn(
                            "border-b border-[var(--color-border-subtle)]",
                            idx === 0 && "bg-emerald-500/10"
                          )}>
                            <td className="py-3 px-4 text-[var(--color-text-primary)]">{record.subcycleDate}</td>
                            <td className="py-3 px-4">
                              <span className={cn(
                                "px-2 py-1 rounded-full text-xs font-medium",
                                record.feedType === 'MONTHLY' 
                                  ? "bg-violet-500/20 text-violet-900 dark:text-violet-200 font-semibold"
                                  : "bg-sky-500/20 text-sky-900 dark:text-sky-200 font-semibold"
                              )}>
                                {record.feedType}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right text-[var(--color-text-primary)] font-semibold">
                              {formatNumber(record.recordCountDb)}
                            </td>
                            <td className="py-3 px-4 text-right text-[var(--color-text-primary)]">
                              {formatCurrency(record.absDbAmount)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {record.matchStatus === 'MATCH' ? (
                                <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300 font-semibold">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Match
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-800 dark:text-red-300 font-semibold">
                                  <XCircle className="w-4 h-4" />
                                  Mismatch
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ===== DAILY COMPARISON VIEW ===== */}
            {viewMode === 'daily' && (
              <div className="space-y-6">
                {/* Daily Comparisons Cards */}
                <ChartDownloadWrapper filename="journals-daily-comparison" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-cyan-400" />
                    Daily Feed Comparison (-7, -14, -21, -30 Days)
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {data.dailyComparisons.map((comp) => (
                      <div 
                        key={comp.daysAgo}
                        className={cn(
                          "p-5 rounded-xl border",
                          comp.matchStatus === 'MATCH'
                            ? "bg-emerald-500/10 border-emerald-500/20"
                            : "bg-red-500/10 border-red-500/20"
                        )}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-lg font-bold text-[var(--color-text-primary)]">{comp.label}</span>
                          {comp.matchStatus === 'MATCH' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-400" />
                          )}
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)]">{comp.dateFormatted}</p>
                        <p className="text-sm font-semibold text-sky-900 dark:text-sky-200 mb-3">{comp.dayName}</p>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[var(--color-text-secondary)] font-medium">Records:</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{formatNumber(comp.recordCount)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[var(--color-text-secondary)] font-medium">Revenue:</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{formatCurrencyShort(comp.revenue)} ANG</span>
                          </div>
                          {comp.changePercent !== null && (
                            <div className="flex justify-between items-center pt-2 border-t border-[var(--color-control-border)]">
                              <span className="text-[var(--color-text-secondary)]">vs Prev:</span>
                              <ChangePercentBadge value={comp.changePercent} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {data.dailyComparisons.length === 0 && (
                      <div className="col-span-4 text-center py-8 text-[var(--color-text-muted)]">
                        No data available for the selected comparison days
                      </div>
                    )}
                  </div>

                  {/* Daily Comparison Bar Chart */}
                  {dailyComparisonChartData.length > 0 && (
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyComparisonChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis dataKey="dateFormatted" tick={chartTickProps(ch)} stroke={ch.axis} />
                          <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${v.toFixed(0)}K`} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: ch.tooltipBg,
                              border: `1px solid ${ch.tooltipBorder}`,
                              borderRadius: '8px',
                              color: ch.tooltipLabel,
                            }}
                            formatter={(value: number) => [`${formatCurrencyShort(value * 1000)} ANG`, 'Revenue']}
                          />
                          <Bar dataKey="revenueK" name="Revenue (K ANG)" fill="#10B981" radius={[4, 4, 0, 0]}>
                            <LabelList 
                              dataKey="revenueLabel" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13}
                              fontWeight={700}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ChartDownloadWrapper>

                {/* Daily Trend Chart */}
                <ChartDownloadWrapper filename="journals-daily-trend-line" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Daily Feed Revenue Trend (ANG)
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dailyChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="dateLabel" tick={chartTickProps(ch)} stroke={ch.axis} />
                        <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${v.toFixed(0)}K`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number) => [`${formatCurrencyShort(value * 1000)} ANG`, 'Revenue']}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="revenueK"
                          name="Revenue (K ANG)"
                          stroke="#10B981"
                          strokeWidth={3}
                          dot={{ fill: '#10B981', strokeWidth: 2, r: 5 }}
                          activeDot={{ r: 7, fill: '#10B981' }}
                        >
                          <LabelList
                            dataKey="revenueLabel"
                            position="top"
                            fill={ch.barTopLabel}
                            fontSize={13}
                            fontWeight={700}
                            offset={8}
                          />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>
              </div>
            )}

            {/* ===== MONTHLY COMPARISON VIEW ===== */}
            {viewMode === 'monthly' && (
              <div className="space-y-6">
                {/* Monthly Comparisons Cards */}
                <ChartDownloadWrapper filename="journals-monthly-comparison" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-violet-400" />
                    Monthly Feed Comparison (-1 to -6 Months)
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {data.monthlyComparisons.map((comp) => (
                      <div 
                        key={comp.monthsAgo}
                        className="p-5 rounded-xl bg-violet-500/10 border border-violet-500/20"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-lg font-bold text-[var(--color-text-primary)]">{comp.label}</span>
                          <span className="text-sm font-semibold text-violet-900 dark:text-violet-200">{comp.monthName}</span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[var(--color-text-secondary)] font-medium">Records:</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{formatNumber(comp.recordCount)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[var(--color-text-secondary)] font-medium">Revenue:</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{formatCurrency(comp.revenue)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[var(--color-text-secondary)] font-medium">Files:</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{comp.fileCount}</span>
                          </div>
                          {comp.changePercent !== null && (
                            <div className="flex justify-between items-center pt-2 border-t border-[var(--color-control-border)]">
                              <span className="text-[var(--color-text-secondary)]">vs Prev:</span>
                              <ChangePercentBadge value={comp.changePercent} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {data.monthlyComparisons.length === 0 && (
                      <div className="col-span-3 text-center py-8 text-[var(--color-text-muted)]">
                        No monthly data available
                      </div>
                    )}
                  </div>

                  {/* Monthly Comparison Bar Chart */}
                  {monthlyComparisonChartData.length > 0 && (
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyComparisonChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis dataKey="monthName" tick={chartTickProps(ch)} stroke={ch.axis} />
                          <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${v.toFixed(0)}M`} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: ch.tooltipBg,
                              border: `1px solid ${ch.tooltipBorder}`,
                              borderRadius: '8px',
                              color: ch.tooltipLabel,
                            }}
                            formatter={(value: number) => [`${value.toFixed(2)}M ANG`, 'Revenue']}
                            labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                          />
                          <Bar dataKey="revenueM" name="Revenue (M ANG)" fill="#8B5CF6" radius={[4, 4, 0, 0]}>
                            <LabelList 
                              dataKey="revenueLabel" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13}
                              fontWeight={700}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ChartDownloadWrapper>

                {/* Monthly Trend Chart */}
                <ChartDownloadWrapper filename="journals-monthly-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-violet-400" />
                    12-Month Revenue Trend (All Feeds) - ANG
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="monthlyGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="monthName" tick={chartTickProps(ch)} stroke={ch.axis} />
                        <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${v.toFixed(0)}M`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number) => [`${value.toFixed(2)}M ANG`, 'Revenue']}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenueM"
                          name="Revenue (M ANG)"
                          stroke="#8B5CF6"
                          strokeWidth={2}
                          fill="url(#monthlyGradient)"
                        >
                          <LabelList
                            dataKey="revenueLabel"
                            position="top"
                            fill={ch.barTopLabel}
                            fontSize={13}
                            fontWeight={700}
                          />
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>
              </div>
            )}

            {/* ===== RECORDS VIEW ===== */}
            {viewMode === 'records' && (
              <div className="space-y-6">
                {/* Filters Panel */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    {/* Period Quick Select */}
                    <div className="flex items-center gap-2">
                      <CalendarRange className="w-4 h-4 text-emerald-400" />
                      <span className="text-sm text-[var(--color-text-secondary)]">Time Period:</span>
                      <div className="flex rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] p-1">
                        {[
                          { value: 'all', label: 'All' },
                          { value: 'thisWeek', label: 'This Week' },
                          { value: 'lastWeek', label: 'Last Week' },
                          { value: 'thisMonth', label: 'This Month' },
                          { value: 'lastMonth', label: 'Last Month' },
                          { value: 'custom', label: 'Custom' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => setRecordsPeriodFilter(opt.value as RecordsPeriodFilter)}
                            className={cn(
                              "px-3 py-1 rounded-md text-xs font-medium transition-all",
                              recordsPeriodFilter === opt.value
                                ? "bg-emerald-500 text-white"
                                : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Date Range */}
                    {recordsPeriodFilter === 'custom' && (
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={customDateFrom}
                          onChange={(e) => setCustomDateFrom(e.target.value)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-emerald-500"
                          placeholder="From"
                        />
                        <span className="text-[var(--color-text-muted)]">to</span>
                        <input
                          type="date"
                          value={customDateTo}
                          onChange={(e) => setCustomDateTo(e.target.value)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-emerald-500"
                          placeholder="To"
                        />
                      </div>
                    )}

                    {/* Feed Type Filter */}
                    <div className="flex items-center gap-2 ml-auto">
                      <Filter className="w-4 h-4 text-violet-400" />
                      <span className="text-sm text-[var(--color-text-secondary)]">Type:</span>
                      <div className="flex rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] p-1">
                        {[
                          { value: 'all', label: 'All' },
                          { value: 'daily', label: 'Daily' },
                          { value: 'monthly', label: 'Monthly' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => setFeedTypeFilter(opt.value as FeedTypeFilter)}
                            className={cn(
                              "px-3 py-1 rounded-md text-xs font-medium transition-all",
                              feedTypeFilter === opt.value
                                ? "bg-violet-500 text-white"
                                : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Filter Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-xs text-emerald-400 mb-1">Filtered Records</p>
                    <p className="text-2xl font-bold text-[var(--color-text-primary)]">{filteredStats.count}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">of {data.latestRecords.length} total</p>
                  </div>
                  <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
                    <p className="text-xs text-violet-400 mb-1">Total DB Records</p>
                    <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatNumber(filteredStats.totalRecords)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <p className="text-xs text-amber-400 mb-1">Total Revenue</p>
                    <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatCurrency(filteredStats.totalRevenue)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                    <p className="text-xs text-cyan-400 mb-1">Avg per Record</p>
                    <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                      {filteredStats.count > 0 
                        ? formatCurrency(filteredStats.totalRevenue / filteredStats.count) 
                        : '0 ANG'}
                    </p>
                  </div>
                </div>

                {/* All Records Table */}
                <ChartDownloadWrapper filename="journals-records-table" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-400" />
                      All Journal Records
                      <span className="text-sm font-normal text-[var(--color-text-secondary)]">
                        ({filteredRecords.length} records)
                      </span>
                    </h2>
                  </div>
                  
                  {filteredRecords.length === 0 ? (
                    <div className="py-12 text-center text-[var(--color-text-muted)]">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="text-lg font-medium">No records found</p>
                      <p className="text-sm">Try adjusting your filters</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[var(--color-control-border)]">
                            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Subcycle Date</th>
                            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Completion</th>
                            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Type</th>
                            <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">DB Records</th>
                            <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">File Amount (ANG)</th>
                            <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">DB Amount (ANG)</th>
                            <th className="text-center py-3 px-4 text-[var(--color-text-secondary)] font-medium">Match</th>
                            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">File Name</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRecords.map((record, idx) => (
                            <tr 
                              key={`${record.subcycleDate}-${idx}`} 
                              className={cn(
                                "border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]",
                                record.matchStatus === 'MISMATCH' && "bg-red-500/5"
                              )}
                            >
                              <td className="py-3 px-4 text-[var(--color-text-primary)] font-medium">{record.subcycleDate}</td>
                              <td className="py-3 px-4 text-[var(--color-text-secondary)]">{record.completionDate}</td>
                              <td className="py-3 px-4">
                                <span className={cn(
                                  "px-2 py-1 rounded-full text-xs font-medium",
                                  record.feedType === 'MONTHLY' 
                                    ? "bg-violet-500/20 text-violet-400"
                                    : "bg-cyan-500/20 text-cyan-400"
                                )}>
                                  {record.feedType}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right text-[var(--color-text-primary)]">{formatNumber(record.recordCountDb)}</td>
                              <td className="py-3 px-4 text-right text-[var(--color-text-secondary)]">
                                {record.feedFileAmount !== null ? formatCurrency(record.feedFileAmount) : '-'}
                              </td>
                              <td className="py-3 px-4 text-right text-[var(--color-text-primary)] font-semibold">
                                {formatCurrency(record.absDbAmount)}
                              </td>
                              <td className="py-3 px-4 text-center">
                                {record.matchStatus === 'MATCH' ? (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
                                ) : (
                                  <XCircle className="w-5 h-5 text-red-400 mx-auto" />
                                )}
                              </td>
                              <td className="py-3 px-4 text-[var(--color-text-secondary)] text-xs max-w-[200px] truncate" title={record.fileName || '-'}>
                                {record.fileName || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </ChartDownloadWrapper>
              </div>
            )}

            {/* Query Stats Footer */}
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] pt-4 border-t border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Query time: {data.queryStats.totalTime}ms
                </span>
                <span>Queries run: {data.queryStats.queriesRun}</span>
              </div>
              <span>Sanjeev Babbar - Amdocs © 2026 | Digital COE Gen AI Team</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
