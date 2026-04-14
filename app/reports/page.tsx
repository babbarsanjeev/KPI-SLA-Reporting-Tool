'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';
import { KPI_DEFINITIONS } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES } from '@/data/sample-data';
import {
  FileText,
  Download,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertTriangle,
  XCircle,
  BarChart3,
  PieChart,
  Activity,
  CreditCard,
  ShoppingCart,
  Server,
  Clock,
  Target,
  Zap,
  ChevronRight,
  Calculator,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  Area,
  ReferenceLine,
  LabelList,
} from 'recharts';

// Custom label renderer for bar charts
const renderBarLabel = (props: any) => {
  const { x, y, width, value } = props;
  if (value === undefined || value === null || value === 0) return null;
  const displayValue = typeof value === 'number' 
    ? (value >= 1000000 ? `${(value/1000000).toFixed(1)}M` : value >= 1000 ? `${(value/1000).toFixed(0)}K` : value.toLocaleString()) 
    : value;
  return (
    <text
      x={x + width / 2}
      y={y - 8}
      fill="#18181b"
      textAnchor="middle"
      fontSize={11}
      fontWeight="600"
    >
      {displayValue}
    </text>
  );
};

// Custom label for percentage values
const renderPercentLabel = (props: any) => {
  const { x, y, value } = props;
  if (value === undefined || value === null) return null;
  return (
    <text
      x={x}
      y={y - 12}
      fill="#18181b"
      textAnchor="middle"
      fontSize={11}
      fontWeight="600"
    >
      {typeof value === 'number' ? `${value.toFixed(1)}%` : value}
    </text>
  );
};

// Custom label for line charts with numbers
const renderLineLabel = (props: any) => {
  const { x, y, value } = props;
  if (value === undefined || value === null) return null;
  const displayValue = typeof value === 'number' 
    ? (value >= 1000000 ? `${(value/1000000).toFixed(1)}M` : value >= 1000 ? `${(value/1000).toFixed(1)}K` : value.toLocaleString()) 
    : value;
  return (
    <text
      x={x}
      y={y - 12}
      fill="#10b981"
      textAnchor="middle"
      fontSize={11}
      fontWeight="600"
    >
      {displayValue}
    </text>
  );
};

// Custom label for area charts
const renderAreaLabel = (props: any) => {
  const { x, y, value, index } = props;
  if (value === undefined || value === null) return null;
  // Only show labels for every other point to avoid clutter
  if (index % 2 !== 0) return null;
  const displayValue = typeof value === 'number' 
    ? (value >= 1000 ? `${(value/1000).toFixed(1)}K` : value.toLocaleString()) 
    : value;
  return (
    <text
      x={x}
      y={y - 10}
      fill="#18181b"
      textAnchor="middle"
      fontSize={10}
      fontWeight="600"
    >
      {displayValue}
    </text>
  );
};

type ReportType = 
  | 'weekly-executive'
  | 'executive-summary-table'
  | 'monthly-performance'
  | 'order-fallout'
  | 'pending-orders'
  | 'order-status-market'
  | 'bill-cycle';

interface ReportOption {
  id: ReportType;
  name: string;
  shortName: string;
  description: string;
  icon: React.ElementType;
  color: string;
}

