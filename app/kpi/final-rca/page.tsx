'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  FileSearch, Clock, CheckCircle, XCircle, AlertTriangle, 
  Edit2, Trash2, Save, X, RefreshCw, Download,
  Calendar, Minus, ArrowRight, Hourglass, Link2
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, LabelList
} from 'recharts';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { fetchJson } from '@/lib/utils';

type Severity = 'S1' | 'S2';
type BusinessUnit = 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU';
type SLAStatus = 'met' | 'breached';
type FinalRCAStatus = 'pending' | 'delivered';
type WeekStatus = 'na' | 'met' | 'breached' | 'partial' | 'pending';
type ViewMode = 'entries' | 'tracker' | 'pending';

interface FinalRCAEntry {
  id: string;
  preliminaryRCAId: string;
  issueId: string;
  summary: string;
  severity: Severity;
  businessUnit: BusinessUnit;
  issueDateTime: string;
  preliminaryRCADateTime: string;
  targetDeliveryDate: string;
  finalRCADateTime: string | null;
  businessDaysToDeliver: number | null;
  slaStatus: SLAStatus | null;
  status: FinalRCAStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface FinalRCASummary {
  totalFinalRCAs: number;
  deliveredRCAs: number;
  pendingRCAs: number;
  withinSLA: number;
  breachedSLA: number;
  compliancePercent: number;
  avgBusinessDaysToDeliver: number;
  periodStart: string;
  periodEnd: string;
}

type FinalRcaApiEnvelope = {
  success: boolean;
  data?: { entries: FinalRCAEntry[]; summary: FinalRCASummary };
  error?: string;
};

// Delivery form data
interface DeliverFormData {
  id: string;
  finalRCADateTime: string;
  notes: string;
}

interface EditFormData {
  id: string;
  issueId: string;
  summary: string;
  severity: Severity;
  businessUnit: BusinessUnit;
  issueDateTime: string;
  preliminaryRCADateTime: string;
  finalRCADateTime: string;
  notes: string;
  status: 'pending' | 'delivered';
}

const SEVERITY_COLORS = {
  S1: '#ef4444',
  S2: '#f97316',
};

const STATUS_COLORS = {
  met: '#22c55e',
  breached: '#ef4444',
  pending: '#f59e0b',
};

const BU_COLORS = {
  DC: '#3b82f6',
  JAM: '#8b5cf6',
  CAY: '#06b6d4',
  BAR: '#f59e0b',
  ANU: '#ec4899',
};

const WEEK_STATUS_CONFIG: Record<WeekStatus, { label: string; color: string; bgColor: string; description: string }> = {
  na: { label: 'NA', color: '#6b7280', bgColor: '#374151', description: 'No Final RCAs due' },
  met: { label: 'Met', color: '#22c55e', bgColor: '#166534', description: 'All delivered within 7 days' },
  breached: { label: 'Breached', color: '#ef4444', bgColor: '#991b1b', description: 'RCAs exceeded 7 days' },
  partial: { label: 'Partial', color: '#f59e0b', bgColor: '#92400e', description: 'Some met, some breached' },
  pending: { label: 'Current', color: '#3b82f6', bgColor: '#1e40af', description: 'Current week' },
};

interface WeeklyFinalRCAStatus {
  weekId: string;
  weekStart: string;
  weekEnd: string;
  displayLabel: string;
  status: WeekStatus;
  totalEntries: number;
  delivered: number;
  pending: number;
  withinSLA: number;
  breached: number;
  compliancePercent: number | null;
  entries: FinalRCAEntry[];
  isCurrentWeek: boolean;
}

// Helper functions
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

function generateWeeklyTracker(entries: FinalRCAEntry[], weeksToShow: number = 12): WeeklyFinalRCAStatus[] {
  const weeks: WeeklyFinalRCAStatus[] = [];
  const now = new Date();
  const currentWeekId = getWeekId(now);
  
  // Group by week based on issue date
  const entriesByWeek = new Map<string, FinalRCAEntry[]>();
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
    
    const delivered = weekEntries.filter(e => e.status === 'delivered').length;
    const pending = weekEntries.filter(e => e.status === 'pending').length;
    const withinSLA = weekEntries.filter(e => e.slaStatus === 'met').length;
    const breached = weekEntries.filter(e => e.slaStatus === 'breached').length;
    const totalEntries = weekEntries.length;
    
    let status: WeekStatus = 'na';
    if (totalEntries === 0) {
      status = isCurrentWeek ? 'pending' : 'na';
    } else if (delivered === 0 && pending > 0) {
      status = isCurrentWeek ? 'pending' : 'breached'; // All pending and past due
    } else if (breached === 0 && withinSLA > 0 && pending === 0) {
      status = 'met';
    } else if (withinSLA === 0 && breached > 0) {
      status = 'breached';
    } else if ((withinSLA > 0 && breached > 0) || pending > 0) {
      status = 'partial';
    }
    
    weeks.push({
      weekId,
      weekStart: start.toISOString(),
      weekEnd: end.toISOString(),
      displayLabel: formatWeekLabel(start, end),
      status,
      totalEntries,
      delivered,
      pending,
      withinSLA,
      breached,
      compliancePercent: delivered > 0 ? Math.round((withinSLA / delivered) * 1000) / 10 : null,
      entries: weekEntries,
      isCurrentWeek,
    });
  }
  return weeks;
}

