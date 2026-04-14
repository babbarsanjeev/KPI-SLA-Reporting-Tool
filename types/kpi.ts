// KPI/SLA Reporting Tool - Type Definitions
// Digital COE Gen AI Team - Amdocs

export type KPICategory = 
  | 'infrastructure' 
  | 'incident' 
  | 'billing' 
  | 'delivery' 
  | 'operations' 
  | 'governance';

export type MetricType = 
  | 'percentage' 
  | 'time_hours' 
  | 'time_days' 
  | 'count' 
  | 'composite';

export type KPIStatus = 
  | 'excellent' 
  | 'good' 
  | 'warning' 
  | 'critical' 
  | 'na';

export type TrendDirection = 'up' | 'down' | 'stable';

export interface KPIThreshold {
  excellent: number;
  good: number;
  warning: number;
  critical: number;
  invertComparison?: boolean; // true if lower is better (e.g., fallout rate)
}

export interface KPIDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category: KPICategory;
  metricType: MetricType;
  unit: string;
  threshold: KPIThreshold;
  slaTarget: number;
  weight: number; // Importance weight for composite scoring
  color: string;
  icon: string;
  hidden?: boolean;
}

export interface KPIDataPoint {
  date: string; // ISO date string
  value: number;
  target: number;
  notes?: string;
}

export interface KPICurrentValue {
  kpiId: string;
  currentValue: number;
  previousValue: number;
  target: number;
  status: KPIStatus;
  trend: TrendDirection;
  trendPercentage: number;
  lastUpdated: string;
  dataPoints: KPIDataPoint[];
  /** Optional API-only context (e.g. ordering fallout breakdown) */
  metadata?: Record<string, unknown>;
}

export interface MonthlyReport {
  month: string; // YYYY-MM format
  kpiValues: Record<string, KPICurrentValue>;
  overallScore: number;
  overallStatus: KPIStatus;
  highlights: string[];
  concerns: string[];
}

export interface DashboardSummary {
  totalKPIs: number;
  excellent: number;
  good: number;
  warning: number;
  critical: number;
}

// Filter and view options
export interface FilterOptions {
  category: KPICategory | 'all';
  status: KPIStatus | 'all';
  dateRange: {
    start: string;
    end: string;
  };
}

export interface ViewOptions {
  layout: 'grid' | 'list' | 'compact';
  showTrends: boolean;
  showTargets: boolean;
  sortBy: 'name' | 'status' | 'value' | 'category';
  sortOrder: 'asc' | 'desc';
}

