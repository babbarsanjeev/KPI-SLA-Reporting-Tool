// NOC Escalation Data Types
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

export interface NOCEscalationEntry {
  id: string;
  issue: string;
  date: string;                  // YYYY-MM-DD format
  account: string;               // e.g., "LLA 5.0"
  responsibility: string;        // e.g., "NAR"
  caughtBy: string;              // e.g., "Monitoring"
  alertTime: string;             // Time string e.g., "11:30 PM"
  reportedTime: string;          // Time string e.g., "11:38 PM"
  reportedBy: string;            // Person name
  comment: string;               // Description/comment
  activityOnLLASide: string;     // Activity description
  createdAt: string;             // ISO timestamp
  updatedAt: string;             // ISO timestamp
}

export interface NOCEscalationSummary {
  totalEntries: number;
  byAccount: Record<string, number>;
  byResponsibility: Record<string, number>;
  byCaughtBy: Record<string, number>;
  byReportedBy: Record<string, number>;
  dateRange: {
    start: string;
    end: string;
  };
}

// Escalation KPI Data
export interface EscalationKPIData {
  totalIncidents: number;
  onTimeEscalations: number;
  lateEscalations: number;
  onTimePercentage: number;
  avgEscalationTimeMinutes: number;
  slaThresholdMinutes: number;
  byMonth: EscalationMonthlyData[];
  byAccount: Record<string, { total: number; onTime: number; percentage: number; nonAmdocs: number; amdocs: number }>;
  byResponsibility: Record<string, { total: number; onTime: number; percentage: number }>;
  byIdentifiedBy: Record<string, { total: number; onTime: number; percentage: number }>;
  byType: { nonAmdocs: number; amdocs: number };
  periodStart: string;
  periodEnd: string;
}

export interface EscalationMonthlyData {
  month: string;
  total: number;
  onTime: number;
  late: number;
  percentage: number;
  avgMinutes: number;
}

// API Response types
export interface NOCEscalationAPIResponse {
  success: boolean;
  data?: NOCEscalationEntry[];
  summary?: NOCEscalationSummary;
  escalationKPI?: EscalationKPIData;
  error?: string;
}

