// Governance Report Tracking Types
// Sanjeev Babbar - Amdocs Digital COE

export type ReportFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly';
export type ReportCategory = 'operational' | 'financial' | 'compliance' | 'performance' | 'governance';
export type DeliveryStatus = 'pending' | 'delivered' | 'delayed' | 'missed';

/**
 * Report Definition - Master record for a governance report
 */
export interface GovernanceReport {
  id: string;
  reportName: string;
  description: string;
  frequency: ReportFrequency;
  expectedDeliveryDay: string;  // "Monday", "Friday" for weekly; "1", "15", "Last" for monthly
  expectedDeliveryTime?: string; // "09:00", "17:00"
  category: ReportCategory;
  owner: string;
  recipients: string[];
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

/**
 * Individual Report Delivery Record
 */
export interface ReportDelivery {
  id: string;
  reportId: string;
  reportName: string;
  frequency: ReportFrequency;
  category: ReportCategory;
  scheduledDate: string;      // ISO date string
  actualDeliveryDate: string | null;
  status: DeliveryStatus;
  deliveredBy: string;
  notes: string;
  comments: string;           // Additional comments for the delivery
  createdAt: string;
  updatedAt: string;
}

/**
 * Weekly/Monthly Summary Stats
 */
export interface DeliverySummary {
  period: string;
  totalScheduled: number;
  delivered: number;
  delayed: number;
  missed: number;
  pending: number;
  onTimePercentage: number;
  compliancePercentage: number;
}

// Helper functions
export function generateReportId(): string {
  return `RPT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function generateDeliveryId(): string {
  return `DEL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Calculate delivery status based on dates
 */
export function calculateDeliveryStatus(
  scheduledDate: string,
  actualDeliveryDate: string | null
): DeliveryStatus {
  const scheduled = new Date(scheduledDate);
  const now = new Date();
  
  if (!actualDeliveryDate) {
    // Not delivered yet
    if (now > scheduled) {
      // Past due date - check if within grace period (1 day)
      const gracePeriod = new Date(scheduled);
      gracePeriod.setDate(gracePeriod.getDate() + 1);
      return now > gracePeriod ? 'missed' : 'pending';
    }
    return 'pending';
  }
  
  const actual = new Date(actualDeliveryDate);
  return actual <= scheduled ? 'delivered' : 'delayed';
}

/**
 * Calculate summary statistics
 */
export function calculateDeliverySummary(
  deliveries: ReportDelivery[],
  period: string
): DeliverySummary {
  const totalScheduled = deliveries.length;
  const delivered = deliveries.filter(d => d.status === 'delivered').length;
  const delayed = deliveries.filter(d => d.status === 'delayed').length;
  const missed = deliveries.filter(d => d.status === 'missed').length;
  const pending = deliveries.filter(d => d.status === 'pending').length;
  
  const onTimePercentage = totalScheduled > 0 
    ? Math.round((delivered / totalScheduled) * 100) 
    : 100;
  
  const compliancePercentage = totalScheduled > 0 
    ? Math.round(((delivered + delayed) / totalScheduled) * 100) 
    : 100;
  
  return {
    period,
    totalScheduled,
    delivered,
    delayed,
    missed,
    pending,
    onTimePercentage,
    compliancePercentage,
  };
}

/**
 * Get next scheduled delivery date based on frequency
 */
export function getNextDeliveryDate(
  frequency: ReportFrequency,
  expectedDay: string,
  fromDate: Date = new Date()
): Date {
  const result = new Date(fromDate);
  
  switch (frequency) {
    case 'daily':
      result.setDate(result.getDate() + 1);
      break;
      
    case 'weekly':
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const targetDay = dayNames.indexOf(expectedDay);
      if (targetDay !== -1) {
        const currentDay = result.getDay();
        const daysUntil = (targetDay - currentDay + 7) % 7 || 7;
        result.setDate(result.getDate() + daysUntil);
      }
      break;
      
    case 'monthly':
      result.setMonth(result.getMonth() + 1);
      if (expectedDay === 'Last') {
        result.setMonth(result.getMonth() + 1, 0); // Last day of month
      } else {
        const day = parseInt(expectedDay);
        if (!isNaN(day)) {
          result.setDate(Math.min(day, new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()));
        }
      }
      break;
      
    case 'quarterly':
      result.setMonth(result.getMonth() + 3);
      const qDay = parseInt(expectedDay);
      if (!isNaN(qDay)) {
        result.setDate(Math.min(qDay, new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()));
      }
      break;
  }
  
  return result;
}

/**
 * Format frequency for display
 */
export function formatFrequency(frequency: ReportFrequency, expectedDay: string): string {
  switch (frequency) {
    case 'daily':
      return 'Daily';
    case 'weekly':
      return `Weekly (${expectedDay})`;
    case 'monthly':
      return `Monthly (${expectedDay === 'Last' ? 'Last day' : `${expectedDay}${getOrdinalSuffix(parseInt(expectedDay))}`})`;
    case 'quarterly':
      return `Quarterly (${expectedDay}${getOrdinalSuffix(parseInt(expectedDay))})`;
  }
}

function getOrdinalSuffix(n: number): string {
  if (isNaN(n)) return '';
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

/**
 * Category colors
 */
export const categoryColors: Record<ReportCategory, string> = {
  operational: '#3b82f6',  // Blue
  financial: '#10b981',    // Green
  compliance: '#f59e0b',   // Amber
  performance: '#8b5cf6',  // Purple
  governance: '#ec4899',   // Pink
};

/**
 * Status colors
 */
export const statusColors: Record<DeliveryStatus, string> = {
  pending: '#6b7280',      // Gray
  delivered: '#10b981',    // Green
  delayed: '#f59e0b',      // Amber
  missed: '#ef4444',       // Red
};

