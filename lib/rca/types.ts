// Preliminary RCA Types
// Sanjeev Babbar - Amdocs

export type Severity = 'S1' | 'S2';
export type BusinessUnit = 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU';
export type SLAStatus = 'met' | 'breached';

export interface RCAEntry {
  id: string;
  issueId: string;           // Ticket/Incident number (e.g., IN15224290)
  summary: string;           // Brief description
  severity: Severity;        // S1 (Critical) or S2 (High)
  businessUnit: BusinessUnit;
  issueDateTime: string;     // ISO datetime when issue occurred
  rcaDeliveryDateTime: string; // ISO datetime when RCA was delivered
  targetDeliveryDate: string; // Auto-calculated: Next business day from issue date
  hoursToDeliver: number;    // Auto-calculated
  slaStatus: SLAStatus;      // Auto-calculated: 'met' if delivered by next business day
  notes?: string;            // Optional comments
  createdAt: string;         // When this entry was created
  updatedAt: string;         // When this entry was last updated
}

export interface RCASummary {
  totalRCAs: number;
  withinSLA: number;
  breachedSLA: number;
  compliancePercent: number;
  avgHoursToDeliver: number;
  periodStart: string;
  periodEnd: string;
}

export interface RCAWeeklyData {
  weekStart: string;
  weekEnd: string;
  entries: RCAEntry[];
  summary: RCASummary;
}

// Calculate next business day (skip weekends)
export function getNextBusinessDay(date: Date): Date {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  // If it falls on Saturday (6), move to Monday
  if (nextDay.getDay() === 6) {
    nextDay.setDate(nextDay.getDate() + 2);
  }
  // If it falls on Sunday (0), move to Monday
  else if (nextDay.getDay() === 0) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  // Set to end of day (23:59:59)
  nextDay.setHours(23, 59, 59, 999);
  
  return nextDay;
}

// Calculate target delivery date (next business day from issue date)
export function calculateTargetDeliveryDate(issueDateTime: string): string {
  const issueDate = new Date(issueDateTime);
  const targetDate = getNextBusinessDay(issueDate);
  return targetDate.toISOString();
}

// Calculate hours between two dates
export function calculateHours(issueDateTime: string, rcaDeliveryDateTime: string): number {
  const issue = new Date(issueDateTime);
  const delivery = new Date(rcaDeliveryDateTime);
  const diffMs = delivery.getTime() - issue.getTime();
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 10) / 10; // Round to 1 decimal
}

// Determine SLA status (next business day target)
export function determineSLAStatus(rcaDeliveryDateTime: string, targetDeliveryDate: string): SLAStatus {
  const delivery = new Date(rcaDeliveryDateTime);
  const target = new Date(targetDeliveryDate);
  return delivery <= target ? 'met' : 'breached';
}

// Create a new RCA entry with auto-calculated fields
export function createRCAEntry(
  data: Omit<RCAEntry, 'id' | 'targetDeliveryDate' | 'hoursToDeliver' | 'slaStatus' | 'createdAt' | 'updatedAt'>
): RCAEntry {
  const targetDeliveryDate = calculateTargetDeliveryDate(data.issueDateTime);
  const hoursToDeliver = calculateHours(data.issueDateTime, data.rcaDeliveryDateTime);
  const slaStatus = determineSLAStatus(data.rcaDeliveryDateTime, targetDeliveryDate);
  const now = new Date().toISOString();
  
  return {
    ...data,
    id: `RCA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    targetDeliveryDate,
    hoursToDeliver,
    slaStatus,
    createdAt: now,
    updatedAt: now,
  };
}

// Calculate summary from entries
export function calculateRCASummary(entries: RCAEntry[], periodStart: string, periodEnd: string): RCASummary {
  const totalRCAs = entries.length;
  const withinSLA = entries.filter(e => e.slaStatus === 'met').length;
  const breachedSLA = entries.filter(e => e.slaStatus === 'breached').length;
  const compliancePercent = totalRCAs > 0 ? Math.round((withinSLA / totalRCAs) * 1000) / 10 : 100;
  const avgHoursToDeliver = totalRCAs > 0 
    ? Math.round((entries.reduce((sum, e) => sum + e.hoursToDeliver, 0) / totalRCAs) * 10) / 10
    : 0;

  return {
    totalRCAs,
    withinSLA,
    breachedSLA,
    compliancePercent,
    avgHoursToDeliver,
    periodStart,
    periodEnd,
  };
}

