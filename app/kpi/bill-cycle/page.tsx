'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { cn, fetchJson } from '@/lib/utils';
import {
  ArrowLeft,
  Receipt,
  RefreshCw,
  Clock,
  FileText,
  Zap,
  BarChart3,
  LineChart,
  TrendingUp,
  Table,
  Calendar,
  Target,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  LineChart as RechartsLineChart,
  Line,
  LabelList,
  ReferenceLine,
  ComposedChart,
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';

interface BillingKPISummary {
  billCycle: string;
  kpiId: number;
  kpiName: string;
  value: number;
  startDate: string;
  endDate: string;
  reportRunDate: string;
}

interface BillingData {
  dc: BillingKPISummary[];
  anu: BillingKPISummary[];
  latestDC: BillingKPISummary[];
  latestANU: BillingKPISummary[];
}

type ViewMode = 'table' | 'bar' | 'line' | 'area' | 'baseline';

// Baseline targets
const BASELINES = {
  dc: {
    'Pre Bill AMD': 65,
    'Pre Bill LLA': 52,
    'AMD Billing Execution': 41,
  },
  anu: {
    'Pre Bill AMD': 5,
    'Pre Bill LLA': 5,
    'AMD Billing Execution': 5,
  },
};

export default function BillCyclePage() {
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCycle, setSelectedCycle] = useState<'dc' | 'anu'>('dc');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [monthsToShow, setMonthsToShow] = useState<number>(6);
  const ch = useChartPalette();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson<{ success: boolean; data?: BillingData; error?: string }>('/api/kpi/billing');
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to fetch data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Get current baselines
  const currentBaselines = BASELINES[selectedCycle];
  const totalBaseline = Object.values(currentBaselines).reduce((sum, v) => sum + v, 0);

  // Format bill period based on bill cycle type
  const formatBillPeriod = (startDate: string, cycle: 'dc' | 'anu') => {
    const start = new Date(startDate);
    
    if (cycle === 'dc') {
      const periodStart = new Date(start.getFullYear(), start.getMonth(), 20);
      const periodEnd = new Date(start.getFullYear(), start.getMonth() + 1, 19);
      return `${formatShortDate(periodStart)} - ${formatShortDate(periodEnd)}`;
    } else {
      const periodStart = new Date(start.getFullYear(), start.getMonth(), 1);
      const periodEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0);
      return `${formatShortDate(periodStart)} - ${formatShortDate(periodEnd)}`;
    }
  };

  const formatShortDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getMonthLabel = (startDate: string) => {
    const date = new Date(startDate);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const getKPIIcon = (kpiName: string) => {
    if (kpiName.includes('Pre Bill AMD')) return <FileText className="w-5 h-5" />;
    if (kpiName.includes('Pre Bill LLA')) return <Clock className="w-5 h-5" />;
    if (kpiName.includes('Billing Execution')) return <Zap className="w-5 h-5" />;
    return <Receipt className="w-5 h-5" />;
  };

  const getValueColor = (value: number) => {
    if (value <= 10) return 'text-emerald-400';
    if (value <= 30) return 'text-green-400';
    if (value <= 50) return 'text-yellow-400';
    return 'text-orange-400';
  };

  // Check if value is within baseline
  const getBaselineStatus = (value: number, baseline: number) => {
    if (value <= baseline) return 'good';
    if (value <= baseline * 1.1) return 'warning';
    return 'exceeded';
  };

  const getBaselineStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-emerald-400';
      case 'warning': return 'text-yellow-400';
      case 'exceeded': return 'text-red-400';
      default: return 'text-[var(--color-text-secondary)]';
    }
  };

  const latestData = selectedCycle === 'dc' ? data?.latestDC : data?.latestANU;
  const historicalData = selectedCycle === 'dc' ? data?.dc : data?.anu;

  const groupedByDate = useMemo(() => {
    if (!historicalData) return {};
    
    return historicalData.reduce((acc, item) => {
      const dateKey = item.startDate;
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(item);
      return acc;
    }, {} as Record<string, BillingKPISummary[]>);
  }, [historicalData]);

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  const chartData = useMemo(() => {
    const selectedDates = sortedDates.slice(0, monthsToShow).reverse();
    
    return selectedDates.map(dateKey => {
      const items = groupedByDate[dateKey];
      const preBillAMD = items?.find(i => i.kpiName === 'Pre Bill AMD')?.value || 0;
      const preBillLLA = items?.find(i => i.kpiName === 'Pre Bill LLA')?.value || 0;
      const billingExec = items?.find(i => i.kpiName === 'AMD Billing Execution')?.value || 0;
      const total = preBillAMD + preBillLLA + billingExec;

      return {
        month: getMonthLabel(dateKey),
        'Pre Bill AMD': preBillAMD,
        'Pre Bill LLA': preBillLLA,
        'AMD Billing Execution': billingExec,
        'Total BC Time': total,
        'Baseline AMD': currentBaselines['Pre Bill AMD'],
        'Baseline LLA': currentBaselines['Pre Bill LLA'],
        'Baseline Exec': currentBaselines['AMD Billing Execution'],
        'Total Baseline': totalBaseline,
      };
    });
  }, [groupedByDate, sortedDates, monthsToShow, currentBaselines, totalBaseline]);

  const trendLineData = useMemo(() => {
    if (chartData.length < 2) return { slope: 0, intercept: 0, average: 0 };
    
    const n = chartData.length;
    const totals = chartData.map(d => d['Total BC Time']);
    const average = totals.reduce((sum, v) => sum + v, 0) / n;
    
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += totals[i];
      sumXY += i * totals[i];
      sumX2 += i * i;
    }
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    return { slope, intercept, average };
  }, [chartData]);

  const chartDataWithTrend = useMemo(() => {
    return chartData.map((d, i) => ({
      ...d,
      'Trend': Math.round(trendLineData.intercept + trendLineData.slope * i),
    }));
  }, [chartData, trendLineData]);

  const latestTotal = useMemo(() => {
    if (!latestData) return 0;
    return latestData.reduce((sum, kpi) => sum + kpi.value, 0);
  }, [latestData]);

  const viewModeOptions: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'table', icon: <Table className="w-4 h-4" />, label: 'Table' },
    { mode: 'baseline', icon: <Target className="w-4 h-4" />, label: 'Baseline' },
    { mode: 'bar', icon: <BarChart3 className="w-4 h-4" />, label: 'Bar' },
    { mode: 'line', icon: <LineChart className="w-4 h-4" />, label: 'Line' },
    { mode: 'area', icon: <TrendingUp className="w-4 h-4" />, label: 'Area' },
  ];

  const monthOptions = [3, 6, 9, 12];

  // Export to Excel function
  const exportToExcel = () => {
    if (!sortedDates.length) return;

    // Create CSV content (Excel-compatible)
    const headers = [
      'Bill Period',
      `Pre Bill AMD (Baseline: ${currentBaselines['Pre Bill AMD']})`,
      `Pre Bill LLA (Baseline: ${currentBaselines['Pre Bill LLA']})`,
      `AMD Billing Execution (Baseline: ${currentBaselines['AMD Billing Execution']})`,
      `Total BC Time (Baseline: ${totalBaseline})`,
      'Within Baseline'
    ];

    const rows = sortedDates.map((dateKey) => {
      const items = groupedByDate[dateKey];
      const preBillAMD = items.find(i => i.kpiName === 'Pre Bill AMD')?.value ?? 0;
      const preBillLLA = items.find(i => i.kpiName === 'Pre Bill LLA')?.value ?? 0;
      const billingExec = items.find(i => i.kpiName === 'AMD Billing Execution')?.value ?? 0;
      const totalBCTime = preBillAMD + preBillLLA + billingExec;
      const withinBaseline = totalBCTime <= totalBaseline ? 'Yes' : 'No';

      return [
        formatBillPeriod(dateKey, selectedCycle),
        preBillAMD,
        preBillLLA,
        billingExec,
        totalBCTime,
        withinBaseline
      ];
    });

    // Create CSV string
    const csvContent = [
      // Title row
      [`Historical Bill Cycle Data - ${selectedCycle === 'dc' ? 'M20-DC' : 'M01-ANU'}`],
      [`Export Date: ${new Date().toLocaleString()}`],
      [], // Empty row
      headers,
      ...rows,
      [], // Empty row
      ['Baselines:'],
      [`Pre Bill AMD: ${currentBaselines['Pre Bill AMD']} hrs`],
      [`Pre Bill LLA: ${currentBaselines['Pre Bill LLA']} hrs`],
      [`AMD Billing Execution: ${currentBaselines['AMD Billing Execution']} hrs`],
      [`Total: ${totalBaseline} hrs`],
    ].map(row => row.join(',')).join('\n');

    // Create blob and download
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `Bill_Cycle_${selectedCycle.toUpperCase()}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderBarLabel = useCallback(
    (props: any) => {
      const { x, y, width, value } = props;
      if (value === 0) return null;
      return (
        <text
          x={x + width / 2}
          y={y - 5}
          fill={ch.barTopLabel}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
        >
          {value}
        </text>
      );
    },
    [ch.barTopLabel]
  );

  // Custom bar color based on baseline comparison
  const getBarColor = (value: number, baseline: number, defaultColor: string) => {
    if (value <= baseline) return defaultColor;
    if (value <= baseline * 1.1) return '#eab308'; // yellow
    return '#ef4444'; // red - exceeded
  };

  return (
    <>
      <PageHeader
        title="Bill Cycle KPI"
        subtitle="Billing execution metrics for M20-DC and M01-ANU bill cycles"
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
            <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
              <button
                onClick={() => setSelectedCycle('dc')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                  selectedCycle === 'dc'
                    ? "bg-violet-500 text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                )}
              >
                M20-DC (Dutch Caribbean)
              </button>
              <button
                onClick={() => setSelectedCycle('anu')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                  selectedCycle === 'anu'
                    ? "bg-violet-500 text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                )}
              >
                M01-ANU (Antigua)
              </button>
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-light)] transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
            <p>Error: {error}</p>
            <button onClick={fetchData} className="mt-2 text-sm underline hover:no-underline">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* Latest KPI Cards with Baseline */}
            <ChartDownloadWrapper filename={`bill-cycle-${selectedCycle}-summary`} className="rounded-xl">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {latestData?.map((kpi) => {
                  const baseline = currentBaselines[kpi.kpiName as keyof typeof currentBaselines];
                  const status = getBaselineStatus(kpi.value, baseline);
                  return (
                    <div
                      key={kpi.kpiId}
                      className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] hover:border-[var(--color-control-border)] transition-all"
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">
                          {getKPIIcon(kpi.kpiName)}
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">{kpi.kpiName}</h3>
                      </div>
                      <p className={cn("text-4xl font-bold mb-2", getBaselineStatusColor(status))}>
                        {kpi.value}
                        <span className="text-lg text-[var(--color-text-muted)] ml-1">hrs</span>
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <Target className="w-3 h-3 text-pink-400" />
                        <span className="text-[var(--color-text-secondary)]">Baseline:</span>
                        <span className="text-pink-400 font-semibold">{baseline} hrs</span>
                        {status === 'good' && <span className="text-emerald-400">✓</span>}
                        {status === 'exceeded' && <span className="text-red-400">↑</span>}
                      </div>
                    </div>
                  );
                })}
                {/* Total BC Time Card */}
                <div className="p-6 rounded-2xl bg-gradient-to-br from-violet-500/20 to-teal-500/20 border border-violet-500/20 hover:border-violet-500/30 transition-all">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-teal-500/20 text-teal-400">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Total BC Time</h3>
                  </div>
                  <p className={cn(
                    "text-4xl font-bold",
                    latestTotal <= totalBaseline ? "text-teal-400" : "text-red-400"
                  )}>
                    {latestTotal}
                    <span className="text-lg text-[var(--color-text-muted)] ml-1">hrs</span>
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <Target className="w-3 h-3 text-pink-400" />
                    <span className="text-[var(--color-text-secondary)]">Baseline:</span>
                    <span className="text-pink-400 font-semibold">{totalBaseline} hrs</span>
                  </div>
                </div>
              </div>
            </ChartDownloadWrapper>

            {/* Baseline Info */}
            <div className="p-4 rounded-xl bg-pink-500/10 border border-pink-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-pink-400" />
                <span className="text-sm font-semibold text-pink-300">
                  {selectedCycle === 'dc' ? 'M20-DC' : 'M01-ANU'} Target Baselines
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="text-[var(--color-text-tertiary)]">
                  Pre Bill AMD: <strong className="text-pink-400">{currentBaselines['Pre Bill AMD']} hrs</strong>
                </span>
                <span className="text-[var(--color-text-tertiary)]">
                  Pre Bill LLA: <strong className="text-pink-400">{currentBaselines['Pre Bill LLA']} hrs</strong>
                </span>
                <span className="text-[var(--color-text-tertiary)]">
                  AMD Billing Exec: <strong className="text-pink-400">{currentBaselines['AMD Billing Execution']} hrs</strong>
                </span>
                <span className="text-[var(--color-text-tertiary)]">
                  Total: <strong className="text-pink-400">{totalBaseline} hrs</strong>
                </span>
              </div>
            </div>

            {/* View Mode & Months Selector */}
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--color-text-secondary)]">View:</span>
                <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                  {viewModeOptions.map((option) => (
                    <button
                      key={option.mode}
                      onClick={() => setViewMode(option.mode)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                        viewMode === option.mode
                          ? "bg-violet-500 text-white"
                          : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                      )}
                    >
                      {option.icon}
                      <span className="hidden sm:inline">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {viewMode !== 'table' && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--color-text-secondary)]" />
                  <span className="text-sm text-[var(--color-text-secondary)]">Show:</span>
                  <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                    {monthOptions.map((months) => (
                      <button
                        key={months}
                        onClick={() => setMonthsToShow(months)}
                        className={cn(
                          "px-3 py-1 rounded-md text-sm font-medium transition-all",
                          monthsToShow === months
                            ? "bg-teal-500 text-white"
                            : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                        )}
                      >
                        {months}M
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Baseline Comparison View */}
            {viewMode === 'baseline' && chartDataWithTrend.length > 0 && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <Target className="w-5 h-5 text-pink-400" />
                    Bill Cycle Target Baseline - {selectedCycle === 'dc' ? 'M20-DC' : 'M01-ANU'}
                  </h2>

                  {/* Three separate charts for each KPI */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* AMD Billing Execution */}
                    <ChartDownloadWrapper filename={`${selectedCycle}-billing-execution`} className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
                        {selectedCycle === 'dc' ? 'M20' : 'M01'} Bill cycle Time | Billing Execution
                      </h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={chartDataWithTrend} margin={{ top: 20, right: 10, left: 0, bottom: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                            <XAxis 
                              dataKey="month" 
                              stroke="#888" 
                              fontSize={10} 
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis stroke="#888" fontSize={10} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }}
                              formatter={(value: number) => [`${value} hrs`]}
                            />
                            <ReferenceLine 
                              y={currentBaselines['AMD Billing Execution']} 
                              stroke="#ec4899" 
                              strokeWidth={2}
                              label={{ value: `Baseline: ${currentBaselines['AMD Billing Execution']}`, fill: '#ec4899', fontSize: 10, position: 'right' }}
                            />
                            <Bar dataKey="AMD Billing Execution" fill="#8b5cf6" radius={[4, 4, 0, 0]}>
                              <LabelList dataKey="AMD Billing Execution" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                            </Bar>
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </ChartDownloadWrapper>

                    {/* Pre Bill AMD */}
                    <ChartDownloadWrapper filename={`${selectedCycle}-prebill-amd`} className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
                        {selectedCycle === 'dc' ? 'M20' : 'M01'} Bill cycle Time | PRE BILL - AMD
                      </h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={chartDataWithTrend} margin={{ top: 20, right: 10, left: 0, bottom: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                            <XAxis 
                              dataKey="month" 
                              stroke="#888" 
                              fontSize={10}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis stroke="#888" fontSize={10} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }}
                              formatter={(value: number) => [`${value} hrs`]}
                            />
                            <ReferenceLine 
                              y={currentBaselines['Pre Bill AMD']} 
                              stroke="#ec4899" 
                              strokeWidth={2}
                              label={{ value: `Baseline: ${currentBaselines['Pre Bill AMD']}`, fill: '#ec4899', fontSize: 10, position: 'right' }}
                            />
                            <Bar dataKey="Pre Bill AMD" fill="#86efac" radius={[4, 4, 0, 0]}>
                              <LabelList dataKey="Pre Bill AMD" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                            </Bar>
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </ChartDownloadWrapper>

                    {/* Pre Bill LLA */}
                    <ChartDownloadWrapper filename={`${selectedCycle}-prebill-lla`} className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
                        {selectedCycle === 'dc' ? 'M20' : 'M01'} Bill cycle Time | PRE BILL - LLA
                      </h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={chartDataWithTrend} margin={{ top: 20, right: 10, left: 0, bottom: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                            <XAxis 
                              dataKey="month" 
                              stroke="#888" 
                              fontSize={10}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis stroke="#888" fontSize={10} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }}
                              formatter={(value: number) => [`${value} hrs`]}
                            />
                            <ReferenceLine 
                              y={currentBaselines['Pre Bill LLA']} 
                              stroke="#ec4899" 
                              strokeWidth={2}
                              label={{ value: `Baseline: ${currentBaselines['Pre Bill LLA']}`, fill: '#ec4899', fontSize: 10, position: 'right' }}
                            />
                            <Bar dataKey="Pre Bill LLA" fill="#fdba74" radius={[4, 4, 0, 0]}>
                              <LabelList dataKey="Pre Bill LLA" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                            </Bar>
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </ChartDownloadWrapper>
                  </div>

                  {/* Summary Stats */}
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { name: 'AMD Billing Execution', color: '#8b5cf6' },
                      { name: 'Pre Bill AMD', color: '#86efac' },
                      { name: 'Pre Bill LLA', color: '#fdba74' },
                    ].map(({ name, color }) => {
                      const baseline = currentBaselines[name as keyof typeof currentBaselines];
                      const values = chartDataWithTrend.map(d => d[name as keyof typeof d] as number);
                      const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
                      const belowBaseline = values.filter(v => v <= baseline).length;
                      
                      return (
                        <div key={name} className="p-3 rounded-lg bg-[var(--color-control-bg)] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
                            <span className="text-sm text-[var(--color-text-tertiary)]">{name}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm text-[var(--color-text-secondary)]">Avg: </span>
                            <span className={cn(
                              "text-sm font-semibold",
                              avg <= baseline ? "text-emerald-400" : "text-red-400"
                            )}>
                              {avg} hrs
                            </span>
                            <span className="text-xs text-[var(--color-text-muted)] ml-2">
                              ({belowBaseline}/{values.length} within baseline)
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Regular Chart Views */}
            {(viewMode === 'bar' || viewMode === 'line' || viewMode === 'area') && chartDataWithTrend.length > 0 && (
              <ChartDownloadWrapper 
                filename={`billcycle-${selectedCycle}-${viewMode}-${monthsToShow}months`} 
                className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6"
              >
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  {viewMode === 'bar' && <BarChart3 className="w-5 h-5 text-violet-400" />}
                  {viewMode === 'line' && <LineChart className="w-5 h-5 text-violet-400" />}
                  {viewMode === 'area' && <TrendingUp className="w-5 h-5 text-violet-400" />}
                  Last {monthsToShow} Months Comparison - {selectedCycle === 'dc' ? 'M20-DC' : 'M01-ANU'}
                </h2>

                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    {viewMode === 'bar' ? (
                      <BarChart data={chartDataWithTrend} margin={{ top: 25, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="month" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis stroke={ch.axis} tick={chartTickProps(ch)} label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                          formatter={(value: number, name: string) => [`${value} hrs`, name]}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <ReferenceLine y={totalBaseline} stroke="#ec4899" strokeWidth={2} strokeDasharray="5 5" label={{ value: `Total Baseline: ${totalBaseline}`, fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Bar dataKey="Pre Bill AMD" fill="#8b5cf6" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="Pre Bill AMD" content={renderBarLabel} />
                        </Bar>
                        <Bar dataKey="Pre Bill LLA" fill="#06b6d4" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="Pre Bill LLA" content={renderBarLabel} />
                        </Bar>
                        <Bar dataKey="AMD Billing Execution" fill="#f59e0b" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="AMD Billing Execution" content={renderBarLabel} />
                        </Bar>
                      </BarChart>
                    ) : viewMode === 'line' ? (
                      <RechartsLineChart data={chartDataWithTrend} margin={{ top: 25, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="month" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis stroke={ch.axis} tick={chartTickProps(ch)} label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                          formatter={(value: number, name: string) => [`${value} hrs`, name]}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <ReferenceLine y={totalBaseline} stroke="#ec4899" strokeWidth={2} strokeDasharray="5 5" label={{ value: `Total Baseline: ${totalBaseline}`, fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Line type="monotone" dataKey="Pre Bill AMD" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: '#8b5cf6', r: 5 }}>
                          <LabelList dataKey="Pre Bill AMD" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                        </Line>
                        <Line type="monotone" dataKey="Pre Bill LLA" stroke="#06b6d4" strokeWidth={2} dot={{ fill: '#06b6d4', r: 5 }}>
                          <LabelList dataKey="Pre Bill LLA" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                        </Line>
                        <Line type="monotone" dataKey="AMD Billing Execution" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 5 }}>
                          <LabelList dataKey="AMD Billing Execution" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight={700} />
                        </Line>
                        <Line type="monotone" dataKey="Total BC Time" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 6 }}>
                          <LabelList dataKey="Total BC Time" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                        </Line>
                        <Line type="linear" dataKey="Trend" stroke="#ef4444" strokeWidth={2} strokeDasharray="8 4" dot={false} name="Trend Line" />
                      </RechartsLineChart>
                    ) : (
                      <AreaChart data={chartDataWithTrend} margin={{ top: 25, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="month" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis stroke={ch.axis} tick={chartTickProps(ch)} label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                          formatter={(value: number, name: string) => [`${value} hrs`, name]}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <ReferenceLine y={totalBaseline} stroke="#ec4899" strokeWidth={2} strokeDasharray="5 5" label={{ value: `Total Baseline: ${totalBaseline}`, fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                        <Area type="monotone" dataKey="Pre Bill AMD" stackId="1" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6}>
                          <LabelList dataKey="Pre Bill AMD" position="inside" fill={ch.barInsideLabel} fontSize={10} />
                        </Area>
                        <Area type="monotone" dataKey="Pre Bill LLA" stackId="1" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.6}>
                          <LabelList dataKey="Pre Bill LLA" position="inside" fill={ch.barInsideLabel} fontSize={10} />
                        </Area>
                        <Area type="monotone" dataKey="AMD Billing Execution" stackId="1" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.6}>
                          <LabelList dataKey="AMD Billing Execution" position="inside" fill={ch.barInsideLabel} fontSize={10} />
                        </Area>
                        <Line type="linear" dataKey="Trend" stroke="#ef4444" strokeWidth={2} strokeDasharray="8 4" dot={false} name="Trend Line" />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 p-3 rounded-lg bg-[var(--color-control-bg)] flex items-center gap-4">
                  <TrendingUp className={cn(
                    "w-5 h-5",
                    trendLineData.slope > 0 ? "text-red-400" : trendLineData.slope < 0 ? "text-green-400" : "text-[var(--color-text-secondary)]"
                  )} />
                  <div className="text-sm">
                    <span className="text-[var(--color-text-secondary)]">Trend: </span>
                    <span className={cn(
                      "font-medium",
                      trendLineData.slope > 0 ? "text-red-400" : trendLineData.slope < 0 ? "text-green-400" : "text-[var(--color-text-secondary)]"
                    )}>
                      {trendLineData.slope > 0.5 
                        ? `↑ Increasing (${Math.abs(trendLineData.slope).toFixed(1)} hrs/month)`
                        : trendLineData.slope < -0.5 
                        ? `↓ Decreasing (${Math.abs(trendLineData.slope).toFixed(1)} hrs/month)`
                        : '→ Stable'
                      }
                    </span>
                    <span className="text-[var(--color-text-muted)] ml-4">Avg: {Math.round(trendLineData.average)} hrs</span>
                    <span className="text-pink-400 ml-4">Baseline: {totalBaseline} hrs</span>
                  </div>
                </div>
              </ChartDownloadWrapper>
            )}

            {/* Table View */}
            {viewMode === 'table' && (
              <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                <div className="p-6 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-violet-500/10 to-transparent flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-violet-400" />
                    Historical Bill Cycle Data - {selectedCycle === 'dc' ? 'M20-DC' : 'M01-ANU'}
                  </h2>
                  <button
                    onClick={exportToExcel}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-all border border-emerald-500/30"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span className="text-sm font-medium">Export to Excel</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[var(--color-control-border)]">
                        <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Bill Period</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">
                          Pre Bill AMD
                          <div className="text-pink-400 font-normal">({currentBaselines['Pre Bill AMD']})</div>
                        </th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">
                          Pre Bill LLA
                          <div className="text-pink-400 font-normal">({currentBaselines['Pre Bill LLA']})</div>
                        </th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">
                          AMD Billing Execution
                          <div className="text-pink-400 font-normal">({currentBaselines['AMD Billing Execution']})</div>
                        </th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-teal-400 uppercase">
                          Total BC Time
                          <div className="text-pink-400 font-normal">({totalBaseline})</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-subtle)]">
                      {sortedDates.map((dateKey) => {
                        const items = groupedByDate[dateKey];
                        const preBillAMD = items.find(i => i.kpiName === 'Pre Bill AMD')?.value ?? 0;
                        const preBillLLA = items.find(i => i.kpiName === 'Pre Bill LLA')?.value ?? 0;
                        const billingExec = items.find(i => i.kpiName === 'AMD Billing Execution')?.value ?? 0;
                        const totalBCTime = preBillAMD + preBillLLA + billingExec;

                        return (
                          <tr key={dateKey} className="hover:bg-[var(--color-control-bg)] transition-colors">
                            <td className="px-6 py-4">
                              <div className="text-sm font-medium text-[var(--color-text-primary)]">
                                {formatBillPeriod(dateKey, selectedCycle)}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)]",
                                preBillAMD <= currentBaselines['Pre Bill AMD'] ? "text-emerald-400" : "text-red-400"
                              )}>
                                {preBillAMD}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)]",
                                preBillLLA <= currentBaselines['Pre Bill LLA'] ? "text-emerald-400" : "text-red-400"
                              )}>
                                {preBillLLA}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)]",
                                billingExec <= currentBaselines['AMD Billing Execution'] ? "text-emerald-400" : "text-red-400"
                              )}>
                                {billingExec}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-bold bg-teal-500/10",
                                totalBCTime <= totalBaseline ? "text-teal-400" : "text-red-400"
                              )}>
                                {totalBCTime}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-[var(--color-text-muted)] py-4">
          Sanjeev Babbar - Amdocs © 2026
        </div>
      </div>
    </>
  );
}
