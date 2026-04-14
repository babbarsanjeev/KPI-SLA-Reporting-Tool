'use client';

import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import {
  Server,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Calendar,
  TrendingUp,
  BarChart3,
  Shield,
  Zap,
  Activity,
  Users,
  Filter,
  Table,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { fetchJson } from '@/lib/utils';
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
  LineChart,
  Line,
  LabelList,
} from 'recharts';

type ViewMode = 'week-1' | 'week-2' | 'week-3' | 'week-4' | 'monthly' | 'selectMonth' | 'last3months' | 'last4months' | 'all';

interface AccountData {
  name: string;
  total: number;
  onTime: number;
  late: number;
  percentage: number;
  avgMinutes: number;
  icon: string;
  color: string;
}

interface EscalationData {
  totalIncidents: number; // Actually "Total Alerts"
  onTimeEscalations: number;
  lateEscalations: number;
  onTimePercentage: number;
  avgEscalationTimeMinutes: number;
  slaThresholdMinutes: number;
  byMonth: { month: string; total: number; onTime: number; late: number; percentage: number; avgMinutes: number }[];
  byAccount: Record<string, { total: number; onTime: number; percentage: number; nonAmdocs: number; amdocs: number }>;
  byResponsibility: Record<string, { total: number; onTime: number; percentage: number }>;
  byIdentifiedBy: Record<string, { total: number; onTime: number; percentage: number }>;
  byType: { nonAmdocs: number; amdocs: number };
  periodStart: string;
  periodEnd: string;
}

// Helper to parse time string (HH:MM AM/PM) and calculate minutes difference
const parseTimeToMinutes = (timeStr: string): number | null => {
  if (!timeStr) return null;
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
};

// Calculate if alert is within SLA (≤60 minutes)
const isWithinSLA = (alertTime: string, reportedTime: string): boolean | null => {
  const alertMinutes = parseTimeToMinutes(alertTime);
  const reportedMinutes = parseTimeToMinutes(reportedTime);
  
  if (alertMinutes === null || reportedMinutes === null) return null;
  
  // Handle case where reported time is after midnight (next day)
  let diff = reportedMinutes - alertMinutes;
  if (diff < 0) diff += 24 * 60; // Add 24 hours if crossed midnight
  
  return diff <= 60;
};

// Get time difference in minutes
const getTimeDifferenceMinutes = (alertTime: string, reportedTime: string): number | null => {
  const alertMinutes = parseTimeToMinutes(alertTime);
  const reportedMinutes = parseTimeToMinutes(reportedTime);
  
  if (alertMinutes === null || reportedMinutes === null) return null;
  
  let diff = reportedMinutes - alertMinutes;
  if (diff < 0) diff += 24 * 60;
  
  return diff;
};

interface RawDataEntry {
  id: string;
  issue: string;
  date: string;
  account: string;
  responsibility: string;
  caughtBy: string;
  alertTime: string;
  reportedTime: string;
  reportedBy: string;
}

// Account icons and colors mapping (supports multiple name variations)
const accountConfig: Record<string, { icon: string; color: string; bgGradient: string; displayName: string }> = {
  // Barbados variations
  'Barbados': { icon: '🏝️', color: '#f59e0b', bgGradient: 'from-amber-500/20 to-orange-600/10', displayName: 'Barbados' },
  'BARBADOS': { icon: '🏝️', color: '#f59e0b', bgGradient: 'from-amber-500/20 to-orange-600/10', displayName: 'Barbados' },
  'BAR': { icon: '🏝️', color: '#f59e0b', bgGradient: 'from-amber-500/20 to-orange-600/10', displayName: 'Barbados' },
  // DC
  'DC': { icon: '🌐', color: '#06b6d4', bgGradient: 'from-cyan-500/20 to-blue-600/10', displayName: 'DC' },
  // Jamaica variations (includes JAM/CAY, LLA5.0, etc.)
  'Jamaica': { icon: '🇯🇲', color: '#10b981', bgGradient: 'from-emerald-500/20 to-green-600/10', displayName: 'Jamaica' },
  'JAM/CAY': { icon: '🇯🇲', color: '#10b981', bgGradient: 'from-emerald-500/20 to-green-600/10', displayName: 'Jamaica' },
  'UTS/Jamaica': { icon: '🇯🇲', color: '#10b981', bgGradient: 'from-emerald-500/20 to-green-600/10', displayName: 'Jamaica' },
  'LLA 5.0': { icon: '🇯🇲', color: '#10b981', bgGradient: 'from-emerald-500/20 to-green-600/10', displayName: 'Jamaica' },
  'LLA5.0': { icon: '🇯🇲', color: '#10b981', bgGradient: 'from-emerald-500/20 to-green-600/10', displayName: 'Jamaica' },
  // All
  'All': { icon: '🌍', color: '#6366f1', bgGradient: 'from-indigo-500/20 to-blue-600/10', displayName: 'All' },
};

