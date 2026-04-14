'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  FileText, Clock, CheckCircle, XCircle, AlertTriangle, 
  Plus, Edit2, Trash2, Save, X, RefreshCw, Download,
  Calendar, ChevronRight, Minus
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, PieChart, Pie, LabelList
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { fetchJson } from '@/lib/utils';

type Severity = 'S1' | 'S2';
type BusinessUnit = 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU';
type SLAStatus = 'met' | 'breached';
type WeekStatus = 'na' | 'met' | 'breached' | 'partial' | 'pending';
type ViewMode = 'entries' | 'tracker';

interface RCAEntry {
  id: string;
  issueId: string;
  summary: string;
  severity: Severity;
  businessUnit: BusinessUnit;
  issueDateTime: string;
  rcaDeliveryDateTime: string;
  targetDeliveryDate: string;
  hoursToDeliver: number;
  slaStatus: SLAStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface RCASummary {
  totalRCAs: number;
  withinSLA: number;
  breachedSLA: number;
  compliancePercent: number;
  avgHoursToDeliver: number;
  periodStart: string;
  periodEnd: string;
}

interface RCAFormData {
  issueId: string;
  summary: string;
  severity: Severity;
  businessUnit: BusinessUnit;
  issueDateTime: string;
  rcaDeliveryDateTime: string;
  notes: string;
}

type RcaApiEnvelope = {
  success: boolean;
  data?: { entries: RCAEntry[]; summary: RCASummary };
  error?: string;
};

const INITIAL_FORM: RCAFormData = {
  issueId: '',
  summary: '',
  severity: 'S1',
  businessUnit: 'DC',
  issueDateTime: '',
  rcaDeliveryDateTime: '',
  notes: '',
};

const SEVERITY_COLORS = {
  S1: '#ef4444',
  S2: '#f97316',
};

const STATUS_COLORS = {
  met: '#22c55e',
  breached: '#ef4444',
};

const BU_COLORS = {
  DC: '#3b82f6',
  JAM: '#8b5cf6',
  CAY: '#06b6d4',
  BAR: '#f59e0b',
  ANU: '#ec4899',
};

// Weekly tracker status configuration
const WEEK_STATUS_CONFIG: Record<WeekStatus, { label: string; color: string; bgColor: string; description: string }> = {
  na: { label: 'NA', color: '#6b7280', bgColor: '#374151', description: 'No S1/S2 incidents' },
  met: { label: 'Met', color: '#22c55e', bgColor: '#166534', description: 'All RCAs within SLA' },
  breached: { label: 'Breached', color: '#ef4444', bgColor: '#991b1b', description: 'RCAs after target date' },
  partial: { label: 'Partial', color: '#f59e0b', bgColor: '#92400e', description: 'Some met, some breached' },
  pending: { label: 'Current', color: '#3b82f6', bgColor: '#1e40af', description: 'Current week' },
};

interface WeeklyRCAStatus {
  weekId: string;
  weekStart: string;
  weekEnd: string;
  displayLabel: string;
  status: WeekStatus;
  totalIncidents: number;
  rcasWithinSLA: number;
  rcasBreached: number;
  compliancePercent: number | null;
  entries: RCAEntry[];
  isCurrentWeek: boolean;
}

// Helper functions for weekly tracker
function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function getWeekId(date: Date): string {
  const year = date.getFullYear();
  const week = getISOWeek(date);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

// Week bounds: Sunday to Saturday
function getWeekBounds(date: Date): { start: Date; end: Date } {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday, 6 = Saturday
  // Go back to Sunday (start of week)
  const start = new Date(d);
  start.setDate(d.getDate() - day);
  start.setHours(0, 0, 0, 0);
  // Saturday (end of week = Sunday + 6)
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function formatWeekLabel(start: Date, end: Date): string {
  const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
  const startDay = start.getDate();
  const endDay = end.getDate();
  if (startMonth === endMonth) return `${startMonth} ${startDay}-${endDay}`;
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
}

function generateWeeklyTracker(entries: RCAEntry[], weeksToShow: number = 12): WeeklyRCAStatus[] {
  const weeks: WeeklyRCAStatus[] = [];
  const now = new Date();
  const currentWeekId = getWeekId(now);
  
  const entriesByWeek = new Map<string, RCAEntry[]>();
  entries.forEach(entry => {
    const issueDate = new Date(entry.issueDateTime);
    // Normalize to Sunday of the week for consistent week ID calculation
    const { start } = getWeekBounds(issueDate);
    const weekId = getWeekId(start);
    const existing = entriesByWeek.get(weekId) || [];
    existing.push(entry);
    entriesByWeek.set(weekId, existing);
  });
  
  for (let i = 0; i < weeksToShow; i++) {
    const weekDate = new Date(now);
    weekDate.setDate(weekDate.getDate() - (i * 7));
    const { start, end } = getWeekBounds(weekDate);
    const weekId = getWeekId(start);
    const weekEntries = entriesByWeek.get(weekId) || [];
    const isCurrentWeek = weekId === currentWeekId;
    
    const withinSLA = weekEntries.filter(e => e.slaStatus === 'met').length;
    const breached = weekEntries.filter(e => e.slaStatus === 'breached').length;
    const totalIncidents = weekEntries.length;
    
    let status: WeekStatus = 'na';
    if (totalIncidents === 0) {
      status = isCurrentWeek ? 'pending' : 'na';
    } else if (breached === 0 && withinSLA > 0) {
      status = 'met';
    } else if (withinSLA === 0 && breached > 0) {
      status = 'breached';
    } else if (withinSLA > 0 && breached > 0) {
      status = 'partial';
    }
    
    weeks.push({
      weekId,
      weekStart: start.toISOString(),
      weekEnd: end.toISOString(),
      displayLabel: formatWeekLabel(start, end),
      status,
      totalIncidents,
      rcasWithinSLA: withinSLA,
      rcasBreached: breached,
      compliancePercent: totalIncidents > 0 ? Math.round((withinSLA / totalIncidents) * 1000) / 10 : null,
      entries: weekEntries,
      isCurrentWeek,
    });
  }
  return weeks;
}

export default function RCAPage() {
  const [entries, setEntries] = useState<RCAEntry[]>([]);
  const [allEntries, setAllEntries] = useState<RCAEntry[]>([]); // For tracker view
  const [summary, setSummary] = useState<RCASummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');
  const [viewMode, setViewMode] = useState<ViewMode>('tracker'); // Default to tracker
  const [trackerWeeks, setTrackerWeeks] = useState<number>(12); // Number of weeks to show
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<RCAFormData>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<WeeklyRCAStatus | null>(null);

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch for current period (entries view)
      const data = await fetchJson<RcaApiEnvelope>(`/api/kpi/rca?view=${period}`);
      if (data.success && data.data) {
        setEntries(data.data.entries);
        setSummary(data.data.summary);
      } else {
        setError(data.error ?? null);
      }
      
      // Also fetch all entries for tracker view
      const allData = await fetchJson<RcaApiEnvelope>('/api/kpi/rca?view=all');
      if (allData.success && allData.data) {
        setAllEntries(allData.data.entries);
      }
    } catch (err) {
      setError('Failed to fetch RCA data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period]);
  
  // Generate weekly tracker data
  const weeklyTrackerData = useMemo(() => {
    return generateWeeklyTracker(allEntries, trackerWeeks);
  }, [allEntries, trackerWeeks]);
  
  // Calculate tracker summary
  const trackerSummary = useMemo(() => {
    const weeksWithIncidents = weeklyTrackerData.filter(w => w.totalIncidents > 0);
    const weeksNA = weeklyTrackerData.filter(w => w.status === 'na').length;
    const weeksMet = weeklyTrackerData.filter(w => w.status === 'met').length;
    const weeksBreached = weeklyTrackerData.filter(w => w.status === 'breached').length;
    const weeksPartial = weeklyTrackerData.filter(w => w.status === 'partial').length;
    
    const totalIncidents = weeksWithIncidents.reduce((sum, w) => sum + w.totalIncidents, 0);
    const totalMet = weeksWithIncidents.reduce((sum, w) => sum + w.rcasWithinSLA, 0);
    const totalBreached = weeksWithIncidents.reduce((sum, w) => sum + w.rcasBreached, 0);
    
    return {
      weeksNA,
      weeksMet,
      weeksBreached,
      weeksPartial,
      totalIncidents,
      totalMet,
      totalBreached,
      overallCompliance: totalIncidents > 0 ? Math.round((totalMet / totalIncidents) * 1000) / 10 : 100,
    };
  }, [weeklyTrackerData]);

  // Form handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const url = '/api/kpi/rca';
      const method = editingId ? 'PUT' : 'POST';
      const body = editingId ? { ...formData, id: editingId } : formData;
      
      const data = await fetchJson<RcaApiEnvelope | { success: boolean; error?: string }>(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      if (data.success) {
        setShowForm(false);
        setFormData(INITIAL_FORM);
        setEditingId(null);
        fetchData();
      } else {
        setError(data.error ?? null);
      }
    } catch (err) {
      setError('Failed to save RCA entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (entry: RCAEntry) => {
    setFormData({
      issueId: entry.issueId,
      summary: entry.summary,
      severity: entry.severity,
      businessUnit: entry.businessUnit,
      issueDateTime: entry.issueDateTime.slice(0, 16),
      rcaDeliveryDateTime: entry.rcaDeliveryDateTime.slice(0, 16),
      notes: entry.notes || '',
    });
    setEditingId(entry.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this RCA entry?')) return;
    
    try {
      const data = await fetchJson<{ success: boolean; error?: string }>(`/api/kpi/rca?id=${id}`, { method: 'DELETE' });
      
      if (data.success) {
        fetchData();
      } else {
        setError(data.error ?? null);
      }
    } catch (err) {
      setError('Failed to delete RCA entry');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setFormData(INITIAL_FORM);
    setEditingId(null);
  };

  // Chart data
  const severityData = useMemo(() => {
    const s1 = entries.filter(e => e.severity === 'S1').length;
    const s2 = entries.filter(e => e.severity === 'S2').length;
    return [
      { name: 'S1 (Critical)', value: s1, color: SEVERITY_COLORS.S1 },
      { name: 'S2 (High)', value: s2, color: SEVERITY_COLORS.S2 },
    ].filter(d => d.value > 0);
  }, [entries]);

  const slaData = useMemo(() => {
    return [
      { name: 'Within SLA', value: summary?.withinSLA || 0, color: STATUS_COLORS.met },
      { name: 'Breached', value: summary?.breachedSLA || 0, color: STATUS_COLORS.breached },
    ].filter(d => d.value > 0);
  }, [summary]);

  const buData = useMemo(() => {
    const counts: Record<string, number> = {};
    entries.forEach(e => {
      counts[e.businessUnit] = (counts[e.businessUnit] || 0) + 1;
    });
    return Object.entries(counts).map(([bu, count]) => ({
      name: bu,
      count,
      color: BU_COLORS[bu as BusinessUnit] || '#6b7280',
    }));
  }, [entries]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Issue ID', 'Summary', 'Severity', 'Business Unit', 'Issue Date/Time', 'Target Date', 'RCA Delivery Date/Time', 'Hours to Deliver', 'SLA Status', 'Notes'];
    const rows = entries.map(e => [
      e.issueId,
      `"${e.summary.replace(/"/g, '""')}"`,
      e.severity,
      e.businessUnit,
      new Date(e.issueDateTime).toLocaleString(),
      new Date(e.targetDeliveryDate).toLocaleDateString(),
      new Date(e.rcaDeliveryDateTime).toLocaleString(),
      e.hoursToDeliver,
      e.slaStatus === 'met' ? 'Met' : 'Breached',
      e.notes ? `"${e.notes.replace(/"/g, '""')}"` : '',
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rca-entries-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDateTime = (iso: string) => {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
            <FileText className="h-8 w-8 text-amber-400" />
            Preliminary RCA KPI
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1">Track RCA delivery within 24-hour SLA target</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={exportToCSV}
            disabled={entries.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-[var(--color-text-primary)] rounded-lg hover:bg-amber-500"
          >
            <Plus className="h-4 w-4" />
            Add RCA Entry
          </button>
        </div>
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 p-1 rounded-lg">
          <button
            onClick={() => setViewMode('tracker')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'tracker'
                ? 'bg-amber-600 text-white'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Weekly Tracker
          </button>
          <button
            onClick={() => setViewMode('entries')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'entries'
                ? 'bg-amber-600 text-white'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
            }`}
          >
            <FileText className="h-4 w-4" />
            RCA Entries
          </button>
          <button
            onClick={fetchData}
            className="ml-2 p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700 rounded-md"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        {/* Period selector for entries view */}
        {viewMode === 'entries' && (
          <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 p-1 rounded-lg">
            {[
              { key: 'week', label: 'This Week' },
              { key: 'month', label: 'This Month' },
              { key: 'all', label: 'All Time' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setPeriod(key as typeof period)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  period === key
                    ? 'bg-violet-600 text-white'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        
        {/* Weeks selector for tracker view */}
        {viewMode === 'tracker' && (
          <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 p-1 rounded-lg">
            {[
              { key: 8, label: '8 Weeks' },
              { key: 12, label: '12 Weeks' },
              { key: 16, label: '16 Weeks' },
              { key: 24, label: '24 Weeks' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTrackerWeeks(key)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  trackerWeeks === key
                    ? 'bg-violet-600 text-white'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto hover:text-[var(--color-text-primary)]">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================== TRACKER VIEW ==================== */}
      {viewMode === 'tracker' && (
        <>
          {/* Tracker Summary Cards */}
          <ChartDownloadWrapper filename="prelim-rca-tracker-summary" className="rounded-xl">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Weeks with NA</span>
                  <Minus className="h-5 w-5 text-[var(--color-text-secondary)]" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-secondary)] mt-2">{trackerSummary.weeksNA}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">No S1/S2 incidents</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Weeks SLA Met</span>
                  <CheckCircle className="h-5 w-5 text-green-400" />
                </div>
                <div className="text-3xl font-bold text-green-400 mt-2">{trackerSummary.weeksMet}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">100% compliance</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Weeks Breached</span>
                  <XCircle className="h-5 w-5 text-red-400" />
                </div>
                <div className="text-3xl font-bold text-red-400 mt-2">{trackerSummary.weeksBreached}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">SLA exceeded</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Total RCAs</span>
                  <FileText className="h-5 w-5 text-amber-400" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-primary)] mt-2">{trackerSummary.totalIncidents}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">
                  <span className="text-green-400">{trackerSummary.totalMet} met</span> / <span className="text-red-400">{trackerSummary.totalBreached} breached</span>
                </div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Overall Compliance</span>
                  <AlertTriangle className={`h-5 w-5 ${trackerSummary.overallCompliance >= 90 ? 'text-green-400' : trackerSummary.overallCompliance >= 70 ? 'text-yellow-400' : 'text-red-400'}`} />
                </div>
                <div className={`text-3xl font-bold mt-2 ${trackerSummary.overallCompliance >= 90 ? 'text-green-400' : trackerSummary.overallCompliance >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {trackerSummary.overallCompliance}%
                </div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">Last {trackerWeeks} weeks</div>
              </div>
            </div>
          </ChartDownloadWrapper>
          
          {/* Weekly Status Grid */}
          <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Weekly RCA Delivery Status</h3>
                <p className="text-[var(--color-text-secondary)] text-sm">Last {trackerWeeks} weeks • NA = No S1/S2 incidents that week</p>
              </div>
              {/* Legend */}
              <div className="flex items-center gap-4">
                {Object.entries(WEEK_STATUS_CONFIG).map(([status, config]) => (
                  <div key={status} className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: config.bgColor, border: `2px solid ${config.color}` }}
                    />
                    <span className="text-xs text-[var(--color-text-secondary)]">{config.label}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Week Grid */}
            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
              {weeklyTrackerData.map((week) => {
                const config = WEEK_STATUS_CONFIG[week.status];
                return (
                  <button
                    key={week.weekId}
                    onClick={() => setSelectedWeek(selectedWeek?.weekId === week.weekId ? null : week)}
                    className={`relative p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                      selectedWeek?.weekId === week.weekId ? 'ring-2 ring-amber-400' : ''
                    }`}
                    style={{ 
                      backgroundColor: config.bgColor, 
                      borderColor: config.color,
                    }}
                    title={`${week.displayLabel}: ${config.description}`}
                  >
                    {week.isCurrentWeek && (
                      <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full animate-pulse" />
                    )}
                    <div className="text-center">
                      <div className="text-xs text-[var(--color-text-tertiary)] mb-1">{week.displayLabel}</div>
                      <div 
                        className="text-lg font-bold"
                        style={{ color: config.color }}
                      >
                        {week.status === 'na' ? 'NA' : 
                         week.status === 'pending' ? '...' :
                         `${week.totalIncidents}`}
                      </div>
                      {week.totalIncidents > 0 && week.status !== 'pending' && (
                        <div className="text-xs mt-1">
                          <span className="text-green-400">{week.rcasWithinSLA}</span>
                          <span className="text-[var(--color-text-muted)]">/</span>
                          <span className="text-red-400">{week.rcasBreached}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Selected Week Details */}
          {selectedWeek && (
            <div className="bg-[var(--color-bg-hover)]/50 border border-amber-600/50 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: WEEK_STATUS_CONFIG[selectedWeek.status].bgColor }}
                  >
                    {selectedWeek.status === 'na' ? <Minus className="h-5 w-5 text-[var(--color-text-secondary)]" /> :
                     selectedWeek.status === 'met' ? <CheckCircle className="h-5 w-5 text-green-400" /> :
                     selectedWeek.status === 'breached' ? <XCircle className="h-5 w-5 text-red-400" /> :
                     <AlertTriangle className="h-5 w-5 text-amber-400" />}
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Week: {selectedWeek.displayLabel}</h4>
                    <p className="text-[var(--color-text-secondary)] text-sm">{WEEK_STATUS_CONFIG[selectedWeek.status].description}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedWeek(null)}
                  className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              {selectedWeek.totalIncidents === 0 ? (
                <div className="text-center py-8 text-[var(--color-text-secondary)]">
                  <Minus className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No S1/S2 incidents reported this week</p>
                  <p className="text-sm mt-1">No RCA delivery required</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-6 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[var(--color-text-primary)]">{selectedWeek.totalIncidents}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Total RCAs</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{selectedWeek.rcasWithinSLA}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Within SLA</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-400">{selectedWeek.rcasBreached}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Breached</div>
                    </div>
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${(selectedWeek.compliancePercent || 0) >= 90 ? 'text-green-400' : 'text-red-400'}`}>
                        {selectedWeek.compliancePercent || 0}%
                      </div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Compliance</div>
                    </div>
                  </div>
                  
                  {/* Week's RCA entries */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-700/30">
                        <tr>
                          <th className="px-3 py-2 text-left text-[var(--color-text-tertiary)]">Issue ID</th>
                          <th className="px-3 py-2 text-left text-[var(--color-text-tertiary)]">Summary</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Severity</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Hours</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {selectedWeek.entries.map(entry => (
                          <tr key={entry.id} className="hover:bg-gray-700/20">
                            <td className="px-3 py-2 text-blue-400">{entry.issueId}</td>
                            <td className="px-3 py-2 text-gray-200 max-w-xs truncate">{entry.summary}</td>
                            <td className="px-3 py-2 text-center">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                entry.severity === 'S1' ? 'bg-red-900/50 text-red-300' : 'bg-orange-900/50 text-orange-300'
                              }`}>{entry.severity}</span>
                            </td>
                            <td className={`px-3 py-2 text-center font-medium ${entry.hoursToDeliver <= 24 ? 'text-green-400' : 'text-red-400'}`}>
                              {entry.hoursToDeliver}h
                            </td>
                            <td className="px-3 py-2 text-center">
                              {entry.slaStatus === 'met' ? 
                                <CheckCircle className="h-4 w-4 text-green-400 mx-auto" /> : 
                                <XCircle className="h-4 w-4 text-red-400 mx-auto" />}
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
        </>
      )}
      
      {/* ==================== ENTRIES VIEW ==================== */}
      {viewMode === 'entries' && (
        <>
      {/* Summary Cards */}
      {summary && (
        <ChartDownloadWrapper filename="prelim-rca-summary-cards" className="rounded-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-secondary)] text-sm">Total RCAs</span>
                <FileText className="h-5 w-5 text-amber-400" />
              </div>
              <div className="text-3xl font-bold text-[var(--color-text-primary)] mt-2">{summary.totalRCAs}</div>
              <div className="text-[var(--color-text-muted)] text-xs mt-1">
                {period === 'week' ? 'This week' : period === 'month' ? 'This month' : 'All time'}
              </div>
            </div>

            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-secondary)] text-sm">Within SLA</span>
                <CheckCircle className="h-5 w-5 text-green-400" />
              </div>
              <div className="text-3xl font-bold text-green-400 mt-2">{summary.withinSLA}</div>
              <div className="text-[var(--color-text-muted)] text-xs mt-1">By next business day</div>
            </div>

            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-secondary)] text-sm">Breached</span>
                <XCircle className="h-5 w-5 text-red-400" />
              </div>
              <div className="text-3xl font-bold text-red-400 mt-2">{summary.breachedSLA}</div>
              <div className="text-[var(--color-text-muted)] text-xs mt-1">After target date</div>
            </div>

            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-secondary)] text-sm">SLA Compliance</span>
                <AlertTriangle className={`h-5 w-5 ${summary.compliancePercent >= 90 ? 'text-green-400' : summary.compliancePercent >= 70 ? 'text-yellow-400' : 'text-red-400'}`} />
              </div>
              <div className={`text-3xl font-bold mt-2 ${summary.compliancePercent >= 90 ? 'text-green-400' : summary.compliancePercent >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
                {summary.compliancePercent}%
              </div>
              <div className="text-[var(--color-text-muted)] text-xs mt-1">Target: ≥ 90%</div>
            </div>

            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-secondary)] text-sm">Avg. Delivery Time</span>
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
              <div className={`text-3xl font-bold mt-2 ${summary.avgHoursToDeliver <= 24 ? 'text-green-400' : 'text-red-400'}`}>
                {summary.avgHoursToDeliver}h
              </div>
              <div className="text-[var(--color-text-muted)] text-xs mt-1">Target: ≤ 24 hours</div>
            </div>
          </div>
        </ChartDownloadWrapper>
      )}

      {/* Charts Row */}
      {entries.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* SLA Status Pie */}
          <ChartDownloadWrapper filename="rca-sla-status-distribution" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">SLA Status Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={slaData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {slaData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartDownloadWrapper>

          {/* Severity Distribution */}
          <ChartDownloadWrapper filename="rca-severity-distribution" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Severity Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartDownloadWrapper>

          {/* Business Unit Distribution */}
          <ChartDownloadWrapper filename="rca-business-unit-distribution" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">By Business Unit</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={buData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#e5e7eb', fontSize: 12, fontWeight: 600 }} width={50} />
                <Tooltip />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {buData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                  <LabelList dataKey="count" position="right" fill="#e5e7eb" fontWeight={600} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartDownloadWrapper>
        </div>
      )}

      {/* RCA Entries Table */}
      <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[var(--color-border)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">RCA Entries</h3>
          <p className="text-[var(--color-text-secondary)] text-sm">
            {entries.length} entries found for {period === 'week' ? 'this week' : period === 'month' ? 'this month' : 'all time'}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 text-amber-400 animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--color-text-secondary)]">
            <FileText className="h-12 w-12 mb-4 opacity-50" />
            <p>No RCA entries found for this period</p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 text-amber-400 hover:text-amber-300"
            >
              + Add your first entry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Issue ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Summary
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    BU
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Issue Date/Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-amber-300 uppercase tracking-wider">
                    Target Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    RCA Delivered
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Hours
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    SLA
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-700/30">
                    <td className="px-4 py-3 text-sm font-medium text-blue-400">
                      {entry.issueId}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-200 max-w-xs truncate" title={entry.summary}>
                      {entry.summary}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          entry.severity === 'S1'
                            ? 'bg-red-900/50 text-red-300'
                            : 'bg-orange-900/50 text-orange-300'
                        }`}
                      >
                        {entry.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                        style={{ backgroundColor: `${BU_COLORS[entry.businessUnit]}20`, color: BU_COLORS[entry.businessUnit] }}
                      >
                        {entry.businessUnit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">
                      {formatDateTime(entry.issueDateTime)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-amber-400">
                      {new Date(entry.targetDeliveryDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">
                      {formatDateTime(entry.rcaDeliveryDateTime)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-sm font-medium ${entry.hoursToDeliver <= 24 ? 'text-green-400' : 'text-red-400'}`}>
                        {entry.hoursToDeliver}h
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {entry.slaStatus === 'met' ? (
                        <CheckCircle className="h-5 w-5 text-green-400 mx-auto" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-400 mx-auto" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(entry)}
                          className="text-[var(--color-text-secondary)] hover:text-blue-400"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(entry.id)}
                          className="text-[var(--color-text-secondary)] hover:text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg p-4">
        <h4 className="text-amber-300 font-medium mb-2">📋 Preliminary RCA KPI Guidelines</h4>
        <ul className="text-amber-200/80 text-sm space-y-1">
          <li>• <strong>Target SLA:</strong> Deliver Preliminary RCA by next business day (excludes weekends)</li>
          <li>• <strong>S1 (Critical):</strong> Production down, major impact on business operations</li>
          <li>• <strong>S2 (High):</strong> Significant degradation, workaround may be available</li>
          <li>• <strong>Compliance Target:</strong> ≥ 90% RCAs delivered within SLA</li>
          <li>• Target Date is automatically calculated based on issue date (next business day)</li>
        </ul>
      </div>
        </> 
      )}

      {/* Add/Edit Form Modal - Moved outside view mode conditionals */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                {editingId ? 'Edit RCA Entry' : 'Add New RCA Entry'}
              </h2>
              <button onClick={handleCancel} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                    Issue/Incident ID *
                  </label>
                  <input
                    type="text"
                    name="issueId"
                    value={formData.issueId}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., IN15224290"
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                    Severity *
                  </label>
                  <select
                    name="severity"
                    value={formData.severity}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:border-amber-500"
                  >
                    <option value="S1">S1 - Critical</option>
                    <option value="S2">S2 - High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                    Business Unit *
                  </label>
                  <select
                    name="businessUnit"
                    value={formData.businessUnit}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:border-amber-500"
                  >
                    <option value="DC">DC</option>
                    <option value="JAM">JAM</option>
                    <option value="CAY">CAY</option>
                    <option value="BAR">BAR</option>
                    <option value="ANU">ANU</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                    Issue Date/Time *
                  </label>
                  <input
                    type="datetime-local"
                    name="issueDateTime"
                    value={formData.issueDateTime}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                  RCA Delivery Date/Time *
                </label>
                <input
                  type="datetime-local"
                  name="rcaDeliveryDateTime"
                  value={formData.rcaDeliveryDateTime}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                  Summary/Description *
                </label>
                <input
                  type="text"
                  name="summary"
                  value={formData.summary}
                  onChange={handleInputChange}
                  required
                  placeholder="Brief description of the issue"
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Additional notes or comments"
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* SLA Preview */}
              {formData.issueDateTime && formData.rcaDeliveryDateTime && (
                <div className="bg-gray-700/50 border border-[var(--color-border-light)] rounded-lg p-4">
                  <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-2">SLA Preview</h4>
                  {(() => {
                    const issue = new Date(formData.issueDateTime);
                    const delivery = new Date(formData.rcaDeliveryDateTime);
                    const hours = Math.round(((delivery.getTime() - issue.getTime()) / (1000 * 60 * 60)) * 10) / 10;
                    const isMet = hours <= 24;
                    return (
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">Hours to Deliver:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {hours}h
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">SLA Status:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {isMet ? '✓ Met (≤24h)' : '✗ Breached (>24h)'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-[var(--color-text-primary)] rounded-lg hover:bg-amber-500 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {submitting ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

