'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { downloadElementAsImage } from '@/lib/chart-download';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { fetchJson } from '@/lib/utils';
import {
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Download,
  BarChart3,
  List,
  FileText,
  TrendingUp,
  Layers,
  User,
  ImageIcon,
  Loader2,
  Check,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from 'recharts';

const SLA_TARGETS = [
  { sev: 1, label: 'Sev1', target: '1.5 HR' },
  { sev: 2, label: 'Sev2', target: '2 Business Days' },
  { sev: 3, label: 'Sev3', target: '4 Business Days' },
  { sev: 4, label: 'Sev4', target: '6 Business Days' },
  { sev: 5, label: 'Sev5', target: '6 Business Days' },
];

interface IncidentRecord {
  record: string;
  class: string;
  description: string;
  owner: string;
  ownerGroup: string;
  priority: string;
  reportedDate: string | null;
  targetStart: string | null;
  targetFinish: string | null;
  actualFinish: string | null;
  assignedDate: string | null;
  targetDeliveryDate: string | null;
  createdBy: string;
  reportedBy: string;
  status: string;
  severity: number;
  severityLabel: string;
  slaTarget: string;
  withinSla: boolean | null;
  resolutionHours: number | null;
  resolutionBusinessDays: number | null;
  resolutionDisplay: string;
  hoursUntilTarget: number | null;
  /** Business hours until target (9h per business day). Use for display. */
  businessHoursUntilTarget: number | null;
  reportedDateIsFallback?: boolean;
}

interface ByOwner {
  owner: string;
  total: number;
  breach: number;
  withinSla: number;
  open: number;
}

interface Summary {
  totalIncidents: number;
  withinSla: number;
  breach: number;
  openOrNa: number;
  slaPercent: number | null;
  resolvedCount: number;
}

interface BySeverity {
  severity: number;
  label: string;
  slaTarget: string;
  total: number;
  withinSla: number;
  breach: number;
  open: number;
}

interface ByStatus {
  status: string;
  count: number;
}

type ViewMode = 'summary' | 'incidents';

const SEV_COLORS: Record<number, string> = {
  1: '#EF4444',
  2: '#F59E0B',
  3: '#3B82F6',
  4: '#10B981',
  5: '#8B5CF6',
};

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function IncidentManagementPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<{
    incidents: IncidentRecord[];
    summary: Summary;
    bySeverity: BySeverity[];
    byStatus: ByStatus[];
    byOwner: ByOwner[];
    atRiskIncidents: IncidentRecord[];
    dueTodayIncidents: IncidentRecord[];
    dueTomorrowIncidents: IncidentRecord[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [slaFilter, setSlaFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;
  const incidentReportRef = useRef<HTMLDivElement>(null);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [reportDownloadSuccess, setReportDownloadSuccess] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson<{
        success: boolean;
        data?: {
          incidents: IncidentRecord[];
          summary: Summary;
          bySeverity: BySeverity[];
          byStatus: ByStatus[];
          byOwner: ByOwner[];
          atRiskIncidents: IncidentRecord[];
          dueTodayIncidents: IncidentRecord[];
          dueTomorrowIncidents: IncidentRecord[];
        };
        error?: string;
      }>('/api/kpi/incident-management');
      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to load data');
      }
    } catch {
      setError('Failed to fetch Incident Management data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredIncidents = useMemo(() => {
    if (!data) return [];
    return data.incidents.filter((i) => {
      if (severityFilter !== 'all' && i.severityLabel !== severityFilter) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (ownerFilter !== 'all' && (i.owner || 'Unassigned') !== ownerFilter) return false;
      if (slaFilter === 'within') return i.withinSla === true;
      if (slaFilter === 'breach') return i.withinSla === false;
      if (slaFilter === 'open') return i.withinSla === null;
      return true;
    });
  }, [data, severityFilter, statusFilter, ownerFilter, slaFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredIncidents.slice(start, start + PAGE_SIZE);
  }, [filteredIncidents, page]);

  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [severityFilter, statusFilter, ownerFilter, slaFilter]);

  const uniqueStatuses = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.incidents.map((i) => i.status).filter(Boolean))).sort();
  }, [data]);

  const uniqueOwners = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.incidents.map((i) => i.owner || 'Unassigned').filter(Boolean))).sort();
  }, [data]);

  const exportCSV = () => {
    if (!data) return;
    const headers = [
      'Record',
      'Class',
      'Description',
      'Owner',
      'Priority',
      'Severity',
      'SLA Target',
      'Assigned date',
      'SLA target date',
      'Actual Finish',
      'Resolution',
      'SLA Status',
      'Status',
    ];
    const rows = filteredIncidents.map((i) => [
      i.record,
      i.class,
      `"${(i.description || '').replace(/"/g, '""')}"`,
      i.owner || 'Unassigned',
      i.priority,
      i.severityLabel,
      i.slaTarget,
      i.assignedDate ? new Date(i.assignedDate).toISOString() : (i.reportedDate || ''),
      i.targetDeliveryDate ? new Date(i.targetDeliveryDate).toISOString() : '',
      i.actualFinish || '',
      i.resolutionDisplay,
      i.withinSla === true ? 'Within' : i.withinSla === false ? 'Breach' : 'Open',
      i.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `incident-management-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReportHD = async () => {
    if (downloadingReport || !incidentReportRef.current) return;
    setDownloadingReport(true);
    setReportDownloadSuccess(false);
    try {
      const ok = await downloadElementAsImage(incidentReportRef.current, {
        filename: 'incident-management-report',
        scale: 3,
        backgroundColor: '#1f2937',
      });
      if (ok) {
        setReportDownloadSuccess(true);
        setTimeout(() => setReportDownloadSuccess(false), 2000);
      }
    } catch (e) {
      console.error('Report download failed:', e);
    } finally {
      setDownloadingReport(false);
    }
  };

  const formatDate = (s: string | null) => {
    if (!s) return '-';
    const d = new Date(s);
    return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateTime = (s: string | null) => {
    if (!s) return '-';
    const d = new Date(s);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const slaStatusLabel = (withinSla: boolean | null) => {
    if (withinSla === true) return 'Within';
    if (withinSla === false) return 'Breach';
    return 'Open';
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-6 flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-3 text-cyan-400">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span>Loading Incident Management KPI...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-red-300 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            {error}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) return null;

  const { summary, bySeverity, byStatus, byOwner = [], atRiskIncidents = [], dueTodayIncidents = [], dueTomorrowIncidents = [] } = data;

  const severityChartData = bySeverity.map((s) => ({
    name: s.label,
    total: s.total,
    withinSla: s.withinSla,
    breach: s.breach,
    open: s.open,
    slaTarget: s.slaTarget,
  }));

  const statusPieData = byStatus.map((s, i) => ({
    name: s.status,
    value: s.count,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));

  // SLA health donut: Within / Breach / Open
  const slaHealthDonut = [
    { name: 'Within SLA', value: summary.withinSla, color: '#10B981' },
    { name: 'Breach', value: summary.breach, color: '#EF4444' },
    { name: 'Awaiting', value: summary.openOrNa, color: '#6B7280' },
  ].filter((d) => d.value > 0);

  // Open incidents: business hours to target (buckets)
  const openWithTarget = (data.incidents || []).filter(
    (i) => i.withinSla === null && (i.businessHoursUntilTarget ?? i.hoursUntilTarget) !== null
  );
  const bucketLabels = ['Overdue', '0–9 biz hrs', '9–18 biz hrs', '18–36 biz hrs', '36+ biz hrs'];
  const bucketRanges: [number, number][] = [[-Infinity, 0], [0, 9], [9, 18], [18, 36], [36, Infinity]];
  const timeToTargetBuckets = bucketRanges.map(([lo, hi], idx) => {
    const count = openWithTarget.filter((i) => {
      const h = i.businessHoursUntilTarget ?? i.hoursUntilTarget ?? 0;
      return h >= lo && h < hi;
    }).length;
    return { name: bucketLabels[idx], count, fill: ['#EF4444', '#F59E0B', '#FBBF24', '#84CC16', '#10B981'][idx] };
  }).filter((b) => b.count > 0);

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
              <Shield className="h-8 w-8 text-violet-400" />
              Incident Management KPI
            </h1>
            <p className="text-[var(--color-text-secondary)] mt-1">
              SCCD incident tracking – SLA: Sev1 1.5 HR | Sev2 2 Biz Days | Sev3 4 Biz Days | Sev4 6 Biz Days
            </p>
          </div>
          <div className="flex items-center gap-2">
            {viewMode === 'incidents' && (
              <button
                type="button"
                onClick={handleDownloadReportHD}
                disabled={downloadingReport}
                className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-[var(--color-text-primary)] rounded-lg hover:bg-gray-600 disabled:opacity-70 disabled:cursor-wait"
                title="Download current report view as HD image"
              >
                {downloadingReport ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Exporting...</span>
                  </>
                ) : reportDownloadSuccess ? (
                  <>
                    <Check className="h-4 w-4 text-green-400" />
                    <span>Downloaded!</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-4 w-4" />
                    <span>Download report (HD)</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-500"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-[var(--color-bg-hover)] rounded-lg p-1">
            <button
              type="button"
              onClick={() => setViewMode('summary')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'summary' ? 'bg-violet-600 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Summary
            </button>
            <button
              type="button"
              onClick={() => setViewMode('incidents')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'incidents' ? 'bg-violet-600 text-white' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <List className="h-4 w-4" />
              Incidents
            </button>
          </div>
          <button
            type="button"
            onClick={fetchData}
            className="flex items-center gap-2 px-3 py-2 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {viewMode === 'summary' && (
          <>
            <ChartDownloadWrapper filename="incident-management-summary" className="rounded-xl">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">Total Incidents</span>
                    <FileText className="h-5 w-5 text-violet-400" />
                  </div>
                  <div className="text-3xl font-bold text-[var(--color-text-primary)]">{summary.totalIncidents}</div>
                </div>
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">Within SLA</span>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                  </div>
                  <div className="text-3xl font-bold text-green-400">{summary.withinSla}</div>
                </div>
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">SLA Breaches</span>
                    <XCircle className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="text-3xl font-bold text-red-400">{summary.breach}</div>
                </div>
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">Awaiting (Pending/SLA Hold)</span>
                    <Clock className="h-5 w-5 text-amber-400" />
                  </div>
                  <div className="text-3xl font-bold text-amber-400">{summary.openOrNa}</div>
                </div>
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">SLA %</span>
                    <TrendingUp className="h-5 w-5 text-violet-400" />
                  </div>
                  <div className="text-3xl font-bold text-[var(--color-accent-purple)]">{summary.slaPercent != null ? `${summary.slaPercent}%` : 'N/A'}</div>
                </div>
                <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[var(--color-text-secondary)] text-sm">Resolved (with date)</span>
                    <Layers className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div className="text-3xl font-bold text-cyan-400">{summary.resolvedCount}</div>
                </div>
              </div>
            </ChartDownloadWrapper>

            {/* SLA Health donut + Open incidents time-to-target */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartDownloadWrapper filename="sla-health-donut" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">SLA health</h3>
                <div className="h-[240px] flex items-center justify-center">
                  {slaHealthDonut.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={slaHealthDonut}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={2}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {slaHealthDonut.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => [v, '']} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-[var(--color-text-muted)]">No data</span>
                  )}
                </div>
              </ChartDownloadWrapper>
              <ChartDownloadWrapper filename="open-time-to-target" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Open incidents – time to target (business hrs)</h3>
                <p className="text-[var(--color-text-muted)] text-xs mb-2">9 hours per business day (Mon–Fri 09:00–18:00)</p>
                <div className="h-[240px]">
                  {timeToTargetBuckets.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={timeToTargetBuckets} layout="vertical" margin={{ left: 20, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis type="number" stroke={ch.axis} tick={chartTickProps(ch)} />
                        <YAxis type="category" dataKey="name" width={100} stroke={ch.axis} tick={chartTickProps(ch)} />
                        <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} />
                        <Bar dataKey="count" name="Incidents" radius={[0, 4, 4, 0]} fill="#8B5CF6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-[var(--color-text-muted)]">No open incidents with target date</div>
                  )}
                </div>
              </ChartDownloadWrapper>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartDownloadWrapper filename="incident-by-severity" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">By Severity (SLA targets)</h3>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityChartData} margin={{ top: 10, right: 20, left: 10, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="name"
                        stroke={ch.axis}
                        tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }}
                        label={{ value: 'Severity', position: 'insideBottom', offset: -5, fill: '#9CA3AF' }}
                      />
                      <YAxis stroke={ch.axis} tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }}
                        labelStyle={{ color: '#F3F4F6' }}
                        formatter={(value: number, name: string) => [value, name]}
                        labelFormatter={(_, payload) =>
                          payload[0]?.payload ? `SLA: ${payload[0].payload.slaTarget}` : ''
                        }
                      />
                      <Legend />
                      <Bar dataKey="withinSla" name="Within SLA" fill="#10B981" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="withinSla" position="top" fill={ch.barTopLabel} fontSize={11} />
                      </Bar>
                      <Bar dataKey="breach" name="Breach" fill="#EF4444" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="breach" position="top" fill={ch.barTopLabel} fontSize={11} />
                      </Bar>
                      <Bar dataKey="open" name="Open/N/A" fill="#6B7280" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="open" position="top" fill={ch.barTopLabel} fontSize={11} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 text-xs text-[var(--color-text-muted)] space-y-1">
                  {SLA_TARGETS.filter((t) => bySeverity.some((s) => s.severity === t.sev)).map((t) => (
                    <div key={t.sev}>
                      {t.label}: {t.target} (business days = 9h/day)
                    </div>
                  ))}
                </div>
              </ChartDownloadWrapper>

              <ChartDownloadWrapper filename="incident-status-distribution" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Status distribution</h3>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        innerRadius={40}
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine
                      >
                        {statusPieData.map((entry, index) => (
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

            {/* Top 3 people with highest number of tickets */}
            {byOwner.length > 0 && (
              <ChartDownloadWrapper filename="top3-owners-tickets" className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                  <User className="h-5 w-5 text-violet-400" />
                  Top 3 people with highest number of tickets
                </h3>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byOwner.slice(0, 3)} layout="vertical" margin={{ left: 120, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis type="number" stroke={ch.axis} tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                      <YAxis type="category" dataKey="owner" width={115} stroke={ch.axis} tick={{ fill: ch.axis, fontSize: 12, fontWeight: 600 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} />
                      <Bar dataKey="total" name="Tickets" fill="#8B5CF6" radius={[0, 4, 4, 0]}>
                        <LabelList dataKey="total" position="right" fill={ch.barTopLabel} fontSize={12} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            )}

            {atRiskIncidents.length > 0 && (
              <div className="bg-amber-900/20 border border-amber-600/50 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-amber-200 mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Need immediate attention (at risk of breach or overdue)
                </h3>
                <p className="text-amber-200/80 text-sm mb-3">
                  Top {atRiskIncidents.length} open incidents with target in the past or within 2 business days (18 business hours). Excludes PENDING and SLAHOLD (awaiting status). &quot;Biz hrs to target&quot;: positive = hours left; negative = overdue (hours past target). 9h/day.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-amber-700/50">
                        <th className="px-3 py-2 text-left text-xs font-medium text-amber-300 uppercase">Record</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-amber-300 uppercase">Description</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-amber-300 uppercase">Owner</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-amber-300 uppercase">Severity</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-amber-300 uppercase">Target delivery</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-amber-300 uppercase">Biz hrs to target</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-amber-300 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {atRiskIncidents.map((i) => (
                        <tr key={i.record} className="border-b border-amber-800/30">
                          <td className="px-3 py-2 font-medium text-[var(--color-text-secondary)]">{i.record}</td>
                          <td className="px-3 py-2 text-amber-100/90 max-w-[200px] truncate" title={i.description}>{i.description || '-'}</td>
                          <td className="px-3 py-2 text-amber-100/90">{i.owner || 'Unassigned'}</td>
                          <td className="px-3 py-2 text-center">
                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-700/50 text-amber-200">{i.severityLabel}</span>
                          </td>
                          <td className="px-3 py-2 text-amber-100/90" title={i.reportedDateIsFallback ? 'Target based on assumed reported date (none in source)' : undefined}>
                              {i.targetDeliveryDate ? formatDateTime(i.targetDeliveryDate) : 'No reported date'}
                              {i.reportedDateIsFallback && i.targetDeliveryDate && (
                                <span className="ml-1 text-xs text-amber-400/80" title="Assumed reported date used">*</span>
                              )}
                            </td>
                          <td className="px-3 py-2 text-center">
                            {(i.businessHoursUntilTarget ?? i.hoursUntilTarget) !== null ? (
                              <span className={
                                (i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? (i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'text-amber-400 font-medium' : 'text-red-400 font-medium')
                                  : 'text-amber-300'
                              }>
                                {(i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? `${Math.abs((i.businessHoursUntilTarget ?? i.hoursUntilTarget)!).toFixed(1)} biz hrs ${i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'awaiting' : 'overdue'}`
                                  : `${(i.businessHoursUntilTarget ?? i.hoursUntilTarget)!.toFixed(1)} biz hrs`}
                              </span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center text-amber-100/90">{i.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pending delivery today */}
            {dueTodayIncidents.length > 0 && (
              <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-emerald-200 mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-emerald-400" />
                  Pending delivery today
                </h3>
                <p className="text-emerald-200/80 text-sm mb-3">
                  Open incidents with SLA target delivery date today ({dueTodayIncidents.length}).
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-emerald-700/50">
                        <th className="px-3 py-2 text-left text-xs font-semibold text-[var(--color-text-primary)] uppercase">Record</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-[var(--color-text-primary)] uppercase">Description</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-[var(--color-text-primary)] uppercase">Owner</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Severity</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-[var(--color-text-primary)] uppercase">Target delivery</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Biz hrs to target</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dueTodayIncidents.map((i) => (
                        <tr key={i.record} className="border-b border-emerald-800/30">
                          <td className="px-3 py-2 font-medium text-[var(--color-text-secondary)]">{i.record}</td>
                          <td className="px-3 py-2 text-emerald-100/90 max-w-[200px] truncate" title={i.description}>{i.description || '-'}</td>
                          <td className="px-3 py-2 text-emerald-100/90">{i.owner || 'Unassigned'}</td>
                          <td className="px-3 py-2 text-center">
                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-emerald-700/50 text-emerald-200">{i.severityLabel}</span>
                          </td>
                          <td className="px-3 py-2 text-emerald-100/90" title={i.reportedDateIsFallback ? 'Target based on assumed reported date (none in source)' : undefined}>
                            {i.targetDeliveryDate ? formatDateTime(i.targetDeliveryDate) : '-'}
                            {i.reportedDateIsFallback && i.targetDeliveryDate && (
                              <span className="ml-1 text-xs text-emerald-400/80" title="Assumed reported date used">*</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {(i.businessHoursUntilTarget ?? i.hoursUntilTarget) !== null ? (
                              <span className={
                                (i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? (i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'text-amber-400 font-medium' : 'text-red-400 font-medium')
                                  : 'text-emerald-300'
                              }>
                                {(i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? `${Math.abs((i.businessHoursUntilTarget ?? i.hoursUntilTarget)!).toFixed(1)} biz hrs ${i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'awaiting' : 'overdue'}`
                                  : `${(i.businessHoursUntilTarget ?? i.hoursUntilTarget)!.toFixed(1)} biz hrs`}
                              </span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center text-emerald-100/90">{i.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pending delivery tomorrow */}
            {dueTomorrowIncidents.length > 0 && (
              <div className="bg-violet-900/20 border border-violet-600/50 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-violet-400" />
                  Pending delivery tomorrow
                </h3>
                <p className="text-[var(--color-text-primary)]/80 text-sm mb-3">
                  Open incidents with SLA target delivery date tomorrow ({dueTomorrowIncidents.length}).
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-violet-700/50">
                        <th className="px-3 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">Record</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">Description</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">Owner</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-[var(--color-text-secondary)] uppercase">Severity</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">Target delivery</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-[var(--color-text-secondary)] uppercase">Biz hrs to target</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-[var(--color-text-secondary)] uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dueTomorrowIncidents.map((i) => (
                        <tr key={i.record} className="border-b border-violet-800/30">
                          <td className="px-3 py-2 font-medium text-[var(--color-text-secondary)]">{i.record}</td>
                          <td className="px-3 py-2 text-[var(--color-text-primary)] max-w-[200px] truncate" title={i.description}>{i.description || '-'}</td>
                          <td className="px-3 py-2 text-[var(--color-text-primary)]">{i.owner || 'Unassigned'}</td>
                          <td className="px-3 py-2 text-center">
                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-violet-700/50 text-[var(--color-text-primary)]">{i.severityLabel}</span>
                          </td>
                          <td className="px-3 py-2 text-[var(--color-text-primary)]" title={i.reportedDateIsFallback ? 'Target based on assumed reported date (none in source)' : undefined}>
                            {i.targetDeliveryDate ? formatDateTime(i.targetDeliveryDate) : '-'}
                            {i.reportedDateIsFallback && i.targetDeliveryDate && (
                              <span className="ml-1 text-xs text-violet-400/80" title="Assumed reported date used">*</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {(i.businessHoursUntilTarget ?? i.hoursUntilTarget) !== null ? (
                              <span className={
                                (i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? (i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'text-amber-400 font-medium' : 'text-red-400 font-medium')
                                  : 'text-[var(--color-text-secondary)]'
                              }>
                                {(i.businessHoursUntilTarget ?? i.hoursUntilTarget)! < 0
                                  ? `${Math.abs((i.businessHoursUntilTarget ?? i.hoursUntilTarget)!).toFixed(1)} biz hrs ${i.status === 'PENDING' || i.status === 'SLAHOLD' ? 'awaiting' : 'overdue'}`
                                  : `${(i.businessHoursUntilTarget ?? i.hoursUntilTarget)!.toFixed(1)} biz hrs`}
                              </span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center text-[var(--color-text-primary)]">{i.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {viewMode === 'incidents' && (
            <div ref={incidentReportRef} className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Severity</label>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All</option>
                  {bySeverity.map((s) => (
                    <option key={s.severity} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All</option>
                  {uniqueStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Owner</label>
                <select
                  value={ownerFilter}
                  onChange={(e) => setOwnerFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All</option>
                  {uniqueOwners.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">SLA</label>
                <select
                  value={slaFilter}
                  onChange={(e) => setSlaFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All</option>
                  <option value="within">Within SLA</option>
                  <option value="breach">Breach</option>
                  <option value="open">Open/N/A</option>
                </select>
              </div>
              <div className="ml-auto text-[var(--color-text-secondary)] text-sm">
                Showing {filteredIncidents.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filteredIncidents.length)} of {filteredIncidents.length} incidents
              </div>
            </div>

            <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-4 overflow-x-auto">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-violet-400" />
                All Incidents
              </h3>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Record</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Description</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Owner</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Severity</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA Target</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Assigned date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA target date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Actual Finish</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Resolution</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((i, idx) => (
                    <tr key={i.record} className={idx % 2 === 0 ? 'bg-surface-muted' : ''}>
                      <td className="px-4 py-3 text-sm font-medium text-[var(--color-text-primary)]">{i.record}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] max-w-xs truncate" title={i.description}>
                        {i.description || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{i.owner || 'Unassigned'}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{
                            backgroundColor: `${SEV_COLORS[i.severity] || '#6B7280'}30`,
                            color: SEV_COLORS[i.severity] || '#9CA3AF',
                          }}
                        >
                          {i.severityLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-[var(--color-text-secondary)] text-xs">{i.slaTarget}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{i.assignedDate ? formatDateTime(i.assignedDate) : formatDate(i.reportedDate || i.targetStart) || '-'}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)] font-medium">{i.targetDeliveryDate ? formatDateTime(i.targetDeliveryDate) : '-'}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDate(i.actualFinish)}</td>
                      <td className="px-4 py-3 text-center text-sm text-[var(--color-text-tertiary)]">{i.resolutionDisplay}</td>
                      <td className="px-4 py-3 text-center">
                        {i.withinSla === true && (
                          <span className="text-green-400 font-medium">{slaStatusLabel(i.withinSla)}</span>
                        )}
                        {i.withinSla === false && (
                          <span className="text-red-400 font-medium">{slaStatusLabel(i.withinSla)}</span>
                        )}
                        {i.withinSla === null && (
                          <span className="text-amber-400/90 font-medium">{slaStatusLabel(i.withinSla)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className="px-2 py-1 rounded text-xs font-medium bg-gray-700 text-[var(--color-text-tertiary)]"
                        >
                          {i.status || 'Open'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredIncidents.length === 0 && (
                <div className="text-center py-8 text-[var(--color-text-muted)]">No incidents match the selected filters.</div>
              )}
            </div>

            {filteredIncidents.length > PAGE_SIZE && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-3 py-1.5 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="px-3 py-1.5 bg-gray-700 text-[var(--color-text-tertiary)] rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
            </div>
        )}

        <div className="bg-violet-900/20 border border-violet-700/50 rounded-lg p-4">
          <h4 className="text-[var(--color-text-secondary)] font-medium mb-2 flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Incident Management SLA
          </h4>
          <ul className="text-[var(--color-text-primary)]/80 text-sm space-y-1">
            <li>• <strong>Sev1:</strong> 1.5 HR</li>
            <li>• <strong>Sev2:</strong> 2 Business Days</li>
            <li>• <strong>Sev3:</strong> 4 Business Days</li>
            <li>• <strong>Sev4/5:</strong> 6 Business Days</li>
            <li>• <strong>Business day:</strong> 9 hours (09:00–18:00, Mon–Fri). &quot;Hours left&quot; and time-to-target use business hours only.</li>
            <li>• <strong>Source:</strong> SCCD export (Reference data/SCCD24Feb.xls). Run scripts/extract-sccd.js to refresh CSV.</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
