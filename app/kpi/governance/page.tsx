'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Plus,
  Trash2,
  Edit,
  RefreshCw,
  ChevronDown,
  Filter,
  BarChart3,
} from 'lucide-react';
import { cn, fetchJson } from '@/lib/utils';
import {
  GovernanceReport,
  ReportDelivery,
  DeliverySummary,
  ReportFrequency,
  ReportCategory,
  DeliveryStatus,
  formatFrequency,
  categoryColors,
  statusColors,
} from '@/lib/governance/types';

type ViewMode = 'registry' | 'weekly' | 'monthly' | 'all';

const frequencyOptions: { value: ReportFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
];

const categoryOptions: { value: ReportCategory; label: string }[] = [
  { value: 'operational', label: 'Operational' },
  { value: 'financial', label: 'Financial' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'performance', label: 'Performance' },
  { value: 'governance', label: 'Governance' },
];

const dayOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

type GovernanceSummaryData = {
  weekly: DeliverySummary;
  monthly: DeliverySummary;
  kpi: number;
  kpiDetails?: {
    kpiPercentage: number;
    periodStart: string;
    periodEnd: string;
    totalDeliveries: number;
    onTimeCount: number;
    delayedCount: number;
    missedCount: number;
    pendingCount: number;
    breachedReports: {
      id: string;
      reportName: string;
      category: string;
      scheduledDate: string;
      status: string;
      deliveredBy: string;
      actualDeliveryDate: string | null;
      comments: string;
    }[];
  };
};