const reportOptions: ReportOption[] = [
  { id: 'weekly-executive', name: 'Weekly Executive Report', shortName: 'Weekly Exec', description: 'Snapshot of all KPIs with traffic light status', icon: FileText, color: 'violet' },
  { id: 'executive-summary-table', name: 'Executive Summary', shortName: 'Exec Summary', description: 'KPI/SLA table with target, weekly values, trend and editable notes', icon: BarChart3, color: 'orange' },
  { id: 'monthly-performance', name: 'Monthly Performance Report', shortName: 'Monthly Perf', description: 'Month-over-month comparison of all KPIs', icon: TrendingUp, color: 'blue' },
  { id: 'order-fallout', name: 'Order Fallout Report', shortName: 'Order Fallout', description: 'Monthly fallout rate with AMD/LLA breakdown', icon: AlertTriangle, color: 'red' },
  { id: 'pending-orders', name: 'Pending Orders Report', shortName: 'Pending Orders', description: 'Day-over-day pending order trends', icon: Clock, color: 'orange' },
  { id: 'order-status-market', name: 'Order Status by Market', shortName: 'Order by Market', description: 'DC vs ANU order closure rates', icon: BarChart3, color: 'cyan' },
  { id: 'bill-cycle', name: 'Bill Cycle KPI Report', shortName: 'Bill Cycle', description: 'M20-DC and M01-ANU billing metrics', icon: Activity, color: 'teal' },
];

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#6366f1'];

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<ReportType>('weekly-executive');
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);
  const [dateRange, setDateRange] = useState('7d');

  // Fetch report data
  useEffect(() => {
  const fetchReportData = async () => {
    setLoading(true);
    try {
        const data = await fetchJson<{ success: boolean; data?: unknown }>(
          `/api/reports?type=${selectedReport}&range=${dateRange}`
        );
      if (data.success) {
        setReportData(data.data);
      }
      } catch (error) {
        console.error('Failed to fetch report data:', error);
    } finally {
      setLoading(false);
    }
  };

    fetchReportData();
  }, [selectedReport, dateRange]);

  const selectedReportInfo = reportOptions.find(r => r.id === selectedReport);

  const renderReportContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
        </div>
      );
    }

    switch (selectedReport) {
      case 'executive-summary-table':
        return <ExecutiveSummaryTable />;
      default:
        break;
    }

    if (!reportData) {
      return (
        <div className="flex items-center justify-center h-96 text-[var(--color-text-secondary)]">
          <p>No data available for this report</p>
        </div>
      );
    }

    switch (selectedReport) {
      case 'weekly-executive':
        return <WeeklyExecutiveReport data={reportData} />;
      case 'monthly-performance':
        return <MonthlyPerformanceReport data={reportData} />;
      case 'order-fallout':
        return <OrderFalloutReport data={reportData} />;
      case 'pending-orders':
        return <PendingOrdersReport data={reportData} />;
      case 'order-status-market':
        return <OrderStatusMarketReport data={reportData} />;
      case 'bill-cycle':
        return <BillCycleReport data={reportData} />;
      default:
        return null;
    }
  };

    return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
              <FileText className="w-7 h-7 text-violet-400" />
              Reports
            </h1>
            <p className="text-[var(--color-text-secondary)] mt-1">Generate and download KPI/SLA reports</p>
              </div>
          <div className="flex items-center gap-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <optgroup label="Weekly / Monthly">
                <option value="week">This week</option>
                <option value="month">This month</option>
              </optgroup>
              <optgroup label="Rolling">
                <option value="7d">Last 7 Days</option>
                <option value="14d">Last 14 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="60d">Last 60 Days</option>
                <option value="90d">Last 90 Days</option>
              </optgroup>
            </select>
              </div>
              </div>

        {/* Report Navigation */}
        <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 rounded-lg p-3 border border-[var(--color-border)]">
          <span className="text-sm text-[var(--color-text-secondary)] mr-2">View:</span>
          <a
            href="/reports"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-500/20 border border-violet-500/30 text-violet-300 font-medium text-sm transition-all hover:bg-violet-500/30"
          >
            <BarChart3 className="w-4 h-4" />
            Analytics & Charts
          </a>
          <a
            href="/reports/calculations"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-tertiary)] font-medium text-sm transition-all hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)]"
          >
            <Calculator className="w-4 h-4" />
            KPI Calculations
          </a>
        </div>

        {/* Report selector: compact tabs so report content has maximum space */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {reportOptions.map((report) => {
            const Icon = report.icon;
            const isSelected = selectedReport === report.id;
            return (
              <button
                key={report.id}
                onClick={() => setSelectedReport(report.id)}
                title={report.description}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                  isSelected
                    ? `bg-${report.color}-500/20 border-${report.color}-500/50 ring-1 ring-${report.color}-500/40 text-white`
                    : 'bg-[var(--color-control-bg)] border-[var(--color-control-border)] hover:bg-[var(--color-control-hover)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{report.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Report Content */}
        <div className="bg-[var(--color-control-bg)] rounded-2xl border border-[var(--color-control-border)] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">{selectedReportInfo?.name}</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">{selectedReportInfo?.description}</p>
              </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-[var(--color-control-hover)] hover:bg-[var(--color-control-hover)] rounded-lg text-sm text-[var(--color-text-primary)] flex items-center gap-2 transition-all"
              >
                <Download className="w-4 h-4" />
                Print / PDF
              </button>
              </div>
              </div>
          
          {renderReportContent()}
            </div>
      </div>
    </DashboardLayout>
  );
}

// ==================== Report Components ====================

const EXECUTIVE_NOTES_KEY = 'executive-summary-notes';
const EXECUTIVE_COLUMNS_KEY = 'executive-summary-columns';
const EXECUTIVE_TRENDS_KEY = 'executive-summary-trends';
const EXECUTIVE_ROW_EDITS_KEY = 'executive-summary-row-edits';

const DEFAULT_COLUMNS = {
  kpiName: 'KPI/SLA Name',
  target: 'Target',
  week1: 'Week 06',
  week2: 'Week 07',
  week3: 'Week 08',
  trending: 'Overall Trending',
  notes: 'Notes',
};

type TrendOption = 'up' | 'down' | 'stable';

function ExecutiveSummaryTable() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [columns, setColumns] = useState(DEFAULT_COLUMNS);
  const [trendChoices, setTrendChoices] = useState<Record<string, TrendOption>>({});
  const [rowEdits, setRowEdits] = useState<Record<string, { name?: string; target?: string; week1?: string; week2?: string; week3?: string }>>({});
  const [presentationView, setPresentationView] = useState(false);

  useEffect(() => {
    try {
      const n = localStorage.getItem(EXECUTIVE_NOTES_KEY);
      if (n) setNotes(JSON.parse(n));
      const c = localStorage.getItem(EXECUTIVE_COLUMNS_KEY);
      if (c) setColumns((prev) => ({ ...prev, ...JSON.parse(c) }));
      const t = localStorage.getItem(EXECUTIVE_TRENDS_KEY);
      if (t) setTrendChoices(JSON.parse(t));
      const r = localStorage.getItem(EXECUTIVE_ROW_EDITS_KEY);
      if (r) setRowEdits(JSON.parse(r));
    } catch {
      // ignore
    }
  }, []);

  const persist = useCallback((key: string, value: object) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }, []);

  const setNote = useCallback((kpiId: string, value: string) => {
    setNotes((prev) => {
      const next = { ...prev, [kpiId]: value };
      persist(EXECUTIVE_NOTES_KEY, next);
      return next;
    });
  }, [persist]);

  const setColumn = useCallback((field: keyof typeof DEFAULT_COLUMNS, value: string) => {
    setColumns((prev) => {
      const next = { ...prev, [field]: value };
      persist(EXECUTIVE_COLUMNS_KEY, next);
      return next;
    });
  }, [persist]);

  const setTrend = useCallback((kpiId: string, value: TrendOption) => {
    setTrendChoices((prev) => {
      const next = { ...prev, [kpiId]: value };
      persist(EXECUTIVE_TRENDS_KEY, next);
      return next;
    });
  }, [persist]);

  const setRowEdit = useCallback((kpiId: string, field: 'name' | 'target' | 'week1' | 'week2' | 'week3', value: string) => {
    setRowEdits((prev) => {
      const next = { ...prev, [kpiId]: { ...(prev[kpiId] || {}), [field]: value } };
      persist(EXECUTIVE_ROW_EDITS_KEY, next);
      return next;
    });
  }, [persist]);

  const rows = useMemo(() => {
    const valueMap = new Map(SAMPLE_KPI_VALUES.map((v) => [v.kpiId, v]));
    return KPI_DEFINITIONS.map((def) => {
      const sample = valueMap.get(def.id);
      const dp = sample?.dataPoints || [];
      const last3 = dp.slice(-3);
      const weekValues = last3.length >= 3
        ? last3.map((d) => (def.threshold?.invertComparison ? `${d.value}%` : `${typeof d.value === 'number' ? d.value.toFixed(1) : d.value}%`))
        : [
            sample ? (def.threshold?.invertComparison ? `${sample.currentValue}%` : `${sample.currentValue.toFixed(1)}%`) : '—',
            sample ? (def.threshold?.invertComparison ? `${sample.currentValue}%` : `${sample.currentValue.toFixed(1)}%`) : '—',
            sample ? (def.threshold?.invertComparison ? `${sample.currentValue}%` : `${sample.currentValue.toFixed(1)}%`) : '—',
          ];
      const targetStr = def.threshold?.invertComparison
        ? `<=${def.slaTarget}%`
        : def.slaTarget >= 99.9
          ? `${def.slaTarget}%`
          : `${def.slaTarget}%`;
      const baseTrend = sample?.trend ?? 'stable';
      const trend = (trendChoices[def.id] ?? baseTrend) as TrendOption;
      const edits = rowEdits[def.id] || {};
      return {
        kpiId: def.id,
        name: edits.name ?? def.name,
        target: edits.target ?? targetStr,
        week1: edits.week1 ?? weekValues[0] ?? '—',
        week2: edits.week2 ?? weekValues[1] ?? '—',
        week3: edits.week3 ?? weekValues[2] ?? '—',
        trend,
        note: notes[def.id] ?? '',
      };
    });
  }, [notes, trendChoices, rowEdits]);

  const weekLabels = useMemo(() => {
    const getWeekNum = (d: Date) => {
      const oneJan = new Date(d.getFullYear(), 0, 1);
      const dayNum = Math.ceil((d.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
      return Math.ceil(dayNum / 7);
    };
    const now = new Date();
    const d1 = new Date(now);
    d1.setDate(d1.getDate() - 7);
    const d2 = new Date(now);
    d2.setDate(d2.getDate() - 14);
    return [`Week ${String(getWeekNum(d2)).padStart(2, '0')}`, `Week ${String(getWeekNum(d1)).padStart(2, '0')}`, `Week ${String(getWeekNum(now)).padStart(2, '0')}`];
  }, []);

  const exportCSV = useCallback(() => {
    const header = [columns.kpiName, columns.target, columns.week1, columns.week2, columns.week3, columns.trending, columns.notes];
    const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const csvRows = [
      header.map(escape).join(','),
      ...rows.map((r) => [r.name, r.target, r.week1, r.week2, r.week3, r.trend, r.note || ''].map(escape).join(',')),
    ];
    const blob = new Blob([csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `executive-summary-kpi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [columns, rows]);

  const trendLabel = (t: TrendOption) => (t === 'up' ? 'Up' : t === 'down' ? 'Down' : 'Stable');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-orange-400">Executive Summary – Overall KPI trend</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPresentationView((v) => !v)}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-[var(--color-control-hover)] text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)] border border-[var(--color-border-light)]"
          >
            {presentationView ? 'Edit view' : 'Presentation view'}
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      <ChartDownloadWrapper filename="executive-summary-table" className="overflow-x-auto">
        <div className={presentationView ? 'executive-summary-presentation bg-white rounded-xl p-6 print:shadow-none' : ''}>
          <table
            className={`w-full border-collapse ${presentationView ? 'text-base text-gray-900' : 'text-sm'}`}
            style={presentationView ? { minWidth: 720 } : undefined}
          >
            <thead>
              <tr className={presentationView ? 'bg-slate-200' : 'bg-violet-900/50'}>
                <th className={`px-4 py-3 text-left font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.kpiName : <input value={columns.kpiName} onChange={(e) => setColumn('kpiName', e.target.value)} className="w-full min-w-[120px] bg-transparent focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-left font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.target : <input value={columns.target} onChange={(e) => setColumn('target', e.target.value)} className="w-full min-w-[80px] bg-transparent focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-center font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.week1 : <input value={columns.week1} onChange={(e) => setColumn('week1', e.target.value)} className="w-full min-w-[70px] bg-transparent text-center focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-center font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.week2 : <input value={columns.week2} onChange={(e) => setColumn('week2', e.target.value)} className="w-full min-w-[70px] bg-transparent text-center focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-center font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.week3 : <input value={columns.week3} onChange={(e) => setColumn('week3', e.target.value)} className="w-full min-w-[70px] bg-transparent text-center focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-center font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.trending : <input value={columns.trending} onChange={(e) => setColumn('trending', e.target.value)} className="w-full min-w-[90px] bg-transparent text-center focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
                <th className={`px-4 py-3 text-left font-semibold border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                  {presentationView ? columns.notes : <input value={columns.notes} onChange={(e) => setColumn('notes', e.target.value)} className="w-full min-w-[80px] bg-transparent focus:outline-none focus:ring-0 border-b border-transparent hover:border-gray-500 focus:border-violet-400" />}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row.kpiId}
                  className={presentationView ? (idx % 2 === 0 ? 'bg-slate-50' : 'bg-white') : idx % 2 === 0 ? 'bg-violet-500/10' : 'bg-sky-500/10'}
                >
                  <td className={`px-4 py-2.5 border ${presentationView ? 'border-slate-300 text-slate-900' : 'border-[var(--color-border-light)]'}`}>
                    {presentationView ? <span className="font-medium">{row.name}</span> : <input type="text" value={row.name} onChange={(e) => setRowEdit(row.kpiId, 'name', e.target.value)} className="w-full bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-violet-500" />}
                  </td>
                  <td className={`px-4 py-2.5 border ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)]'}`}>
                    {presentationView ? row.target : <input type="text" value={row.target} onChange={(e) => setRowEdit(row.kpiId, 'target', e.target.value)} className="w-full min-w-[72px] bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-500" />}
                  </td>
                  <td className={`px-4 py-2.5 border text-center ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                    {presentationView ? row.week1 : <input type="text" value={row.week1} onChange={(e) => setRowEdit(row.kpiId, 'week1', e.target.value)} className="w-full min-w-[56px] bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-gray-200 text-center focus:outline-none focus:ring-1 focus:ring-violet-500" />}
                  </td>
                  <td className={`px-4 py-2.5 border text-center ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                    {presentationView ? row.week2 : <input type="text" value={row.week2} onChange={(e) => setRowEdit(row.kpiId, 'week2', e.target.value)} className="w-full min-w-[56px] bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-gray-200 text-center focus:outline-none focus:ring-1 focus:ring-violet-500" />}
                  </td>
                  <td className={`px-4 py-2.5 border text-center ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)] text-gray-200'}`}>
                    {presentationView ? row.week3 : <input type="text" value={row.week3} onChange={(e) => setRowEdit(row.kpiId, 'week3', e.target.value)} className="w-full min-w-[56px] bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-gray-200 text-center focus:outline-none focus:ring-1 focus:ring-violet-500" />}
                  </td>
                  <td className={`px-4 py-2.5 border text-center ${presentationView ? 'border-slate-300 text-slate-800' : 'border-[var(--color-border-light)]'}`}>
                    {presentationView ? (
                      <span className="inline-flex items-center justify-center gap-1">
                        {row.trend === 'up' && <TrendingUp className="w-5 h-5 text-emerald-600" />}
                        {row.trend === 'down' && <TrendingDown className="w-5 h-5 text-red-600" />}
                        {row.trend === 'stable' && <ChevronRight className="w-5 h-5 text-slate-600" />}
                        <span className="font-medium">{trendLabel(row.trend)}</span>
                      </span>
                    ) : (
                      <>
                        <select value={row.trend} onChange={(e) => setTrend(row.kpiId, e.target.value as TrendOption)} className="bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer">
                          <option value="up">Up</option>
                          <option value="down">Down</option>
                          <option value="stable">Stable</option>
                        </select>
                        <span className="ml-1.5 inline-flex align-middle">
                          {row.trend === 'up' && <TrendingUp className="w-5 h-5 text-emerald-400" />}
                          {row.trend === 'down' && <TrendingDown className="w-5 h-5 text-red-400" />}
                          {row.trend === 'stable' && <ChevronRight className="w-5 h-5 text-blue-400" />}
                        </span>
                      </>
                    )}
                  </td>
                  <td className={`px-4 py-2.5 border ${presentationView ? 'border-slate-300 text-slate-700' : 'border-[var(--color-border-light)]'}`}>
                    {presentationView ? (row.note || '—') : (
                      <input type="text" value={row.note} onChange={(e) => setNote(row.kpiId, e.target.value)} placeholder="Add note..." className="w-full bg-[var(--color-control-bg)] border border-[var(--color-border-light)] rounded px-2 py-1.5 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-violet-500" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartDownloadWrapper>
      <p className="text-xs text-[var(--color-text-muted)]">
        Use <strong>Presentation view</strong> for a clear, slide-ready layout, then <strong>Download HD</strong> or <strong>Print / PDF</strong> to copy into slides. <strong>Export CSV</strong> to open in Excel or paste into PowerPoint.
      </p>
    </div>
  );
}

function WeeklyExecutiveReport({ data }: { data: any }) {
  const kpis = data?.kpis || [];
  
  const statusCounts = useMemo(() => {
    return kpis.reduce((acc: any, kpi: any) => {
      acc[kpi.status] = (acc[kpi.status] || 0) + 1;
      return acc;
    }, {});
  }, [kpis]);

  const pieData = [
    { name: 'Excellent', value: statusCounts.excellent || 0, color: '#10b981' },
    { name: 'Good', value: statusCounts.good || 0, color: '#22c55e' },
    { name: 'Warning', value: statusCounts.warning || 0, color: '#f59e0b' },
    { name: 'Critical', value: statusCounts.critical || 0, color: '#ef4444' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <ChartDownloadWrapper filename="weekly-executive-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 text-emerald-400 mb-2">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Excellent/Good</span>
              </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(statusCounts.excellent || 0) + (statusCounts.good || 0)}</p>
              </div>
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 text-yellow-400 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm font-medium">Warning</span>
              </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{statusCounts.warning || 0}</p>
            </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 text-red-400 mb-2">
              <XCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Critical</span>
              </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{statusCounts.critical || 0}</p>
              </div>
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 text-violet-400 mb-2">
              <BarChart3 className="w-5 h-5" />
              <span className="text-sm font-medium">Total KPIs</span>
              </div>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{kpis.length}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">All defined KPIs + Pending Orders when available</p>
            </div>
          </div>
        </ChartDownloadWrapper>

      <div className="grid grid-cols-2 gap-6">
        {/* Status Distribution */}
        <ChartDownloadWrapper filename="weekly-kpi-status-distribution">
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">KPI Status Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <RechartsPieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>

        {/* KPI List */}
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4 max-h-[320px] overflow-y-auto">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">All KPIs Status</h3>
          <div className="space-y-2">
            {kpis.map((kpi: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-2 bg-[var(--color-control-bg)] rounded-lg">
                <span className="text-sm text-[var(--color-text-primary)]">{kpi.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-secondary)]">{kpi.value}{kpi.unit}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    kpi.status === 'excellent' || kpi.status === 'good' ? 'bg-emerald-500/20 text-emerald-400' :
                    kpi.status === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {kpi.status}
                  </span>
                </div>
                </div>
            ))}
                </div>
              </div>
            </div>
    </div>
  );
}

function MonthlyPerformanceReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const trends = data?.trends || [];
  const comparison = data?.comparison || {};

  return (
    <div className="space-y-6">
      {/* Month Comparison */}
      <ChartDownloadWrapper filename="monthly-performance-comparison">
              <div className="grid grid-cols-3 gap-4">
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <p className="text-sm text-[var(--color-text-secondary)] mb-1">Current Month</p>
            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{comparison.currentMonth || 'N/A'}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">Overall Performance</p>
                </div>
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <p className="text-sm text-[var(--color-text-secondary)] mb-1">Previous Month</p>
            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{comparison.previousMonth || 'N/A'}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">Overall Performance</p>
                </div>
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <p className="text-sm text-[var(--color-text-secondary)] mb-1">Change</p>
            <p className={`text-2xl font-bold ${comparison.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {comparison.change >= 0 ? '+' : ''}{comparison.change || 0}%
            </p>
            <div className="flex items-center gap-1 mt-1">
              {comparison.change >= 0 ? <TrendingUp className="w-4 h-4 text-emerald-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
              <span className="text-xs text-[var(--color-text-muted)]">vs Last Month</span>
                </div>
              </div>
            </div>
      </ChartDownloadWrapper>

      {/* Trend Chart */}
      <ChartDownloadWrapper filename="monthly-performance-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Order Success Rate Trend (Target: 99%)</h3>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={trends} margin={{ top: 30, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
              <XAxis dataKey="month" stroke={ch.axis} tick={chartTickProps(ch)} />
              <YAxis stroke={ch.axis} tick={chartTickProps(ch)} domain={[95, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, 'Value']}
              />
              <Legend wrapperStyle={chartLegendStyle(ch)} />
              <ReferenceLine y={99} stroke="#10b981" strokeDasharray="5 5" label={{ value: 'SLA Target', fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
              <Area type="monotone" dataKey="target" fill="#8b5cf6" fillOpacity={0.1} stroke="#8b5cf6" strokeDasharray="5 5" name="Target %" />
              <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 6 }} name="Actual %">
                <LabelList dataKey="actual" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v.toFixed(1)}%`} />
              </Line>
            </ComposedChart>
          </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>
      </div>
    );
}

function SLAComplianceReport({ data }: { data: any }) {
  const compliance = data?.compliance || [];
  const overall = data?.overall || { met: 0, breached: 0, total: 0, percentage: 0 };

  const pieData = [
    { name: 'Met', value: overall.met, color: '#10b981' },
    { name: 'Breached', value: overall.breached, color: '#ef4444' },
  ].filter(d => d.value > 0);

    return (
      <div className="space-y-6">
      {/* Overall SLA */}
      <ChartDownloadWrapper filename="sla-compliance-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <p className="text-sm text-emerald-400 mb-1">SLA Met</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{overall.met}</p>
              </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <p className="text-sm text-red-400 mb-1">SLA Breached</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{overall.breached}</p>
            </div>
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <p className="text-sm text-violet-400 mb-1">Total KPIs</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{overall.total}</p>
            </div>
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4">
            <p className="text-sm text-cyan-400 mb-1">Compliance Rate</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{overall.percentage}%</p>
            </div>
          </div>
        </ChartDownloadWrapper>

      <div className="grid grid-cols-2 gap-6">
        {/* Pie Chart */}
        <ChartDownloadWrapper filename="sla-compliance-distribution">
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">SLA Compliance Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
                <RechartsPieChart>
                  <Pie
                  data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                  outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>

        {/* Compliance Table */}
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4 max-h-[320px] overflow-y-auto">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">By KPI</h3>
          <div className="space-y-2">
            {compliance.map((item: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-2 bg-[var(--color-control-bg)] rounded-lg">
                <span className="text-sm text-[var(--color-text-primary)]">{item.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-secondary)]">{item.value}%</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    item.met ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {item.met ? 'Met' : 'Breached'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>
    );
}

function PaymentRechargesReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const payment = data?.payment || {};
  const recharges = data?.recharges || {};
  const trend = data?.trend || [];

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <ChartDownloadWrapper filename="payment-recharges-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <p className="text-sm text-emerald-400 mb-1">Payment Success Rate</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{payment.successRate || 0}%</p>
              </div>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
            <p className="text-sm text-blue-400 mb-1">Total Payments</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(payment.total || 0).toLocaleString()}</p>
            </div>
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <p className="text-sm text-violet-400 mb-1">Total Recharges</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(recharges.total || 0).toLocaleString()}</p>
              </div>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
            <p className="text-sm text-amber-400 mb-1">Avg Daily Recharges</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(recharges.avgDaily || 0).toLocaleString()}</p>
            </div>
          </div>
        </ChartDownloadWrapper>

      {/* Trend Chart - Recharges Only (Payment data is weekly, not daily) */}
      <ChartDownloadWrapper filename="payment-recharges-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Daily Recharges Volume</h3>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={trend} margin={{ top: 30, right: 20, left: 50, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
              <XAxis dataKey="date" stroke={ch.axis} tick={chartTickProps(ch)} />
              <YAxis stroke={ch.axis} tick={chartTickProps(ch)} domain={['auto', 'auto']} tickFormatter={(v) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                formatter={(value: number) => [value.toLocaleString(), 'Recharges']}
              />
              <Legend wrapperStyle={chartLegendStyle(ch)} />
              <Area type="monotone" dataKey="recharges" fill="#10b981" fillOpacity={0.2} stroke="#10b981" strokeWidth={3} name="Daily Recharges" dot={{ fill: '#10b981', r: 4 }}>
                <LabelList dataKey="recharges" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
              </Area>
            </ComposedChart>
              </ResponsiveContainer>
          <p className="text-xs text-[var(--color-text-muted)] mt-2 text-center">* Payment data is weekly and shown in summary cards above</p>
          </div>
        </ChartDownloadWrapper>
      </div>
    );
}

function CBOLAnalysisReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const overall = data?.overall || {};
  const banks = data?.banks || [];
  const failures = data?.failures || [];

    return (
      <div className="space-y-6">
      {/* Summary */}
      <ChartDownloadWrapper filename="cbol-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <p className="text-sm text-emerald-400 mb-1">Success Rate</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{overall.successRate || 0}%</p>
              </div>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
            <p className="text-sm text-blue-400 mb-1">Total Transactions</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(overall.total || 0).toLocaleString()}</p>
            </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <p className="text-sm text-red-400 mb-1">Failed</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(overall.failed || 0).toLocaleString()}</p>
              </div>
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <p className="text-sm text-violet-400 mb-1">Total Amount (ANG)</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(overall.amount || 0).toLocaleString()}</p>
            </div>
          </div>
        </ChartDownloadWrapper>

      <div className="grid grid-cols-2 gap-6">
        {/* Bank Performance */}
        <ChartDownloadWrapper filename="cbol-bank-performance">
          <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
            <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Performance by Bank</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={banks} layout="vertical" margin={{ top: 5, right: 50, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                <XAxis type="number" stroke={ch.axis} tick={chartTickProps(ch)} domain={[0, 100]} />
                <YAxis type="category" dataKey="bank" stroke={ch.axis} tick={chartTickProps(ch)} width={90} />
                <Tooltip
                  contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                  labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                />
                <Bar dataKey="successRate" fill="#10b981" name="Success %" barSize={20}>
                  <LabelList dataKey="successRate" position="right" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v.toFixed(1)}%`} />
                </Bar>
                </BarChart>
              </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>

        {/* Failure Reasons */}
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4 max-h-[320px] overflow-y-auto">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Top Failure Reasons</h3>
          <div className="space-y-2">
            {failures.map((item: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-2 bg-[var(--color-control-bg)] rounded-lg">
                <span className="text-sm text-[var(--color-text-primary)] truncate flex-1 mr-2">{item.reason}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-secondary)]">{item.count}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400">
                    {item.percentage}%
                  </span>
            </div>
              </div>
            ))}
            </div>
          </div>
      </div>
      </div>
    );
}

function OrderFalloutReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const latest = data?.latest || {};
  const trend = data?.trend || [];

    return (
      <div className="space-y-6">
      {/* Summary */}
      <ChartDownloadWrapper filename="order-fallout-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <p className="text-sm text-emerald-400 mb-1">Success Rate</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{latest.successRate || 0}%</p>
              </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <p className="text-sm text-red-400 mb-1">Fallout Rate</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{latest.falloutRate || 0}%</p>
            </div>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
            <p className="text-sm text-blue-400 mb-1">Total Orders</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(latest.totalOrders || 0).toLocaleString()}</p>
              </div>
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <p className="text-sm text-violet-400 mb-1">Pending</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{(latest.pending || 0).toLocaleString()}</p>
            </div>
            </div>
      </ChartDownloadWrapper>

      {/* AMD vs LLA Breakdown */}
      <ChartDownloadWrapper filename="order-fallout-breakdown">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
            <p className="text-sm text-orange-400 mb-1">Amdocs Pending</p>
            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{latest.amdocsPending || 0}</p>
            <p className="text-xs text-[var(--color-text-secondary)]">{latest.amdocsFalloutRate || 0}% fallout rate</p>
              </div>
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4">
            <p className="text-sm text-cyan-400 mb-1">LLA Pending</p>
            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{latest.llaPending || 0}</p>
            <p className="text-xs text-[var(--color-text-secondary)]">{latest.llaFalloutRate || 0}% fallout rate</p>
            </div>
          </div>
        </ChartDownloadWrapper>

      {/* Trend Chart */}
        <ChartDownloadWrapper filename="order-fallout-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Monthly Order Fallout Trend (SLA &lt;1%)</h3>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={trend} margin={{ top: 30, right: 60, left: 50, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
              <XAxis dataKey="month" stroke={ch.axis} tick={chartTickProps(ch)} />
              <YAxis yAxisId="left" stroke={ch.axis} tick={chartTickProps(ch)} domain={['auto', 'auto']} tickFormatter={(v) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
              <YAxis yAxisId="right" orientation="right" stroke="#ef4444" tick={{ fill: '#ef4444', fontSize: ch.tickFontSize, fontWeight: 600 }} domain={[0, 2]} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                formatter={(value: number, name: string) => [name.includes('%') ? `${value}%` : value.toLocaleString(), name]}
              />
                  <Legend wrapperStyle={chartLegendStyle(ch)} />
              <Bar yAxisId="left" dataKey="totalOrders" fill="#8b5cf6" name="Total Orders" barSize={40}>
                <LabelList dataKey="totalOrders" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
              </Bar>
              <Line yAxisId="right" type="monotone" dataKey="falloutRate" stroke="#ef4444" strokeWidth={3} dot={{ fill: '#ef4444', r: 5 }} name="Fallout %">
                <LabelList dataKey="falloutRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v.toFixed(2)}%`} />
              </Line>
              <ReferenceLine yAxisId="right" y={1} stroke="#10b981" strokeDasharray="5 5" label={{ value: 'SLA 1%', fill: ch.axis, fontSize: 12, fontWeight: 600, position: 'right' }} />
                </ComposedChart>
              </ResponsiveContainer>
          </div>
        </ChartDownloadWrapper>
      </div>
    );
}

function PendingOrdersReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const latest = data?.latest || {};
  const trend = data?.trend || [];

    return (
      <div className="space-y-6">
        {/* Summary */}
        <ChartDownloadWrapper filename="pending-orders-summary">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <p className="text-sm text-violet-400 mb-1">Total Pending</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{latest.totalPending || 0}</p>
              </div>
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
            <p className="text-sm text-orange-400 mb-1">Amdocs Total</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{latest.amdocsTotal || 0}</p>
            </div>
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4">
            <p className="text-sm text-cyan-400 mb-1">LLA Total</p>
            <p className="text-3xl font-bold text-[var(--color-text-primary)]">{latest.llaTotal || 0}</p>
              </div>
          <div className={`${latest.change >= 0 ? 'bg-red-500/10 border-red-500/30' : 'bg-emerald-500/10 border-emerald-500/30'} border rounded-xl p-4`}>
            <p className={`text-sm ${latest.change >= 0 ? 'text-red-400' : 'text-emerald-400'} mb-1`}>Daily Change</p>
            <p className={`text-3xl font-bold ${latest.change >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {latest.change >= 0 ? '+' : ''}{latest.change || 0}
            </p>
            </div>
          </div>
        </ChartDownloadWrapper>

      {/* Trend Chart - Stacked Bar shows Amdocs + LLA = Total */}
      <ChartDownloadWrapper filename="pending-orders-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Pending Orders Daily Breakdown (Amdocs + LLA)</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={trend} margin={{ top: 30, right: 20, left: 50, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
              <XAxis dataKey="date" stroke={ch.axis} tick={chartTickProps(ch)} />
              <YAxis stroke={ch.axis} tick={chartTickProps(ch)} domain={['auto', 'auto']} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                formatter={(value: number, name: string) => [value.toLocaleString(), name]}
              />
              <Legend wrapperStyle={chartLegendStyle(ch)} />
              <Bar dataKey="lla" stackId="orders" fill="#06b6d4" name="LLA Pending" barSize={35}>
                <LabelList dataKey="lla" position="center" fill={ch.barInsideLabel} fontSize={11} fontWeight={700} formatter={(v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : v} />
              </Bar>
              <Bar dataKey="amdocs" stackId="orders" fill="#f97316" name="Amdocs Pending" barSize={35}>
                <LabelList dataKey="amdocs" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="text-xs text-[var(--color-text-muted)] mt-2 text-center">Stacked bars: Total = LLA (cyan) + Amdocs (orange)</p>
        </div>
      </ChartDownloadWrapper>
    </div>
  );
}

function OrderStatusMarketReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const latest = data?.latest || {};
  const trend = data?.trend || [];

    return (
      <div className="space-y-6">
        {/* Market Summary */}
        <ChartDownloadWrapper filename="order-status-market-summary">
        <div className="grid grid-cols-2 gap-6">
            {/* DC */}
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <h3 className="text-lg font-bold text-[var(--color-accent-purple)] mb-4">DC Market</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Total</p>
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{latest.dc?.total || 0}</p>
                </div>
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Closed</p>
                <p className="text-xl font-bold text-emerald-400">{latest.dc?.closed || 0}</p>
                </div>
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Closure %</p>
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{latest.dc?.closureRate || 0}%</p>
                </div>
              </div>
            </div>
            {/* ANU */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4">
            <h3 className="text-lg font-bold text-cyan-400 mb-4">ANU Market</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Total</p>
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{latest.anu?.total || 0}</p>
                </div>
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Closed</p>
                <p className="text-xl font-bold text-emerald-400">{latest.anu?.closed || 0}</p>
                </div>
                <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Closure %</p>
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{latest.anu?.closureRate || 0}%</p>
                </div>
              </div>
            </div>
          </div>
        </ChartDownloadWrapper>

      {/* Trend Chart - Last 14 days, clear axes */}
      <ChartDownloadWrapper filename="order-status-market-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Daily Order Closure Rate by Market (Last 14 days)</h3>
          <ResponsiveContainer width="100%" height={380}>
            <LineChart data={trend} margin={{ top: 24, right: 24, left: 52, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: ch.axis, fontSize: 13, fontWeight: 600 }}
                axisLine={{ stroke: ch.axis }}
                tickLine={{ stroke: ch.axis }}
                interval={0}
              />
              <YAxis
                tick={{ fill: ch.axis, fontSize: 13, fontWeight: 600 }}
                axisLine={{ stroke: ch.axis }}
                tickLine={{ stroke: ch.axis }}
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(v) => `${v}%`}
                label={{ value: 'Closure %', angle: -90, position: 'insideLeft', style: { fill: ch.axis, fontSize: 12, fontWeight: 600 } }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px', fontSize: 13 }}
                formatter={(value: number) => [`${value}%`, 'Rate']}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
              />
              <Legend wrapperStyle={chartLegendStyle(ch)} formatter={(value) => <span style={{ color: ch.axis }}>{value}</span>} />
              <Line type="monotone" dataKey="dcClosureRate" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: '#8b5cf6', r: 5 }} name="DC %">
                <LabelList dataKey="dcClosureRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v}%`} />
              </Line>
              <Line type="monotone" dataKey="anuClosureRate" stroke="#06b6d4" strokeWidth={2.5} dot={{ fill: '#06b6d4', r: 5 }} name="ANU %">
                <LabelList dataKey="anuClosureRate" position="bottom" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v}%`} />
              </Line>
              <Line type="monotone" dataKey="overallClosureRate" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: '#10b981', r: 4 }} name="Overall %">
                <LabelList dataKey="overallClosureRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v}%`} />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </div>
        </ChartDownloadWrapper>
      </div>
    );
}

