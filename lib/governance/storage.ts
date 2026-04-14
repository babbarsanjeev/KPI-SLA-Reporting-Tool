// Governance Report Storage
// Sanjeev Babbar - Amdocs Digital COE

import { promises as fs } from 'fs';
import path from 'path';
import {
  GovernanceReport,
  ReportDelivery,
  generateReportId,
  generateDeliveryId,
  DeliverySummary,
  calculateDeliverySummary,
} from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const REPORTS_FILE = path.join(DATA_DIR, 'governance-reports.json');
const DELIVERIES_FILE = path.join(DATA_DIR, 'governance-deliveries.json');

// ============================================
// REPORT REGISTRY OPERATIONS
// ============================================

/**
 * Get all governance reports
 */
export async function getAllReports(): Promise<GovernanceReport[]> {
  try {
    const data = await fs.readFile(REPORTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // Return default reports if file doesn't exist
    return getDefaultReports();
  }
}

/**
 * Get active reports only
 */
export async function getActiveReports(): Promise<GovernanceReport[]> {
  const reports = await getAllReports();
  return reports.filter(r => r.status === 'active');
}

/**
 * Add a new report
 */
export async function addReport(
  report: Omit<GovernanceReport, 'id' | 'createdAt' | 'updatedAt'>
): Promise<GovernanceReport> {
  const reports = await getAllReports();
  
  const newReport: GovernanceReport = {
    ...report,
    id: generateReportId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  reports.push(newReport);
  await saveReports(reports);
  
  return newReport;
}

/**
 * Update a report
 */
export async function updateReport(
  id: string,
  updates: Partial<GovernanceReport>
): Promise<GovernanceReport | null> {
  const reports = await getAllReports();
  const index = reports.findIndex(r => r.id === id);
  
  if (index === -1) return null;
  
  reports[index] = {
    ...reports[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  
  await saveReports(reports);
  return reports[index];
}

/**
 * Delete a report
 */
export async function deleteReport(id: string): Promise<boolean> {
  const reports = await getAllReports();
  const filteredReports = reports.filter(r => r.id !== id);
  
  if (filteredReports.length === reports.length) return false;
  
  await saveReports(filteredReports);
  
  // Also delete related deliveries
  const deliveries = await getAllDeliveries();
  const filteredDeliveries = deliveries.filter(d => d.reportId !== id);
  await saveDeliveries(filteredDeliveries);
  
  return true;
}

async function saveReports(reports: GovernanceReport[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2));
}

// ============================================
// DELIVERY TRACKING OPERATIONS
// ============================================

/**
 * Get all deliveries
 */
export async function getAllDeliveries(): Promise<ReportDelivery[]> {
  try {
    const data = await fs.readFile(DELIVERIES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return getDefaultDeliveries();
  }
}

/**
 * Get deliveries for a specific period
 */
export async function getDeliveriesByPeriod(
  startDate: string,
  endDate: string
): Promise<ReportDelivery[]> {
  const deliveries = await getAllDeliveries();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return deliveries.filter(d => {
    const scheduled = new Date(d.scheduledDate);
    return scheduled >= start && scheduled <= end;
  });
}

/**
 * Get this week's deliveries
 */
export async function getWeeklyDeliveries(): Promise<ReportDelivery[]> {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6); // Saturday
  endOfWeek.setHours(23, 59, 59, 999);
  
  return getDeliveriesByPeriod(startOfWeek.toISOString(), endOfWeek.toISOString());
}

/**
 * Get this month's deliveries
 */
export async function getMonthlyDeliveries(): Promise<ReportDelivery[]> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  return getDeliveriesByPeriod(startOfMonth.toISOString(), endOfMonth.toISOString());
}

/**
 * Add a delivery record
 */
export async function addDelivery(
  delivery: Omit<ReportDelivery, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ReportDelivery> {
  const deliveries = await getAllDeliveries();
  
  const newDelivery: ReportDelivery = {
    ...delivery,
    id: generateDeliveryId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  deliveries.push(newDelivery);
  await saveDeliveries(deliveries);
  
  return newDelivery;
}

/**
 * Update a delivery record
 */
export async function updateDelivery(
  id: string,
  updates: Partial<ReportDelivery>
): Promise<ReportDelivery | null> {
  const deliveries = await getAllDeliveries();
  const index = deliveries.findIndex(d => d.id === id);
  
  if (index === -1) return null;
  
  deliveries[index] = {
    ...deliveries[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  
  await saveDeliveries(deliveries);
  return deliveries[index];
}

/**
 * Mark a delivery as delivered
 */
export async function markDelivered(
  id: string,
  actualDeliveryDate: string,
  deliveredBy: string,
  notes?: string,
  comments?: string
): Promise<ReportDelivery | null> {
  const deliveries = await getAllDeliveries();
  const index = deliveries.findIndex(d => d.id === id);
  
  if (index === -1) return null;
  
  const delivery = deliveries[index];
  const scheduled = new Date(delivery.scheduledDate);
  const actual = new Date(actualDeliveryDate);
  
  deliveries[index] = {
    ...delivery,
    actualDeliveryDate,
    status: actual <= scheduled ? 'delivered' : 'delayed',
    deliveredBy,
    notes: notes || delivery.notes,
    comments: comments || delivery.comments || '',
    updatedAt: new Date().toISOString(),
  };
  
  await saveDeliveries(deliveries);
  return deliveries[index];
}

/**
 * Delete a delivery record
 */
export async function deleteDelivery(id: string): Promise<boolean> {
  const deliveries = await getAllDeliveries();
  const filtered = deliveries.filter(d => d.id !== id);
  
  if (filtered.length === deliveries.length) return false;
  
  await saveDeliveries(filtered);
  return true;
}

async function saveDeliveries(deliveries: ReportDelivery[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DELIVERIES_FILE, JSON.stringify(deliveries, null, 2));
}

// ============================================
// SUMMARY & STATISTICS
// ============================================

/**
 * Get weekly summary
 */
export async function getWeeklySummary(): Promise<DeliverySummary> {
  const deliveries = await getWeeklyDeliveries();
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  
  return calculateDeliverySummary(
    deliveries,
    `Week of ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  );
}

/**
 * Get monthly summary
 */
export async function getMonthlySummary(): Promise<DeliverySummary> {
  const deliveries = await getMonthlyDeliveries();
  const now = new Date();
  
  return calculateDeliverySummary(
    deliveries,
    now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  );
}

/**
 * Get overall governance KPI (last 30 days)
 */
export async function getGovernanceKPI(): Promise<number> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  
  const deliveries = await getDeliveriesByPeriod(
    thirtyDaysAgo.toISOString(),
    now.toISOString()
  );
  
  if (deliveries.length === 0) return 100;
  
  const onTime = deliveries.filter(d => d.status === 'delivered').length;
  const kpiPercentage = Math.round((onTime / deliveries.length) * 100);
  
  // DEBUG: Log calculation for troubleshooting sidebar discrepancy
  console.log('📊 Governance KPI Calculation (Last 30 Days):');
  console.log(`   Period: ${thirtyDaysAgo.toISOString().split('T')[0]} to ${now.toISOString().split('T')[0]}`);
  console.log(`   Total Scheduled: ${deliveries.length}`);
  console.log(`   Delivered On-Time: ${onTime}`);
  console.log(`   Pending: ${deliveries.filter(d => d.status === 'pending').length}`);
  console.log(`   Delayed: ${deliveries.filter(d => d.status === 'delayed').length}`);
  console.log(`   KPI: ${onTime} / ${deliveries.length} × 100 = ${kpiPercentage}%`);
  
  return kpiPercentage;
}

/**
 * KPI Details interface for breach reporting
 */
export interface KPIDetails {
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
}

/**
 * Get detailed governance KPI with breach report (last 30 days)
 */
export async function getGovernanceKPIDetails(): Promise<KPIDetails> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  
  const deliveries = await getDeliveriesByPeriod(
    thirtyDaysAgo.toISOString(),
    now.toISOString()
  );
  
  const onTime = deliveries.filter(d => d.status === 'delivered');
  const delayed = deliveries.filter(d => d.status === 'delayed');
  const missed = deliveries.filter(d => d.status === 'missed');
  const pending = deliveries.filter(d => d.status === 'pending');
  
  // Breached = delayed + missed + pending (anything not "delivered")
  const breached = deliveries.filter(d => d.status !== 'delivered');
  
  const kpiPercentage = deliveries.length === 0 
    ? 100 
    : Math.round((onTime.length / deliveries.length) * 100);
  
  return {
    kpiPercentage,
    periodStart: thirtyDaysAgo.toISOString(),
    periodEnd: now.toISOString(),
    totalDeliveries: deliveries.length,
    onTimeCount: onTime.length,
    delayedCount: delayed.length,
    missedCount: missed.length,
    pendingCount: pending.length,
    breachedReports: breached.map(d => ({
      id: d.id,
      reportName: d.reportName,
      category: d.category,
      scheduledDate: d.scheduledDate,
      status: d.status,
      deliveredBy: d.deliveredBy || '',
      actualDeliveryDate: d.actualDeliveryDate,
      comments: d.comments || '',
    })).sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()),
  };
}

// ============================================
// AUTO-GENERATION & STATUS UPDATE
// ============================================

/**
 * Get scheduled dates for a report in a date range
 */
function getScheduledDatesInRange(report: GovernanceReport, startDate: Date, endDate: Date): Date[] {
  const dates: Date[] = [];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  if (report.frequency === 'weekly') {
    const targetDay = dayNames.indexOf(report.expectedDeliveryDay);
    if (targetDay === -1) return dates;
    
    let current = new Date(startDate);
    while (current.getDay() !== targetDay) {
      current.setDate(current.getDate() + 1);
    }
    
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 7);
    }
  } else if (report.frequency === 'monthly') {
    const dayOfMonth = parseInt(report.expectedDeliveryDay) || 1;
    let current = new Date(startDate.getFullYear(), startDate.getMonth(), dayOfMonth);
    
    if (current < startDate) {
      current.setMonth(current.getMonth() + 1);
    }
    
    while (current <= endDate) {
      const lastDayOfMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
      const actualDay = Math.min(dayOfMonth, lastDayOfMonth);
      const scheduledDate = new Date(current.getFullYear(), current.getMonth(), actualDay);
      
      if (scheduledDate >= startDate && scheduledDate <= endDate) {
        dates.push(scheduledDate);
      }
      current.setMonth(current.getMonth() + 1);
    }
  } else if (report.frequency === 'quarterly') {
    const dayOfMonth = parseInt(report.expectedDeliveryDay) || 15;
    const quarterMonths = [0, 3, 6, 9];
    
    for (let year = startDate.getFullYear(); year <= endDate.getFullYear(); year++) {
      for (const month of quarterMonths) {
        const scheduledDate = new Date(year, month, dayOfMonth);
        if (scheduledDate >= startDate && scheduledDate <= endDate) {
          dates.push(scheduledDate);
        }
      }
    }
  }
  
  return dates.sort((a, b) => a.getTime() - b.getTime());
}

/**
 * Auto-generate deliveries for a period based on report registry
 */
export async function generateDeliveriesForPeriod(
  startDate: Date,
  endDate: Date
): Promise<ReportDelivery[]> {
  const reports = await getActiveReports();
  const existingDeliveries = await getAllDeliveries();
  const newDeliveries: ReportDelivery[] = [];
  
  for (const report of reports) {
    const scheduledDates = getScheduledDatesInRange(report, startDate, endDate);
    
    for (const scheduledDate of scheduledDates) {
      const dateStr = scheduledDate.toISOString().split('T')[0];
      const exists = existingDeliveries.some(d => 
        d.reportId === report.id && 
        d.scheduledDate.split('T')[0] === dateStr
      );
      
      if (!exists) {
        const newDelivery: ReportDelivery = {
          id: generateDeliveryId(),
          reportId: report.id,
          reportName: report.reportName,
          frequency: report.frequency,
          category: report.category,
          scheduledDate: scheduledDate.toISOString(),
          actualDeliveryDate: null,
          status: 'pending',
          deliveredBy: '',
          notes: '',
          comments: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        newDeliveries.push(newDelivery);
      }
    }
  }
  
  if (newDeliveries.length > 0) {
    const allDeliveries = [...existingDeliveries, ...newDeliveries];
    await saveDeliveries(allDeliveries);
  }
  
  return newDeliveries;
}

/**
 * Get weekly deliveries with auto-generation
 */
export async function getWeeklyDeliveriesWithGeneration(): Promise<ReportDelivery[]> {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  
  await generateDeliveriesForPeriod(startOfWeek, endOfWeek);
  return getDeliveriesByPeriod(startOfWeek.toISOString(), endOfWeek.toISOString());
}

/**
 * Get monthly deliveries with auto-generation
 */
export async function getMonthlyDeliveriesWithGeneration(): Promise<ReportDelivery[]> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  await generateDeliveriesForPeriod(startOfMonth, endOfMonth);
  return getDeliveriesByPeriod(startOfMonth.toISOString(), endOfMonth.toISOString());
}

/**
 * Get only delivered/delayed reports (for All Deliveries view)
 */
export async function getDeliveredReports(): Promise<ReportDelivery[]> {
  const deliveries = await getAllDeliveries();
  return deliveries
    .filter(d => d.status === 'delivered' || d.status === 'delayed')
    .sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());
}

/**
 * Update delivery status directly
 */
export async function updateDeliveryStatus(
  id: string,
  status: 'pending' | 'delivered' | 'delayed' | 'missed',
  deliveredBy?: string,
  actualDeliveryDate?: string,
  notes?: string,
  comments?: string
): Promise<ReportDelivery | null> {
  const deliveries = await getAllDeliveries();
  const index = deliveries.findIndex(d => d.id === id);
  
  if (index === -1) return null;
  
  const delivery = deliveries[index];
  const now = new Date().toISOString();
  
  deliveries[index] = {
    ...delivery,
    status,
    deliveredBy: deliveredBy !== undefined ? deliveredBy : delivery.deliveredBy,
    actualDeliveryDate: (status === 'delivered' || status === 'delayed') 
      ? (actualDeliveryDate || now) 
      : null,
    notes: notes !== undefined ? notes : delivery.notes,
    comments: comments !== undefined ? comments : delivery.comments,
    updatedAt: now,
  };
  
  await saveDeliveries(deliveries);
  return deliveries[index];
}

// ============================================
// DEFAULT DATA (Starting Jan 2026)
// ============================================

function getDefaultReports(): GovernanceReport[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'RPT-001',
      reportName: 'Weekly Executive Report - MGS',
      description: 'Summary of all MGS activities for week',
      frequency: 'weekly',
      expectedDeliveryDay: 'Monday',
      expectedDeliveryTime: '09:00',
      category: 'operational',
      owner: 'Sanjeev Babbar',
      recipients: ['management@lla.com'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RPT-002',
      reportName: 'WSR',
      description: 'Weekly Status Report',
      frequency: 'weekly',
      expectedDeliveryDay: 'Tuesday',
      expectedDeliveryTime: '10:00',
      category: 'operational',
      owner: 'Sanjeev/Harold',
      recipients: ['leadership@lla.com'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RPT-003',
      reportName: 'MSR',
      description: 'Monthly Status Report',
      frequency: 'monthly',
      expectedDeliveryDay: '10',
      expectedDeliveryTime: '10:00',
      category: 'operational',
      owner: 'Sanjeev/Harold',
      recipients: ['leadership@lla.com'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RPT-004',
      reportName: 'QBR',
      description: 'Quarterly Business Report',
      frequency: 'quarterly',
      expectedDeliveryDay: '15',
      expectedDeliveryTime: '14:00',
      category: 'operational',
      owner: 'Sanjeev/Harold',
      recipients: ['leadership@lla.com'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RPT-005',
      reportName: 'Monthly SOX Revenue Report',
      description: 'Monthly SOX Revenue - JNL Report',
      frequency: 'monthly',
      expectedDeliveryDay: '5',
      expectedDeliveryTime: '12:00',
      category: 'financial',
      owner: 'Kapil Kaliyamoorthy',
      recipients: ['finance@lla.com'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function getDefaultDeliveries(): ReportDelivery[] {
  const deliveries: ReportDelivery[] = [];
  const reports = getDefaultReports();
  
  // Generate deliveries from Jan 2026 to current date
  const startDate = new Date(2026, 0, 1); // Jan 1, 2026
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  for (const report of reports) {
    const scheduledDates = getScheduledDatesInRange(report, startDate, now);
    
    for (const scheduledDate of scheduledDates) {
      // Past dates are delivered, today/future are pending
      const scheduleDay = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
      const isPast = scheduleDay < today;
      
      deliveries.push({
        id: `DEL-${report.id}-${scheduledDate.getTime()}`,
        reportId: report.id,
        reportName: report.reportName,
        frequency: report.frequency,
        category: report.category,
        scheduledDate: scheduledDate.toISOString(),
        actualDeliveryDate: isPast ? scheduledDate.toISOString() : null,
        status: isPast ? 'delivered' : 'pending',
        deliveredBy: isPast ? report.owner : '',
        notes: '',
        comments: '',
        createdAt: scheduledDate.toISOString(),
        updatedAt: scheduledDate.toISOString(),
      });
    }
  }
  
  return deliveries.sort((a, b) => 
    new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
  );
}