// Mapping of display names to all possible DB values
const ACCOUNT_MAPPINGS: Record<string, string[]> = {
  'Barbados': ['Barbados', 'BARBADOS', 'BAR'],
  'DC': ['DC'],
  'Jamaica': ['Jamaica', 'JAM/CAY', 'UTS/Jamaica', 'LLA 5.0', 'LLA5.0'],
};

// All business units to show (even if 0 data)
const ALL_BUSINESS_UNITS = ['Barbados', 'DC', 'Jamaica'];

const defaultAccountConfig = { icon: '📊', color: '#64748b', bgGradient: 'from-slate-500/20 to-gray-600/10' };

// Helper to format month name from YYYY-MM
const formatMonthName = (monthKey: string): string => {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

// Helper to get week date range string
const getWeekDateRange = (): string => {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay()); // Sunday
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6); // Saturday
  
  const startDay = weekStart.getDate().toString().padStart(2, '0');
  const endDay = weekEnd.getDate().toString().padStart(2, '0');
  const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });
  
  if (startMonth === endMonth) {
    return `${startDay}-${endDay} ${startMonth}`;
  }
  return `${startDay} ${startMonth} - ${endDay} ${endMonth}`;
};

// Helper to get month date range string (shows actual range up to today)
const getMonthDateRange = (): string => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  
  const startDay = monthStart.getDate().toString().padStart(2, '0');
  const endDay = now.getDate().toString().padStart(2, '0'); // Up to today
  const monthName = monthStart.toLocaleDateString('en-US', { month: 'short' });
  
  return `${startDay}-${endDay} ${monthName}`;
};

// Helper to get ISO week number
const getISOWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

// Helper to get week start (Sunday) and end (Saturday) for a given ISO week number
const getWeekRange = (year: number, weekNum: number): { start: Date; end: Date } => {
  // ISO week 1 is the week with Jan 4th; week starts on Monday
  const jan4 = new Date(year, 0, 4);
  const dayOfWeek = jan4.getDay() || 7; // Monday = 1, Sunday = 7

  // Monday of ISO week 1
  const week1Monday = new Date(jan4);
  week1Monday.setDate(jan4.getDate() - dayOfWeek + 1);

  // Monday of target ISO week
  const targetMonday = new Date(week1Monday);
  targetMonday.setDate(week1Monday.getDate() + (weekNum - 1) * 7);

  // Convert to Sunday-Saturday week range
  const targetSunday = new Date(targetMonday);
  targetSunday.setDate(targetMonday.getDate() - 1); // Sunday
  const targetSaturday = new Date(targetMonday);
  targetSaturday.setDate(targetMonday.getDate() + 5); // Saturday

  return { start: targetSunday, end: targetSaturday };
};