export default function GovernancePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('registry');
  const [reports, setReports] = useState<GovernanceReport[]>([]);
  const [deliveries, setDeliveries] = useState<ReportDelivery[]>([]);
  const [summary, setSummary] = useState<GovernanceSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReportForm, setShowReportForm] = useState(false);
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [editingReport, setEditingReport] = useState<GovernanceReport | null>(null);
  const [editingDelivery, setEditingDelivery] = useState<ReportDelivery | null>(null);
  const [filterCategory, setFilterCategory] = useState<ReportCategory | 'all'>('all');

  // Form state for report
  const [reportForm, setReportForm] = useState({
    reportName: '',
    description: '',
    frequency: 'weekly' as ReportFrequency,
    expectedDeliveryDay: 'Monday',
    category: 'operational' as ReportCategory,
    owner: '',
    recipients: '',
  });

  // Form state for marking/editing delivery
  const [deliveryForm, setDeliveryForm] = useState({
    status: 'pending' as DeliveryStatus,
    actualDeliveryDate: '',
    deliveredBy: '',
    notes: '',
    comments: '',
  });
  const [isEditingDelivery, setIsEditingDelivery] = useState(false);

  useEffect(() => {
    fetchData();
  }, [viewMode]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch reports
      const reportsData = await fetchJson<{ success: boolean; data?: GovernanceReport[] }>(
        '/api/governance?type=reports'
      );
      if (reportsData.success && reportsData.data) {
        setReports(reportsData.data);
      }

      // Fetch summary
      const summaryData = await fetchJson<{ success: boolean; data?: GovernanceSummaryData }>(
        '/api/governance?type=summary'
      );
      if (summaryData.success && summaryData.data) {
        setSummary(summaryData.data);
      }

      // Fetch deliveries based on view
      let deliveriesUrl = '/api/governance?type=deliveries';
      if (viewMode === 'weekly') {
        deliveriesUrl += '&period=weekly';
      } else if (viewMode === 'monthly') {
        deliveriesUrl += '&period=monthly';
      } else if (viewMode === 'all') {
        deliveriesUrl += '&period=all';
      }
      const deliveriesData = await fetchJson<{ success: boolean; data?: ReportDelivery[] }>(deliveriesUrl);
      if (deliveriesData.success && deliveriesData.data) {
        setDeliveries(deliveriesData.data);
      }
    } catch (error) {
      console.error('Error fetching governance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReport = async () => {
    try {
      const response = await fetch('/api/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'report',
          data: {
            ...reportForm,
            recipients: reportForm.recipients.split(',').map(r => r.trim()).filter(r => r),
            status: 'active',
          },
        }),
      });
      
      if (response.ok) {
        setShowReportForm(false);
        resetReportForm();
        fetchData();
      }
    } catch (error) {
      console.error('Error adding report:', error);
    }
  };

  const handleUpdateReport = async () => {
    if (!editingReport) return;
    
    try {
      const response = await fetch(`/api/governance/${editingReport.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'report',
          data: {
            ...reportForm,
            recipients: reportForm.recipients.split(',').map(r => r.trim()).filter(r => r),
          },
        }),
      });
      
      if (response.ok) {
        setEditingReport(null);
        setShowReportForm(false);
        resetReportForm();
        fetchData();
      }
    } catch (error) {
      console.error('Error updating report:', error);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return;
    
    try {
      const response = await fetch(`/api/governance/${id}?type=report`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const handleMarkDelivered = async () => {
    if (!editingDelivery) return;
    
    try {
      const response = await fetch(`/api/governance/${editingDelivery.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'delivery',
          action: 'markDelivered',
          data: deliveryForm,
        }),
      });
      
      if (response.ok) {
        setEditingDelivery(null);
        setShowDeliveryForm(false);
        setIsEditingDelivery(false);
        resetDeliveryForm();
        fetchData();
      }
    } catch (error) {
      console.error('Error marking delivery:', error);
    }
  };

  const handleUpdateDelivery = async () => {
    if (!editingDelivery) return;
    
    try {
      // Use PATCH for all updates
      const response = await fetch('/api/governance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingDelivery.id,
          status: deliveryForm.status,
          actualDeliveryDate: (deliveryForm.status === 'delivered' || deliveryForm.status === 'delayed') 
            ? (deliveryForm.actualDeliveryDate || new Date().toISOString()) 
            : null,
          deliveredBy: deliveryForm.deliveredBy,
          notes: deliveryForm.notes,
          comments: deliveryForm.comments,
        }),
      });
      
      if (response.ok) {
        setEditingDelivery(null);
        setShowDeliveryForm(false);
        setIsEditingDelivery(false);
        resetDeliveryForm();
        fetchData();
      }
    } catch (error) {
      console.error('Error updating delivery:', error);
    }
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!confirm('Are you sure you want to delete this delivery record?')) return;
    
    try {
      const response = await fetch(`/api/governance/${id}?type=delivery`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting delivery:', error);
    }
  };

  const resetReportForm = () => {
    setReportForm({
      reportName: '',
      description: '',
      frequency: 'weekly',
      expectedDeliveryDay: 'Monday',
      category: 'operational',
      owner: '',
      recipients: '',
    });
  };

  const resetDeliveryForm = () => {
    setDeliveryForm({
      status: 'pending',
      actualDeliveryDate: '',
      deliveredBy: '',
      notes: '',
      comments: '',
    });
  };

  const openEditReport = (report: GovernanceReport) => {
    setEditingReport(report);
    setReportForm({
      reportName: report.reportName,
      description: report.description,
      frequency: report.frequency,
      expectedDeliveryDay: report.expectedDeliveryDay,
      category: report.category,
      owner: report.owner,
      recipients: report.recipients.join(', '),
    });
    setShowReportForm(true);
  };

  const openMarkDelivered = (delivery: ReportDelivery) => {
    setEditingDelivery(delivery);
    setIsEditingDelivery(false);
    setDeliveryForm({
      status: 'delivered',
      actualDeliveryDate: new Date().toISOString().slice(0, 16),
      deliveredBy: '',
      notes: '',
      comments: delivery.comments || '',
    });
    setShowDeliveryForm(true);
  };

  const openEditDelivery = (delivery: ReportDelivery) => {
    setEditingDelivery(delivery);
    setIsEditingDelivery(true);
    setDeliveryForm({
      status: delivery.status,
      actualDeliveryDate: delivery.actualDeliveryDate ? delivery.actualDeliveryDate.slice(0, 16) : '',
      deliveredBy: delivery.deliveredBy || '',
      notes: delivery.notes || '',
      comments: delivery.comments || '',
    });
    setShowDeliveryForm(true);
  };

  // Handle direct status change from dropdown
  const handleStatusChange = async (deliveryId: string, newStatus: DeliveryStatus) => {
    try {
      const delivery = deliveries.find(d => d.id === deliveryId);
      const report = delivery ? reports.find(r => r.id === delivery.reportId) : null;
      
      const response = await fetch('/api/governance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: deliveryId,
          status: newStatus,
          deliveredBy: (newStatus === 'delivered' || newStatus === 'delayed') 
            ? (delivery?.deliveredBy || report?.owner || 'System') 
            : '',
          actualDeliveryDate: (newStatus === 'delivered' || newStatus === 'delayed') 
            ? new Date().toISOString() 
            : null,
        }),
      });
      
      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const getStatusIcon = (status: DeliveryStatus) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'delayed':
        return <AlertCircle className="w-4 h-4 text-amber-400" />;
      case 'missed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-[var(--color-text-secondary)]" />;
    }
  };

  const filteredDeliveries = filterCategory === 'all'
    ? deliveries
    : deliveries.filter(d => d.category === filterCategory);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
            <FileText className="w-7 h-7 text-amber-400" />
            Governance Report Tracking
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1">Track and manage governance report deliveries</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] hover:bg-[var(--color-control-hover)] transition-colors"
        >
          <RefreshCw className={cn("w-5 h-5 text-[var(--color-text-secondary)]", loading && "animate-spin")} />
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-amber-300 text-sm">Governance KPI</span>
              <BarChart3 className="w-5 h-5 text-amber-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-[var(--color-text-primary)]">{summary.kpi}%</div>
            <div className="text-xs text-[var(--color-text-secondary)] mt-1">Last 30 days on-time delivery</div>
          </div>
          
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl p-4">
            <div className="text-[var(--color-text-secondary)] text-sm">Weekly Summary</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[var(--color-text-primary)]">{summary.weekly.delivered}</span>
              <span className="text-[var(--color-text-secondary)]">/ {summary.weekly.totalScheduled}</span>
            </div>
            <div className="text-xs text-green-400 mt-1">{summary.weekly.onTimePercentage}% on-time</div>
          </div>
          
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl p-4">
            <div className="text-[var(--color-text-secondary)] text-sm">Monthly Summary</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[var(--color-text-primary)]">{summary.monthly.delivered}</span>
              <span className="text-[var(--color-text-secondary)]">/ {summary.monthly.totalScheduled}</span>
            </div>
            <div className="text-xs text-green-400 mt-1">{summary.monthly.onTimePercentage}% on-time</div>
          </div>
          
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl p-4">
            <div className="text-[var(--color-text-secondary)] text-sm">Active Reports</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
              {reports.filter(r => r.status === 'active').length}
            </div>
            <div className="text-xs text-[var(--color-text-secondary)] mt-1">
              {reports.filter(r => r.frequency === 'weekly').length} weekly, {' '}
              {reports.filter(r => r.frequency === 'monthly').length} monthly
            </div>
          </div>
        </div>
      )}

      {/* KPI Breakdown & Breach Report */}
      {summary?.kpiDetails && (
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-400" />
              KPI Breakdown (Last 30 Days)
            </h2>
            <div className="text-xs text-[var(--color-text-muted)]">
              {new Date(summary.kpiDetails.periodStart).toLocaleDateString()} - {new Date(summary.kpiDetails.periodEnd).toLocaleDateString()}
            </div>
          </div>
          
          {/* KPI Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
            <div className="bg-[var(--color-control-bg)] rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-[var(--color-text-primary)]">{summary.kpiDetails.totalDeliveries}</div>
              <div className="text-xs text-[var(--color-text-secondary)]">Total Scheduled</div>
            </div>
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-green-400">{summary.kpiDetails.onTimeCount}</div>
              <div className="text-xs text-green-400/70">On-Time ✓</div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-amber-400">{summary.kpiDetails.delayedCount}</div>
              <div className="text-xs text-amber-400/70">Delayed</div>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-red-400">{summary.kpiDetails.missedCount}</div>
              <div className="text-xs text-red-400/70">Missed</div>
            </div>
            <div className="bg-gray-500/10 border border-gray-500/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-[var(--color-text-secondary)]">{summary.kpiDetails.pendingCount}</div>
              <div className="text-xs text-[var(--color-text-secondary)]/70">Pending</div>
            </div>
          </div>

          {/* KPI Formula */}
          <div className="bg-[var(--color-control-bg)] rounded-lg p-3 mb-5">
            <div className="text-xs text-[var(--color-text-secondary)] mb-2">KPI Calculation:</div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-white font-mono">
                KPI = ({summary.kpiDetails.onTimeCount} on-time / {summary.kpiDetails.totalDeliveries} total) × 100 = 
              </span>
              <span className={cn(
                "font-bold text-lg",
                summary.kpiDetails.kpiPercentage >= 95 ? "text-green-400" :
                summary.kpiDetails.kpiPercentage >= 80 ? "text-amber-400" : "text-red-400"
              )}>
                {summary.kpiDetails.kpiPercentage}%
              </span>
            </div>
          </div>
          
          {/* Breach Report Table */}
          {summary.kpiDetails.breachedReports.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-red-400 mb-3 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                Breach Report ({summary.kpiDetails.breachedReports.length} report{summary.kpiDetails.breachedReports.length > 1 ? 's' : ''} not delivered on-time)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-control-border)] bg-red-500/5">
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Report Name</th>
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Category</th>
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Scheduled Date</th>
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Status</th>
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Actual Delivery</th>
                      <th className="text-left px-3 py-2 text-[var(--color-text-secondary)] font-medium">Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.kpiDetails.breachedReports.map(breach => (
                      <tr key={breach.id} className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]">
                        <td className="px-3 py-2 text-[var(--color-text-primary)]">{breach.reportName}</td>
                        <td className="px-3 py-2">
                          <span
                            className="px-2 py-0.5 rounded-full text-xs font-medium"
                            style={{ backgroundColor: `${categoryColors[breach.category as ReportCategory]}20`, color: categoryColors[breach.category as ReportCategory] }}
                          >
                            {breach.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[var(--color-text-tertiary)]">
                          {new Date(breach.scheduledDate).toLocaleDateString('en-US', { 
                            weekday: 'short', month: 'short', day: 'numeric' 
                          })}
                        </td>
                        <td className="px-3 py-2">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-xs font-medium",
                            breach.status === 'delayed' && "bg-amber-500/20 text-amber-400",
                            breach.status === 'missed' && "bg-red-500/20 text-red-400",
                            breach.status === 'pending' && "bg-gray-500/20 text-[var(--color-text-secondary)]"
                          )}>
                            {breach.status === 'delayed' ? '⚠ Delayed' : 
                             breach.status === 'missed' ? '✗ Missed' : '⏳ Pending'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[var(--color-text-tertiary)]">
                          {breach.actualDeliveryDate 
                            ? new Date(breach.actualDeliveryDate).toLocaleDateString('en-US', { 
                                weekday: 'short', month: 'short', day: 'numeric' 
                              })
                            : '-'}
                        </td>
                        <td className="px-3 py-2 text-[var(--color-text-secondary)] max-w-[200px] truncate" title={breach.comments}>
                          {breach.comments || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-green-400 flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>All reports delivered on-time! 100% compliance.</span>
            </div>
          )}
        </div>
      )}

      {/* View Tabs */}
      <div className="flex items-center gap-4 border-b border-[var(--color-control-border)] pb-4">
        <div className="flex bg-[var(--color-control-bg)] rounded-lg p-1">
          {[
            { id: 'registry', label: 'Report Registry', icon: FileText },
            { id: 'weekly', label: 'Weekly Tracker', icon: Calendar },
            { id: 'monthly', label: 'Monthly Tracker', icon: Calendar },
            { id: 'all', label: 'All Deliveries', icon: Clock },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id as ViewMode)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                viewMode === tab.id
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {viewMode !== 'registry' && (
          <div className="ml-auto flex items-center gap-2">
            <Filter className="w-4 h-4 text-[var(--color-text-secondary)]" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as ReportCategory | 'all')}
              className="bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-3 py-1.5 text-sm text-[var(--color-text-primary)] focus:outline-none"
            >
              <option value="all" className="bg-[var(--color-bg-hover)]">All Categories</option>
              {categoryOptions.map(opt => (
                <option key={opt.value} value={opt.value} className="bg-[var(--color-bg-hover)]">{opt.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Content based on view */}
      {viewMode === 'registry' ? (
        /* Report Registry View */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Report Registry</h2>
            <button
              onClick={() => {
                resetReportForm();
                setEditingReport(null);
                setShowReportForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Report
            </button>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-control-border)] bg-[var(--color-control-bg)]">
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Report Name</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Category</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Frequency</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Owner</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Status</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(report => (
                  <tr key={report.id} className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]">
                    <td className="px-4 py-3">
                      <div className="text-white font-medium">{report.reportName}</div>
                      <div className="text-[var(--color-text-muted)] text-xs">{report.description}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-1 rounded-full text-xs font-medium"
                        style={{ backgroundColor: `${categoryColors[report.category]}20`, color: categoryColors[report.category] }}
                      >
                        {report.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-tertiary)] text-sm">
                      {formatFrequency(report.frequency, report.expectedDeliveryDay)}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-tertiary)] text-sm">{report.owner}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-xs font-medium",
                        report.status === 'active' 
                          ? "bg-green-500/20 text-green-400"
                          : "bg-gray-500/20 text-[var(--color-text-secondary)]"
                      )}>
                        {report.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditReport(report)}
                          className="p-1.5 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteReport(report.id)}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-[var(--color-text-secondary)] hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                      No reports found. Add your first report above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Delivery Tracker View */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              {viewMode === 'weekly' && 'This Week\'s Deliveries'}
              {viewMode === 'monthly' && 'This Month\'s Deliveries'}
              {viewMode === 'all' && 'All Delivery History'}
            </h2>
            <div className="text-sm text-[var(--color-text-secondary)]">
              {filteredDeliveries.length} delivery records
            </div>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-control-border)] rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-control-border)] bg-[var(--color-control-bg)]">
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Report</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Category</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Scheduled</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Delivered</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Delivered By</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Comments</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeliveries.map(delivery => (
                  <tr key={delivery.id} className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]">
                    <td className="px-4 py-3">
                      <div className="text-white font-medium">{delivery.reportName}</div>
                      <div className="text-[var(--color-text-muted)] text-xs">{delivery.frequency}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-1 rounded-full text-xs font-medium"
                        style={{ backgroundColor: `${categoryColors[delivery.category]}20`, color: categoryColors[delivery.category] }}
                      >
                        {delivery.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-tertiary)] text-sm">
                      {new Date(delivery.scheduledDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-tertiary)] text-sm">
                      {delivery.actualDeliveryDate
                        ? new Date(delivery.actualDeliveryDate).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={delivery.status}
                        onChange={(e) => handleStatusChange(delivery.id, e.target.value as DeliveryStatus)}
                        className={cn(
                          "px-2 py-1 rounded-lg text-xs font-medium border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500",
                          delivery.status === 'delivered' && "bg-green-500/20 text-green-400",
                          delivery.status === 'delayed' && "bg-amber-500/20 text-amber-400",
                          delivery.status === 'missed' && "bg-red-500/20 text-red-400",
                          delivery.status === 'pending' && "bg-gray-500/20 text-[var(--color-text-secondary)]"
                        )}
                      >
                        <option value="pending" className="bg-[var(--color-bg-hover)] text-[var(--color-text-secondary)]">Pending</option>
                        <option value="delivered" className="bg-[var(--color-bg-hover)] text-green-400">Delivered</option>
                        <option value="delayed" className="bg-[var(--color-bg-hover)] text-amber-400">Delayed</option>
                        <option value="missed" className="bg-[var(--color-bg-hover)] text-red-400">Not Delivered</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-tertiary)] text-sm">
                      {delivery.deliveredBy || '-'}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)] text-sm max-w-[150px] truncate" title={delivery.comments || ''}>
                      {delivery.comments || '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditDelivery(delivery)}
                          className="p-1.5 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                          title="Edit delivery details"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteDelivery(delivery.id)}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-[var(--color-text-secondary)] hover:text-red-400 transition-colors"
                          title="Delete delivery"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDeliveries.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                      No deliveries found for this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Report Modal */}
      {showReportForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">
              {editingReport ? 'Edit Report' : 'Add New Report'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Report Name *</label>
                <input
                  type="text"
                  value={reportForm.reportName}
                  onChange={(e) => setReportForm({ ...reportForm, reportName: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="e.g., Weekly Operations Summary"
                />
              </div>
              
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Description</label>
                <input
                  type="text"
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="Brief description of the report"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Frequency *</label>
                  <select
                    value={reportForm.frequency}
                    onChange={(e) => setReportForm({ ...reportForm, frequency: e.target.value as ReportFrequency })}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                  >
                    {frequencyOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Expected Delivery Day *</label>
                  {reportForm.frequency === 'weekly' ? (
                    <select
                      value={reportForm.expectedDeliveryDay}
                      onChange={(e) => setReportForm({ ...reportForm, expectedDeliveryDay: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                    >
                      {dayOptions.map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={reportForm.expectedDeliveryDay}
                      onChange={(e) => setReportForm({ ...reportForm, expectedDeliveryDay: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                      placeholder="e.g., 1, 15, Last"
                    />
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Category *</label>
                  <select
                    value={reportForm.category}
                    onChange={(e) => setReportForm({ ...reportForm, category: e.target.value as ReportCategory })}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                  >
                    {categoryOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Owner *</label>
                  <input
                    type="text"
                    value={reportForm.owner}
                    onChange={(e) => setReportForm({ ...reportForm, owner: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                    placeholder="e.g., Operations Team"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Recipients (comma-separated)</label>
                <input
                  type="text"
                  value={reportForm.recipients}
                  onChange={(e) => setReportForm({ ...reportForm, recipients: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none"
                  placeholder="e.g., team@company.com, manager@company.com"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowReportForm(false);
                  setEditingReport(null);
                  resetReportForm();
                }}
                className="px-4 py-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={editingReport ? handleUpdateReport : handleAddReport}
                disabled={!reportForm.reportName || !reportForm.owner}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingReport ? 'Update Report' : 'Add Report'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Delivered / Edit Delivery Modal */}
      {showDeliveryForm && editingDelivery && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--color-bg-hover)] border border-[var(--color-border)] rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
              {isEditingDelivery ? 'Edit Delivery Record' : 'Mark as Delivered'}
            </h3>
            <p className="text-[var(--color-text-secondary)] text-sm mb-4">{editingDelivery.reportName}</p>
            
            <div className="space-y-4">
              {/* Status Dropdown */}
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Status *</label>
                <select
                  value={deliveryForm.status}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, status: e.target.value as DeliveryStatus })}
                  className={cn(
                    "w-full px-3 py-2 rounded-lg border border-[var(--color-border-light)] focus:outline-none focus:ring-2 focus:ring-amber-500",
                    deliveryForm.status === 'delivered' && "bg-green-500/20 text-green-400",
                    deliveryForm.status === 'delayed' && "bg-amber-500/20 text-amber-400",
                    deliveryForm.status === 'missed' && "bg-red-500/20 text-red-400",
                    deliveryForm.status === 'pending' && "bg-gray-700 text-[var(--color-text-tertiary)]"
                  )}
                >
                  <option value="pending" className="bg-[var(--color-bg-hover)] text-[var(--color-text-tertiary)]">Pending</option>
                  <option value="delivered" className="bg-[var(--color-bg-hover)] text-green-400">Delivered</option>
                  <option value="delayed" className="bg-[var(--color-bg-hover)] text-amber-400">Delayed</option>
                  <option value="missed" className="bg-[var(--color-bg-hover)] text-red-400">Not Delivered</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">
                  Delivery Date/Time {(deliveryForm.status === 'delivered' || deliveryForm.status === 'delayed') && '*'}
                </label>
                <input
                  type="datetime-local"
                  value={deliveryForm.actualDeliveryDate}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, actualDeliveryDate: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-amber-500"
                  disabled={deliveryForm.status === 'pending' || deliveryForm.status === 'missed'}
                />
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  Scheduled: {new Date(editingDelivery.scheduledDate).toLocaleString()}
                </p>
              </div>
              
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">
                  Delivered By {(deliveryForm.status === 'delivered' || deliveryForm.status === 'delayed') && '*'}
                </label>
                <input
                  type="text"
                  value={deliveryForm.deliveredBy}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveredBy: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="Your name or team"
                  disabled={deliveryForm.status === 'pending' || deliveryForm.status === 'missed'}
                />
              </div>
              
              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Notes</label>
                <textarea
                  value={deliveryForm.notes}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none resize-none"
                  rows={2}
                  placeholder="Any additional notes..."
                />
              </div>

              <div>
                <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Comments</label>
                <textarea
                  value={deliveryForm.comments}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, comments: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-[var(--color-border-light)] rounded-lg text-[var(--color-text-primary)] focus:outline-none resize-none"
                  rows={3}
                  placeholder="Add any comments or remarks about this delivery..."
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDeliveryForm(false);
                  setEditingDelivery(null);
                  setIsEditingDelivery(false);
                  resetDeliveryForm();
                }}
                className="px-4 py-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateDelivery}
                disabled={
                  (deliveryForm.status === 'delivered' || deliveryForm.status === 'delayed') 
                    && (!deliveryForm.actualDeliveryDate || !deliveryForm.deliveredBy)
                }
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

