'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import TrendChart from '@/components/TrendChart';
import ChartCard from '@/components/ChartCard';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { getKPIById } from '@/data/kpi-definitions';
import { getKPIValue } from '@/data/sample-data';
import { cn, getStatusBgClass, fetchJson } from '@/lib/utils';
import { downloadElementAsImage } from '@/lib/chart-download';
import { useChartPalette } from '@/lib/chart-theme';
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
  Info,
  Building2,
  FileCheck,
  Users,
  RefreshCw,
  Hash,
  Repeat,
  XCircle,
  CalendarCheck,
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  Download,
  Check,
  Loader2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LabelList,
  LineChart,
  Line,
  ReferenceLine,
} from 'recharts';

// Interface for invoice detail by market
interface InvoiceDetailRecord {
  month: string;
  monthLabel: string;
  accountsInvoiced: number;
  accountsFirstIteration: number;
  numberOfIterations: number;
  numberOfRejects: number;
  rejectDeliveryDate: string;
  successRate: number;
}

interface MarketData {
  name: string;
  description: string;
  data: InvoiceDetailRecord[];
}

type ViewMode = 'summary' | 'dc-detail' | 'anu-detail' | 'comparison';

export default function CorrectInvoicesPage() {
  const ch = useChartPalette();
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dcData, setDcData] = useState<InvoiceDetailRecord[]>([]);
  const [anuData, setAnuData] = useState<InvoiceDetailRecord[]>([]);
  const [editingRow, setEditingRow] = useState<{ market: string; month: string } | null>(null);
  const [editForm, setEditForm] = useState<InvoiceDetailRecord | null>(null);
  const [mounted, setMounted] = useState(false);

  const definition = useMemo(() => getKPIById('correct-invoices'), []);
  const value = useMemo(() => getKPIValue('correct-invoices'), []);

  // Fix hydration mismatch - only render dates on client
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch data from API
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchJson('/api/kpi/correct-invoices');
      
      if (result.success) {
        setDcData(result.data.dcM20BC.data);
        setAnuData(result.data.anuM01BC.data);
      }
    } catch (error) {
      console.error('Failed to fetch correct invoices data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!value?.dataPoints) return null;
    const dataPoints = value.dataPoints;
    const values = dataPoints.map(d => d.value);
    
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const latest = values[values.length - 1];
    const previous = values[values.length - 2];
    const monthOverMonth = ((latest - previous) / previous * 100);
    
    const meetingTarget = dataPoints.filter(d => d.value >= d.target).length;
    
    return {
      average: avg.toFixed(2),
      min: min.toFixed(2),
      max: max.toFixed(2),
      monthOverMonth: monthOverMonth.toFixed(1),
      meetingTarget,
      totalMonths: dataPoints.length,
    };
  }, [value?.dataPoints]);

  // Combined chart data
  const combinedChartData = useMemo(() => {
    return dcData.map((dc, index) => ({
      month: dc.monthLabel,
      dcAccounts: dc.accountsInvoiced,
      anuAccounts: anuData[index]?.accountsInvoiced || 0,
      dcSuccessRate: dc.successRate,
      anuSuccessRate: anuData[index]?.successRate || 0,
      dcRejects: dc.numberOfRejects,
      anuRejects: anuData[index]?.numberOfRejects || 0,
    }));
  }, [dcData, anuData]);

  // Latest summary
  const latestDC = dcData[dcData.length - 1];
  const latestANU = anuData[anuData.length - 1];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent': return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case 'good': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-400" />;
      default: return <Clock className="w-5 h-5 text-[var(--color-text-secondary)]" />;
    }
  };

  const viewModeOptions: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'summary', icon: <BarChart3 className="w-4 h-4" />, label: 'Summary' },
    { mode: 'dc-detail', icon: <Building2 className="w-4 h-4" />, label: 'DC-M20BC' },
    { mode: 'anu-detail', icon: <Users className="w-4 h-4" />, label: 'ANU-M01BC' },
    { mode: 'comparison', icon: <Table className="w-4 h-4" />, label: 'Comparison' },
  ];

  // Start editing a row
  const startEdit = (market: string, row: InvoiceDetailRecord) => {
    setEditingRow({ market, month: row.month });
    setEditForm({ ...row });
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingRow(null);
    setEditForm(null);
  };

  // Save edited row
  const saveEdit = async () => {
    if (!editingRow || !editForm) return;
    
    setSaving(true);
    try {
      const result = await fetchJson('/api/kpi/correct-invoices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market: editingRow.market,
          month: editingRow.month,
          updates: editForm,
        }),
      });
      
      if (result.success) {
        // Refresh data
        await fetchData();
        cancelEdit();
      } else {
        alert(`Failed to save: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to save:', error);
      alert('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  // Update edit form field
  const updateEditField = (field: keyof InvoiceDetailRecord, value: string | number) => {
    if (!editForm) return;
    setEditForm({ ...editForm, [field]: value });
  };

  if (!definition || !value) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">KPI Not Found</h2>
        <Link href="/" className="flex items-center gap-2 px-4 py-2 bg-violet-500 text-white rounded-lg">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // Render detail table for a market with inline editing
  const renderDetailTable = (data: InvoiceDetailRecord[], marketKey: string, marketName: string, marketColor: string) => (
    <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
      <div className="p-6 border-b border-[var(--color-border-subtle)]" style={{ background: `linear-gradient(135deg, ${marketColor}20 0%, transparent 60%)` }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
              <Building2 className="w-5 h-5" style={{ color: marketColor }} />
              {marketName} - Invoice Details
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Monthly billing cycle invoice breakdown - Click edit icon to modify</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <Edit3 className="w-4 h-4" />
            <span>Editable</span>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--color-control-border)]">
              <th className="px-4 py-4 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Month
                </div>
              </th>
              <th className="px-4 py-4 text-right text-xs font-semibold text-cyan-400 uppercase">
                <div className="flex items-center justify-end gap-2">
                  <Hash className="w-4 h-4" />
                  Accounts Invoiced
                </div>
              </th>
              <th className="px-4 py-4 text-right text-xs font-semibold text-emerald-400 uppercase">
                <div className="flex items-center justify-end gap-2">
                  <FileCheck className="w-4 h-4" />
                  First Iteration
                </div>
              </th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-amber-400 uppercase">
                <div className="flex items-center justify-center gap-2">
                  <Repeat className="w-4 h-4" />
                  Iterations
                </div>
              </th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-red-400 uppercase">
                <div className="flex items-center justify-center gap-2">
                  <XCircle className="w-4 h-4" />
                  Rejects
                </div>
              </th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-violet-400 uppercase">
                <div className="flex items-center justify-center gap-2">
                  <CalendarCheck className="w-4 h-4" />
                  Reject Delivery Date
                </div>
              </th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Success Rate</th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {data.slice().reverse().map((row, index) => {
              const isEditing = editingRow?.market === marketKey && editingRow?.month === row.month;
              
              return (
                <tr key={row.month} className={cn(
                  "hover:bg-[var(--color-control-bg)] transition-colors",
                  index === 0 && "bg-emerald-500/10",
                  isEditing && "bg-amber-500/10"
                )}>
                  <td className="px-4 py-4">
                    <span className="text-sm font-medium text-[var(--color-text-primary)]">{row.monthLabel}</span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    {isEditing ? (
                      <input
                        type="number"
                        value={editForm?.accountsInvoiced || ''}
                        onChange={(e) => updateEditField('accountsInvoiced', parseInt(e.target.value) || 0)}
                        className="w-28 px-2 py-1 text-sm text-right bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-cyan-400 focus:outline-none focus:border-cyan-400"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-cyan-400">{row.accountsInvoiced.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right">
                    {isEditing ? (
                      <input
                        type="number"
                        value={editForm?.accountsFirstIteration || ''}
                        onChange={(e) => updateEditField('accountsFirstIteration', parseInt(e.target.value) || 0)}
                        className="w-28 px-2 py-1 text-sm text-right bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-emerald-400 focus:outline-none focus:border-emerald-400"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-emerald-400">{row.accountsFirstIteration.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isEditing ? (
                      <input
                        type="number"
                        value={editForm?.numberOfIterations || ''}
                        onChange={(e) => updateEditField('numberOfIterations', parseInt(e.target.value) || 0)}
                        className="w-16 px-2 py-1 text-sm text-center bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-amber-400 focus:outline-none focus:border-amber-400"
                      />
                    ) : (
                      <span className={cn(
                        "inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold",
                        row.numberOfIterations <= 2 ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
                      )}>
                        {row.numberOfIterations}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isEditing ? (
                      <input
                        type="number"
                        value={editForm?.numberOfRejects || ''}
                        onChange={(e) => updateEditField('numberOfRejects', parseInt(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-sm text-center bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-red-400 focus:outline-none focus:border-red-400"
                      />
                    ) : (
                      <span className={cn(
                        "inline-flex items-center justify-center px-3 py-1 rounded-lg text-sm font-bold",
                        row.numberOfRejects < 100 ? "bg-emerald-500/20 text-emerald-400" : 
                        row.numberOfRejects < 200 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"
                      )}>
                        {row.numberOfRejects}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isEditing ? (
                      <input
                        type="date"
                        value={editForm?.rejectDeliveryDate || ''}
                        onChange={(e) => updateEditField('rejectDeliveryDate', e.target.value)}
                        className="px-2 py-1 text-sm bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-violet-400 focus:outline-none focus:border-violet-400"
                      />
                    ) : (
                      <span className="text-sm font-medium text-violet-400">
                        {new Date(row.rejectDeliveryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.1"
                        value={editForm?.successRate || ''}
                        onChange={(e) => updateEditField('successRate', parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-sm text-center bg-[var(--color-control-hover)] border border-[var(--color-border-light)] rounded text-[var(--color-text-primary)] focus:outline-none focus:border-white"
                      />
                    ) : (
                      <span className={cn(
                        "inline-flex items-center justify-center px-3 py-1 rounded-lg text-sm font-bold",
                        row.successRate >= 98 ? "bg-emerald-500/20 text-emerald-400" :
                        row.successRate >= 93 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"
                      )}>
                        {row.successRate}%
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isEditing ? (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={saveEdit}
                          disabled={saving}
                          className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                          title="Save"
                        >
                          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={cancelEdit}
                          disabled={saving}
                          className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(marketKey, row)}
                        className="p-1.5 rounded-lg bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title={definition.name}
        subtitle={definition.description}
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
              {viewModeOptions.map((option) => (
                <button
                  key={option.mode}
                  onClick={() => setViewMode(option.mode)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                    viewMode === option.mode
                      ? "bg-amber-500 text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                  )}
                >
                  {option.icon}
                  <span className="hidden sm:inline">{option.label}</span>
                </button>
              ))}
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-light)] transition-all disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Data file info */}
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm flex items-center gap-2">
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>
            Data is stored in <code className="px-1.5 py-0.5 bg-blue-500/20 rounded text-xs font-mono">data/correct-invoices-data.json</code> - 
            You can edit directly in the file or use the inline edit buttons below.
          </span>
        </div>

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
          <div className="flex items-center justify-between flex-wrap gap-4">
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
                {mounted ? new Date(value.lastUpdated).toLocaleString() : '—'}
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
          </div>
        ) : (
          <>
            {/* Summary View */}
            {viewMode === 'summary' && latestDC && latestANU && (
              <>
                {/* Key Metrics Grid */}
                <ChartDownloadWrapper filename="correct-invoices-summary" className="rounded-xl">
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
                        <span className="text-lg text-[var(--color-text-secondary)]">%</span>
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
                        ≥ {value.target}
                        <span className="text-lg text-[var(--color-text-secondary)]">%</span>
                      </p>
                    </div>

                    <div className="p-5 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={cn(
                          "p-2 rounded-lg",
                          value.trend === 'up' ? 'bg-emerald-500/20' : 'bg-red-500/20'
                        )}>
                          {value.trend === 'up' ? (
                            <TrendingUp className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <TrendingDown className="w-5 h-5 text-red-400" />
                          )}
                        </div>
                        <span className="text-sm text-[var(--color-text-secondary)]">Trend</span>
                      </div>
                      <p className={cn(
                        "text-3xl font-bold",
                        value.trend === 'up' ? 'text-emerald-400' : 'text-red-400'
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
                        {stats?.meetingTarget}
                        <span className="text-lg text-[var(--color-text-secondary)]"> / {stats?.totalMonths}</span>
                      </p>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-violet-400" />
                      6-Month Performance Trend
                    </h3>
                    <TrendChart 
                      definition={definition}
                      dataPoints={value.dataPoints}
                      height={280}
                    />
                  </div>

                  <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-teal-400" />
                      Statistics
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">6-Month Average</span>
                        <span className="text-lg font-semibold text-[var(--color-text-primary)]">{stats?.average}%</span>
                      </div>
                      <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">Minimum</span>
                        <span className="text-lg font-semibold text-red-400">{stats?.min}%</span>
                      </div>
                      <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">Maximum</span>
                        <span className="text-lg font-semibold text-emerald-400">{stats?.max}%</span>
                      </div>
                      <div className="flex justify-between items-center py-3 border-b border-[var(--color-border-subtle)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">Month-over-Month</span>
                        <span className={cn(
                          "text-lg font-semibold",
                          parseFloat(stats?.monthOverMonth || '0') >= 0 ? 'text-emerald-400' : 'text-red-400'
                        )}>
                          {parseFloat(stats?.monthOverMonth || '0') >= 0 ? '+' : ''}{stats?.monthOverMonth}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-3">
                        <span className="text-sm text-[var(--color-text-secondary)]">Weight</span>
                        <span className="text-lg font-semibold text-violet-400">{definition.weight}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Market Summary Cards */}
                <ChartDownloadWrapper filename="correct-invoices-market-summary" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* DC-M20BC Summary */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">DC-M20BC</h3>
                          <p className="text-xs text-[var(--color-text-secondary)]">Dutch Caribbean - M20 Bill Cycle</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Accounts Invoiced</p>
                          <p className="text-2xl font-bold text-emerald-400">{latestDC.accountsInvoiced.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">First Iteration</p>
                          <p className="text-2xl font-bold text-[var(--color-text-primary)]">{latestDC.accountsFirstIteration.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Iterations</p>
                          <p className="text-2xl font-bold text-amber-400">{latestDC.numberOfIterations}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Rejects</p>
                          <p className="text-2xl font-bold text-red-400">{latestDC.numberOfRejects}</p>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-[var(--color-control-border)] flex items-center justify-between">
                        <span className="text-sm text-[var(--color-text-secondary)]">Success Rate</span>
                        <span className="text-xl font-bold text-emerald-400">{latestDC.successRate}%</span>
                      </div>
                    </div>

                    {/* ANU-M01BC Summary */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">ANU-M01BC</h3>
                          <p className="text-xs text-[var(--color-text-secondary)]">Antigua - M01 Bill Cycle</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Accounts Invoiced</p>
                          <p className="text-2xl font-bold text-blue-400">{latestANU.accountsInvoiced.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">First Iteration</p>
                          <p className="text-2xl font-bold text-[var(--color-text-primary)]">{latestANU.accountsFirstIteration.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Iterations</p>
                          <p className="text-2xl font-bold text-amber-400">{latestANU.numberOfIterations}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--color-text-secondary)]">Rejects</p>
                          <p className="text-2xl font-bold text-red-400">{latestANU.numberOfRejects}</p>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-[var(--color-control-border)] flex items-center justify-between">
                        <span className="text-sm text-[var(--color-text-secondary)]">Success Rate</span>
                        <span className="text-xl font-bold text-blue-400">{latestANU.successRate}%</span>
                      </div>
                    </div>
                  </div>
                </ChartDownloadWrapper>
              </>
            )}

            {/* DC-M20BC Detail View */}
            {viewMode === 'dc-detail' && (
              <>
                {renderDetailTable(dcData, 'dcM20BC', 'DC-M20BC', '#10b981')}
                
                {/* DC Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartCard
                    title="Accounts Invoiced Trend"
                    titleIcon={<BarChart3 className="w-5 h-5 text-emerald-400" />}
                    filename="DC-M20BC-Accounts-Invoiced"
                    height="h-72"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dcData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="monthLabel" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                        <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [v.toLocaleString(), 'Accounts']} />
                        <Bar dataKey="accountsInvoiced" fill="#10b981" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="accountsInvoiced" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${(v/1000).toFixed(0)}K`} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>

                  <ChartCard
                    title="Success Rate Trend"
                    titleIcon={<TrendingUp className="w-5 h-5 text-emerald-400" />}
                    filename="DC-M20BC-Success-Rate"
                    height="h-72"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dcData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="monthLabel" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} domain={[95, 100]} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [`${v}%`, 'Success Rate']} />
                        <ReferenceLine y={93} stroke="#f59e0b" strokeDasharray="8 4" label={{ value: 'SLA: 93%', fill: '#f59e0b', fontSize: 11, position: 'right' }} />
                        <Line type="monotone" dataKey="successRate" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 6 }}>
                          <LabelList dataKey="successRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v}%`} />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>
              </>
            )}

            {/* ANU-M01BC Detail View */}
            {viewMode === 'anu-detail' && (
              <>
                {renderDetailTable(anuData, 'anuM01BC', 'ANU-M01BC', '#3b82f6')}
                
                {/* ANU Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartCard
                    title="Accounts Invoiced Trend"
                    titleIcon={<BarChart3 className="w-5 h-5 text-blue-400" />}
                    filename="ANU-M01BC-Accounts-Invoiced"
                    height="h-72"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={anuData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="monthLabel" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                        <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [v.toLocaleString(), 'Accounts']} />
                        <Bar dataKey="accountsInvoiced" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="accountsInvoiced" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${(v/1000).toFixed(1)}K`} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>

                  <ChartCard
                    title="Success Rate Trend"
                    titleIcon={<TrendingUp className="w-5 h-5 text-blue-400" />}
                    filename="ANU-M01BC-Success-Rate"
                    height="h-72"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={anuData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis dataKey="monthLabel" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                        <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} domain={[95, 100]} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [`${v}%`, 'Success Rate']} />
                        <ReferenceLine y={93} stroke="#f59e0b" strokeDasharray="8 4" label={{ value: 'SLA: 93%', fill: '#f59e0b', fontSize: 11, position: 'right' }} />
                        <Line type="monotone" dataKey="successRate" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 6 }}>
                          <LabelList dataKey="successRate" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${v}%`} />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>
              </>
            )}

            {/* Comparison View */}
            {viewMode === 'comparison' && (
              <>
                {/* Combined Accounts Chart */}
                <ChartCard
                  title="Accounts Invoiced Comparison (DC vs ANU)"
                  titleIcon={<BarChart3 className="w-5 h-5 text-violet-400" />}
                  filename="Accounts-Comparison-DC-ANU"
                  height="h-80"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={combinedChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="month" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                      <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [v.toLocaleString(), 'Accounts']} />
                      <Legend />
                      <Bar dataKey="dcAccounts" name="DC-M20BC" fill="#10b981" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="dcAccounts" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${(v/1000).toFixed(0)}K`} />
                      </Bar>
                      <Bar dataKey="anuAccounts" name="ANU-M01BC" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="anuAccounts" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} formatter={(v: number) => `${(v/1000).toFixed(0)}K`} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                {/* Success Rate Comparison */}
                <ChartCard
                  title="Success Rate Comparison"
                  titleIcon={<TrendingUp className="w-5 h-5 text-violet-400" />}
                  filename="Success-Rate-Comparison-DC-ANU"
                  height="h-80"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={combinedChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="month" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                      <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} domain={[95, 100]} tickFormatter={(v) => `${v}%`} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} formatter={(v: number) => [`${v}%`, '']} />
                      <Legend />
                      <ReferenceLine y={93} stroke="#f59e0b" strokeDasharray="8 4" label={{ value: 'SLA: 93%', fill: '#f59e0b', fontSize: 11, position: 'right' }} />
                      <Line type="monotone" dataKey="dcSuccessRate" name="DC-M20BC" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 5 }} />
                      <Line type="monotone" dataKey="anuSuccessRate" name="ANU-M01BC" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>

                {/* Rejects Comparison */}
                <ChartCard
                  title="Rejects Comparison"
                  titleIcon={<XCircle className="w-5 h-5 text-red-400" />}
                  filename="Rejects-Comparison-DC-ANU"
                  height="h-72"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={combinedChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="month" stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                      <YAxis stroke={ch.axis} fontSize={12} tick={{ fill: ch.axis, fontWeight: 600 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1f36', border: '1px solid #333', borderRadius: '8px' }} />
                      <Legend />
                      <Bar dataKey="dcRejects" name="DC-M20BC Rejects" fill="#ef4444" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="dcRejects" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                      </Bar>
                      <Bar dataKey="anuRejects" name="ANU-M01BC Rejects" fill="#f97316" radius={[4, 4, 0, 0]}>
                        <LabelList dataKey="anuRejects" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </>
            )}
          </>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-[var(--color-text-muted)] py-4">
          Sanjeev Babbar - Amdocs © 2026 | Digital COE Gen AI Team
        </div>
      </div>
    </>
  );
}
