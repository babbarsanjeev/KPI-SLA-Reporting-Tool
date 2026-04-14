'use client';

import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { fetchJson } from '@/lib/utils';
import {
  Radio,
  TrendingUp,
  TrendingDown,
  Activity,
  Calendar,
  RefreshCw,
  BarChart3,
  Table,
  Target,
  ArrowLeft,
  Zap,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  Hash,
  PieChart,
  LineChart as LineChartIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useAppTheme } from '@/components/ThemeProvider';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
  ComposedChart,
  LabelList,
  AreaChart,
  Area,
  LineChart,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';

interface RCSKPIRecord {
  ACCOUNT_KPI_ID: number;
  RESULT_TYPE: string;
  VALUES_1: number;
  START_DATE: string;
  END_DATE: string;
  REPORT_RUN_DATE: string;
}

// KPI ID to Name mapping based on reference
const KPI_NAMES: Record<number, string> = {
  1437: 'Successful RCS Execution (RC)',
  1438: 'Successful RCS Execution (Account)',
  1439: 'Total Revenue (Monthly RCS)',
};

const KPI_SHORT_NAMES: Record<number, string> = {
  1437: 'RC Execution',
  1438: 'Account Execution',
  1439: 'Total Revenue',
};

// Target values (configurable baselines)
const KPI_TARGETS: Record<number, number> = {
  1437: 300000,
  1438: 90000,
  1439: 14500000,
};

const KPI_BASELINES: Record<number, number> = {
  1437: 280000,
  1438: 85000,
  1439: 14000000,
};

const KPI_COLORS: Record<number, string> = {
  1437: '#a78bfa', // Purple - RC Execution
  1438: '#22d3ee', // Cyan - Account Execution
  1439: '#f59e0b', // Amber/Orange - Total Revenue
};

type ViewMode = 'overview' | 'trends' | 'analysis' | 'table';

const RCS_CACHE_KEY = 'rcs_kpi_cache';
const RCS_CACHE_MAX_AGE_MS = 2 * 60 * 1000; // 2 min – show stale data immediately while revalidating

