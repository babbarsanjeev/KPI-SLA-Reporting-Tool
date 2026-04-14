// Sample KPI Data for LLA Customer Operations
// Sanjeev Babbar - Amdocs

import { KPICurrentValue, KPIDataPoint, KPIStatus } from '@/types/kpi';
import { KPI_DEFINITIONS } from './kpi-definitions';

// Generate sample data points for the last 6 months
const generateDataPoints = (
  baseValue: number,
  target: number,
  variance: number = 2
): KPIDataPoint[] => {
  const points: KPIDataPoint[] = [];
  const today = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const date = new Date(today);
    date.setMonth(date.getMonth() - i);
    
    const randomVariance = (Math.random() - 0.5) * variance * 2;
    const value = Math.max(0, Math.min(100, baseValue + randomVariance));
    
    points.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(value * 100) / 100,
      target,
    });
  }
  
  return points;
};

// Sample current values for all KPIs
export const SAMPLE_KPI_VALUES: KPICurrentValue[] = [
  {
    kpiId: 'system-availability',
    currentValue: 100,
    previousValue: 100,
    target: 99.5,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 100, target: 99.5 },
      { date: '2025-10-01', value: 100, target: 99.5 },
      { date: '2025-11-01', value: 100, target: 99.5 },
      { date: '2025-12-01', value: 100, target: 99.5 },
      { date: '2026-01-01', value: 100, target: 99.5 },
      { date: '2026-02-01', value: 100, target: 99.5 },
    ],
  },
  {
    kpiId: 'incident-management',
    currentValue: 96.8,
    previousValue: 95.5,
    target: 95,
    status: 'good',
    trend: 'up',
    trendPercentage: 1.4,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(96, 95, 1.5),
  },
  {
    kpiId: 'incident-escalation',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 100, target: 100 },
      { date: '2025-10-01', value: 100, target: 100 },
      { date: '2025-11-01', value: 100, target: 100 },
      { date: '2025-12-01', value: 100, target: 100 },
      { date: '2026-01-01', value: 100, target: 100 },
      { date: '2026-02-01', value: 100, target: 100 },
    ],
  },
  {
    kpiId: 'app-config-management',
    currentValue: 100,
    previousValue: 100,
    target: 90,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(100, 90, 0),
  },
  {
    kpiId: 'bill-cycle',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(99.8, 100, 0.3),
  },
  {
    kpiId: 'correct-invoices',
    currentValue: 100,
    previousValue: 100,
    target: 93,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09', value: 100, target: 93 },
      { date: '2025-10', value: 100, target: 93 },
      { date: '2025-11', value: 100, target: 93 },
      { date: '2025-12', value: 100, target: 93 },
      { date: '2026-01', value: 100, target: 93 },
      { date: '2026-02', value: 100, target: 93 },
    ],
  },
  {
    kpiId: 'ordering-cicv',
    currentValue: 0.99,
    previousValue: 1.22,
    target: 1.0,
    status: 'good',
    trend: 'up',
    trendPercentage: 18.9,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-10-01', value: 0.65, target: 1.0 },
      { date: '2025-11-01', value: 0.73, target: 1.0 },
      { date: '2025-12-01', value: 0.55, target: 1.0 },
      { date: '2026-01-01', value: 0.56, target: 1.0 },
      { date: '2026-02-01', value: 1.22, target: 1.0 },
      { date: '2026-03-01', value: 0.99, target: 1.0 },
    ],
  },
  {
    kpiId: 'payment',
    currentValue: 99.98,
    previousValue: 99.97,
    target: 99.5,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0.01,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 99.97, target: 99.5 },
      { date: '2025-10-01', value: 99.98, target: 99.5 },
      { date: '2025-11-01', value: 99.99, target: 99.5 },
      { date: '2025-12-01', value: 99.98, target: 99.5 },
      { date: '2026-01-01', value: 99.98, target: 99.5 },
      { date: '2026-02-01', value: 99.98, target: 99.5 },
    ],
  },
  {
    kpiId: 'payment-others',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 100, target: 100 },
      { date: '2025-10-01', value: 100, target: 100 },
      { date: '2025-11-01', value: 100, target: 100 },
      { date: '2025-12-01', value: 100, target: 100 },
      { date: '2026-01-01', value: 100, target: 100 },
      { date: '2026-02-01', value: 100, target: 100 },
    ],
  },
  {
    kpiId: 'recharges',
    currentValue: 100,
    previousValue: 100,
    target: 99.5,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 100, target: 99.5 },
      { date: '2025-10-01', value: 100, target: 99.5 },
      { date: '2025-11-01', value: 100, target: 99.5 },
      { date: '2025-12-01', value: 100, target: 99.5 },
      { date: '2026-01-01', value: 100, target: 99.5 },
      { date: '2026-02-01', value: 100, target: 99.5 },
    ],
  },
  {
    kpiId: 'journals-delivery',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: [
      { date: '2025-09-01', value: 100, target: 100 },
      { date: '2025-10-01', value: 100, target: 100 },
      { date: '2025-11-01', value: 100, target: 100 },
      { date: '2025-12-01', value: 100, target: 100 },
      { date: '2026-01-01', value: 100, target: 100 },
      { date: '2026-02-01', value: 100, target: 100 },
    ],
  },
  {
    kpiId: 'preliminary-rca',
    currentValue: 98.5,
    previousValue: 97.8,
    target: 98,
    status: 'good',
    trend: 'up',
    trendPercentage: 0.7,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(98, 98, 1),
  },
  {
    kpiId: 'final-rca',
    currentValue: 100,
    previousValue: 100,
    target: 98,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(100, 98, 0),
  },
  {
    kpiId: 'governances',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(99.5, 100, 0.5),
  },
  {
    kpiId: 'monthly-rcs',
    currentValue: 100,
    previousValue: 100,
    target: 100,
    status: 'excellent',
    trend: 'stable',
    trendPercentage: 0,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(100, 100, 0),
  },
  {
    kpiId: 'collection',
    currentValue: 98.5,
    previousValue: 98.0,
    target: 99,
    status: 'good',
    trend: 'up',
    trendPercentage: 0.5,
    lastUpdated: new Date().toISOString(),
    dataPoints: generateDataPoints(98, 99, 1),
  },
];

