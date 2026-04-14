// Utility functions for KPI/SLA Reporting Tool
// Digital COE Gen AI Team - Amdocs

import { clsx, type ClassValue } from 'clsx';
import { KPIStatus, KPIDefinition, KPICurrentValue } from '@/types/kpi';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function getStatusColor(status: KPIStatus): string {
  const colors: Record<KPIStatus, string> = {
    excellent: '#10b981',
    good: '#22c55e',
    warning: '#eab308',
    critical: '#ef4444',
    na: '#6b7280',
  };
  return colors[status];
}

export function getStatusBgClass(status: KPIStatus): string {
  const classes: Record<KPIStatus, string> = {
    excellent: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    good: 'bg-green-500/20 text-green-400 border-green-500/30',
    warning: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    na: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };
  return classes[status];
}

export function getStatusLabel(status: KPIStatus): string {
  const labels: Record<KPIStatus, string> = {
    excellent: 'Excellent',
    good: 'Good',
    warning: 'Warning',
    critical: 'Critical',
    na: 'N/A',
  };
  return labels[status];
}

export function calculateStatus(
  value: number,
  threshold: KPIDefinition['threshold']
): KPIStatus {
  const { excellent, good, warning, invertComparison } = threshold;

  if (invertComparison) {
    // Lower is better (e.g., fallout rate, TAT)
    if (value <= excellent) return 'excellent';
    if (value <= good) return 'good';
    if (value <= warning) return 'warning';
    return 'critical';
  } else {
    // Higher is better (e.g., availability, accuracy)
    if (value >= excellent) return 'excellent';
    if (value >= good) return 'good';
    if (value >= warning) return 'warning';
    return 'critical';
  }
}

export function formatValue(value: number, unit: string): string {
  if (unit === '%') {
    return `${value.toFixed(2)}%`;
  }
  if (unit === 'hours') {
    return `${value.toFixed(1)}h`;
  }
  if (unit === 'days') {
    return `${value.toFixed(1)}d`;
  }
  return value.toFixed(2);
}

export function formatTrend(trendPercentage: number): string {
  const sign = trendPercentage >= 0 ? '+' : '';
  return `${sign}${trendPercentage.toFixed(1)}%`;
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getMonthName(monthIndex: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[monthIndex];
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Display label for current month (e.g. "March 2026") for headers and date pickers. */
export function getCurrentMonthLabel(): string {
  const now = new Date();
  const name = getMonthName(now.getMonth());
  return `${name} ${now.getFullYear()}`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

/**
 * Fetch JSON from an API endpoint with content-type validation.
 * Throws a user-friendly error if the server returns non-JSON (e.g. HTML error page).
 */
export async function fetchJson<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error(
      'Unable to connect to the data service. Please ensure the server is running with proper credentials (start-kpi.cmd).'
    );
  }
  return response.json() as Promise<T>;
}