function BillCycleReport({ data }: { data: any }) {
  const ch = useChartPalette();
  const dc = data?.dc || {};
  const anu = data?.anu || {};
  const trend = data?.trend || [];

    return (
      <div className="space-y-6">
      {/* Bill Cycle Summary */}
      <ChartDownloadWrapper filename="bill-cycle-summary">
        <div className="grid grid-cols-2 gap-6">
          {/* M20-DC */}
          <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
            <h3 className="text-lg font-bold text-[var(--color-accent-purple)] mb-4">M20-DC Bill Cycle</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Pre Bill AMD</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{dc.preBillAmd || 0}</span>
                  </div>
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Pre Bill LLA</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{dc.preBillLla || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">AMD Billing Execution</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{dc.amdBillingExecution || 0}</span>
            </div>
              <div className="flex justify-between pt-2 border-t border-[var(--color-control-border)]">
                <span className="text-sm text-[var(--color-text-secondary)]">Latest Run</span>
                <span className="text-xs text-[var(--color-text-muted)]">{dc.latestRun || 'N/A'}</span>
                  </div>
              </div>
            </div>
          {/* M01-ANU */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4">
            <h3 className="text-lg font-bold text-cyan-400 mb-4">M01-ANU Bill Cycle</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Pre Bill AMD</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{anu.preBillAmd || 0}</span>
          </div>
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Pre Bill LLA</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{anu.preBillLla || 0}</span>
                    </div>
              <div className="flex justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">AMD Billing Execution</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{anu.amdBillingExecution || 0}</span>
                </div>
              <div className="flex justify-between pt-2 border-t border-[var(--color-control-border)]">
                <span className="text-sm text-[var(--color-text-secondary)]">Latest Run</span>
                <span className="text-xs text-[var(--color-text-muted)]">{anu.latestRun || 'N/A'}</span>
                    </div>
                </div>
              </div>
            </div>
          </ChartDownloadWrapper>

      {/* Historical Trend - clear axis labels and readable scale */}
      <ChartDownloadWrapper filename="bill-cycle-trend">
        <div className="bg-[var(--color-control-bg)] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">Bill Cycle KPI History (Total Values)</h3>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={trend} margin={{ top: 24, right: 24, left: 56, bottom: 36 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} vertical={false} />
              <XAxis
                dataKey="period"
                tick={{ fill: ch.axis, fontSize: 13, fontWeight: 600 }}
                axisLine={{ stroke: ch.axis }}
                tickLine={{ stroke: ch.axis }}
                label={{ value: 'Period', position: 'insideBottom', offset: -8, style: { fill: ch.axis, fontSize: 12, fontWeight: 600 } }}
              />
              <YAxis
                tick={{ fill: ch.axis, fontSize: 13, fontWeight: 600 }}
                axisLine={{ stroke: ch.axis }}
                tickLine={{ stroke: ch.axis }}
                domain={[0, 'auto']}
                tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v))}
                label={{ value: 'Total', angle: -90, position: 'insideLeft', style: { fill: ch.axis, fontSize: 12, fontWeight: 600 } }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px', fontSize: 13 }}
                formatter={(value: number) => [value.toLocaleString(), 'Value']}
                labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
              />
              <Legend wrapperStyle={chartLegendStyle(ch)} formatter={(value) => <span style={{ color: ch.axis }}>{value}</span>} />
              <Bar dataKey="dcTotal" fill="#8b5cf6" name="M20-DC" barSize={32} radius={[4, 4, 0, 0]}>
                <LabelList dataKey="dcTotal" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v)} />
              </Bar>
              <Bar dataKey="anuTotal" fill="#06b6d4" name="M01-ANU" barSize={32} radius={[4, 4, 0, 0]}>
                <LabelList dataKey="anuTotal" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        </ChartDownloadWrapper>
        </div>
      );
    }
