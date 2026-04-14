// Final RCA Types
// Sanjeev Babbar - Amdocs

export type Severity = 'S1' | 'S2';
export type BusinessUnit = 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU';
export type SLAStatus = 'met' | 'breached';
export type FinalRCAStatus = 'pending' | 'delivered';

export interface FinalRCAEntry {
  id: string;
  preliminaryRCAId: string;     // Link to Preliminary RCA entry
  issueId: string;              // Ticket/Incident number (e.g., IN15224290)
  summary: string;              // Brief description
  severity: Severity;           // S1 (Critical) or S2 (High)
  businessUnit: BusinessUnit;
  issueDateTime: string;        // ISO datetime when issue occurred
  preliminaryRCADateTime: string; // When Preliminary RCA was delivered
  targetDeliveryDate: string;   // Auto-calculated: 7 business days from preliminary RCA delivery
  finalRCADateTime: string | null; // When Final RCA was delivered (null if pending)
  businessDaysToDeliver: number | null; // Auto-calculated (null if pending)
  slaStatus: SLAStatus | null;  // Auto-calculated: 'met' if <= 7 business days
  status: FinalRCAStatus;       // pending or delivered
  notes?: string;               // Optional comments
  createdAt: string;            // When this entry was created
  updatedAt: string;            // When this entry was last updated
}

export interface FinalRCASummary {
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

export interface FinalRCAWeeklyData {
  weekStart: string;
  weekEnd: string;
  entries: FinalRCAEntry[];
  summary: FinalRCASummary;
}

// Add N business days to a date (excludes weekends)
export function addBusinessDays(startDate: string, daysToAdd: number): Date {
  const date = new Date(startDate);
  let addedDays = 0;
  
  while (addedDays < daysToAdd) {
    date.setDate(date.getDate() + 1);
    const dayOfWeek = date.getDay();
    // Skip weekends
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  
  // Set to end of day (23:59:59)
  date.setHours(23, 59, 59, 999);
  
  return date;
}

// Calculate target delivery date (7 business days from preliminary RCA)
export function calculateTargetDeliveryDate(preliminaryRCADateTime: string): string {
  const targetDate = addBusinessDays(preliminaryRCADateTime, 7);
  return targetDate.toISOString();
}

// Calculate business days between two dates (excludes weekends)
export function calculateBusinessDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  let businessDays = 0;
  const current = new Date(start);
  
  while (current <= end) {
    const dayOfWeek = current.getDay();
    // 0 = Sunday, 6 = Saturday
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return businessDays;
}

// Determine SLA status (7 business days target)
export function determineFinalRCASLAStatus(businessDays: number | null): SLAStatus | null {
  if (businessDays === null) return null;
  return businessDays <= 7 ? 'met' : 'breached';
}

// Create a new Final RCA entry from Preliminary RCA
export function createFinalRCAFromPreliminary(
  preliminaryRCA: {
    id: string;
    issueId: string;
    summary: string;
    severity: Severity;
    businessUnit: BusinessUnit;
    issueDateTime: string;
    rcaDeliveryDateTime: string;
  }
): FinalRCAEntry {
  const now = new Date().toISOString();
  const targetDeliveryDate = calculateTargetDeliveryDate(preliminaryRCA.rcaDeliveryDateTime);
  
  return {
    id: `FRCA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    preliminaryRCAId: preliminaryRCA.id,
    issueId: preliminaryRCA.issueId,
    summary: preliminaryRCA.summary,
    severity: preliminaryRCA.severity,
    businessUnit: preliminaryRCA.businessUnit,
    issueDateTime: preliminaryRCA.issueDateTime,
    preliminaryRCADateTime: preliminaryRCA.rcaDeliveryDateTime,
    targetDeliveryDate,
    finalRCADateTime: null,
    businessDaysToDeliver: null,
    slaStatus: null,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
}

// Mark Final RCA as delivered
// SLA is 7 business days from PRELIMINARY RCA delivery date (not issue date)
export function markFinalRCADelivered(
  entry: FinalRCAEntry,
  finalRCADateTime: string
): FinalRCAEntry {
  // Calculate business days from Preliminary RCA delivery to Final RCA delivery
  const businessDaysToDeliver = calculateBusinessDays(entry.preliminaryRCADateTime, finalRCADateTime);
  const slaStatus = determineFinalRCASLAStatus(businessDaysToDeliver);
  
  return {
    ...entry,
    finalRCADateTime,
    businessDaysToDeliver,
    slaStatus,
    status: 'delivered',
    updatedAt: new Date().toISOString(),
  };
}

// Calculate summary from entries
export function calculateFinalRCASummary(
  entries: FinalRCAEntry[], 
  periodStart: string, 
  periodEnd: string
): FinalRCASummary {
  const totalFinalRCAs = entries.length;
  const deliveredRCAs = entries.filter(e => e.status === 'delivered').length;
  const pendingRCAs = entries.filter(e => e.status === 'pending').length;
  const deliveredEntries = entries.filter(e => e.status === 'delivered' && e.slaStatus !== null);
  const withinSLA = deliveredEntries.filter(e => e.slaStatus === 'met').length;
  const breachedSLA = deliveredEntries.filter(e => e.slaStatus === 'breached').length;
  const compliancePercent = deliveredEntries.length > 0 
    ? Math.round((withinSLA / deliveredEntries.length) * 1000) / 10 
    : 100;
  const avgBusinessDaysToDeliver = deliveredEntries.length > 0 
    ? Math.round((deliveredEntries.reduce((sum, e) => sum + (e.businessDaysToDeliver || 0), 0) / deliveredEntries.length) * 10) / 10
    : 0;

  return {
    totalFinalRCAs,
    deliveredRCAs,
    pendingRCAs,
    withinSLA,
    breachedSLA,
    compliancePercent,
    avgBusinessDaysToDeliver,
    periodStart,
    periodEnd,
  };
}

