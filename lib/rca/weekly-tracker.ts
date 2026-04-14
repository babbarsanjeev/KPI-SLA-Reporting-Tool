// Weekly RCA Tracker - Framework for tracking RCA delivery across weeks
// Sanjeev Babbar - Amdocs

import { RCAEntry } from './types';

export type WeekStatus = 'na' | 'met' | 'breached' | 'partial' | 'pending';

export interface WeeklyRCAStatus {
  weekId: string;          // Format: YYYY-WNN (e.g., 2026-W05)
  weekStart: string;       // ISO date (Sunday - start of week)
  weekEnd: string;         // ISO date (Sunday)
  displayLabel: string;    // e.g., "Feb 3-9"
  status: WeekStatus;      // NA, Met, Breached, Partial, Pending
  totalIncidents: number;  // Number of S1/S2 incidents that week
  rcasDelivered: number;   // Number of RCAs delivered
  rcasWithinSLA: number;   // RCAs delivered within 24h
  rcasBReached: number;    // RCAs that breached SLA
  rcasPending: number;     // Issues without RCA yet
  compliancePercent: number | null; // null if NA
  entries: RCAEntry[];     // Actual RCA entries for the week
  isCurrentWeek: boolean;
  markedAsNA: boolean;     // Manually marked as No Issues
}

export interface MonthlyRCAStatus {
  monthId: string;         // Format: YYYY-MM
  monthLabel: string;      // e.g., "February 2026"
  status: WeekStatus;
  totalIncidents: number;
  rcasDelivered: number;
  rcasWithinSLA: number;
  rcasBreached: number;
  compliancePercent: number | null;
  weeks: WeeklyRCAStatus[];
}