// Helper function to get KPI value by ID
export const getKPIValue = (kpiId: string): KPICurrentValue | undefined => {
  return SAMPLE_KPI_VALUES.find(v => v.kpiId === kpiId);
};

// Merge real KPI values with sample values
export const mergeKPIValues = (realValues: KPICurrentValue[]): KPICurrentValue[] => {
  const merged = [...SAMPLE_KPI_VALUES];
  
  realValues.forEach(realValue => {
    const index = merged.findIndex(v => v.kpiId === realValue.kpiId);
    if (index !== -1) {
      // Replace existing sample with real value
      merged[index] = realValue;
    } else {
      // Add new KPIs that don't exist in samples
      merged.push(realValue);
    }
  });
  
  return merged;
};

// Calculate overall dashboard summary
export const calculateDashboardSummary = () => {
  const statusCounts = {
    excellent: 0,
    good: 0,
    warning: 0,
    critical: 0,
    na: 0,
  };

  SAMPLE_KPI_VALUES.forEach(kpi => {
    statusCounts[kpi.status]++;
  });

  // Calculate weighted score
  let totalWeight = 0;
  let weightedScore = 0;

  SAMPLE_KPI_VALUES.forEach(kpiValue => {
    const definition = KPI_DEFINITIONS.find(d => d.id === kpiValue.kpiId);
    if (definition) {
      totalWeight += definition.weight;
      
      // Calculate score based on status
      let score = 0;
      switch (kpiValue.status) {
        case 'excellent': score = 100; break;
        case 'good': score = 85; break;
        case 'warning': score = 65; break;
        case 'critical': score = 40; break;
        default: score = 0;
      }
      
      weightedScore += score * definition.weight;
    }
  });

  const overallScore = Math.round(weightedScore / totalWeight);
  
  let overallStatus: KPIStatus = 'good';
  if (overallScore >= 95) overallStatus = 'excellent';
  else if (overallScore >= 80) overallStatus = 'good';
  else if (overallScore >= 65) overallStatus = 'warning';
  else overallStatus = 'critical';

  return {
    totalKPIs: SAMPLE_KPI_VALUES.length,
    ...statusCounts,
    overallScore,
    overallStatus,
  };
};