export default function FinalRCAPage() {
  const [entries, setEntries] = useState<FinalRCAEntry[]>([]);
  const [allEntries, setAllEntries] = useState<FinalRCAEntry[]>([]);
  const [summary, setSummary] = useState<FinalRCASummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'all' | 'pending'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('tracker');
  const [trackerWeeks, setTrackerWeeks] = useState<number>(12);
  
  // Deliver form state
  const [showDeliverForm, setShowDeliverForm] = useState(false);
  const [deliverFormData, setDeliverFormData] = useState<DeliverFormData>({ id: '', finalRCADateTime: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<WeeklyFinalRCAStatus | null>(null);
  
  // Edit form state
  const [showEditForm, setShowEditForm] = useState(false);
  const [editFormData, setEditFormData] = useState<EditFormData>({
    id: '', issueId: '', summary: '', severity: 'S1', businessUnit: 'DC',
    issueDateTime: '', preliminaryRCADateTime: '', finalRCADateTime: '', notes: '', status: 'pending'
  });

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const view = period === 'pending' ? 'pending' : period;
      const data = await fetchJson<FinalRcaApiEnvelope>(`/api/kpi/final-rca?view=${view}`);
      if (data.success && data.data) {
        setEntries(data.data.entries);
        setSummary(data.data.summary);
      } else {
        setError(data.error ?? null);
      }
      
      // Also fetch all entries for tracker view
      const allData = await fetchJson<FinalRcaApiEnvelope>('/api/kpi/final-rca?view=all');
      if (allData.success && allData.data) {
        setAllEntries(allData.data.entries);
      }
    } catch (err) {
      setError('Failed to fetch Final RCA data');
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
    const weeksWithEntries = weeklyTrackerData.filter(w => w.totalEntries > 0);
    const weeksNA = weeklyTrackerData.filter(w => w.status === 'na').length;
    const weeksMet = weeklyTrackerData.filter(w => w.status === 'met').length;
    const weeksBreached = weeklyTrackerData.filter(w => w.status === 'breached').length;
    const weeksPartial = weeklyTrackerData.filter(w => w.status === 'partial').length;
    
    const totalEntries = weeksWithEntries.reduce((sum, w) => sum + w.totalEntries, 0);
    const totalDelivered = weeksWithEntries.reduce((sum, w) => sum + w.delivered, 0);
    const totalPending = weeksWithEntries.reduce((sum, w) => sum + w.pending, 0);
    const totalMet = weeksWithEntries.reduce((sum, w) => sum + w.withinSLA, 0);
    const totalBreached = weeksWithEntries.reduce((sum, w) => sum + w.breached, 0);
    
    return {
      weeksNA,
      weeksMet,
      weeksBreached,
      weeksPartial,
      totalEntries,
      totalDelivered,
      totalPending,
      totalMet,
      totalBreached,
      overallCompliance: totalDelivered > 0 ? Math.round((totalMet / totalDelivered) * 1000) / 10 : 100,
    };
  }, [weeklyTrackerData]);

  // Handle mark as delivered
  const handleDeliverClick = (entry: FinalRCAEntry) => {
    const now = new Date();
    setDeliverFormData({
      id: entry.id,
      finalRCADateTime: now.toISOString().slice(0, 16),
      notes: entry.notes || '',
    });
    setShowDeliverForm(true);
  };

  const handleDeliverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const data = await fetchJson<FinalRcaApiEnvelope | { success: boolean; error?: string }>('/api/kpi/final-rca', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: deliverFormData.id,
          finalRCADateTime: new Date(deliverFormData.finalRCADateTime).toISOString(),
          notes: deliverFormData.notes,
          deliver: true,
        }),
      });
      
      if (data.success) {
        setShowDeliverForm(false);
        setDeliverFormData({ id: '', finalRCADateTime: '', notes: '' });
        fetchData();
      } else {
        setError(data.error ?? null);
      }
    } catch (err) {
      setError('Failed to mark Final RCA as delivered');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Final RCA entry?')) return;
    
    try {
      const data = await fetchJson<{ success: boolean; error?: string }>(`/api/kpi/final-rca?id=${id}`, {
        method: 'DELETE',
      });
      
      if (data.success) {
        fetchData();
      } else {
        setError(data.error ?? null);
      }
    } catch (err) {
      setError('Failed to delete Final RCA entry');
    }
  };

  // Edit functions
  const handleEdit = (entry: FinalRCAEntry) => {
    setEditFormData({
      id: entry.id,
      issueId: entry.issueId,
      summary: entry.summary,
      severity: entry.severity,
      businessUnit: entry.businessUnit,
      issueDateTime: entry.issueDateTime.slice(0, 16),
      preliminaryRCADateTime: entry.preliminaryRCADateTime.slice(0, 16),
      finalRCADateTime: entry.finalRCADateTime ? entry.finalRCADateTime.slice(0, 16) : '',
      notes: entry.notes || '',
      status: entry.status,
    });
    setShowEditForm(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const data = await fetchJson<FinalRcaApiEnvelope | { success: boolean; error?: string }>('/api/kpi/final-rca', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editFormData.id,
          issueId: editFormData.issueId,
          summary: editFormData.summary,
          severity: editFormData.severity,
          businessUnit: editFormData.businessUnit,
          issueDateTime: editFormData.issueDateTime,
          preliminaryRCADateTime: editFormData.preliminaryRCADateTime,
          finalRCADateTime: editFormData.status === 'delivered' && editFormData.finalRCADateTime 
            ? new Date(editFormData.finalRCADateTime).toISOString() 
            : null,
          notes: editFormData.notes,
          status: editFormData.status,
          edit: true, // Flag to indicate edit mode (not just deliver)
        }),
      });
      
      if (data.success) {
        setShowEditForm(false);
        setEditFormData({
          id: '', issueId: '', summary: '', severity: 'S1', businessUnit: 'DC',
          issueDateTime: '', preliminaryRCADateTime: '', finalRCADateTime: '', notes: '', status: 'pending'
        });
        fetchData();
      } else {
        setError(data.error ?? null);
      }
    } catch (err) {
      setError('Failed to update Final RCA entry');
    } finally {
      setSubmitting(false);
    }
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

  const statusData = useMemo(() => {
    return [
      { name: 'Within SLA', value: summary?.withinSLA || 0, color: STATUS_COLORS.met },
      { name: 'Breached', value: summary?.breachedSLA || 0, color: STATUS_COLORS.breached },
      { name: 'Pending', value: summary?.pendingRCAs || 0, color: STATUS_COLORS.pending },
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
    const headers = ['Issue ID', 'Summary', 'Severity', 'Business Unit', 'Issue Date', 'Prelim RCA Date', 'Final RCA Date', 'Business Days', 'SLA Status', 'Status', 'Notes'];
    const rows = entries.map(e => [
      e.issueId,
      `"${e.summary.replace(/"/g, '""')}"`,
      e.severity,
      e.businessUnit,
      new Date(e.issueDateTime).toLocaleString(),
      new Date(e.preliminaryRCADateTime).toLocaleString(),
      e.finalRCADateTime ? new Date(e.finalRCADateTime).toLocaleString() : 'Pending',
      e.businessDaysToDeliver ?? 'N/A',
      e.slaStatus === 'met' ? 'Met' : e.slaStatus === 'breached' ? 'Breached' : 'Pending',
      e.status === 'delivered' ? 'Delivered' : 'Pending',
      e.notes ? `"${e.notes.replace(/"/g, '""')}"` : '',
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `final-rca-entries-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDateTime = (iso: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Calculate business days preview (from Preliminary RCA delivery to Final RCA delivery)
  const calculatePreviewBusinessDays = (preliminaryRCADateTime: string, finalRCADateTime: string): number => {
    const start = new Date(preliminaryRCADateTime);
    const end = new Date(finalRCADateTime);
    let businessDays = 0;
    const current = new Date(start);
    
    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        businessDays++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    return businessDays;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
            <FileSearch className="h-8 w-8 text-pink-400" />
            Final RCA KPI
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1">Track Final RCA delivery within 7 business days SLA target</p>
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
        </div>
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 p-1 rounded-lg">
          <button
            onClick={() => setViewMode('tracker')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'tracker'
                ? 'bg-pink-600 text-white'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Weekly Tracker
          </button>
          <button
            onClick={() => { setViewMode('pending'); setPeriod('pending'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'pending'
                ? 'bg-pink-600 text-white'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
            }`}
          >
            <Hourglass className="h-4 w-4" />
            Pending
          </button>
          <button
            onClick={() => setViewMode('entries')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'entries'
                ? 'bg-pink-600 text-white'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-gray-700'
            }`}
          >
            <FileSearch className="h-4 w-4" />
            All Entries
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
          <ChartDownloadWrapper filename="final-rca-tracker-summary" className="rounded-xl">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Weeks NA</span>
                  <Minus className="h-5 w-5 text-[var(--color-text-secondary)]" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-secondary)] mt-2">{trackerSummary.weeksNA}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">No Final RCAs due</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Weeks Met</span>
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
                  <span className="text-[var(--color-text-secondary)] text-sm">Total Final RCAs</span>
                  <FileSearch className="h-5 w-5 text-pink-400" />
                </div>
                <div className="text-3xl font-bold text-[var(--color-text-primary)] mt-2">{trackerSummary.totalEntries}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">
                  <span className="text-green-400">{trackerSummary.totalDelivered} delivered</span>
                </div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Pending</span>
                  <Hourglass className="h-5 w-5 text-amber-400" />
                </div>
                <div className="text-3xl font-bold text-amber-400 mt-2">{trackerSummary.totalPending}</div>
                <div className="text-[var(--color-text-muted)] text-xs mt-1">Awaiting delivery</div>
              </div>
              
              <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)] text-sm">Compliance</span>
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
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Weekly Final RCA Delivery Status</h3>
                <p className="text-[var(--color-text-secondary)] text-sm">Last {trackerWeeks} weeks • NA = No Final RCAs due that week</p>
              </div>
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
            
            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
              {weeklyTrackerData.map((week) => {
                const config = WEEK_STATUS_CONFIG[week.status];
                return (
                  <button
                    key={week.weekId}
                    onClick={() => setSelectedWeek(selectedWeek?.weekId === week.weekId ? null : week)}
                    className={`relative p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                      selectedWeek?.weekId === week.weekId ? 'ring-2 ring-pink-400' : ''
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
                         week.status === 'pending' && week.totalEntries === 0 ? '...' :
                         `${week.totalEntries}`}
                      </div>
                      {week.totalEntries > 0 && (
                        <div className="text-xs mt-1">
                          <span className="text-green-400">{week.delivered}D</span>
                          <span className="text-[var(--color-text-muted)]">/</span>
                          <span className="text-amber-400">{week.pending}P</span>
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
            <div className="bg-[var(--color-bg-hover)]/50 border border-pink-600/50 rounded-xl p-6">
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
              
              {selectedWeek.totalEntries === 0 ? (
                <div className="text-center py-8 text-[var(--color-text-secondary)]">
                  <Minus className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No Final RCAs due this week</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-6 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[var(--color-text-primary)]">{selectedWeek.totalEntries}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Total</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{selectedWeek.delivered}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Delivered</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-amber-400">{selectedWeek.pending}</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Pending</div>
                    </div>
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${(selectedWeek.compliancePercent || 0) >= 90 ? 'text-green-400' : 'text-red-400'}`}>
                        {selectedWeek.compliancePercent ?? '-'}%
                      </div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Compliance</div>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-700/30">
                        <tr>
                          <th className="px-3 py-2 text-left text-[var(--color-text-tertiary)]">Issue ID</th>
                          <th className="px-3 py-2 text-left text-[var(--color-text-tertiary)]">Summary</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Severity</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Days</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Status</th>
                          <th className="px-3 py-2 text-center text-[var(--color-text-tertiary)]">Action</th>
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
                            <td className={`px-3 py-2 text-center font-medium ${
                              entry.businessDaysToDeliver === null ? 'text-amber-400' :
                              entry.businessDaysToDeliver <= 7 ? 'text-green-400' : 'text-red-400'
                            }`}>
                              {entry.businessDaysToDeliver ?? '-'}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {entry.status === 'delivered' ? (
                                entry.slaStatus === 'met' ? 
                                  <CheckCircle className="h-4 w-4 text-green-400 mx-auto" /> : 
                                  <XCircle className="h-4 w-4 text-red-400 mx-auto" />
                              ) : (
                                <Hourglass className="h-4 w-4 text-amber-400 mx-auto" />
                              )}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {entry.status === 'pending' && (
                                <button
                                  onClick={() => handleDeliverClick(entry)}
                                  className="px-2 py-1 bg-pink-600 text-[var(--color-text-primary)] text-xs rounded hover:bg-pink-500"
                                >
                                  Deliver
                                </button>
                              )}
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

      {/* ==================== PENDING VIEW ==================== */}
      {viewMode === 'pending' && (
        <>
          <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg p-4 mb-4">
            <h4 className="text-amber-300 font-medium mb-2 flex items-center gap-2">
              <Hourglass className="h-5 w-5" />
              Pending Final RCAs
            </h4>
            <p className="text-amber-200/80 text-sm">
              These Final RCAs are awaiting delivery. Click "Mark Delivered" to record the delivery date.
            </p>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="h-8 w-8 text-pink-400 animate-spin" />
            </div>
          ) : entries.length === 0 ? (
            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-12 text-center">
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">All Caught Up!</h3>
              <p className="text-[var(--color-text-secondary)]">No pending Final RCAs at the moment.</p>
            </div>
          ) : (
            <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl overflow-hidden">
              <div className="p-4 border-b border-[var(--color-border)]">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{entries.length} Pending Final RCAs</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Issue ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Severity</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">BU</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Issue Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Prelim RCA</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-amber-300 uppercase">Target Date</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-gray-700/30">
                        <td className="px-4 py-3 text-sm font-medium text-blue-400">{entry.issueId}</td>
                        <td className="px-4 py-3 text-sm text-gray-200 max-w-xs truncate">{entry.summary}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            entry.severity === 'S1' ? 'bg-red-900/50 text-red-300' : 'bg-orange-900/50 text-orange-300'
                          }`}>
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
                        <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDateTime(entry.issueDateTime)}</td>
                        <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDateTime(entry.preliminaryRCADateTime)}</td>
                        <td className="px-4 py-3 text-sm font-medium text-amber-400">
                          {new Date(entry.targetDeliveryDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleDeliverClick(entry)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-pink-600 text-[var(--color-text-primary)] text-sm rounded-lg hover:bg-pink-500 mx-auto"
                          >
                            <ArrowRight className="h-4 w-4" />
                            Mark Delivered
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== ENTRIES VIEW ==================== */}
      {viewMode === 'entries' && (
        <>
          {/* Summary Cards */}
          {summary && (
            <ChartDownloadWrapper filename="final-rca-summary-cards" className="rounded-xl">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Total</span>
                    <FileSearch className="h-5 w-5 text-pink-400" />
                  </div>
                  <div className="text-3xl font-bold text-[var(--color-text-primary)] mt-2">{summary.totalFinalRCAs}</div>
                </div>

                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Delivered</span>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                  </div>
                  <div className="text-3xl font-bold text-green-400 mt-2">{summary.deliveredRCAs}</div>
                </div>

                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Pending</span>
                    <Hourglass className="h-5 w-5 text-amber-400" />
                  </div>
                  <div className="text-3xl font-bold text-amber-400 mt-2">{summary.pendingRCAs}</div>
                </div>

                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Within SLA</span>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                  </div>
                  <div className="text-3xl font-bold text-green-400 mt-2">{summary.withinSLA}</div>
                  <div className="text-[var(--color-text-muted)] text-xs mt-1">≤ 7 business days</div>
                </div>

                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Breached</span>
                    <XCircle className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="text-3xl font-bold text-red-400 mt-2">{summary.breachedSLA}</div>
                  <div className="text-[var(--color-text-muted)] text-xs mt-1">&gt; 7 business days</div>
                </div>

                <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-text-secondary)] text-sm">Compliance</span>
                    <AlertTriangle className={`h-5 w-5 ${summary.compliancePercent >= 90 ? 'text-green-400' : 'text-red-400'}`} />
                  </div>
                  <div className={`text-3xl font-bold mt-2 ${summary.compliancePercent >= 90 ? 'text-green-400' : 'text-red-400'}`}>
                    {summary.compliancePercent}%
                  </div>
                </div>
              </div>
            </ChartDownloadWrapper>
          )}

          {/* Charts Row */}
          {entries.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <ChartDownloadWrapper filename="final-rca-delivery-status" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Delivery Status</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </ChartDownloadWrapper>

              <ChartDownloadWrapper filename="final-rca-severity-distribution" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Severity</h3>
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

              <ChartDownloadWrapper filename="final-rca-business-unit-distribution" className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl p-5">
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

          {/* Entries Table */}
          <div className="bg-[var(--color-bg-hover)]/50 border border-[var(--color-border)] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[var(--color-border)]">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Final RCA Entries</h3>
              <p className="text-[var(--color-text-secondary)] text-sm">{entries.length} entries</p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="h-8 w-8 text-pink-400 animate-spin" />
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[var(--color-text-secondary)]">
                <FileSearch className="h-12 w-12 mb-4 opacity-50" />
                <p>No Final RCA entries found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Issue ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Summary</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Severity</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">BU</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Issue Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Prelim RCA</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-amber-300 uppercase">Target Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Final RCA</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Biz Days</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">SLA</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--color-text-tertiary)] uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-gray-700/30">
                        <td className="px-4 py-3 text-sm font-medium text-blue-400">{entry.issueId}</td>
                        <td className="px-4 py-3 text-sm text-gray-200 max-w-xs truncate">{entry.summary}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            entry.severity === 'S1' ? 'bg-red-900/50 text-red-300' : 'bg-orange-900/50 text-orange-300'
                          }`}>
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
                        <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">{formatDateTime(entry.issueDateTime)}</td>
                        <td className="px-4 py-3 text-sm text-cyan-300">{formatDateTime(entry.preliminaryRCADateTime)}</td>
                        <td className="px-4 py-3 text-sm font-medium text-amber-400">
                          {new Date(entry.targetDeliveryDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3 text-sm text-[var(--color-text-tertiary)]">
                          {entry.status === 'pending' ? (
                            <span className="text-amber-400">Pending</span>
                          ) : (
                            formatDateTime(entry.finalRCADateTime)
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-sm font-medium ${
                            entry.businessDaysToDeliver === null ? 'text-amber-400' :
                            entry.businessDaysToDeliver <= 7 ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {entry.businessDaysToDeliver ?? '-'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {entry.status === 'pending' ? (
                            <Hourglass className="h-5 w-5 text-amber-400 mx-auto" />
                          ) : entry.slaStatus === 'met' ? (
                            <CheckCircle className="h-5 w-5 text-green-400 mx-auto" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-400 mx-auto" />
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {entry.status === 'pending' && (
                              <button
                                onClick={() => handleDeliverClick(entry)}
                                className="text-pink-400 hover:text-pink-300"
                                title="Mark as Delivered"
                              >
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleEdit(entry)}
                              className="text-blue-400 hover:text-blue-300"
                              title="Edit Entry"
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
        </>
      )}

      {/* Deliver Form Modal */}
      {showDeliverForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                <ArrowRight className="h-5 w-5 text-pink-400" />
                Mark Final RCA as Delivered
              </h2>
              <button onClick={() => setShowDeliverForm(false)} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleDeliverSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                  Final RCA Delivery Date/Time *
                </label>
                <input
                  type="datetime-local"
                  value={deliverFormData.finalRCADateTime}
                  onChange={(e) => setDeliverFormData(prev => ({ ...prev, finalRCADateTime: e.target.value }))}
                  required
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  value={deliverFormData.notes}
                  onChange={(e) => setDeliverFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  placeholder="Additional notes about the Final RCA"
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:border-pink-500 resize-none"
                />
              </div>

              {/* SLA Preview */}
              {deliverFormData.finalRCADateTime && (
                <div className="bg-gray-700/50 border border-[var(--color-border-light)] rounded-lg p-4">
                  <h4 className="text-sm font-medium text-[var(--color-text-tertiary)] mb-2">SLA Preview</h4>
                  {(() => {
                    const entry = entries.find(e => e.id === deliverFormData.id) || allEntries.find(e => e.id === deliverFormData.id);
                    if (!entry) return null;
                    const businessDays = calculatePreviewBusinessDays(entry.preliminaryRCADateTime, deliverFormData.finalRCADateTime);
                    const isMet = businessDays <= 7;
                    return (
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">Business Days:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {businessDays}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">SLA Status:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {isMet ? '✓ Met (≤7 days)' : '✗ Breached (>7 days)'}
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
                  onClick={() => setShowDeliverForm(false)}
                  className="px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-4 py-2 bg-pink-600 text-[var(--color-text-primary)] rounded-lg hover:bg-pink-500 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {submitting ? 'Saving...' : 'Mark Delivered'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Form Modal */}
      {showEditForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-blue-400" />
                Edit Final RCA Entry
              </h2>
              <button onClick={() => setShowEditForm(false)} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Issue ID *</label>
                  <input
                    type="text"
                    value={editFormData.issueId}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, issueId: e.target.value }))}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Summary *</label>
                  <input
                    type="text"
                    value={editFormData.summary}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, summary: e.target.value }))}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Severity *</label>
                  <select
                    value={editFormData.severity}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, severity: e.target.value as Severity }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="S1">S1 (Critical)</option>
                    <option value="S2">S2 (High)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Business Unit *</label>
                  <select
                    value={editFormData.businessUnit}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, businessUnit: e.target.value as BusinessUnit }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="DC">DC (Dominica)</option>
                    <option value="JAM">JAM (Jamaica)</option>
                    <option value="BAR">BAR (Barbados)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Status *</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, status: e.target.value as 'pending' | 'delivered' }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="pending">Pending</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Issue Date/Time *</label>
                  <input
                    type="datetime-local"
                    value={editFormData.issueDateTime}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, issueDateTime: e.target.value }))}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Preliminary RCA Date/Time *</label>
                  <input
                    type="datetime-local"
                    value={editFormData.preliminaryRCADateTime}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, preliminaryRCADateTime: e.target.value }))}
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {editFormData.status === 'delivered' && (
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Final RCA Date/Time *</label>
                  <input
                    type="datetime-local"
                    value={editFormData.finalRCADateTime}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, finalRCADateTime: e.target.value }))}
                    required={editFormData.status === 'delivered'}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-tertiary)] mb-1">Notes</label>
                <textarea
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* SLA Preview */}
              {editFormData.status === 'delivered' && editFormData.preliminaryRCADateTime && editFormData.finalRCADateTime && (
                <div className="bg-surface-strong p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">SLA Calculation Preview</h4>
                  {(() => {
                    const businessDays = calculatePreviewBusinessDays(editFormData.preliminaryRCADateTime, editFormData.finalRCADateTime);
                    const isMet = businessDays <= 7;
                    return (
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">Business Days:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {businessDays}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--color-text-secondary)] text-sm">SLA Status:</span>
                          <span className={`ml-2 font-bold ${isMet ? 'text-green-400' : 'text-red-400'}`}>
                            {isMet ? '✓ Met (≤7 days)' : '✗ Breached (>7 days)'}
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
                  onClick={() => setShowEditForm(false)}
                  className="px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-[var(--color-text-primary)] rounded-lg hover:bg-blue-500 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {submitting ? 'Saving...' : 'Update Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="bg-pink-900/20 border border-pink-700/50 rounded-lg p-4">
        <h4 className="text-pink-300 font-medium mb-2 flex items-center gap-2">
          <Link2 className="h-5 w-5" />
          Final RCA KPI Guidelines
        </h4>
        <ul className="text-pink-200/80 text-sm space-y-1">
          <li>• <strong>Target SLA:</strong> Deliver Final RCA within 7 business days of Preliminary RCA delivery</li>
          <li>• <strong>Link:</strong> Each Final RCA is linked to a corresponding Preliminary RCA entry</li>
          <li>• <strong>Business Days:</strong> Counted from Preliminary RCA delivery date, weekends (Sat/Sun) excluded</li>
          <li>• <strong>S1 (Critical):</strong> Production down, major impact on business operations</li>
          <li>• <strong>S2 (High):</strong> Significant degradation, workaround may be available</li>
          <li>• <strong>Compliance Target:</strong> ≥ 90% RCAs delivered within SLA</li>
        </ul>
      </div>
    </div>
  );
}