// Get ISO week number
function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// Get week ID from date
export function getWeekId(date: Date): string {
  const year = date.getFullYear();
  const week = getISOWeek(date);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

// Get week start (Sunday) and end (Saturday) dates
export function getWeekBounds(date: Date): { start: Date; end: Date } {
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

// Format date range for display
function formatWeekLabel(start: Date, end: Date): string {
  const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
  const startDay = start.getDate();
  const endDay = end.getDate();
  
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
}

// Determine week status based on entries
function determineWeekStatus(
  entries: RCAEntry[],
  markedAsNA: boolean,
  isCurrentWeek: boolean
): WeekStatus {
  // If manually marked as NA (no incidents)
  if (markedAsNA && entries.length === 0) {
    return 'na';
  }
  
  // No entries and not marked - could be pending or NA
  if (entries.length === 0) {
    return isCurrentWeek ? 'pending' : 'na';
  }
  
  const withinSLA = entries.filter(e => e.slaStatus === 'met').length;
  const breached = entries.filter(e => e.slaStatus === 'breached').length;
  
  if (breached === 0 && withinSLA > 0) {
    return 'met';
  }
  if (withinSLA === 0 && breached > 0) {
    return 'breached';
  }
  if (withinSLA > 0 && breached > 0) {
    return 'partial'; // Some met, some breached
  }
  
  return 'pending';
}

// Generate weekly tracker data
export function generateWeeklyTracker(
  entries: RCAEntry[],
  weeksToShow: number = 12,
  naWeeks: string[] = [] // Week IDs marked as NA
): WeeklyRCAStatus[] {
  const weeks: WeeklyRCAStatus[] = [];
  const now = new Date();
  const currentWeekId = getWeekId(now);
  
  // Group entries by week
  const entriesByWeek = new Map<string, RCAEntry[]>();
  entries.forEach(entry => {
    const issueDate = new Date(entry.issueDateTime);
    const weekId = getWeekId(issueDate);
    const existing = entriesByWeek.get(weekId) || [];
    existing.push(entry);
    entriesByWeek.set(weekId, existing);
  });
  
  // Generate weeks going backwards from current
  for (let i = 0; i < weeksToShow; i++) {
    const weekDate = new Date(now);
    weekDate.setDate(weekDate.getDate() - (i * 7));
    
    const { start, end } = getWeekBounds(weekDate);
    const weekId = getWeekId(start);
    const weekEntries = entriesByWeek.get(weekId) || [];
    const isCurrentWeek = weekId === currentWeekId;
    const markedAsNA = naWeeks.includes(weekId);
    
    const withinSLA = weekEntries.filter(e => e.slaStatus === 'met').length;
    const breached = weekEntries.filter(e => e.slaStatus === 'breached').length;
    const totalIncidents = weekEntries.length;
    
    const status = determineWeekStatus(weekEntries, markedAsNA, isCurrentWeek);
    const compliancePercent = totalIncidents > 0 
      ? Math.round((withinSLA / totalIncidents) * 1000) / 10
      : null;
    
    weeks.push({
      weekId,
      weekStart: start.toISOString(),
      weekEnd: end.toISOString(),
      displayLabel: formatWeekLabel(start, end),
      status,
      totalIncidents,
      rcasDelivered: withinSLA + breached,
      rcasWithinSLA: withinSLA,
      rcasBReached: breached,
      rcasPending: 0, // For future: track pending issues
      compliancePercent,
      entries: weekEntries,
      isCurrentWeek,
      markedAsNA,
    });
  }
  
  return weeks;
}

// Generate monthly tracker data
export function generateMonthlyTracker(
  entries: RCAEntry[],
  monthsToShow: number = 6
): MonthlyRCAStatus[] {
  const months: MonthlyRCAStatus[] = [];
  const now = new Date();
  
  for (let i = 0; i < monthsToShow; i++) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthId = `${monthDate.getFullYear()}-${(monthDate.getMonth() + 1).toString().padStart(2, '0')}`;
    const monthLabel = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    // Get entries for this month
    const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999);
    
    const monthEntries = entries.filter(entry => {
      const issueDate = new Date(entry.issueDateTime);
      return issueDate >= monthStart && issueDate <= monthEnd;
    });
    
    const withinSLA = monthEntries.filter(e => e.slaStatus === 'met').length;
    const breached = monthEntries.filter(e => e.slaStatus === 'breached').length;
    const totalIncidents = monthEntries.length;
    
    let status: WeekStatus = 'na';
    if (totalIncidents > 0) {
      if (breached === 0) status = 'met';
      else if (withinSLA === 0) status = 'breached';
      else status = 'partial';
    }
    
    const compliancePercent = totalIncidents > 0 
      ? Math.round((withinSLA / totalIncidents) * 1000) / 10
      : null;
    
    // Generate weeks for this month
    const weeksInMonth: WeeklyRCAStatus[] = [];
    const weekDate = new Date(monthStart);
    while (weekDate <= monthEnd) {
      const { start, end } = getWeekBounds(weekDate);
      const weekId = getWeekId(start);
      
      // Only include if week overlaps with this month significantly
      if (start <= monthEnd && end >= monthStart) {
        const weekEntries = monthEntries.filter(entry => {
          const issueDate = new Date(entry.issueDateTime);
          return issueDate >= start && issueDate <= end;
        });
        
        const weekWithinSLA = weekEntries.filter(e => e.slaStatus === 'met').length;
        const weekBreached = weekEntries.filter(e => e.slaStatus === 'breached').length;
        
        let weekStatus: WeekStatus = 'na';
        if (weekEntries.length > 0) {
          if (weekBreached === 0) weekStatus = 'met';
          else if (weekWithinSLA === 0) weekStatus = 'breached';
          else weekStatus = 'partial';
        }
        
        weeksInMonth.push({
          weekId,
          weekStart: start.toISOString(),
          weekEnd: end.toISOString(),
          displayLabel: formatWeekLabel(start, end),
          status: weekStatus,
          totalIncidents: weekEntries.length,
          rcasDelivered: weekWithinSLA + weekBreached,
          rcasWithinSLA: weekWithinSLA,
          rcasBReached: weekBreached,
          rcasPending: 0,
          compliancePercent: weekEntries.length > 0 
            ? Math.round((weekWithinSLA / weekEntries.length) * 1000) / 10
            : null,
          entries: weekEntries,
          isCurrentWeek: false,
          markedAsNA: false,
        });
      }
      
      weekDate.setDate(weekDate.getDate() + 7);
    }
    
    months.push({
      monthId,
      monthLabel,
      status,
      totalIncidents,
      rcasDelivered: withinSLA + breached,
      rcasWithinSLA: withinSLA,
      rcasBreached: breached,
      compliancePercent,
      weeks: weeksInMonth,
    });
  }
  
  return months;
}

// Status display helpers
export const STATUS_CONFIG = {
  na: {
    label: 'NA',
    fullLabel: 'No Incidents',
    color: '#6b7280', // Gray
    bgColor: '#374151',
    description: 'No S1/S2 issues reported',
  },
  met: {
    label: 'Met',
    fullLabel: 'SLA Met',
    color: '#22c55e', // Green
    bgColor: '#166534',
    description: 'All RCAs delivered within 24 hours',
  },
  breached: {
    label: 'Breached',
    fullLabel: 'SLA Breached',
    color: '#ef4444', // Red
    bgColor: '#991b1b',
    description: 'RCAs exceeded 24-hour target',
  },
  partial: {
    label: 'Partial',
    fullLabel: 'Partially Met',
    color: '#f59e0b', // Amber
    bgColor: '#92400e',
    description: 'Some RCAs met SLA, some breached',
  },
  pending: {
    label: 'Pending',
    fullLabel: 'In Progress',
    color: '#3b82f6', // Blue
    bgColor: '#1e40af',
    description: 'Current week - tracking in progress',
  },
};

