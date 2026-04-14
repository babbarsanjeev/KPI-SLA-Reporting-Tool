'use client';

// App Config KPI Page
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

import { useState, useEffect, useMemo } from 'react';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';
import {
  Settings, TrendingUp, FileText, RefreshCw, Download, Search, Filter,
  CheckCircle, Clock, AlertTriangle, XCircle, ArrowUpRight, ArrowDownRight,
  Calendar, BarChart3, PieChart as PieChartIcon, List, Layers
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LabelList, AreaChart, Area,
  ComposedChart, ReferenceLine
} from 'recharts';

// ============== INTERFACES ==============

interface AppConfigRecord {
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

interface AppConfigSummary {
  totalRequests: number;
  closedRequests: number;
  completedRequests: number;
  inProgressRequests: number;
  uatTestingRequests: number;
  otherStatusRequests: number;
  avgSlaPercent: number;
  slaCompliance: number;
  byPriority: { priority: string; count: number }[];
  byCategory: { category: string; count: number }[];
  byStatus: { status: string; count: number }[];
}

interface AppConfigTrendData {
  date: string;
  received: number;
  delivered: number;
  avgSla: number;
}

interface AppConfigWeeklyData {
  weekLabel: string;
  weekStart: string;
  received: number;
  delivered: number;
  completed: number;
  avgSla: number;
}

interface AppConfigAnalytics {
  summary: AppConfigSummary;
  records: AppConfigRecord[];
  trendDaily: AppConfigTrendData[];
  trendWeekly: AppConfigWeeklyData[];
  latestRecords: AppConfigRecord[];
}

// ============== CONSTANTS ==============

type ViewMode = 'summary' | 'trend' | 'details';

const STATUS_COLORS: Record<string, string> = {
  'Closed': '#10b981',
  'Completed': '#22c55e',
  'UAT Testing': '#f59e0b',
  'In Progress': '#3b82f6',
  'WIP': '#6366f1',
  'Other': '#6b7280',
};

const PRIORITY_COLORS: Record<string, string> = {
  'Emergency': '#ef4444',
  'Urgent': '#f97316',
  'High': '#f59e0b',
  'Medium': '#3b82f6',
  'Low': '#10b981',
};

const CATEGORY_COLORS = ['#8b5cf6', '#06b6d4', '#ec4899', '#f59e0b', '#10b981'];

const PERIOD_OPTIONS = [
  { value: '30d', label: '30 Days' },
  { value: '60d', label: '60 Days' },
  { value: '90d', label: '90 Days' },
  { value: '6m', label: '6 Months' },
  { value: '1y', label: '1 Year' },
];

// ============== COMPONENT ==============

export default function AppConfigKPIPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<AppConfigAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [period, setPeriod] = useState('90d');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson(`/api/kpi/appconfig?period=${period}`);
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
  }, [period]);

  // Filter records
  const filteredRecords = useMemo(() => {
    if (!data?.records) return [];
    return data.records.filter(r => {
      const matchesSearch = searchTerm === '' || 
        r.jiraAmRequest.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.summary.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || r.priority === priorityFilter;
      const matchesCategory = categoryFilter === 'all' || r.requestType === categoryFilter;
      return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
    });
  }, [data?.records, searchTerm, statusFilter, priorityFilter, categoryFilter]);

  // Unique values for filters
  const uniqueStatuses = useMemo(() => {
    if (!data?.records) return [];
    return Array.from(new Set(data.records.map(r => r.status).filter(Boolean))) as string[];
  }, [data?.records]);

  const uniquePriorities = useMemo(() => {
    if (!data?.records) return [];
    return Array.from(new Set(data.records.map(r => r.priority).filter(Boolean))) as string[];
  }, [data?.records]);

  const uniqueCategories = useMemo(() => {
    if (!data?.records) return [];
    return Array.from(new Set(data.records.map(r => r.requestType).filter(Boolean))) as string[];
  }, [data?.records]);

  // Chart data for status distribution
  const statusChartData = useMemo(() => {
    if (!data?.summary.byStatus) return [];
    return data.summary.byStatus.map(s => ({
      name: s.status,
      value: s.count,
      color: STATUS_COLORS[s.status] || STATUS_COLORS['Other'],
    }));
  }, [data?.summary]);

  // Chart data for priority distribution
  const priorityChartData = useMemo(() => {
    if (!data?.summary.byPriority) return [];
    return data.summary.byPriority.map(p => ({
      name: p.priority,
      value: p.count,
      color: PRIORITY_COLORS[p.priority] || '#6b7280',
    }));
  }, [data?.summary]);

  // Chart data for category distribution
  const categoryChartData = useMemo(() => {
    if (!data?.summary.byCategory) return [];
    return data.summary.byCategory.map((c, i) => ({
      name: c.category,
      value: c.count,
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
    }));
  }, [data?.summary]);

  // Export to CSV
  const exportToCSV = () => {
    if (!filteredRecords.length) return;
    
    const headers = ['JIRA AM', 'Summary', 'Received Date', 'Category', 'Priority', 'Start Date', 'Delivery Date', 'Status', 'SLA %', 'Remarks'];
    const rows = filteredRecords.map(r => [
      r.jiraAmRequest,
      `"${(r.summary || '').replace(/"/g, '""')}"`,
      r.receivedDate ? new Date(r.receivedDate).toLocaleDateString() : '',
      r.requestType || '',
      r.priority || '',
      r.startDate ? new Date(r.startDate).toLocaleDateString() : '',
      r.deliveryDate ? new Date(r.deliveryDate).toLocaleDateString() : '',
      r.status || '',
      r.slaPercent !== null ? r.slaPercent : '',
      r.pcatRemark ? `"${r.pcatRemark.replace(/"/g, '""')}"` : '',
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `app-config-kpi-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Format date
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });
  };

  // Get status icon
  const getStatusIcon = (status: string | null) => {
    if (!status) return <Clock className="h-4 w-4 text-[var(--color-text-secondary)]" />;
    const upper = status.toUpperCase();
    if (upper === 'CLOSED' || upper === 'COMPLETED') return <CheckCircle className="h-4 w-4 text-green-400" />;
    if (upper.includes('UAT') || upper.includes('TEST')) return <AlertTriangle className="h-4 w-4 text-amber-400" />;
    if (upper.includes('PROGRESS') || upper.includes('WIP')) return <Clock className="h-4 w-4 text-blue-400" />;
    return <Clock className="h-4 w-4 text-[var(--color-text-secondary)]" />;
  };

  // Get priority badge color
  const getPriorityColor = (priority: string | null) => {
    if (!priority) return 'bg-gray-600';
    if (priority === 'Emergency') return 'bg-red-600';
    if (priority === 'Urgent') return 'bg-orange-600';
    if (priority === 'High') return 'bg-amber-600';
    if (priority === 'Medium') return 'bg-blue-600';
    return 'bg-green-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-primary)] p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-[var(--color-text-secondary)]">Loading App Config KPI data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-primary)] p-6 flex items-center justify-center">
        <div className="text-center bg-red-900/30 border border-red-700 rounded-lg p-6">
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-400">{error}</p>
          <button 
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-500"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="h-8 w-8 text-purple-400" />
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">App Config Management KPI</h1>
            <p className="text-[var(--color-text-secondary)]">PCAT Configuration Requests - JIRA AM Tracker</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-[var(--color-text-primary)] rounded-lg hover:bg-purple-500"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {(['summary', 'trend', 'details'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === mode
                  ? 'bg-purple-600 text-white'
                  : 'bg-[var(--color-bg-hover)] text-[var(--color-text-tertiary)] hover:bg-gray-700'
              }`}
            >
              {mode === 'summary' && <PieChartIcon className="h-4 w-4" />}
              {mode === 'trend' && <TrendingUp className="h-4 w-4" />}
              {mode === 'details' && <List className="h-4 w-4" />}
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-bg-hover)] text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-700"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        <div className="flex items-center gap-2">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPeriod(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                period === opt.value
                  ? 'bg-purple-600 text-white'
                  : 'bg-[var(--color-bg-hover)] text-[var(--color-text-secondary)] hover:bg-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary View */}
      {viewMode === 'summary' && data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">Total Requests</span>
                <Layers className="h-5 w-5 text-purple-400" />
              </div>
              <div className="text-3xl font-bold text-[var(--color-text-primary)]">{data.summary.totalRequests}</div>
            </div>
            
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">Closed</span>
                <CheckCircle className="h-5 w-5 text-green-400" />
              </div>
              <div className="text-3xl font-bold text-green-400">{data.summary.closedRequests}</div>
            </div>
            
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">Completed</span>
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="text-3xl font-bold text-emerald-400">{data.summary.completedRequests}</div>
            </div>
            
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">In Progress</span>
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
              <div className="text-3xl font-bold text-blue-400">{data.summary.inProgressRequests}</div>
            </div>
            
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">UAT Testing</span>
                <AlertTriangle className="h-5 w-5 text-amber-400" />
              </div>
              <div className="text-3xl font-bold text-amber-400">{data.summary.uatTestingRequests}</div>
            </div>
            
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--color-text-secondary)] text-sm">SLA Compliance</span>
                <BarChart3 className="h-5 w-5 text-purple-400" />
              </div>
              <div className="text-3xl font-bold text-purple-400">{data.summary.slaCompliance}%</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Status Distribution */}
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Status Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                    <LabelList dataKey="value" position="outside" fill={ch.barTopLabel} fontSize={12} />
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    itemStyle={{ color: '#e5e7eb' }}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: '12px' }}
                    formatter={(value) => <span style={{ color: '#e5e7eb' }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Priority Distribution */}
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Priority Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={priorityChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis type="number" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                  <YAxis dataKey="name" type="category" stroke={ch.axis} width={80} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    itemStyle={{ color: '#e5e7eb' }}
                  />
                  <Bar dataKey="value" name="Requests">
                    {priorityChartData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                    <LabelList dataKey="value" position="right" fill={ch.barTopLabel} fontSize={12} fontWeight="bold" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Category Distribution */}
            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Category Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                  <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    itemStyle={{ color: '#e5e7eb' }}
                  />
                  <Bar dataKey="value" name="Requests">
                    {categoryChartData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                    <LabelList dataKey="value" position="top" fill={ch.barTopLabel} fontSize={12} fontWeight="bold" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Latest Requests Table */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Latest Requests</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">JIRA AM</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Category</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Priority</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA %</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latestRecords.slice(0, 10).map((record, idx) => (
                    <tr key={idx} className="border-b border-[var(--color-border)]/50 hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-sm text-purple-400 font-mono">{record.jiraAmRequest}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] max-w-md truncate" title={record.summary}>
                        {record.summary}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-1 bg-gray-700 text-[var(--color-text-tertiary)] rounded text-xs">
                          {record.requestType || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 ${getPriorityColor(record.priority)} text-[var(--color-text-primary)] rounded text-xs`}>
                          {record.priority || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {getStatusIcon(record.status)}
                          <span className="text-sm text-[var(--color-text-tertiary)]">{record.status || '-'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold ${record.slaPercent && record.slaPercent >= 100 ? 'text-green-400' : 'text-amber-400'}`}>
                          {record.slaPercent !== null ? `${record.slaPercent}%` : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">{formatDate(record.receivedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Trend View */}
      {viewMode === 'trend' && data && (
        <>
          {/* Weekly Trend */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Weekly Request Trend</h3>
            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={[...data.trendWeekly].reverse()} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="weekLabel" stroke={ch.axis} fontSize={11} angle={-30} textAnchor="end" height={60} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <YAxis yAxisId="left" stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <YAxis yAxisId="right" orientation="right" stroke={ch.axis} domain={[0, 100]} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="received" name="Received" fill="#8b5cf6" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="received" position="top" fill={ch.barTopLabel} fontSize={10} fontWeight="bold" />
                </Bar>
                <Bar yAxisId="left" dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="completed" position="top" fill={ch.barTopLabel} fontSize={10} fontWeight="bold" />
                </Bar>
                <Line yAxisId="right" type="monotone" dataKey="avgSla" name="Avg SLA %" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Daily Trend */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Daily Activity (Last 30 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={[...data.trendDaily].reverse()} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" stroke={ch.axis} fontSize={10} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Legend />
                <Area type="monotone" dataKey="received" name="Received" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* SLA Trend */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">SLA Performance Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={[...data.trendWeekly].reverse()} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="weekLabel" stroke={ch.axis} fontSize={10} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <YAxis stroke={ch.axis} domain={[0, 100]} tick={{ fill: ch.axis, fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Legend />
                <ReferenceLine y={98} stroke="#ef4444" strokeDasharray="5 5" label={{ value: 'Target 98%', fill: '#ef4444', fontSize: 10 }} />
                <Line type="monotone" dataKey="avgSla" name="Avg SLA %" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 5 }}>
                  <LabelList dataKey="avgSla" position="top" fill={ch.barTopLabel} fontSize={10} formatter={(v: number) => `${v}%`} />
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Details View */}
      {viewMode === 'details' && data && (
        <>
          {/* Filters */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[var(--color-text-secondary)]" />
                  <input
                    type="text"
                    placeholder="Search by JIRA ID or summary..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-[var(--color-text-secondary)]" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] text-sm"
                >
                  <option value="all">All Status</option>
                  {uniqueStatuses.map(s => (
                    <option key={s} value={s!}>{s}</option>
                  ))}
                </select>
                
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] text-sm"
                >
                  <option value="all">All Priority</option>
                  {uniquePriorities.map(p => (
                    <option key={p} value={p!}>{p}</option>
                  ))}
                </select>
                
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] text-sm"
                >
                  <option value="all">All Category</option>
                  {uniqueCategories.map(c => (
                    <option key={c} value={c!}>{c}</option>
                  ))}
                </select>
              </div>
              
              <div className="text-sm text-[var(--color-text-secondary)]">
                Showing {filteredRecords.length} of {data.records.length} records
              </div>
            </div>
          </div>

          {/* Records Table */}
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface-strong">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">JIRA AM</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Category</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Priority</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Received</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Start</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Delivered</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA %</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record, idx) => (
                    <tr key={idx} className="border-b border-[var(--color-border)]/50 hover:bg-gray-700/30">
                      <td className="px-4 py-3">
                        <a 
                          href={`https://jira.amdocs.com/browse/${record.jiraAmRequest}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-400 hover:text-purple-300 font-mono text-sm flex items-center gap-1"
                        >
                          {record.jiraAmRequest}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] max-w-xs truncate" title={record.summary}>
                        {record.summary}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-1 bg-gray-700 text-[var(--color-text-tertiary)] rounded text-xs">
                          {record.requestType || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 ${getPriorityColor(record.priority)} text-[var(--color-text-primary)] rounded text-xs`}>
                          {record.priority || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">{formatDate(record.receivedDate)}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">{formatDate(record.startDate)}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">{formatDate(record.deliveryDate)}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {getStatusIcon(record.status)}
                          <span className="text-sm text-[var(--color-text-tertiary)]">{record.status || '-'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold ${record.slaPercent && record.slaPercent >= 100 ? 'text-green-400' : 'text-amber-400'}`}>
                          {record.slaPercent !== null ? `${record.slaPercent}%` : '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {filteredRecords.length === 0 && (
              <div className="text-center py-12 text-[var(--color-text-secondary)]">
                No records found matching your filters
              </div>
            )}
          </div>
        </>
      )}

      {/* Info Box */}
      <div className="bg-purple-900/20 border border-purple-700/50 rounded-lg p-4">
        <h4 className="text-purple-300 font-medium mb-2 flex items-center gap-2">
          <Settings className="h-5 w-5" />
          App Config KPI Guidelines
        </h4>
        <ul className="text-purple-200/80 text-sm space-y-1">
          <li>• <strong>Data Source:</strong> PCAT_KPI_DATA table (CUST DB) - JIRA AM Request tracking</li>
          <li>• <strong>Request Types:</strong> Category 1 (Simple), Category 2 (Medium), Category 3 (Complex)</li>
          <li>• <strong>Priorities:</strong> Emergency, Urgent, High, Medium, Low</li>
          <li>• <strong>SLA Target:</strong> 98% of requests completed within defined timeframes</li>
          <li>• <strong>Status Flow:</strong> Received → In Progress → UAT Testing → Completed/Closed</li>
        </ul>
      </div>
    </div>
  );
}