export default function RCSKPIPage() {
  const [data, setData] = useState<RCSKPIRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const { theme } = useAppTheme();
  const isDark = theme === 'dark';

  const chartColors = useMemo(() => ({
    axis: isDark ? '#d1d5db' : '#374151',
    grid: isDark ? '#374151' : '#e5e7eb',
    gridOpacity: isDark ? 0.6 : 0.8,
    tooltipBg: isDark ? '#1e293b' : '#ffffff',
    tooltipBorder: isDark ? '#374151' : '#e5e7eb',
    cursorFill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    dotStroke: isDark ? '#1f2937' : '#ffffff',
    labelRc: isDark ? '#c4b5fd' : '#7c3aed',
    labelAcc: isDark ? '#67e8f9' : '#0891b2',
    labelRev: isDark ? '#fbbf24' : '#d97706',
    textPrimary: isDark ? '#f1f5f9' : '#1e293b',
    textSecondary: isDark ? '#9ca3af' : '#6b7280',
    progressTrack: isDark ? '#374151' : '#e5e7eb',
  }), [isDark]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (showStaleWhileRevalidate = true) => {
    if (showStaleWhileRevalidate) {
      try {
        const raw = sessionStorage.getItem(RCS_CACHE_KEY);
        if (raw) {
          const { data: cachedData, ts } = JSON.parse(raw) as { data: RCSKPIRecord[]; ts: number };
          if (Date.now() - ts < RCS_CACHE_MAX_AGE_MS && Array.isArray(cachedData) && cachedData.length > 0) {
            setData(cachedData);
            setLoading(false);
            setError(null);
            const result = await fetchJson<{ success: boolean; data?: RCSKPIRecord[] }>('/api/kpi/rcs?action=all&limit=100&months=12');
            if (result.success && Array.isArray(result.data)) {
              setData(result.data);
              sessionStorage.setItem(RCS_CACHE_KEY, JSON.stringify({ data: result.data, ts: Date.now() }));
            }
            return;
          }
        }
      } catch {
        // ignore cache parse errors
      }
    }

    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson<{ success: boolean; data?: RCSKPIRecord[]; error?: string }>('/api/kpi/rcs?action=all&limit=100&months=12');

      if (result.success) {
        const newData = result.data || [];
        setData(newData);
        try {
          sessionStorage.setItem(RCS_CACHE_KEY, JSON.stringify({ data: newData, ts: Date.now() }));
        } catch {
          // ignore quota errors
        }
      } else {
        setError(result.error || 'Failed to fetch RCS KPI data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  // Group data by month for the combined chart
  const chartData = useMemo(() => {
    const monthlyData: Record<string, {
      month: string;
      monthLabel: string;
      rc_execution: number;
      account_execution: number;
      total_revenue: number;
    }> = {};

    data.forEach(record => {
      const month = record.START_DATE.substring(0, 7);
      const date = new Date(record.START_DATE);
      const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      if (!monthlyData[month]) {
        monthlyData[month] = {
          month,
          monthLabel,
          rc_execution: 0,
          account_execution: 0,
          total_revenue: 0,
        };
      }

      if (record.ACCOUNT_KPI_ID === 1437) {
        monthlyData[month].rc_execution = record.VALUES_1;
      } else if (record.ACCOUNT_KPI_ID === 1438) {
        monthlyData[month].account_execution = record.VALUES_1;
      } else if (record.ACCOUNT_KPI_ID === 1439) {
        monthlyData[month].total_revenue = record.VALUES_1;
      }
    });

    return Object.values(monthlyData)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);
  }, [data]);

  // Individual KPI data for breakdown charts
  const kpiBreakdown = useMemo(() => {
    const breakdown: Record<number, { month: string; monthLabel: string; value: number }[]> = {
      1437: [],
      1438: [],
      1439: [],
    };

    const monthlyByKpi: Record<number, Record<string, { month: string; monthLabel: string; value: number }>> = {
      1437: {},
      1438: {},
      1439: {},
    };

    data.forEach(record => {
      const kpiId = record.ACCOUNT_KPI_ID;
      if (!monthlyByKpi[kpiId]) return;

      const month = record.START_DATE.substring(0, 7);
      const date = new Date(record.START_DATE);
      const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      monthlyByKpi[kpiId][month] = {
        month,
        monthLabel,
        value: record.VALUES_1,
      };
    });

    Object.keys(monthlyByKpi).forEach(kpiId => {
      breakdown[parseInt(kpiId)] = Object.values(monthlyByKpi[parseInt(kpiId)])
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-8);
    });

    return breakdown;
  }, [data]);

  // Calculate statistics for each KPI
  const kpiStats = useMemo(() => {
    const stats: Record<number, {
      latest: number;
      previous: number;
      change: number;
      changePercent: number;
      avg: number;
      min: number;
      max: number;
      target: number;
      isOnTarget: boolean;
      trend: 'up' | 'down' | 'stable';
    }> = {};

    [1437, 1438, 1439].forEach(kpiId => {
      const kpiData = kpiBreakdown[kpiId];
      if (kpiData.length === 0) {
        stats[kpiId] = {
          latest: 0, previous: 0, change: 0, changePercent: 0,
          avg: 0, min: 0, max: 0, target: KPI_TARGETS[kpiId],
          isOnTarget: false, trend: 'stable'
        };
        return;
      }

      const values = kpiData.map(d => d.value);
      const latest = kpiData[kpiData.length - 1]?.value || 0;
      const previous = kpiData.length > 1 ? kpiData[kpiData.length - 2]?.value : latest;
      const change = latest - previous;
      const changePercent = previous > 0 ? (change / previous) * 100 : 0;

      stats[kpiId] = {
        latest,
        previous,
        change,
        changePercent,
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        target: KPI_TARGETS[kpiId],
        isOnTarget: latest >= KPI_TARGETS[kpiId],
        trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      };
    });

    return stats;
  }, [kpiBreakdown]);

  // Month-over-Month change data
  const momChangeData = useMemo(() => {
    return [1437, 1438, 1439].map(kpiId => {
      const kpiData = kpiBreakdown[kpiId];
      return kpiData.slice(-6).map((item, index, arr) => {
        const prev = index > 0 ? arr[index - 1].value : item.value;
        const change = prev > 0 ? ((item.value - prev) / prev) * 100 : 0;
        return {
          month: item.monthLabel,
          change: parseFloat(change.toFixed(2)),
          value: item.value,
        };
      });
    });
  }, [kpiBreakdown]);

  // Distribution data for pie chart
  const distributionData = useMemo(() => {
    const latest = chartData[chartData.length - 1];
    if (!latest) return [];
    
    const total = latest.rc_execution + latest.account_execution;
    return [
      { name: 'RC Execution', value: latest.rc_execution, fill: '#a78bfa' },
      { name: 'Account Execution', value: latest.account_execution, fill: '#22d3ee' },
    ];
  }, [chartData]);

  // Format large numbers
  const formatValue = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(2)}M`;
    } else if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value.toLocaleString();
  };

  // Custom tooltip with better formatting
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[var(--color-bg-card)] backdrop-blur border border-[var(--color-border-light)] rounded-xl p-4 shadow-2xl min-w-[200px]">
          <p className="text-[var(--color-text-primary)] font-bold text-sm mb-3 pb-2 border-b border-[var(--color-control-border)]">{label}</p>
          <div className="space-y-2">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                  <span className="text-[var(--color-text-secondary)] text-xs">{entry.name}</span>
                </div>
                <span className="font-bold text-sm" style={{ color: entry.color }}>
                  {formatValue(entry.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  // Generate observations
  const observations = useMemo(() => {
    const obs: { type: 'success' | 'warning' | 'info'; message: string }[] = [];

    [1437, 1438, 1439].forEach(kpiId => {
      const stat = kpiStats[kpiId];
      const name = KPI_SHORT_NAMES[kpiId];

      if (stat.isOnTarget) {
        obs.push({ type: 'success', message: `${name}: Meeting target (${formatValue(stat.latest)} vs ${formatValue(stat.target)} target)` });
      } else {
        const gap = ((stat.target - stat.latest) / stat.target * 100).toFixed(1);
        obs.push({ type: 'warning', message: `${name}: Below target by ${gap}% (${formatValue(stat.latest)} vs ${formatValue(stat.target)})` });
      }

      if (stat.changePercent > 10) {
        obs.push({ type: 'success', message: `${name}: Strong growth of ${stat.changePercent.toFixed(1)}% MoM` });
      } else if (stat.changePercent < -10) {
        obs.push({ type: 'warning', message: `${name}: Decline of ${Math.abs(stat.changePercent).toFixed(1)}% MoM` });
      }
    });

    // Overall trend
    const avgTrend = [1437, 1438, 1439].reduce((acc, id) => acc + kpiStats[id].changePercent, 0) / 3;
    if (avgTrend > 5) {
      obs.push({ type: 'info', message: `Overall RCS metrics trending upward (avg +${avgTrend.toFixed(1)}% MoM)` });
    } else if (avgTrend < -5) {
      obs.push({ type: 'info', message: `Overall RCS metrics trending downward (avg ${avgTrend.toFixed(1)}% MoM)` });
    }

    return obs;
  }, [kpiStats]);

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="p-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-control-border)] transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-[var(--color-text-secondary)]" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-400 via-cyan-400 to-amber-400 bg-clip-text text-transparent">
                Monthly RCS KPI Dashboard
              </h1>
              <p className="text-[var(--color-text-secondary)] mt-1">Rich Communication Services - Performance Monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex bg-[var(--color-control-bg)] rounded-lg p-1 gap-1">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'trends', label: 'Trends', icon: TrendingUp },
                { id: 'analysis', label: 'Analysis', icon: PieChart },
                { id: 'table', label: 'Data', icon: Table },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setViewMode(tab.id as ViewMode)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    viewMode === tab.id
                      ? 'bg-gradient-to-r from-violet-500 to-cyan-500 text-white'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => fetchData(false)}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] hover:bg-[var(--color-control-hover)] transition-colors"
            >
              <RefreshCw className={`w-5 h-5 text-[var(--color-text-secondary)] ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <span className="text-red-700 dark:text-red-300">{error}</span>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <RefreshCw className="w-12 h-12 text-violet-400 animate-spin mx-auto mb-4" />
              <p className="text-[var(--color-text-secondary)]">Loading RCS KPI data...</p>
            </div>
          </div>
        ) : (
          <>
            {/* ===== SUMMARY CARDS (All Views) ===== */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1438, 1437, 1439].map(kpiId => {
                const stat = kpiStats[kpiId];
                const color = KPI_COLORS[kpiId];
                
                return (
                  <div
                    key={kpiId}
                    className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)] hover:border-[var(--color-border-light)] transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                        {KPI_SHORT_NAMES[kpiId]}
                      </span>
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                    </div>
                    <p className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">
                      {formatValue(stat.latest)}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {stat.trend === 'up' ? (
                          <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                        ) : stat.trend === 'down' ? (
                          <ArrowDownRight className="w-4 h-4 text-red-400" />
                        ) : (
                          <Activity className="w-4 h-4 text-[var(--color-text-secondary)]" />
                        )}
                        <span className={`text-sm ${
                          stat.trend === 'up' ? 'text-emerald-400' : 
                          stat.trend === 'down' ? 'text-red-400' : 'text-[var(--color-text-secondary)]'
                        }`}>
                          {stat.changePercent > 0 ? '+' : ''}{stat.changePercent.toFixed(1)}%
                        </span>
                      </div>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        Target: {formatValue(stat.target)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ===== OVERVIEW VIEW ===== */}
            {viewMode === 'overview' && (
              <div className="space-y-6">
                {/* Combined RCS KPI Bar Chart */}
                <ChartDownloadWrapper filename="rcs-kpi-bar-chart">
                  <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-violet-400" />
                        RCS KPI Bar Chart
                      </h2>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: '#a78bfa' }}></div>
                          <span className="text-[var(--color-text-secondary)]">RC Execution</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: '#22d3ee' }}></div>
                          <span className="text-[var(--color-text-secondary)]">Account Execution</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-1" style={{ backgroundColor: '#f59e0b' }}></div>
                          <span className="text-[var(--color-text-secondary)]">Total Revenue</span>
                        </div>
                      </div>
                    </div>

                    <ResponsiveContainer width="100%" height={420}>
                      <ComposedChart data={chartData} margin={{ top: 30, right: 70, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} opacity={chartColors.gridOpacity} />
                        <XAxis dataKey="monthLabel" stroke={chartColors.axis} fontSize={12} fontWeight={500} />
                        <YAxis
                          yAxisId="left"
                          stroke={chartColors.axis}
                          fontSize={12}
                          tickFormatter={(v) => formatValue(v)}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke={chartColors.axis}
                          fontSize={12}
                          tickFormatter={(v) => formatValue(v)}
                          domain={[14000000, 15500000]}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: chartColors.cursorFill }} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '13px', fontWeight: 500, color: chartColors.axis }} />
                        <Bar yAxisId="left" dataKey="rc_execution" fill="#a78bfa" name="RC Execution" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="rc_execution" position="top" fill={chartColors.labelRc} fontSize={11} fontWeight={700} formatter={formatValue} />
                        </Bar>
                        <Bar yAxisId="left" dataKey="account_execution" fill="#22d3ee" name="Account Execution" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="account_execution" position="top" fill={chartColors.labelAcc} fontSize={11} fontWeight={700} formatter={formatValue} />
                        </Bar>
                        <Line yAxisId="right" type="monotone" dataKey="total_revenue" stroke="#f59e0b" strokeWidth={3} dot={{ fill: '#f59e0b', r: 6, strokeWidth: 2, stroke: chartColors.dotStroke }} activeDot={{ r: 8, fill: '#f59e0b' }} name="Total Revenue">
                          <LabelList dataKey="total_revenue" position="top" fill={chartColors.labelRev} fontSize={10} fontWeight={600} formatter={formatValue} />
                        </Line>
                      </ComposedChart>
                    </ResponsiveContainer>
                    {/* Summary values for latest month */}
                    {chartData.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[var(--color-control-border)] grid grid-cols-3 gap-4 text-center">
                        <div>
                          <p className="text-xs text-[var(--color-text-muted)] mb-1">Latest RC Execution</p>
                          <p className="text-lg font-bold text-violet-400">{formatValue(chartData[chartData.length - 1]?.rc_execution || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-muted)] mb-1">Latest Account Execution</p>
                          <p className="text-lg font-bold text-cyan-400">{formatValue(chartData[chartData.length - 1]?.account_execution || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-muted)] mb-1">Latest Total Revenue</p>
                          <p className="text-lg font-bold text-amber-400">{formatValue(chartData[chartData.length - 1]?.total_revenue || 0)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </ChartDownloadWrapper>

                {/* Target Baseline Charts */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[1438, 1437, 1439].map(kpiId => (
                    <ChartDownloadWrapper key={kpiId} filename={`rcs-${kpiId}-baseline`}>
                      <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
                          <Target className="w-4 h-4" style={{ color: KPI_COLORS[kpiId] }} />
                          {KPI_SHORT_NAMES[kpiId]}
                        </h3>
                        <ResponsiveContainer width="100%" height={280}>
                          <ComposedChart data={kpiBreakdown[kpiId]} margin={{ top: 30, right: 15, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} opacity={chartColors.gridOpacity} />
                            <XAxis dataKey="monthLabel" fontSize={10} stroke={chartColors.axis} tickLine={false} axisLine={false} interval={0} angle={-35} textAnchor="end" height={45} fontWeight={500} />
                            <YAxis fontSize={10} stroke={chartColors.axis} tickFormatter={formatValue} tickLine={false} axisLine={false} width={50} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="value" fill={KPI_COLORS[kpiId]} name="Value" radius={[4, 4, 0, 0]}>
                              <LabelList dataKey="value" position="top" fontSize={11} fontWeight={700} fill={KPI_COLORS[kpiId]} formatter={formatValue} />
                            </Bar>
                            <ReferenceLine y={KPI_BASELINES[kpiId]} stroke="#3b82f6" strokeWidth={2} strokeDasharray="4 4" label={{ value: `Baseline`, fill: '#3b82f6', fontSize: 9, position: 'left' }} />
                            <ReferenceLine y={KPI_TARGETS[kpiId]} stroke="#22c55e" strokeWidth={2} strokeDasharray="4 4" label={{ value: `Target`, fill: '#22c55e', fontSize: 9, position: 'left' }} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </ChartDownloadWrapper>
                  ))}
                </div>

                {/* Observations */}
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Info className="w-5 h-5 text-blue-400" />
                    Key Observations
                  </h3>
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
                          obs.type === 'success' ? 'text-emerald-700 dark:text-emerald-300' :
                          obs.type === 'warning' ? 'text-amber-700 dark:text-amber-300' :
                          'text-blue-700 dark:text-blue-300'
                        }`}>
                          {obs.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== TRENDS VIEW ===== */}
            {viewMode === 'trends' && (
              <div className="space-y-6">
                {/* Performance Trend Area Chart */}
                <ChartDownloadWrapper filename="rcs-performance-trend">
                  <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-violet-400" />
                      Performance Trend (12 Months)
                    </h2>
                    <ResponsiveContainer width="100%" height={380}>
                      <AreaChart data={chartData} margin={{ top: 30, right: 30, left: 20, bottom: 20 }}>
                        <defs>
                          <linearGradient id="colorRc" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                        <XAxis dataKey="monthLabel" stroke={chartColors.axis} fontSize={11} />
                        <YAxis stroke={chartColors.axis} fontSize={11} tickFormatter={formatValue} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ color: chartColors.axis }} />
                        <Area type="monotone" dataKey="rc_execution" stroke="#a78bfa" strokeWidth={2} fill="url(#colorRc)" name="RC Execution">
                          <LabelList dataKey="rc_execution" position="top" fontSize={9} fontWeight={600} fill={chartColors.labelRc} formatter={formatValue} />
                        </Area>
                        <Area type="monotone" dataKey="account_execution" stroke="#22d3ee" strokeWidth={2} fill="url(#colorAcc)" name="Account Execution">
                          <LabelList dataKey="account_execution" position="bottom" fontSize={9} fontWeight={600} fill={chartColors.labelAcc} formatter={formatValue} />
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Revenue Trend Line Chart */}
                <ChartDownloadWrapper filename="rcs-revenue-trend">
                  <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <LineChartIcon className="w-5 h-5 text-amber-400" />
                      Total Revenue Trend
                    </h2>
                    <ResponsiveContainer width="100%" height={320}>
                      <LineChart data={chartData} margin={{ top: 30, right: 30, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                        <XAxis dataKey="monthLabel" stroke={chartColors.axis} fontSize={11} />
                        <YAxis stroke={chartColors.axis} fontSize={11} tickFormatter={formatValue} domain={[14000000, 'auto']} />
                        <Tooltip content={<CustomTooltip />} />
                        <ReferenceLine y={KPI_TARGETS[1439]} stroke="#22c55e" strokeDasharray="5 5" label={{ value: 'Target', position: 'right', fill: '#22c55e', fontSize: 10 }} />
                        <ReferenceLine y={KPI_BASELINES[1439]} stroke="#3b82f6" strokeDasharray="5 5" label={{ value: 'Baseline', position: 'right', fill: '#3b82f6', fontSize: 10 }} />
                        <Line type="monotone" dataKey="total_revenue" stroke="#f59e0b" strokeWidth={3} dot={{ fill: '#f59e0b', r: 6, strokeWidth: 2, stroke: chartColors.dotStroke }} activeDot={{ r: 8, fill: '#f59e0b' }} name="Total Revenue">
                          <LabelList dataKey="total_revenue" position="top" fontSize={9} fontWeight={600} fill={chartColors.labelRev} formatter={formatValue} />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Month-over-Month Change */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[1437, 1438, 1439].map((kpiId, idx) => (
                    <ChartDownloadWrapper key={kpiId} filename={`rcs-${kpiId}-mom-change`}>
                      <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                        <h3 className="text-sm font-semibold text-[var(--color-text-tertiary)] mb-3 flex items-center gap-2">
                          <Percent className="w-4 h-4" style={{ color: KPI_COLORS[kpiId] }} />
                          {KPI_SHORT_NAMES[kpiId]} - MoM Change %
                        </h3>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={momChangeData[idx]} margin={{ top: 25, right: 10, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                            <XAxis dataKey="month" fontSize={9} stroke={chartColors.axis} />
                            <YAxis fontSize={9} stroke={chartColors.axis} tickFormatter={(v) => `${v}%`} />
                            <Tooltip formatter={(v: number) => [`${v}%`, 'Change']} contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, borderRadius: '8px', color: chartColors.textPrimary }} />
                            <ReferenceLine y={0} stroke={chartColors.textSecondary} />
                            <Bar dataKey="change" radius={[4, 4, 0, 0]}>
                              <LabelList dataKey="change" position="top" fontSize={9} fontWeight={600} formatter={(v: number) => `${v > 0 ? '+' : ''}${v}%`} fill={chartColors.textSecondary} />
                              {momChangeData[idx].map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.change >= 0 ? '#22c55e' : '#ef4444'} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </ChartDownloadWrapper>
                  ))}
                </div>
              </div>
            )}

            {/* ===== ANALYSIS VIEW ===== */}
            {viewMode === 'analysis' && (
              <div className="space-y-6">
                {/* Distribution & Statistics */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Execution Distribution Pie Chart */}
                  <ChartDownloadWrapper filename="rcs-execution-distribution">
                    <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
<h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <PieChart className="w-5 h-5 text-violet-400" />
                      Execution Distribution (Latest Month)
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
                          <Tooltip formatter={(v: number) => formatValue(v)} contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, borderRadius: '8px', color: chartColors.textPrimary }} />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartDownloadWrapper>

                  {/* Statistics Summary */}
                  <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <Hash className="w-5 h-5 text-cyan-400" />
                      Statistics Summary
                    </h2>
                    <div className="space-y-4">
                      {[1437, 1438, 1439].map(kpiId => {
                        const stat = kpiStats[kpiId];
                        return (
                          <div key={kpiId} className="p-4 bg-[var(--color-control-bg)] rounded-lg border border-[var(--color-border-subtle)]">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: KPI_COLORS[kpiId] }} />
                              <span className="text-sm font-medium text-[var(--color-text-primary)]">{KPI_SHORT_NAMES[kpiId]}</span>
                            </div>
                            <div className="grid grid-cols-4 gap-4 text-xs">
                              <div>
                                <p className="text-[var(--color-text-muted)] mb-1">Latest</p>
                                <p className="text-[var(--color-text-primary)] font-semibold">{formatValue(stat.latest)}</p>
                              </div>
                              <div>
                                <p className="text-[var(--color-text-muted)] mb-1">Average</p>
                                <p className="text-[var(--color-text-primary)] font-semibold">{formatValue(stat.avg)}</p>
                              </div>
                              <div>
                                <p className="text-[var(--color-text-muted)] mb-1">Min</p>
                                <p className="text-[var(--color-text-primary)] font-semibold">{formatValue(stat.min)}</p>
                              </div>
                              <div>
                                <p className="text-[var(--color-text-muted)] mb-1">Max</p>
                                <p className="text-[var(--color-text-primary)] font-semibold">{formatValue(stat.max)}</p>
                              </div>
                            </div>
                            <div className="mt-3 pt-3 border-t border-[var(--color-control-border)]">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-[var(--color-text-muted)]">Target: {formatValue(stat.target)}</span>
                                <span className="text-[var(--color-text-muted)]">
                                  {stat.latest >= stat.target
                                    ? `+${formatValue(stat.latest - stat.target)} above`
                                    : `${formatValue(stat.target - stat.latest)} gap`}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Performance Comparison */}
                <ChartDownloadWrapper filename="rcs-performance-comparison">
                  <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-orange-400" />
                      All KPIs Performance Comparison
                    </h2>
                    <ResponsiveContainer width="100%" height={380}>
                      <LineChart margin={{ top: 30, right: 30, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                        <XAxis dataKey="monthLabel" type="category" allowDuplicatedCategory={false} stroke={chartColors.axis} fontSize={12} fontWeight={500} />
                        <YAxis stroke={chartColors.axis} fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ fontSize: '13px', fontWeight: 500, color: chartColors.axis }} />
                        {[1437, 1438].map(kpiId => (
                          <Line
                            key={kpiId}
                            data={kpiBreakdown[kpiId]}
                            type="monotone"
                            dataKey="value"
                            stroke={KPI_COLORS[kpiId]}
                            strokeWidth={3}
                            dot={{ fill: KPI_COLORS[kpiId], r: 5, strokeWidth: 2, stroke: chartColors.dotStroke }}
                            name={KPI_SHORT_NAMES[kpiId]}
                          >
                            <LabelList dataKey="value" position="top" fontSize={10} fontWeight={600} fill={KPI_COLORS[kpiId]} formatter={formatValue} />
                          </Line>
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Target Achievement */}
                <div className="bg-[var(--color-control-bg)] rounded-xl p-6 border border-[var(--color-control-border)]">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5 text-green-400" />
                    Target Achievement Analysis
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1437, 1438, 1439].map(kpiId => {
                      const stat = kpiStats[kpiId];
                      const achievement = (stat.latest / stat.target * 100).toFixed(1);
                      const achievementNum = parseFloat(achievement);
                      
                      return (
                        <div key={kpiId} className="p-4 bg-[var(--color-control-bg)] rounded-lg border border-[var(--color-border-subtle)]">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-[var(--color-text-tertiary)]">{KPI_SHORT_NAMES[kpiId]}</span>
                            <span className={`text-lg font-bold ${achievementNum >= 100 ? 'text-emerald-400' : achievementNum >= 90 ? 'text-amber-400' : 'text-red-400'}`}>
                              {achievement}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-2 mb-2">
                            <div
                              className={`h-2 rounded-full ${achievementNum >= 100 ? 'bg-emerald-500' : achievementNum >= 90 ? 'bg-amber-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.min(achievementNum, 100)}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
                            <span>Current: {formatValue(stat.latest)}</span>
                            <span>Target: {formatValue(stat.target)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ===== TABLE VIEW ===== */}
            {viewMode === 'table' && (
              <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4 flex items-center gap-2">
                  <Table className="w-4 h-4 text-violet-400" />
                  RCS KPI Raw Data ({data.length} records)
                </h3>

                <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-[var(--color-bg-hover)] z-10">
                      <tr className="border-b border-[var(--color-control-border)]">
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">KPI ID</th>
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">KPI Name</th>
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">Result Type</th>
                        <th className="px-4 py-3 text-right text-[var(--color-text-secondary)] font-medium">Value</th>
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">Start Date</th>
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">End Date</th>
                        <th className="px-4 py-3 text-left text-[var(--color-text-secondary)] font-medium">Report Run Date</th>
                        <th className="px-4 py-3 text-center text-[var(--color-text-secondary)] font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.slice(0, 100).map((record, index) => {
                        const target = KPI_TARGETS[record.ACCOUNT_KPI_ID] || 0;
                        const isOnTarget = record.VALUES_1 >= target;
                        
                        return (
                          <tr
                            key={index}
                            className={`border-b transition-colors ${
                              isOnTarget
                                ? 'border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]'
                                : 'bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <span className="px-2 py-1 rounded text-xs font-mono" style={{ backgroundColor: `${KPI_COLORS[record.ACCOUNT_KPI_ID]}20`, color: KPI_COLORS[record.ACCOUNT_KPI_ID] }}>
                                {record.ACCOUNT_KPI_ID}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[var(--color-text-primary)] text-xs">
                              {KPI_NAMES[record.ACCOUNT_KPI_ID] || `KPI ${record.ACCOUNT_KPI_ID}`}
                            </td>
                            <td className="px-4 py-3 text-[var(--color-text-tertiary)]">{record.RESULT_TYPE}</td>
                            <td className="px-4 py-3 text-right">
                              <span className={`font-bold ${isOnTarget ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {formatValue(record.VALUES_1)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[var(--color-text-tertiary)]">{record.START_DATE}</td>
                            <td className="px-4 py-3 text-[var(--color-text-tertiary)]">{record.END_DATE}</td>
                            <td className="px-4 py-3 text-[var(--color-text-tertiary)]">{record.REPORT_RUN_DATE}</td>
                            <td className="px-4 py-3 text-center">
                              {isOnTarget ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-xs font-medium">
                                  On Target
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs font-medium">
                                  Below Target
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {data.length > 100 && (
                  <div className="text-center mt-4 text-[var(--color-text-secondary)] text-sm">
                    Showing 100 of {data.length} records
                  </div>
                )}
              </div>
            )}

            {/* No Data State */}
            {!loading && data.length === 0 && !error && (
              <div className="flex flex-col items-center justify-center h-64">
                <Radio className="w-16 h-16 text-[var(--color-text-muted)] mb-4" />
                <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">No RCS KPI Data</h3>
                <p className="text-[var(--color-text-secondary)]">No data found in MON_RCS_KPI_DASH table</p>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
