'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { cn, fetchJson } from '@/lib/utils';
import {
  ArrowLeft,
  Zap,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Hash,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Award,
  Layers,
  Clock,
  XCircle,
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
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
  ReferenceLine,
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';

// Types for Recharges KPI data
interface RechargeOverallSummary {
  totalRecharges: number;
  avgDailyRecharges: number;
  totalDays: number;
  activeChannels: number;
  topChannel: string;
  topChannelCount: number;
  periodStart: string;
  periodEnd: string;
}

interface DailyRechargeTotal {
  date: string;
  totalRecharges: number;
  channelCount: number;
}

interface ChannelSummary {
  sourceId: number;
  sourceName: string;
  totalRecharges: number;
  avgDaily: number;
  percentageShare: number;
}

interface WeeklyRechargeData {
  weekStart: string;
  totalRecharges: number;
  avgDaily: number;
}

interface RechargeRecord {
  rechargeDate: string;
  sourceId: number;
  sourceName: string;
  count: number;
}

interface RechargesData {
  overall: RechargeOverallSummary;
  dailyTotals: DailyRechargeTotal[];
  channelBreakdown: ChannelSummary[];
  weeklyTrend: WeeklyRechargeData[];
  latestByChannel: RechargeRecord[];
  queryStats: { totalTime: number; queriesRun: number };
}

type ViewMode = 'summary' | 'trend' | 'channels';
type PeriodMode = 'preset' | 'custom';

// Channel name mapping for better readability
const CHANNEL_NAME_MAP: Record<string, string> = {
  'External_non_voucher': 'External Non Voucher',
  'BOL': 'CBOL',
  'CSM_Non_Voucher': 'CSM Non Voucher',
  'CSM_Voucher': 'CSM Voucher',
  'eaPlatformInMarket': 'Emida Platform Mkt',
  'eaRetailDiaspora': 'Emida Retail Diaspora',
  'UTS': 'UTS',
  'GOV': 'GOV',
  'Telefasil_Invoice_Paid': 'Telefasil',
  'rdOnlineInMarket': 'Redmond Mkt',
  'rdOnlineIntraCarib': 'Redmond Intra Carib',
  'rdOnlineDiaspora': 'Redmond Diaspora',
  'sentooInMarket': 'Santo Mkt',
  'USSD_Voucher': 'USSD Voucher',
  'IVR_Vouchers': 'IVR Vouchers',
  'VAS (internal LIME)': 'VAS (LIME)',
  'MMS': 'MMS',
};

// Function to get display name for channel
const getChannelDisplayName = (name: string): string => {
  return CHANNEL_NAME_MAP[name] || name.replace(/_/g, ' ');
};

// Channel colors for consistent visualization
const CHANNEL_COLORS = [
  '#06B6D4', // cyan
  '#8B5CF6', // violet
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#EC4899', // pink
  '#3B82F6', // blue
  '#84CC16', // lime
  '#F97316', // orange
  '#6366F1', // indigo
  '#14B8A6', // teal
  '#A855F7', // purple
  '#22C55E', // green
  '#FBBF24', // yellow
  '#FB7185', // rose
  '#0EA5E9', // sky
  '#D946EF', // fuchsia
];

export default function RechargesKPIPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<RechargesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [period, setPeriod] = useState<string>('30d');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('preset');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [loadingTime, setLoadingTime] = useState<number>(0);
  const [fetchDuration, setFetchDuration] = useState<number | null>(null);

  // Loading timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      setLoadingTime(0);
      const startTime = Date.now();
      interval = setInterval(() => {
        setLoadingTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    setFetchDuration(null);
    const startTime = Date.now();
    try {
      let url = `/api/kpi/recharges?period=${period}`;
      
      // If custom date range is selected, use custom dates
      if (periodMode === 'custom' && customStartDate && customEndDate) {
        const start = new Date(customStartDate);
        const end = new Date(customEndDate);
        const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        url = `/api/kpi/recharges?days=${daysDiff}&startDate=${customStartDate}&endDate=${customEndDate}`;
      }
      
      console.log(`📊 Fetching Recharges data: ${url}`);
      const result = await fetchJson<{ success: boolean; data?: RechargesData; error?: string }>(url);
      if (result.success && result.data) {
        setData(result.data);
        setFetchDuration((Date.now() - startTime) / 1000);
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
  }, [period, periodMode, customStartDate, customEndDate]);

  // Format number with commas
  const formatNumber = (num: number) => num.toLocaleString();

  // Format date for display
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Calculate week-over-week change
  const weeklyChange = useMemo(() => {
    if (!data?.dailyTotals || data.dailyTotals.length < 14) return null;
    const lastWeek = data.dailyTotals.slice(0, 7).reduce((sum, d) => sum + d.totalRecharges, 0);
    const prevWeek = data.dailyTotals.slice(7, 14).reduce((sum, d) => sum + d.totalRecharges, 0);
    if (prevWeek === 0) return null;
    const change = ((lastWeek - prevWeek) / prevWeek) * 100;
    return { change: change.toFixed(1), isPositive: change >= 0, lastWeek, prevWeek };
  }, [data?.dailyTotals]);

  // Prepare chart data (reverse for chronological order)
  const dailyChartData = useMemo(() => {
    if (!data?.dailyTotals) return [];
    return [...data.dailyTotals].reverse().map(d => ({
      ...d,
      dateLabel: formatDate(d.date),
      displayValue: `${(d.totalRecharges / 1000).toFixed(1)}k`,
    }));
  }, [data?.dailyTotals]);

  const weeklyChartData = useMemo(() => {
    if (!data?.weeklyTrend) return [];
    return [...data.weeklyTrend].reverse().map(d => ({
      ...d,
      weekLabel: formatDate(d.weekStart),
      displayValue: `${(d.totalRecharges / 1000).toFixed(1)}k`,
    }));
  }, [data?.weeklyTrend]);

  // Channel data with display names
  const channelData = useMemo(() => {
    if (!data?.channelBreakdown) return [];
    return data.channelBreakdown.map(c => ({
      ...c,
      displayName: getChannelDisplayName(c.sourceName),
    }));
  }, [data?.channelBreakdown]);

  const latestChannelData = useMemo(() => {
    if (!data?.latestByChannel) return [];
    return data.latestByChannel.map(c => ({
      ...c,
      displayName: getChannelDisplayName(c.sourceName),
    }));
  }, [data?.latestByChannel]);

  // Top channel display name
  const topChannelDisplayName = useMemo(() => {
    if (!data?.overall?.topChannel) return 'N/A';
    return getChannelDisplayName(data.overall.topChannel);
  }, [data?.overall?.topChannel]);

  // View mode options
  const viewModeOptions: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'summary', icon: <BarChart3 className="w-4 h-4" />, label: 'Summary' },
    { mode: 'trend', icon: <Activity className="w-4 h-4" />, label: 'Trend' },
    { mode: 'channels', icon: <Layers className="w-4 h-4" />, label: 'Channels' },
  ];

  // Period options
  const periodOptions = [
    { value: '7d', label: '7D' },
    { value: '14d', label: '14D' },
    { value: '30d', label: '30D' },
    { value: '60d', label: '60D' },
    { value: '90d', label: '90D' },
  ];

  return (
    <>
      <PageHeader
        title="Recharges KPI - DC"
        subtitle="DC-3.7.7 System | Daily prepaid recharge transactions by channel"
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
                      ? "bg-cyan-500 text-white"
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
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--color-text-secondary)]" />
              <span className="text-sm text-[var(--color-text-secondary)]">Period:</span>
              <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                {periodOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setPeriodMode('preset');
                      setPeriod(opt.value);
                    }}
                    className={cn(
                      "px-3 py-1 rounded-md text-sm font-medium transition-all",
                      periodMode === 'preset' && period === opt.value
                        ? "bg-cyan-500 text-white"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Date Range */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)]">
              <span className="text-sm text-[var(--color-text-secondary)]">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => {
                  setCustomStartDate(e.target.value);
                  if (e.target.value && customEndDate) {
                    setPeriodMode('custom');
                  }
                }}
                max={customEndDate || undefined}
                className="bg-transparent border-none text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-0"
              />
              <span className="text-sm text-[var(--color-text-secondary)]">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => {
                  setCustomEndDate(e.target.value);
                  if (customStartDate && e.target.value) {
                    setPeriodMode('custom');
                  }
                }}
                min={customStartDate || undefined}
                className="bg-transparent border-none text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-0"
              />
              {periodMode === 'custom' && customStartDate && customEndDate && (
                <button
                  onClick={() => {
                    setCustomStartDate('');
                    setCustomEndDate('');
                    setPeriodMode('preset');
                  }}
                  className="ml-2 text-red-400 hover:text-red-300 transition-colors"
                  title="Clear custom range"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          {/* Fetch Duration Badge */}
          {fetchDuration !== null && !loading && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-emerald-400">
                Loaded in <strong className="font-mono">{fetchDuration.toFixed(2)}s</strong>
              </span>
            </div>
          )}
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="flex items-center gap-3 text-cyan-400">
              <RefreshCw className="w-8 h-8 animate-spin" />
              <span className="text-lg">Loading Recharges data...</span>
            </div>
            <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-mono">{loadingTime}s elapsed</span>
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
                <ChartDownloadWrapper filename="recharges-summary-cards" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Total Recharges */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 border border-cyan-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                          <Hash className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Total Recharges</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{formatNumber(data.overall.totalRecharges)}</p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                        {data.overall.periodStart} to {data.overall.periodEnd}
                      </p>
                    </div>

                    {/* Average Daily */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">
                          <Activity className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Avg Daily</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{formatNumber(Math.round(data.overall.avgDailyRecharges))}</p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                        Over {data.overall.totalDays} days
                      </p>
                    </div>

                    {/* Active Channels */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                          <Layers className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Active Channels</h3>
                      </div>
                      <p className="text-3xl font-bold text-[var(--color-text-primary)]">{data.channelBreakdown?.length || 0}</p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-2">Recharge sources</p>
                    </div>

                    {/* Top Channel */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400">
                          <Award className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Top Channel</h3>
                      </div>
                      <p className="text-lg font-bold text-[var(--color-text-primary)] truncate" title={topChannelDisplayName}>
                        {topChannelDisplayName}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                        {formatNumber(data.overall.topChannelCount)} recharges
                      </p>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Week over Week Change */}
                {weeklyChange && (
                  <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-control-border)] flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-3">
                      {weeklyChange.isPositive ? (
                        <TrendingUp className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <TrendingDown className="w-6 h-6 text-red-400" />
                      )}
                      <div>
                        <p className="text-sm text-[var(--color-text-secondary)]">Week-over-Week Change</p>
                        <p className={cn(
                          "text-xl font-bold",
                          weeklyChange.isPositive ? "text-emerald-400" : "text-red-400"
                        )}>
                          {weeklyChange.isPositive ? '+' : ''}{weeklyChange.change}%
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-6 text-sm">
                      <div>
                        <p className="text-[var(--color-text-muted)]">Last 7 days</p>
                        <p className="text-white font-semibold">{formatNumber(weeklyChange.lastWeek)}</p>
                      </div>
                      <div>
                        <p className="text-[var(--color-text-muted)]">Previous 7 days</p>
                        <p className="text-white font-semibold">{formatNumber(weeklyChange.prevWeek)}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Daily Recharges Chart */}
                <ChartDownloadWrapper filename="recharges-daily-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-cyan-400" />
                    Daily Recharges (Last {dailyChartData.length} Days)
                  </h2>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyChartData} margin={{ top: 40, right: 30, left: 20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="rechargeGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="dateLabel" 
                          tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} 
                          stroke={ch.axis}
                        />
                        <YAxis 
                          tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} 
                          stroke={ch.axis}
                          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number) => [formatNumber(value), 'Recharges']}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <ReferenceLine
                          y={data.overall.avgDailyRecharges}
                          stroke="#F59E0B"
                          strokeDasharray="5 5"
                          strokeWidth={2}
                          label={{
                            value: `Avg: ${formatNumber(Math.round(data.overall.avgDailyRecharges))}`,
                            fill: ch.axis,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="totalRecharges"
                          stroke="#06B6D4"
                          strokeWidth={2}
                          fill="url(#rechargeGradient)"
                        >
                          <LabelList
                            dataKey="displayValue"
                            position="top"
                            fill={ch.barTopLabel}
                            fontSize={13}
                            fontWeight={700}
                            offset={10}
                          />
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Latest Day Channel Breakdown */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" />
                    Latest Day Channel Breakdown ({latestChannelData[0]?.rechargeDate || 'N/A'})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {latestChannelData.map((channel, idx) => (
                      <div
                        key={channel.sourceId}
                        className="flex items-center justify-between p-3 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)]"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length] }}
                          />
                          <span className="text-sm text-[var(--color-text-tertiary)] truncate max-w-[150px]" title={channel.displayName}>
                            {channel.displayName}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-[var(--color-text-primary)]">{formatNumber(channel.count)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== TREND VIEW ===== */}
            {viewMode === 'trend' && (
              <div className="space-y-6">
                {/* Weekly Trend Chart */}
                <ChartDownloadWrapper filename="recharges-weekly-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-violet-400" />
                    Weekly Recharge Trends
                  </h2>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyChartData} margin={{ top: 40, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="weekLabel" tick={chartTickProps(ch)} stroke={ch.axis} />
                        <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number, name: string) => [
                            formatNumber(value), 
                            name === 'totalRecharges' ? 'Weekly Total' : 'Avg Daily'
                          ]}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Bar dataKey="totalRecharges" name="Weekly Total" fill="#8B5CF6" radius={[4, 4, 0, 0]}>
                          <LabelList 
                            dataKey="displayValue" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13}
                            fontWeight={700}
                            offset={8}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Daily Trend Line Chart */}
                <ChartDownloadWrapper filename="recharges-daily-line" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-cyan-400" />
                    Daily Recharge Trend
                  </h2>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dailyChartData} margin={{ top: 40, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="dateLabel" tick={chartTickProps(ch)} stroke={ch.axis} />
                        <YAxis tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: ch.tooltipBg,
                            border: `1px solid ${ch.tooltipBorder}`,
                            borderRadius: '8px',
                            color: ch.tooltipLabel,
                          }}
                          formatter={(value: number) => [formatNumber(value), 'Recharges']}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                        />
                        <ReferenceLine
                          y={data.overall.avgDailyRecharges}
                          stroke="#F59E0B"
                          strokeDasharray="5 5"
                          strokeWidth={2}
                          label={{
                            value: `Avg: ${formatNumber(Math.round(data.overall.avgDailyRecharges))}`,
                            fill: ch.axis,
                            fontSize: 12,
                            fontWeight: 600,
                            position: 'insideTopRight',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="totalRecharges"
                          stroke="#06B6D4"
                          strokeWidth={3}
                          dot={{ fill: '#06B6D4', strokeWidth: 2, r: 5 }}
                          activeDot={{ r: 7, fill: '#06B6D4' }}
                        >
                          <LabelList
                            dataKey="displayValue"
                            position="top"
                            fill={ch.barTopLabel}
                            fontSize={13}
                            fontWeight={700}
                            offset={10}
                          />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Daily Data Table */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-emerald-400" />
                    Daily Breakdown
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="text-left py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Date</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Total Recharges</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">Channels Active</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-primary)] font-semibold text-sm">vs Avg</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.dailyTotals.slice(0, 14).map((day, idx) => {
                          const vsAvg = ((day.totalRecharges - data.overall.avgDailyRecharges) / data.overall.avgDailyRecharges * 100);
                          return (
                            <tr key={day.date} className={cn("border-b border-[var(--color-border-subtle)]", idx === 0 && "bg-cyan-500/10")}>
                              <td className="py-3 px-4 text-[var(--color-text-primary)]">{day.date}</td>
                              <td className="py-3 px-4 text-right text-[var(--color-text-primary)] font-semibold">
                                {formatNumber(day.totalRecharges)}
                              </td>
                              <td className="py-3 px-4 text-right text-[var(--color-text-secondary)]">{day.channelCount}</td>
                              <td className={cn(
                                "py-3 px-4 text-right font-medium",
                                vsAvg >= 0 ? "text-emerald-800 dark:text-emerald-300 font-semibold" : "text-red-800 dark:text-red-300 font-semibold"
                              )}>
                                {vsAvg >= 0 ? '+' : ''}{vsAvg.toFixed(1)}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ===== CHANNELS VIEW ===== */}
            {viewMode === 'channels' && (
              <div className="space-y-6">
                {/* Channel Distribution Pie Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartDownloadWrapper filename="recharges-channel-distribution" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                      <PieChartIcon className="w-5 h-5 text-violet-400" />
                      Channel Distribution
                    </h2>
                    <div className="h-96">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={channelData.slice(0, 8)}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="totalRecharges"
                            nameKey="displayName"
                            label={({ displayName, percentageShare }) => `${displayName} (${percentageShare}%)`}
                            labelLine={{ stroke: '#6B7280', strokeWidth: 1 }}
                          >
                            {channelData.slice(0, 8).map((_, index) => (
                              <Cell key={`cell-${index}`} fill={CHANNEL_COLORS[index % CHANNEL_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: ch.tooltipBg,
                              border: `1px solid ${ch.tooltipBorder}`,
                              borderRadius: '8px',
                              color: ch.tooltipLabel,
                            }}
                            formatter={(value: number, name: string) => [formatNumber(value), getChannelDisplayName(name)]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartDownloadWrapper>

                  {/* Channel Bar Chart */}
                  <ChartDownloadWrapper filename="recharges-top-channels" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-cyan-400" />
                      Top Channels by Volume
                    </h2>
                    <div className="h-96">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={channelData.slice(0, 10)} 
                          layout="vertical" 
                          margin={{ top: 5, right: 80, left: 130, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis type="number" tick={chartTickProps(ch)} stroke={ch.axis} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                          <YAxis type="category" dataKey="displayName" tick={chartTickProps(ch)} stroke={ch.axis} width={120} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: ch.tooltipBg,
                              border: `1px solid ${ch.tooltipBorder}`,
                              borderRadius: '8px',
                              color: ch.tooltipLabel,
                            }}
                            formatter={(value: number) => [formatNumber(value), 'Total Recharges']}
                          />
                          <Bar dataKey="totalRecharges" fill="#06B6D4" radius={[0, 4, 4, 0]}>
                            <LabelList 
                              dataKey="totalRecharges" 
                              position="right" 
                              fill={ch.barTopLabel} 
                              fontSize={13}
                              fontWeight={700}
                              formatter={(v: number) => formatNumber(v)}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartDownloadWrapper>
                </div>

                {/* Channel Detail Table */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-400" />
                    All Channels Performance
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">#</th>
                          <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Channel</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">Total</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">Avg Daily</th>
                          <th className="text-right py-3 px-4 text-[var(--color-text-secondary)] font-medium">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {channelData.map((channel, idx) => (
                          <tr key={channel.sourceId} className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]">
                            <td className="py-3 px-4">
                              <div
                                className="w-4 h-4 rounded"
                                style={{ backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length] }}
                              />
                            </td>
                            <td className="py-3 px-4 text-[var(--color-text-primary)] font-medium">{channel.displayName}</td>
                            <td className="py-3 px-4 text-right text-[var(--color-text-primary)] font-semibold">
                              {formatNumber(channel.totalRecharges)}
                            </td>
                            <td className="py-3 px-4 text-right text-[var(--color-text-secondary)]">
                              {formatNumber(Math.round(channel.avgDaily))}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-medium">
                                {channel.percentageShare}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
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
