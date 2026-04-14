'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Settings, CheckCircle, Clock, XCircle, TrendingUp, RefreshCw,
  Download, FileText, AlertTriangle, Layers, Calendar, BarChart3, List
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, LabelList, ComposedChart, Area
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';

// Type definitions
interface PCATRequest {
  jiraAmRequest: string;
  summary: string;
  receivedDate: string | null;
  requestType: string | null;
  priority: string | null;
  startDate: string | null;
  deliveryDate: string | null;
  status: string | null;
  pcatRemark: string | null;
  slaPercent: number | null;
  createdDate: string | null;
  lastUpdated: string | null;
}

interface PCATSummary {
  totalRequests: number;
  completedRequests: number;
  pendingRequests: number;
  closedRequests: number;
  avgSlaPercent: number;
  byRequestType: { type: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  byStatus: { status: string; count: number }[];
}

interface PCATTrendData {
  month: string;
  totalRequests: number;
  completed: number;
  avgSla: number;
}

interface PCATOverallStats {
  summary: PCATSummary;
  trends: PCATTrendData[];
  recentRequests: PCATRequest[];
  deliveredThisMonth: number;
  deliveredLastMonth: number;
  currentMonthSLA: number;
}

type ViewMode = 'summary' | 'trends' | 'requests';
type PeriodPreset = 'this-week' | 'this-month' | 'last-month' | 'this-quarter' | 'last-quarter' | 'last-6-months' | 'ytd' | 'all' | 'custom';

const PERIOD_OPTIONS: { value: PeriodPreset; label: string }[] = [
  { value: 'this-week', label: 'This Week' },
  { value: 'this-month', label: 'This Month' },
  { value: 'last-month', label: 'Last Month' },
  { value: 'this-quarter', label: 'This Quarter' },
  { value: 'last-quarter', label: 'Last Quarter' },
  { value: 'last-6-months', label: 'Last 6 Months' },
  { value: 'ytd', label: 'Year to Date' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
];

function resolvePeriodDates(preset: PeriodPreset, customFrom?: string, customTo?: string): { fromDate?: string; toDate?: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = now.getMonth();
  const dd = now.getDate();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  switch (preset) {
    case 'this-week': {
      const day = now.getDay();
      return { fromDate: fmt(new Date(yyyy, mm, dd - day)), toDate: fmt(now) };
    }
    case 'this-month':
      return { fromDate: fmt(new Date(yyyy, mm, 1)), toDate: fmt(now) };
    case 'last-month':
      return { fromDate: fmt(new Date(yyyy, mm - 1, 1)), toDate: fmt(new Date(yyyy, mm, 0)) };
    case 'this-quarter': {
      const qStart = Math.floor(mm / 3) * 3;
      return { fromDate: fmt(new Date(yyyy, qStart, 1)), toDate: fmt(now) };
    }
    case 'last-quarter': {
      const cqStart = Math.floor(mm / 3) * 3;
      return { fromDate: fmt(new Date(yyyy, cqStart - 3, 1)), toDate: fmt(new Date(yyyy, cqStart, 0)) };
    }
    case 'last-6-months':
      return { fromDate: fmt(new Date(yyyy, mm - 6, 1)), toDate: fmt(now) };
    case 'ytd':
      return { fromDate: fmt(new Date(yyyy, 0, 1)), toDate: fmt(now) };
    case 'custom':
      return { fromDate: customFrom, toDate: customTo };
    case 'all':
    default:
      return {};
  }
}

// Color schemes
const REQUEST_TYPE_COLORS: Record<string, string> = {
  'Category 1': '#3B82F6',
  'Category 2': '#10B981',
  'Category 3': '#F59E0B',
  'Category 4': '#EF4444',
};

const PRIORITY_COLORS: Record<string, string> = {
  'Emergency': '#EF4444',
  'Urgent': '#F59E0B',
  'High': '#F97316',
  'Medium': '#3B82F6',
  'Low': '#10B981',
};

const STATUS_COLORS: Record<string, string> = {
  'Completed': '#10B981',
  'Closed': '#6B7280',
  'UAT Testing': '#F59E0B',
  'In Progress': '#3B82F6',
  'Pending': '#EF4444',
};

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function AppConfigKPIPage() {
  const [data, setData] = useState<PCATOverallStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState<string>('all');
  const [requestsPage, setRequestsPage] = useState(1);
  const [period, setPeriod] = useState<PeriodPreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const REQUESTS_PAGE_SIZE = 20;
  const ch = useChartPalette();

  const fetchData = async (periodOverride?: PeriodPreset) => {
    setLoading(true);
    setError(null);
    try {
      const activePeriod = periodOverride ?? period;
      const { fromDate, toDate } = resolvePeriodDates(activePeriod, customFrom, customTo);
      const params = new URLSearchParams({ view: 'all' });
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate)   params.set('toDate', toDate);

      const result = await fetchJson(`/api/kpi/app-config?${params.toString()}`);
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch App Config KPI data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePeriodChange = (newPeriod: PeriodPreset) => {
    setPeriod(newPeriod);
    if (newPeriod !== 'custom') {
      fetchData(newPeriod);
    }
  };

  const applyCustomRange = () => {
    if (customFrom && customTo) {
      fetchData('custom');
    }
  };

  // Filter requests based on selected filters
  const filteredRequests = useMemo(() => {
    if (!data) return [];
    return data.recentRequests.filter(req => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (requestTypeFilter !== 'all' && req.requestType !== requestTypeFilter) return false;
      return true;
    });
  }, [data, statusFilter, requestTypeFilter]);

  // Filter options from summary so they match dashboard (complete information)
  const uniqueStatuses = useMemo(() => {
    if (!data) return [];
    return data.summary.byStatus.map(s => s.status);
  }, [data]);

  const uniqueRequestTypes = useMemo(() => {
    if (!data) return [];
    return data.summary.byRequestType.map(r => r.type);
  }, [data]);

  // Pagination for Requests tab
  const paginatedRequests = useMemo(() => {
    const start = (requestsPage - 1) * REQUESTS_PAGE_SIZE;
    return filteredRequests.slice(start, start + REQUESTS_PAGE_SIZE);
  }, [filteredRequests, requestsPage]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / REQUESTS_PAGE_SIZE));

  // Reset to page 1 when filters change
  useEffect(() => {
    setRequestsPage(1);
  }, [statusFilter, requestTypeFilter]);

  // Export to CSV
  const exportToCSV = () => {
    if (!data) return;
    const headers = ['JIRA Request', 'Summary', 'Request Type', 'Priority', 'Status', 'Received Date', 'Delivery Date', 'SLA %', 'Remarks'];
    const rows = filteredRequests.map(r => [
      r.jiraAmRequest,
      `"${(r.summary || '').replace(/"/g, '""')}"`,
      r.requestType || '',
      r.priority || '',
      r.status || '',
      r.receivedDate ? new Date(r.receivedDate).toLocaleDateString() : '',
      r.deliveryDate ? new Date(r.deliveryDate).toLocaleDateString() : '',
      r.slaPercent ?? '',
      r.pcatRemark ? `"${r.pcatRemark.replace(/"/g, '""')}"` : '',
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `app-config-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-cyan-400">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span>Loading App Config KPI data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-red-300">
          <AlertTriangle className="h-5 w-5 inline mr-2" />
          {error}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, trends, deliveredThisMonth, deliveredLastMonth, currentMonthSLA } = data;

  // Prepare chart data
  const trendChartData = [...trends].reverse().map(t => ({
    ...t,
    monthLabel: formatMonth(t.month),
  }));

  const statusChartData = summary.byStatus.map((s, i) => ({
    name: s.status,
    value: s.count,
    color: STATUS_COLORS[s.status] || PIE_COLORS[i % PIE_COLORS.length],
  }));

  const requestTypeChartData = summary.byRequestType.map((r, i) => ({
    name: r.type,
    value: r.count,
    color: REQUEST_TYPE_COLORS[r.type] || PIE_COLORS[i % PIE_COLORS.length],
  }));

  const priorityChartData = summary.byPriority.map((p, i) => ({
    name: p.priority,
    value: p.count,
    color: PRIORITY_COLORS[p.priority] || PIE_COLORS[i % PIE_COLORS.length],
  }));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
            <Settings className="h-8 w-8 text-cyan-400" />
            App Config Management KPI
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1">
            Product Catalog (PCAT) Configuration Request Tracking - JIRA AM Requests
          </p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-500"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Period Filter */}
      <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Calendar className="h-5 w-5 text-cyan-400 flex-shrink-0" />
          <span className="text-sm font-medium text-[var(--color-text-secondary)] flex-shrink-0">Period:</span>
          <div className="flex flex-wrap gap-2">
            {PERIOD_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handlePeriodChange(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  period === opt.value
                    ? 'bg-cyan-600 text-white'
                    : 'bg-gray-700/50 text-[var(--color-text-tertiary)] hover:bg-gray-600 hover:text-[var(--color-text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {period === 'custom' && (
          <div className="flex items-center gap-3 mt-3 ml-8">
            <div>
              <label className="block text-xs text-[var(--color-text-muted)] mb-1">From</label>
              <input
                type="date"
                value={customFrom}
                onChange={e => setCustomFrom(e.target.value)}
                className="px-3 py-1.5 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] text-sm focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--color-text-muted)] mb-1">To</label>
              <input
                type="date"
                value={customTo}
                onChange={e => setCustomTo(e.target.value)}
                className="px-3 py-1.5 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] text-sm focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <button
              type="button"
              onClick={applyCustomRange}
              disabled={!customFrom || !customTo}
              className="px-4 py-1.5 mt-4 bg-cyan-600 text-white text-sm rounded-lg hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {/* View Mode Tabs */}
      <div className="flex items-center gap-4">
        <div className="flex bg-[var(--color-bg-hover)] rounded-lg p-1">
          <button
            onClick={() => setViewMode('summary')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              viewMode === 'summary' ? 'bg-cyan-600 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Summary
          </button>
          <button
            onClick={() => setViewMode('trends')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              viewMode === 'trends' ? 'bg-cyan-600 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            Trends
          </button>
          <button
            onClick={() => setViewMode('requests')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              viewMode === 'requests' ? 'bg-cyan-600 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <List className="h-4 w-4" />
            Requests
          </button>
        </div>
        <button
          onClick={() => fetchData()}
          className="flex items-center gap-2 px-3 py-2 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Summary View */}
      {viewMode === 'summary' && (
        <>
          {/* Summary Cards */}
          <ChartDownloadWrapper filename="app-config-summary-cards" className="rounded-xl">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">Total Requests</span>
                  <FileText className="h-5 w-5 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-primary)]">{summary.totalRequests}</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">Completed</span>
                  <CheckCircle className="h-5 w-5 text-green-400" />
                </div>
                <div className="text-3xl font-bold text-green-400">{summary.completedRequests}</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">Closed</span>
                  <XCircle className="h-5 w-5 text-[var(--color-text-secondary)]" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-tertiary)]">{summary.closedRequests}</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">Pending</span>
                  <Clock className="h-5 w-5 text-amber-400" />
                </div>
                <div className="text-3xl font-bold text-amber-400">{summary.pendingRequests}</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">Avg SLA</span>
                  <TrendingUp className="h-5 w-5 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold text-cyan-400">{summary.avgSlaPercent}%</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[var(--color-text-secondary)] text-sm">This Month</span>
                  <Calendar className="h-5 w-5 text-pink-400" />
                </div>
                <div className="text-3xl font-bold text-pink-400">{deliveredThisMonth}</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-1">
                  vs {deliveredLastMonth} last month
                </div>
              </div>
            </div>
          </ChartDownloadWrapper>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Status Distribution */}
            <ChartDownloadWrapper filename="app-config-status-distribution" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Status Distribution</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}
                      labelLine={true}
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* Request Type Distribution */}
            <ChartDownloadWrapper filename="app-config-request-type" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Request Type</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={requestTypeChartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                    <XAxis type="number" stroke={ch.axis} tick={chartTickProps(ch)} />
                    <YAxis dataKey="name" type="category" width={80} stroke={ch.axis} tick={chartTickProps(ch)} />
                    <Tooltip
                      contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}` }}
                      labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                    />
                    <Bar dataKey="value" name="Count" radius={[0, 4, 4, 0]}>
                      {requestTypeChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                      <LabelList dataKey="value" position="right" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* Priority Distribution */}
            <ChartDownloadWrapper filename="app-config-priority-distribution" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Priority</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}
                      labelLine={true}
                    >
                      {priorityChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>
          </div>

          {/* Recent Requests Table */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" />
              Recent JIRA AM Requests
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">JIRA ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Type</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Priority</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentRequests.slice(0, 10).map((req, index) => (
                    <tr key={req.jiraAmRequest} className={index % 2 === 0 ? 'bg-surface-muted' : ''}>
                      <td className="px-4 py-3 text-sm font-medium text-cyan-400">{req.jiraAmRequest}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] max-w-xs truncate" title={req.summary || ''}>
                        {req.summary || '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${REQUEST_TYPE_COLORS[req.requestType || ''] || '#6B7280'}30`, color: REQUEST_TYPE_COLORS[req.requestType || ''] || '#9CA3AF' }}
                        >
                          {req.requestType || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${PRIORITY_COLORS[req.priority || ''] || '#6B7280'}30`, color: PRIORITY_COLORS[req.priority || ''] || '#9CA3AF' }}
                        >
                          {req.priority || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${STATUS_COLORS[req.status || ''] || '#6B7280'}30`, color: STATUS_COLORS[req.status || ''] || '#9CA3AF' }}
                        >
                          {req.status || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-medium ${(req.slaPercent || 0) >= 90 ? 'text-green-400' : 'text-amber-400'}`}>
                          {req.slaPercent ?? '-'}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Trends View */}
      {viewMode === 'trends' && (
        <>
          {/* Monthly Trend Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Requests Over Time */}
            <ChartDownloadWrapper filename="app-config-monthly-volume" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Monthly Request Volume</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trendChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                    <XAxis dataKey="monthLabel" stroke={ch.axis} tick={chartTickProps(ch)} />
                    <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                    <Tooltip
                      contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}` }}
                      labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                    />
                    <Legend wrapperStyle={chartLegendStyle(ch)} />
                    <Area 
                      type="monotone" 
                      dataKey="totalRequests" 
                      name="Total Requests" 
                      fill="#3B82F6" 
                      fillOpacity={0.3}
                      stroke="#3B82F6"
                    />
                    <Bar 
                      dataKey="completed" 
                      name="Completed/Closed" 
                      fill="#10B981" 
                      radius={[4, 4, 0, 0]}
                    >
                      <LabelList dataKey="completed" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* SLA Trend */}
            <ChartDownloadWrapper filename="app-config-sla-trend" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Average SLA % Trend</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                    <XAxis dataKey="monthLabel" stroke={ch.axis} tick={chartTickProps(ch)} />
                    <YAxis domain={[90, 100]} stroke={ch.axis} tick={chartTickProps(ch)} />
                    <Tooltip
                      contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}` }}
                      labelStyle={{ color: ch.tooltipLabel, fontWeight: 600 }}
                      formatter={(value) => [`${value}%`, 'Avg SLA']}
                    />
                    <Legend wrapperStyle={chartLegendStyle(ch)} />
                    <Line 
                      type="monotone" 
                      dataKey="avgSla" 
                      name="Avg SLA %" 
                      stroke="#06B6D4" 
                      strokeWidth={3}
                      dot={{ fill: '#06B6D4', r: 6 }}
                      activeDot={{ r: 8 }}
                    >
                      <LabelList 
                        dataKey="avgSla" 
                        position="top" 
                        fill={ch.barTopLabel} 
                        fontSize={13} 
                        fontWeight={700} 
                        offset={10}
                        formatter={(value: number) => `${value}%`}
                      />
                    </Line>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>
          </div>

          {/* Key Observations */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Key Observations</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface-strong rounded-lg p-4">
                <div className="text-[var(--color-text-secondary)] text-sm mb-1">This Month Deliveries</div>
                <div className="text-2xl font-bold text-[var(--color-text-primary)]">{deliveredThisMonth}</div>
                <div className={`text-sm ${deliveredThisMonth >= deliveredLastMonth ? 'text-green-400' : 'text-red-400'}`}>
                  {deliveredThisMonth >= deliveredLastMonth ? '↑' : '↓'} vs {deliveredLastMonth} last month
                </div>
              </div>
              <div className="bg-surface-strong rounded-lg p-4">
                <div className="text-[var(--color-text-secondary)] text-sm mb-1">Current Month SLA</div>
                <div className="text-2xl font-bold text-cyan-400">{currentMonthSLA}%</div>
                <div className={`text-sm ${currentMonthSLA >= 90 ? 'text-green-400' : 'text-amber-400'}`}>
                  {currentMonthSLA >= 90 ? '✓ On Target' : '⚠ Below Target'}
                </div>
              </div>
              <div className="bg-surface-strong rounded-lg p-4">
                <div className="text-[var(--color-text-secondary)] text-sm mb-1">Completion Rate</div>
                <div className="text-2xl font-bold text-green-400">
                  {summary.totalRequests > 0 
                    ? Math.round(((summary.completedRequests + summary.closedRequests) / summary.totalRequests) * 100) 
                    : 0}%
                </div>
                <div className="text-sm text-[var(--color-text-muted)]">
                  {summary.completedRequests + summary.closedRequests} of {summary.totalRequests} requests
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Requests View */}
      {viewMode === 'requests' && (
        <>
          {/* Filters */}
          <div className="flex items-center gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-cyan-500"
              >
                <option value="all">All Statuses</option>
                {uniqueStatuses.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Request Type</label>
              <select
                value={requestTypeFilter}
                onChange={(e) => setRequestTypeFilter(e.target.value)}
                className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-cyan-500"
              >
                <option value="all">All Types</option>
                {uniqueRequestTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="ml-auto text-[var(--color-text-secondary)] text-sm">
              Showing {filteredRequests.length === 0 ? 0 : (requestsPage - 1) * REQUESTS_PAGE_SIZE + 1}–
              {Math.min(requestsPage * REQUESTS_PAGE_SIZE, filteredRequests.length)} of {filteredRequests.length} requests
              {data.summary.totalRequests !== data.recentRequests.length && (
                <span className="text-cyan-400 ml-1"> (of {data.summary.totalRequests} total)</span>
              )}
            </div>
          </div>

          {/* Full Requests Table */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              All JIRA AM Requests
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">JIRA ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Type</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Priority</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Received</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Delivered</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA %</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRequests.map((req, index) => (
                    <tr key={req.jiraAmRequest} className={index % 2 === 0 ? 'bg-surface-muted' : ''}>
                      <td className="px-4 py-3 text-sm font-medium text-cyan-400">{req.jiraAmRequest}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] max-w-xs truncate" title={req.summary || ''}>
                        {req.summary || '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${REQUEST_TYPE_COLORS[req.requestType || ''] || '#6B7280'}30`, color: REQUEST_TYPE_COLORS[req.requestType || ''] || '#9CA3AF' }}
                        >
                          {req.requestType || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${PRIORITY_COLORS[req.priority || ''] || '#6B7280'}30`, color: PRIORITY_COLORS[req.priority || ''] || '#9CA3AF' }}
                        >
                          {req.priority || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: `${STATUS_COLORS[req.status || ''] || '#6B7280'}30`, color: STATUS_COLORS[req.status || ''] || '#9CA3AF' }}
                        >
                          {req.status || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDate(req.receivedDate)}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDate(req.deliveryDate)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-medium ${(req.slaPercent || 0) >= 90 ? 'text-green-400' : 'text-amber-400'}`}>
                          {req.slaPercent ?? '-'}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)] max-w-[150px] truncate" title={req.pcatRemark || ''}>
                        {req.pcatRemark || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredRequests.length === 0 && (
                <div className="text-center py-8 text-[var(--color-text-muted)]">
                  No requests match the selected filters
                </div>
              )}
            </div>
            {/* Pagination */}
            {filteredRequests.length > REQUESTS_PAGE_SIZE && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--color-border)]">
                <div className="text-sm text-[var(--color-text-secondary)]">
                  Page {requestsPage} of {totalPages}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestsPage(p => Math.max(1, p - 1))}
                    disabled={requestsPage <= 1}
                    className="px-3 py-1.5 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestsPage(p => Math.min(totalPages, p + 1))}
                    disabled={requestsPage >= totalPages}
                    className="px-3 py-1.5 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Info Box */}
      <div className="bg-cyan-900/20 border border-cyan-700/50 rounded-lg p-4">
        <h4 className="text-cyan-300 font-medium mb-2 flex items-center gap-2">
          <Settings className="h-5 w-5" />
          App Config KPI Guidelines
        </h4>
        <ul className="text-cyan-200/80 text-sm space-y-1">
          <li>• <strong>Source:</strong> PCAT_KPI_DATA table - Product Catalog Configuration Requests</li>
          <li>• <strong>Request Types:</strong> Category 1 (highest), Category 2, Category 3, Category 4</li>
          <li>• <strong>Priority Levels:</strong> Emergency, Urgent, High, Medium, Low</li>
          <li>• <strong>SLA Target:</strong> ≥ 90% delivery within committed timeframes</li>
          <li>• <strong>JIRA Prefix:</strong> AM (Amdocs JIRA AM requests for configuration changes)</li>
        </ul>
      </div>
    </div>
  );
}


