'use client';

import { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  ChevronRight,
  X,
  Filter,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Alert {
  id: number;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  status: 'active' | 'acknowledged' | 'resolved';
  triggered_at: string;
  triggered_value?: number;
  threshold_value?: number;
  kpi_id?: string;
}

interface AlertsPanelProps {
  alerts?: Alert[];
  onAcknowledge?: (alertId: number) => void;
  onResolve?: (alertId: number) => void;
  onViewDetails?: (alert: Alert) => void;
}

// Demo alerts data
const DEMO_ALERTS: Alert[] = [
  {
    id: 1,
    title: "Config TAT & Quality Below Target",
    message: "Configuration Turnaround Time & Quality has dropped to 92.3%, below the 95% target.",
    severity: "warning",
    status: "active",
    triggered_at: new Date(Date.now() - 3600000).toISOString(),
    triggered_value: 92.3,
    threshold_value: 95,
    kpi_id: "config-tat-quality"
  },
  {
    id: 2,
    title: "Order Fallout Rate Increasing",
    message: "Order Fallout Rate has increased to 1.8%, approaching the critical threshold.",
    severity: "warning",
    status: "active",
    triggered_at: new Date(Date.now() - 7200000).toISOString(),
    triggered_value: 1.8,
    threshold_value: 1.0,
    kpi_id: "order-fallout"
  },
  {
    id: 3,
    title: "Incident Management Trend Declining",
    message: "Incident Management effectiveness has been declining for 3 consecutive months.",
    severity: "warning",
    status: "acknowledged",
    triggered_at: new Date(Date.now() - 86400000).toISOString(),
    triggered_value: 94.2,
    threshold_value: 95,
    kpi_id: "incident-management"
  }
];

export default function AlertsPanel({ 
  alerts = DEMO_ALERTS,
  onAcknowledge,
  onResolve,
  onViewDetails 
}: AlertsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'acknowledged' | 'resolved'>('all');
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true;
    return alert.status === filter;
  });

  const activeCount = alerts.filter(a => a.status === 'active').length;

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'emergency':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'emergency':
      case 'critical':
        return <AlertCircle className="w-4 h-4" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'acknowledged':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      default:
        return null;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <>
      <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[var(--color-border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="w-5 h-5 text-violet-400" />
              {activeCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[10px] font-bold flex items-center justify-center text-white pulse-ring">
                  {activeCount}
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Alerts</h3>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-2 py-1 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* Alert List */}
        <div className="max-h-[400px] overflow-y-auto">
          {filteredAlerts.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-50" />
              <p className="text-sm text-[var(--color-text-secondary)]">No alerts to display</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border-subtle)]">
              {filteredAlerts.map((alert) => (
                <button
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className="w-full p-4 hover:bg-[var(--color-control-bg)] transition-colors text-left group"
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "p-2 rounded-lg border",
                      getSeverityStyles(alert.severity)
                    )}>
                      {getSeverityIcon(alert.severity)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                          {alert.title}
                        </h4>
                        {getStatusIcon(alert.status)}
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2 mb-2">
                        {alert.message}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                        <span>{formatTimeAgo(alert.triggered_at)}</span>
                        {alert.triggered_value !== undefined && (
                          <span className="text-yellow-400">
                            Value: {alert.triggered_value}
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)] group-hover:translate-x-1 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {filteredAlerts.length > 0 && (
          <div className="p-3 border-t border-[var(--color-border-subtle)] text-center">
            <button className="text-sm text-violet-400 hover:text-violet-300 transition-colors">
              View All Alerts →
            </button>
          </div>
        )}
      </div>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-control-border)] shadow-2xl overflow-hidden animate-slide-up">
            {/* Header */}
            <div className={cn(
              "p-6 border-b border-[var(--color-border-subtle)]",
              selectedAlert.severity === 'critical' || selectedAlert.severity === 'emergency'
                ? "bg-gradient-to-r from-red-500/10 to-transparent"
                : "bg-gradient-to-r from-yellow-500/10 to-transparent"
            )}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "p-3 rounded-xl border",
                    getSeverityStyles(selectedAlert.severity)
                  )}>
                    {getSeverityIcon(selectedAlert.severity)}
                  </div>
                  <div>
                    <span className={cn(
                      "inline-block px-2 py-0.5 rounded text-xs font-medium uppercase mb-2",
                      getSeverityStyles(selectedAlert.severity)
                    )}>
                      {selectedAlert.severity}
                    </span>
                    <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                      {selectedAlert.title}
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAlert(null)}
                  className="p-2 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">Message</h3>
                <p className="text-white">{selectedAlert.message}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
                  <p className="text-xs text-[var(--color-text-secondary)] mb-1">Triggered Value</p>
                  <p className="text-xl font-bold text-red-400">
                    {selectedAlert.triggered_value ?? 'N/A'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
                  <p className="text-xs text-[var(--color-text-secondary)] mb-1">Threshold</p>
                  <p className="text-xl font-bold text-violet-400">
                    {selectedAlert.threshold_value ?? 'N/A'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">Timeline</h3>
                <div className="flex items-center gap-2 text-sm text-[var(--color-text-tertiary)]">
                  <Clock className="w-4 h-4" />
                  <span>Triggered: {new Date(selectedAlert.triggered_at).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-[var(--color-border-subtle)] flex gap-3">
              {selectedAlert.status === 'active' && (
                <button
                  onClick={() => {
                    onAcknowledge?.(selectedAlert.id);
                    setSelectedAlert(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-yellow-500/20 text-yellow-400 font-medium hover:bg-yellow-500/30 transition-colors"
                >
                  Acknowledge
                </button>
              )}
              {selectedAlert.status !== 'resolved' && (
                <button
                  onClick={() => {
                    onResolve?.(selectedAlert.id);
                    setSelectedAlert(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500/20 text-emerald-400 font-medium hover:bg-emerald-500/30 transition-colors"
                >
                  Mark Resolved
                </button>
              )}
              <button
                onClick={() => setSelectedAlert(null)}
                className="py-2.5 px-4 rounded-xl bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] font-medium hover:bg-[var(--color-control-hover)] transition-colors"
              >
                Close
              </button>
            </div>
          </div>

          {/* Backdrop close */}
          <div 
            className="absolute inset-0 -z-10"
            onClick={() => setSelectedAlert(null)}
          />
        </div>
      )}
    </>
  );
}