export default function NOCEscalationPage() {
  const ch = useChartPalette();
  const [viewMode, setViewMode] = useState<ViewMode>('week-1');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<EscalationData | null>(null);
  const [rawData, setRawData] = useState<RawDataEntry[]>([]);
  const [showRawData, setShowRawData] = useState(false);
  const [currentWeekNumber, setCurrentWeekNumber] = useState(1);
  const [currentYear, setCurrentYear] = useState(2026);
  const [selectedWeekYear, setSelectedWeekYear] = useState(new Date().getFullYear()); // Year for week view (so Week 10 can show 2025 or 2026)
  const [selectedMonth, setSelectedMonth] = useState<string>(''); // Format: YYYY-MM
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);

  // Generate available months (last 24 months)
  const availableMonths = useMemo(() => {
    const months: { value: string; label: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 24; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      months.push({ value, label });
    }
    return months;
  }, []);

  useEffect(() => {
    // Calculate current week number
    const now = new Date();
    setCurrentWeekNumber(getISOWeekNumber(now));
    setCurrentYear(now.getFullYear());
    
    // Set default selected month if not set
    if (!selectedMonth) {
      const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      setSelectedMonth(defaultMonth);
    }
    
    fetchData();
  }, [viewMode, selectedMonth, selectedWeekYear]);

  // Helper to format date as YYYY-MM-DD without timezone issues
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Get target week number based on view mode; for week-X use selectedWeekYear so Week 10 of 2025 can be viewed
  const getTargetWeek = (): { year: number; week: number } => {
    const now = new Date();
    const currentWeek = getISOWeekNumber(now);
    const year = viewMode.startsWith('week-') ? selectedWeekYear : now.getFullYear();
    let week: number;
    switch (viewMode) {
      case 'week-1': week = Math.max(1, currentWeek - 1); break;
      case 'week-2': week = Math.max(1, currentWeek - 2); break;
      case 'week-3': week = Math.max(1, currentWeek - 3); break;
      case 'week-4': week = Math.max(1, currentWeek - 4); break;
      default: week = Math.max(1, currentWeek - 1);
    }
    return { year, week };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Calculate date range based on view mode
      const now = new Date();
      let startDate: string;
      let endDate: string;

      if (viewMode.startsWith('week-')) {
        // Specific week selection (always past weeks, not current)
        const { year, week } = getTargetWeek();
        const weekRange = getWeekRange(year, week);
        startDate = formatDateLocal(weekRange.start);
        endDate = formatDateLocal(weekRange.end);
      } else if (viewMode === 'monthly') {
        // Current month only (current year)
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate = formatDateLocal(monthStart);
        endDate = formatDateLocal(now);
      } else if (viewMode === 'selectMonth' && selectedMonth) {
        // User-selected specific month
        const [year, month] = selectedMonth.split('-').map(Number);
        const monthStart = new Date(year, month - 1, 1);
        const monthEnd = new Date(year, month, 0); // Last day of selected month
        startDate = formatDateLocal(monthStart);
        // If selected month is current month, use today; otherwise use month end
        if (year === now.getFullYear() && month === now.getMonth() + 1) {
          endDate = formatDateLocal(now);
        } else {
          endDate = formatDateLocal(monthEnd);
        }
      } else if (viewMode === 'last3months') {
        // Last 3 months (current year only if needed)
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        startDate = formatDateLocal(threeMonthsAgo);
        endDate = formatDateLocal(now);
      } else if (viewMode === 'last4months') {
        // Last 4 months
        const fourMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        startDate = formatDateLocal(fourMonthsAgo);
        endDate = formatDateLocal(now);
      } else {
        // All data - get last 12 months
        const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
        startDate = formatDateLocal(yearAgo);
        endDate = formatDateLocal(now);
      }

      console.log(`📊 Fetching ${viewMode} data: ${startDate} to ${endDate}`);
      
      // Fetch KPI data and raw data in parallel
      const [kpiResult, rawResult] = await Promise.all([
        fetchJson<{ success: boolean; escalationKPI?: EscalationData }>(
          `/api/kpi/noc-escalation?kpi=true&startDate=${startDate}&endDate=${endDate}`
        ),
        fetchJson<{ success: boolean; data?: RawDataEntry[] }>(
          `/api/kpi/noc-escalation?startDate=${startDate}&endDate=${endDate}`
        ),
      ]);
      
      if (kpiResult.success && kpiResult.escalationKPI) {
        console.log(`📊 Received: ${kpiResult.escalationKPI.totalIncidents} incidents, Period: ${kpiResult.escalationKPI.periodStart} to ${kpiResult.escalationKPI.periodEnd}`);
        setData(kpiResult.escalationKPI);
      } else {
        console.log(`📊 No data returned for ${viewMode}`);
        setData(null);
      }
      
      if (rawResult.success && rawResult.data) {
        setRawData(rawResult.data);
      } else {
        setRawData([]);
      }
    } catch (error) {
      console.error('Error fetching escalation data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Process account data for the card view - consolidate name variations and show ALL business units
  const accountData: (AccountData & { nonAmdocs: number; amdocs: number })[] = useMemo(() => {
    // Consolidate data from different name variations into display names
    return ALL_BUSINESS_UNITS.map(displayName => {
      const dbNames = ACCOUNT_MAPPINGS[displayName] || [displayName];
      
      // Sum up data from all name variations
      let total = 0;
      let onTime = 0;
      let nonAmdocs = 0;
      let amdocs = 0;
      
      for (const dbName of dbNames) {
        const stats = data?.byAccount?.[dbName];
        if (stats) {
          total += stats.total;
          onTime += stats.onTime;
          nonAmdocs += stats.nonAmdocs || 0;
          amdocs += stats.amdocs || 0;
        }
      }
      
      const config = accountConfig[displayName] || defaultAccountConfig;
      const percentage = total > 0 ? Math.round((onTime / total) * 100 * 100) / 100 : 0;
      
      return {
        name: displayName,
        total,
        onTime,
        late: total - onTime,
        percentage,
        avgMinutes: 0, // Not tracked per account
        icon: config.icon,
        color: config.color,
        nonAmdocs,
        amdocs,
      };
    });
  }, [data]);

  // Calculate totals
  const totals = useMemo(() => {
    if (!data) return null;
    return {
      total: data.totalIncidents,
      onTime: data.onTimeEscalations,
      late: data.lateEscalations,
      percentage: data.onTimePercentage,
      avgMinutes: data.avgEscalationTimeMinutes,
    };
  }, [data]);

  // Get period label with date ranges
  const periodLabel = useMemo(() => {
    const now = new Date();
    
    if (viewMode.startsWith('week-')) {
      const { year, week } = getTargetWeek();
      const weekRange = getWeekRange(year, week);
      const startStr = weekRange.start.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
      const endStr = weekRange.end.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
      return `Week ${String(week).padStart(2, '0')}, ${year} (${startStr} - ${endStr})`;
    } else if (viewMode === 'monthly') {
      const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });
      return `${monthName} (${getMonthDateRange()})`;
    } else if (viewMode === 'selectMonth' && selectedMonth) {
      const [year, month] = selectedMonth.split('-').map(Number);
      const date = new Date(year, month - 1, 1);
      return date.toLocaleString('default', { month: 'long', year: 'numeric' });
    } else if (viewMode === 'last3months') {
      return 'Last 3 Months';
    } else if (viewMode === 'last4months') {
      return 'Last 4 Months';
    }
    return 'All Data';
  }, [viewMode, currentWeekNumber, currentYear, selectedMonth, selectedWeekYear]);

  // Check if all alerts are on time
  const allOnTime = data ? data.lateEscalations === 0 : false;

  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] dark:bg-gradient-to-r dark:from-cyan-400 dark:via-teal-400 dark:to-emerald-400 dark:bg-clip-text dark:text-transparent">
              Monitoring Alerts Report - {periodLabel}
            </h1>
            <p className="text-[var(--color-text-secondary)] mt-1">NOC Incident Escalation Tracking & SLA Compliance</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex flex-wrap bg-[var(--color-control-bg)] rounded-lg p-1 gap-1">
              {[
                { id: 'week-1', label: `W${String(Math.max(1, currentWeekNumber - 1)).padStart(2, '0')}` },
                { id: 'week-2', label: `W${String(Math.max(1, currentWeekNumber - 2)).padStart(2, '0')}` },
                { id: 'week-3', label: `W${String(Math.max(1, currentWeekNumber - 3)).padStart(2, '0')}` },
                { id: 'week-4', label: `W${String(Math.max(1, currentWeekNumber - 4)).padStart(2, '0')}` },
                { id: 'monthly', label: 'This Month' },
                { id: 'last3months', label: '3 Months' },
                { id: 'last4months', label: '4 Months' },
                { id: 'all', label: 'All Data' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setViewMode(tab.id as ViewMode)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                    viewMode === tab.id
                      ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Year Picker for Week view - so Week 10 of 2025 can be selected */}
            {viewMode.startsWith('week-') && (
              <div className="relative">
                <button
                  onClick={() => { setShowYearPicker(!showYearPicker); setShowMonthPicker(false); }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)]"
                >
                  {selectedWeekYear}
                  {showYearPicker ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showYearPicker && (
                  <div className="absolute left-0 top-full mt-2 w-28 max-h-48 overflow-y-auto bg-surface-popover border border-[var(--color-control-border)] rounded-xl shadow-2xl z-50">
                    <div className="p-2">
                      <p className="text-xs text-[var(--color-text-muted)] px-2 py-1 font-medium uppercase tracking-wider">Year</p>
                      {[currentYear + 1, currentYear, currentYear - 1, currentYear - 2].map(y => (
                        <button
                          key={y}
                          onClick={() => { setSelectedWeekYear(y); setShowYearPicker(false); }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                            selectedWeekYear === y ? 'bg-sky-600/15 text-sky-900 dark:text-cyan-200 font-semibold' : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-bg)] hover:text-[var(--color-text-primary)]'
                          }`}
                        >
                          {y}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Month Picker Dropdown */}
            <div className="relative">
              <button
                onClick={() => { setShowMonthPicker(!showMonthPicker); setShowYearPicker(false); }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  viewMode === 'selectMonth'
                    ? 'bg-gradient-to-r from-violet-500 to-purple-500 text-white'
                    : 'bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)]'
                }`}
              >
                <Calendar className="w-4 h-4" />
                {viewMode === 'selectMonth' && selectedMonth 
                  ? availableMonths.find(m => m.value === selectedMonth)?.label || 'Select Month'
                  : 'Select Month'
                }
                {showMonthPicker ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              
              {showMonthPicker && (
                <div className="absolute right-0 top-full mt-2 w-56 max-h-80 overflow-y-auto bg-surface-popover border border-[var(--color-control-border)] rounded-xl shadow-2xl z-50">
                  <div className="p-2">
                    <p className="text-xs text-[var(--color-text-muted)] px-3 py-2 font-medium uppercase tracking-wider">Select a Month</p>
                    {availableMonths.map(month => (
                      <button
                        key={month.value}
                        onClick={() => {
                          setSelectedMonth(month.value);
                          setViewMode('selectMonth');
                          setShowMonthPicker(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                          selectedMonth === month.value && viewMode === 'selectMonth'
                            ? 'bg-violet-600/15 text-violet-900 dark:text-violet-200 font-semibold'
                            : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-bg)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        {month.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] hover:bg-[var(--color-control-hover)] transition-colors"
            >
              <RefreshCw className={`w-5 h-5 text-[var(--color-text-secondary)] ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <RefreshCw className="w-8 h-8 text-[var(--color-text-muted)] animate-spin" />
          </div>
        ) : data ? (
          <>
            {/* Account Cards - Similar to reference image */}
            <ChartDownloadWrapper filename={`monitoring-alerts-${viewMode}`}>
              <div className="rounded-3xl p-8 border border-[var(--color-border-subtle)] bg-gradient-to-br from-sky-50/95 via-teal-50/90 to-emerald-50/95 dark:from-cyan-900/30 dark:via-teal-900/20 dark:to-emerald-900/30 dark:border-cyan-500/20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                  {/* Account Cards */}
                  {accountData.map((account, index) => {
                    const config = accountConfig[account.name] || defaultAccountConfig;
                    return (
                      <div
                        key={account.name}
                        className={`bg-gradient-to-br ${config.bgGradient} backdrop-blur-sm rounded-2xl p-5 border border-[var(--color-control-border)] hover:border-[var(--color-border-light)] transition-all hover:scale-[1.02] hover:shadow-xl`}
                      >
                        {/* Icon & System Image */}
                        <div className="flex flex-col items-center mb-4">
                          <div 
                            className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl mb-2 shadow-lg"
                            style={{ backgroundColor: `${config.color}20`, border: `2px solid ${config.color}40` }}
                          >
                            <Server className="w-8 h-8" style={{ color: config.color }} />
                          </div>
                          <span 
                            className="text-xs font-bold px-2 py-0.5 rounded-full"
                            style={{ backgroundColor: `${config.color}30`, color: config.color }}
                          >
                            {account.icon} {account.name.split(' ')[0]}
                          </span>
                        </div>
                        
                        {/* Account Name */}
                        <h3 className="text-lg font-bold text-[var(--color-text-primary)] text-center mb-4">{account.name}</h3>
                        
                        {/* Metrics */}
                        <div className="space-y-2.5 text-base">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[var(--color-text-secondary)] font-medium">• Total :</span>
                            <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{account.total}</span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[var(--color-text-secondary)] font-medium">• On Time :</span>
                            <span className="text-emerald-800 dark:text-emerald-300 font-bold tabular-nums">{account.onTime}</span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[var(--color-text-secondary)] font-medium">• Type :</span>
                            <span className="text-[var(--color-text-primary)] font-semibold text-right">
                              {account.nonAmdocs > 0 && `Non-Amdocs (${account.nonAmdocs})`}
                              {account.nonAmdocs > 0 && account.amdocs > 0 && ', '}
                              {account.amdocs > 0 && `Amdocs (${account.amdocs})`}
                              {account.nonAmdocs === 0 && account.amdocs === 0 && '-'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[var(--color-text-secondary)] font-medium">• Escalation ≤60 mins:</span>
                            <span className="text-emerald-800 dark:text-emerald-300 font-bold tabular-nums">{account.onTime}</span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[var(--color-text-secondary)] font-medium">• Escalation &gt;60 mins:</span>
                            <span className={account.late > 0 ? 'text-amber-800 dark:text-amber-300 font-bold tabular-nums' : 'text-[var(--color-text-secondary)] font-semibold tabular-nums'}>{account.late}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Total Card */}
                  {totals && (
                    <div className="bg-gradient-to-br from-indigo-500/20 to-violet-600/10 backdrop-blur-sm rounded-2xl p-5 border-2 border-indigo-500/30 hover:border-indigo-500/50 transition-all hover:scale-[1.02] hover:shadow-xl">
                      {/* Liberty Latin America Logo */}
                      <div className="flex flex-col items-center mb-4">
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-3xl mb-2 shadow-lg">
                          <Zap className="w-8 h-8 text-[var(--color-text-primary)]" />
                        </div>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-900 dark:text-indigo-200">
                          LIBERTY LATIN AMERICA
                        </span>
                      </div>
                      
                      <h3 className="text-lg font-bold text-[var(--color-text-primary)] text-center mb-4 underline">Total</h3>
                      
                      {/* Metrics */}
                      <div className="space-y-2.5 text-base">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[var(--color-text-secondary)] font-medium">• Total :</span>
                          <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{totals.total}</span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[var(--color-text-secondary)] font-medium">• AMD Reported :</span>
                          <span className="text-[var(--color-text-primary)] font-bold tabular-nums">{totals.total}</span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[var(--color-text-secondary)] font-medium">• Type :</span>
                          <span className="text-[var(--color-text-primary)] font-semibold text-right">
                            {data.byType?.nonAmdocs > 0 && `Non-Amdocs (${data.byType.nonAmdocs})`}
                            {data.byType?.nonAmdocs > 0 && data.byType?.amdocs > 0 && ', '}
                            {data.byType?.amdocs > 0 && `Amdocs (${data.byType.amdocs})`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[var(--color-text-secondary)] font-medium">• Escalation ≤60 mins:</span>
                          <span className="text-emerald-800 dark:text-emerald-300 font-bold tabular-nums">{totals.onTime}</span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[var(--color-text-secondary)] font-medium">• Escalation &gt;60 mins:</span>
                          <span className={totals.late > 0 ? 'text-amber-800 dark:text-amber-300 font-bold tabular-nums' : 'text-[var(--color-text-secondary)] font-semibold tabular-nums'}>{totals.late}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Status Message */}
                <div className={`mt-8 p-4 rounded-xl flex items-center justify-between ${
                  allOnTime 
                    ? 'bg-emerald-500/20 border border-emerald-500/30' 
                    : 'bg-amber-500/20 border border-amber-500/30'
                }`}>
                  <div className="flex items-center gap-3">
                    {allOnTime ? (
                      <>
                        <CheckCircle className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span className="text-lg font-semibold text-emerald-950 dark:text-emerald-200 leading-snug">
                          ☑ ALL Alerts detected and reported on time
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-6 h-6 text-amber-700 dark:text-amber-400 shrink-0" />
                        <span className="text-lg font-semibold text-amber-950 dark:text-amber-200 leading-snug">
                          ⚠ {totals?.late || 0} alerts escalated beyond 60 minutes SLA
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => setShowRawData(!showRawData)}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-control-hover)] hover:bg-[var(--color-control-hover)] rounded-lg text-[var(--color-text-primary)] text-sm font-medium transition-colors"
                  >
                    {showRawData ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {showRawData ? 'Hide Data' : 'View Data'} ({rawData.length})
                  </button>
                </div>
              </div>
            </ChartDownloadWrapper>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-emerald-500/10 to-green-600/5 border border-emerald-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 mb-2">
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  <span className="text-base font-semibold">On-Time Rate</span>
                </div>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] tabular-nums">{data.onTimePercentage}%</p>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1">SLA Target: 100%</p>
              </div>
              
              <div className="bg-gradient-to-br from-blue-500/10 to-indigo-600/5 border border-blue-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300 mb-2">
                  <Activity className="w-5 h-5 shrink-0" />
                  <span className="text-base font-semibold">Avg Response</span>
                </div>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] tabular-nums">{data.avgEscalationTimeMinutes}</p>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1">minutes (SLA: ≤60 min)</p>
              </div>
              
              <div className="bg-gradient-to-br from-violet-500/10 to-purple-600/5 border border-violet-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 text-violet-900 dark:text-violet-300 mb-2">
                  <BarChart3 className="w-5 h-5 shrink-0" />
                  <span className="text-base font-semibold">Total Alerts</span>
                </div>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] tabular-nums">{data.totalIncidents}</p>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1">{data.periodStart} to {data.periodEnd}</p>
              </div>
              
              <div className="bg-gradient-to-br from-amber-500/10 to-orange-600/5 border border-amber-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 mb-2">
                  <Shield className="w-5 h-5 shrink-0" />
                  <span className="text-base font-semibold">Late Escalations</span>
                </div>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] tabular-nums">{data.lateEscalations}</p>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1">&gt;60 minutes response time</p>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Trend Chart */}
              <ChartDownloadWrapper filename="escalation-monthly-trend">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-4">Monthly Escalation Trend</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart 
                      data={data.byMonth.slice(-6).map(m => ({
                        ...m,
                        monthLabel: formatMonthName(m.month)
                      }))} 
                      margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="monthLabel" stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip
                        contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                        labelStyle={{ color: ch.tooltipLabel }}
                        itemStyle={{ color: ch.tooltipLabel }}
                      />
                      <Legend wrapperStyle={chartLegendStyle(ch)} />
                      <Bar dataKey="onTime" stackId="a" fill="#10b981" name="On Time (≤60 min)" />
                      <Bar dataKey="late" stackId="a" fill="#f59e0b" name="Late (>60 min)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>

              {/* Account Distribution Pie */}
              <ChartDownloadWrapper filename="escalation-by-account">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-4">Alerts by Account</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={accountData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="total"
                        nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {accountData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                        labelStyle={{ color: ch.tooltipLabel }}
                        itemStyle={{ color: ch.tooltipLabel }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            </div>

            {/* Responsibility & Identified By Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* By Responsibility */}
              <ChartDownloadWrapper filename="escalation-by-responsibility">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-4">By Responsibility</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart 
                      data={Object.entries(data.byResponsibility || {}).map(([name, stats]) => ({
                        name,
                        total: stats.total,
                        onTime: stats.onTime,
                        late: stats.total - stats.onTime,
                        percentage: stats.percentage,
                      })).sort((a, b) => b.total - a.total)}
                      margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="name" stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip
                        contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                        labelStyle={{ color: ch.tooltipLabel }}
                        itemStyle={{ color: ch.tooltipLabel }}
                      />
                      <Legend wrapperStyle={chartLegendStyle(ch)} />
                      <Bar dataKey="onTime" stackId="a" fill="#10b981" name="On Time" />
                      <Bar dataKey="late" stackId="a" fill="#f59e0b" name="Late" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>

              {/* By Identified By (Caught By) */}
              <ChartDownloadWrapper filename="escalation-by-identified-by">
                <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-4">By Identified By</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart 
                      data={Object.entries(data.byIdentifiedBy || {}).map(([name, stats]) => ({
                        name,
                        total: stats.total,
                        onTime: stats.onTime,
                        late: stats.total - stats.onTime,
                        percentage: stats.percentage,
                      })).sort((a, b) => b.total - a.total)}
                      margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                      <XAxis dataKey="name" stroke={ch.axis} tick={chartTickProps(ch)} />
                      <YAxis stroke={ch.axis} tick={chartTickProps(ch)} />
                      <Tooltip
                        contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                        labelStyle={{ color: ch.tooltipLabel }}
                        itemStyle={{ color: ch.tooltipLabel }}
                      />
                      <Legend wrapperStyle={chartLegendStyle(ch)} />
                      <Bar dataKey="onTime" stackId="a" fill="#10b981" name="On Time" />
                      <Bar dataKey="late" stackId="a" fill="#f59e0b" name="Late" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartDownloadWrapper>
            </div>

            {/* On-Time Percentage Trend */}
            <ChartDownloadWrapper filename="escalation-percentage-trend">
              <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-4">On-Time Escalation % Trend (SLA Target: 100%)</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart 
                    data={data.byMonth.slice(-6).map(m => ({
                      ...m,
                      monthLabel: formatMonthName(m.month)
                    }))} 
                    margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                    <XAxis dataKey="monthLabel" stroke={ch.axis} tick={chartTickProps(ch)} />
                    <YAxis stroke={ch.axis} tick={chartTickProps(ch)} domain={[80, 100]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                      labelStyle={{ color: ch.tooltipLabel }}
                      itemStyle={{ color: ch.tooltipLabel }}
                      formatter={(value: number) => [`${value.toFixed(1)}%`, 'On-Time %']}
                    />
                    <Legend wrapperStyle={chartLegendStyle(ch)} />
                    <Line 
                      type="monotone" 
                      dataKey="percentage" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ fill: '#10b981', r: 6 }} 
                      name="On-Time %"
                    >
                      <LabelList 
                        dataKey="percentage" 
                        position="top" 
                        fill={ch.linePointLabel} 
                        fontSize={ch.tickFontSize} 
                        fontWeight={600} 
                        formatter={(v: number) => `${v.toFixed(1)}%`} 
                      />
                    </Line>
                    {/* SLA Reference Line */}
                    <Line 
                      type="monotone" 
                      dataKey={() => 100} 
                      stroke="#f59e0b" 
                      strokeWidth={2} 
                      strokeDasharray="5 5" 
                      dot={false}
                      name="SLA Target (100%)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartDownloadWrapper>

            {/* Raw Data Table */}
            {showRawData && rawData.length > 0 && (
              <div className="bg-[var(--color-control-bg)] rounded-xl p-5 border border-[var(--color-control-border)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Table className="w-4 h-4" />
                    Alert Data ({rawData.length} records)
                  </h3>
                  <div className="flex items-center gap-4 text-sm text-[var(--color-text-secondary)]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                      On Time (≤60 min)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-red-500"></span>
                      SLA Breach (&gt;60 min)
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-[var(--color-bg-hover)] z-10">
                      <tr className="border-b border-[var(--color-control-border)]">
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">SLA Status</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Date</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Account</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Type</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Identified By</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Alert Time</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Reported Time</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Response</th>
                        <th className="px-3 py-2 text-left text-[var(--color-text-secondary)] font-medium">Issue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rawData.map((entry, index) => {
                        const type = entry.responsibility?.toUpperCase() === 'NAR' ? 'Non-Amdocs' : 'Amdocs';
                        const onTime = isWithinSLA(entry.alertTime, entry.reportedTime);
                        const timeDiff = getTimeDifferenceMinutes(entry.alertTime, entry.reportedTime);
                        const isBreach = onTime === false;
                        
                        return (
                          <tr 
                            key={entry.id || index} 
                            className={`border-b transition-colors ${
                              isBreach 
                                ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20' 
                                : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-control-bg)]'
                            }`}
                          >
                            <td className="px-3 py-2">
                              {onTime === null ? (
                                <span className="px-2 py-1 rounded text-xs font-medium bg-gray-500/20 text-[var(--color-text-secondary)]">
                                  Unknown
                                </span>
                              ) : onTime ? (
                                <span className="px-2 py-1 rounded text-xs font-bold bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 flex items-center gap-1 w-fit">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  On Time
                                </span>
                              ) : (
                                <span className="px-2 py-1 rounded text-xs font-bold bg-red-500/25 text-red-800 dark:text-red-300 flex items-center gap-1 w-fit animate-pulse">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  SLA BREACH
                                </span>
                              )}
                            </td>
                            <td className={`px-3 py-2 ${isBreach ? 'text-red-800 dark:text-red-300' : 'text-[var(--color-text-primary)]'}`}>{entry.date}</td>
                            <td className={`px-3 py-2 ${isBreach ? 'text-red-800 dark:text-red-300' : 'text-[var(--color-text-primary)]'}`}>{entry.account}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                type === 'Non-Amdocs' 
                                  ? 'bg-blue-500/20 text-blue-900 dark:text-blue-200' 
                                  : 'bg-purple-500/20 text-purple-900 dark:text-purple-200'
                              }`}>
                                {type}
                              </span>
                            </td>
                            <td className={`px-3 py-2 ${isBreach ? 'text-red-800 dark:text-red-300' : 'text-[var(--color-text-primary)]'}`}>{entry.caughtBy}</td>
                            <td className={`px-3 py-2 ${isBreach ? 'text-red-800 dark:text-red-300' : 'text-[var(--color-text-primary)]'}`}>{entry.alertTime}</td>
                            <td className={`px-3 py-2 ${isBreach ? 'text-red-800 dark:text-red-300' : 'text-[var(--color-text-primary)]'}`}>{entry.reportedTime}</td>
                            <td className="px-3 py-2">
                              {timeDiff !== null ? (
                                <span className={`text-sm font-semibold tabular-nums ${
                                  timeDiff <= 60 ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-400'
                                }`}>
                                  {timeDiff} min
                                </span>
                              ) : (
                                <span className="text-[var(--color-text-muted)]">-</span>
                              )}
                            </td>
                            <td className={`px-3 py-2 max-w-xs truncate ${isBreach ? 'text-red-900 dark:text-red-200' : 'text-[var(--color-text-secondary)]'}`} title={entry.issue}>
                              {entry.issue}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-96">
            <div className="p-6 rounded-2xl bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-center">
              <Calendar className="w-16 h-16 text-[var(--color-text-muted)] mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">No Data for {periodLabel}</h3>
              <p className="text-[var(--color-text-secondary)]">
                {viewMode.startsWith('week-') 
                  ? 'No monitoring alerts recorded for this week yet.' 
                  : viewMode === 'monthly'
                  ? 'No monitoring alerts recorded for this month yet.'
                  : 'No escalation data available for the selected period.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

