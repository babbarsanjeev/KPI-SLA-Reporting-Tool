'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import TrendChart from '@/components/TrendChart';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { KPI_DEFINITIONS, getKPIById } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES, getKPIValue } from '@/data/sample-data';
import { cn, getStatusBgClass } from '@/lib/utils';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Calendar,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  Clock,
  BarChart3,
  Table,
  Info
} from 'lucide-react';

export default function KPIDetailPage() {
  const params = useParams();
  const kpiId = params.id as string;

  const definition = useMemo(() => getKPIById(kpiId), [kpiId]);
  const value = useMemo(() => getKPIValue(kpiId), [kpiId]);

  if (!definition || !value) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">KPI Not Found</h2>
        <p className="text-[var(--color-text-secondary)] mb-6">The requested KPI could not be found.</p>
        <Link 
          href="/"
          className="flex items-center gap-2 px-4 py-2 bg-violet-500 text-white rounded-lg hover:bg-violet-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // Calculate statistics from data points
  const stats = useMemo(() => {
    const dataPoints = value.dataPoints;
    const values = dataPoints.map(d => d.value);
    
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const latest = values[values.length - 1];
    const previous = values[values.length - 2];
    const monthOverMonth = ((latest - previous) / previous * 100);
    
    // Count months meeting target
    const meetingTarget = definition.threshold.invertComparison
      ? dataPoints.filter(d => d.value <= d.target).length
      : dataPoints.filter(d => d.value >= d.target).length;
    
    return {
      average: avg.toFixed(2),
      min: min.toFixed(2),
      max: max.toFixed(2),
      monthOverMonth: monthOverMonth.toFixed(1),
      meetingTarget,
      totalMonths: dataPoints.length,
    };
  }, [value.dataPoints, definition.threshold.invertComparison]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent': return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case 'good': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-400" />;
      default: return <Clock className="w-5 h-5 text-[var(--color-text-secondary)]" />;
    }
  };

  return (
    <>
      <PageHeader
        title={definition.name}
        subtitle={definition.description}
      />

      <div className="p-6 space-y-6">
        {/* Back Link */}
        <Link 
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {/* Status Banner */}
        <div 
          className={cn(
            "p-6 rounded-2xl border",
            getStatusBgClass(value.status)
          )}
          style={{ 
            background: `linear-gradient(135deg, ${definition.color}20 0%, transparent 60%)`
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {getStatusIcon(value.status)}
              <div>
                <p className="text-sm text-[var(--color-text-secondary)]">Current Status</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)] capitalize">{value.status}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-[var(--color-text-secondary)]">Last Updated</p>
              <p className="text-sm text-[var(--color-text-primary)]">
                {new Date(value.lastUpdated).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-violet-500/20">
                <BarChart3 className="w-5 h-5 text-violet-400" />
              </div>
              <span className="text-sm text-[var(--color-text-secondary)]">Current Value</span>
            </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">
              {value.currentValue}
              <span className="text-lg text-[var(--color-text-secondary)]">{definition.unit === '%' ? '%' : ` ${definition.unit}`}</span>
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-teal-500/20">
                <Target className="w-5 h-5 text-teal-400" />
              </div>
              <span className="text-sm text-[var(--color-text-secondary)]">SLA Target</span>
            </div>
            <p className="text-3xl font-bold text-teal-400">
              {definition.threshold.invertComparison ? '≤' : '≥'} {value.target}
              <span className="text-lg text-[var(--color-text-secondary)]">{definition.unit === '%' ? '%' : ` ${definition.unit}`}</span>
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-3">
              <div className={cn(
                "p-2 rounded-lg",
                value.trend === 'up' ? 'bg-emerald-500/20' : value.trend === 'down' ? 'bg-red-500/20' : 'bg-gray-500/20'
              )}>
                {value.trend === 'up' ? (
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                ) : value.trend === 'down' ? (
                  <TrendingDown className="w-5 h-5 text-red-400" />
                ) : (
                  <TrendingUp className="w-5 h-5 text-[var(--color-text-secondary)]" />
                )}
              </div>
              <span className="text-sm text-[var(--color-text-secondary)]">Trend</span>
            </div>
            <p className={cn(
              "text-3xl font-bold",
              value.trend === 'up' ? 'text-emerald-400' : value.trend === 'down' ? 'text-red-400' : 'text-[var(--color-text-secondary)]'
            )}>
              {value.trendPercentage > 0 ? '+' : ''}{value.trendPercentage}%
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Calendar className="w-5 h-5 text-blue-400" />
              </div>
              <span className="text-sm text-[var(--color-text-secondary)]">Months Meeting SLA</span>
            </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">
              {stats.meetingTarget}
              <span className="text-lg text-[var(--color-text-secondary)]"> / {stats.totalMonths}</span>
            </p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart - Large */}
          <ChartDownloadWrapper filename={`${kpiId}-performance-trend`} className="lg:col-span-2 p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-violet-400" />
              6-Month Performance Trend
            </h3>
            <TrendChart 
              definition={definition}
              dataPoints={value.dataPoints}
              height={280}
            />
          </ChartDownloadWrapper>

          {/* Statistics Panel */}
          <ChartDownloadWrapper filename={`${kpiId}-statistics`} className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-teal-400" />
              Statistics
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                <span className="text-sm text-[var(--color-text-secondary)]">6-Month Average</span>
                <span className="text-lg font-semibold text-[var(--color-text-primary)]">{stats.average}{definition.unit === '%' ? '%' : ''}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                <span className="text-sm text-[var(--color-text-secondary)]">Minimum</span>
                <span className="text-lg font-semibold text-red-400">{stats.min}{definition.unit === '%' ? '%' : ''}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                <span className="text-sm text-[var(--color-text-secondary)]">Maximum</span>
                <span className="text-lg font-semibold text-emerald-400">{stats.max}{definition.unit === '%' ? '%' : ''}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                <span className="text-sm text-[var(--color-text-secondary)]">Month-over-Month</span>
                <span className={cn(
                  "text-lg font-semibold",
                  parseFloat(stats.monthOverMonth) >= 0 ? 'text-emerald-400' : 'text-red-400'
                )}>
                  {parseFloat(stats.monthOverMonth) >= 0 ? '+' : ''}{stats.monthOverMonth}%
                </span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-sm text-[var(--color-text-secondary)]">Weight</span>
                <span className="text-lg font-semibold text-violet-400">{definition.weight}%</span>
              </div>
            </div>
          </ChartDownloadWrapper>
        </div>

        {/* Data Table */}
        <ChartDownloadWrapper filename={`${kpiId}-monthly-data`} className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <Table className="w-5 h-5 text-violet-400" />
            Monthly Data Points
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-control-border)]">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Month</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Value</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Target</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Variance</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {value.dataPoints.map((point, index) => {
                  const variance = point.value - point.target;
                  const meetsTarget = definition.threshold.invertComparison 
                    ? point.value <= point.target 
                    : point.value >= point.target;
                  
                  const date = new Date(point.date);
                  const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                  
                  return (
                    <tr key={index} className="hover:bg-[var(--color-control-bg)] transition-colors">
                      <td className="px-4 py-4 text-sm font-medium text-[var(--color-text-primary)]">{monthName}</td>
                      <td className="px-4 py-4 text-sm text-right font-semibold text-[var(--color-text-primary)]">
                        {point.value}{definition.unit === '%' ? '%' : ` ${definition.unit}`}
                      </td>
                      <td className="px-4 py-4 text-sm text-right text-[var(--color-text-secondary)]">
                        {point.target}{definition.unit === '%' ? '%' : ` ${definition.unit}`}
                      </td>
                      <td className={cn(
                        "px-4 py-4 text-sm text-right font-medium",
                        definition.threshold.invertComparison
                          ? variance <= 0 ? 'text-emerald-400' : 'text-red-400'
                          : variance >= 0 ? 'text-emerald-400' : 'text-red-400'
                      )}>
                        {variance >= 0 ? '+' : ''}{variance.toFixed(2)}{definition.unit === '%' ? '%' : ''}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className={cn(
                          "inline-flex px-2 py-1 rounded-full text-xs font-medium",
                          meetsTarget 
                            ? 'bg-emerald-500/20 text-emerald-400' 
                            : 'bg-red-500/20 text-red-400'
                        )}>
                          {meetsTarget ? 'Met' : 'Missed'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ChartDownloadWrapper>

        {/* Threshold Reference */}
        <ChartDownloadWrapper filename={`${kpiId}-threshold-reference`} className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <Info className="w-5 h-5 text-teal-400" />
            Threshold Reference
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(['excellent', 'good', 'warning', 'critical'] as const).map(level => (
              <div 
                key={level}
                className={cn(
                  "p-4 rounded-xl border text-center",
                  getStatusBgClass(level)
                )}
              >
                <p className="text-xs text-[var(--color-text-secondary)] mb-1 capitalize">{level}</p>
                <p className="text-xl font-bold">
                  {definition.threshold.invertComparison ? '≤' : '≥'} {definition.threshold[level]}
                  {definition.unit === '%' ? '%' : ''}
                </p>
              </div>
            ))}
          </div>
        </ChartDownloadWrapper>
      </div>
    </>
  );
}

