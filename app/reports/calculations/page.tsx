'use client';

import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Calculator, Database, BarChart3, AlertTriangle } from 'lucide-react';

interface KPICalculation {
  kpiName: string;
  formula: string;
  example: string;
  dataSource: string;
  notes: string[];
  slaTarget: string;
}

export default function CalculationsPage() {
  const calculations: KPICalculation[] = [
    {
      kpiName: 'System Availability',
      formula: 'Availability % = ((Total Minutes - Downtime Minutes) / Total Minutes) × 100',
      example: 'Week has 10,080 minutes. If downtime = 30 min → (10,080 - 30) / 10,080 × 100 = 99.70%',
      dataSource: 'JSON File: data/system-availability-weekly.json',
      notes: [
        'Calculated per week per component (SLU, SUU, DC)',
        'Default is 100% unless downtime is entered',
        'Week starts on Saturday and ends on Friday',
      ],
      slaTarget: '≥ 99.5%',
    },
    {
      kpiName: 'NOC Escalation',
      formula: 'On-Time % = (Alerts Escalated ≤60 min / Total Alerts) × 100',
      example: 'If 18 out of 20 alerts escalated within 60 min → 18 / 20 × 100 = 90%',
      dataSource: 'Oracle DB: CBS_OWNER.KPI_NOC_ESCALATION_DATA',
      notes: [
        'Escalation Time = Reported Time - Alert Time',
        'SLA Threshold: 60 minutes from alert to reported',
      ],
      slaTarget: '≤ 60 minutes',
    },
    {
      kpiName: 'Payment',
      formula: 'Success % = (Successful Transactions / Total Transactions) × 100',
      example: 'If 999,500 out of 1,000,000 transactions successful → 999,500 / 1,000,000 × 100 = 99.95%',
      dataSource: 'Oracle DB: CBS_OWNER.PAY_KPI_DASH',
      notes: [
        'Tracks all payment processing transactions',
        'Calculated daily with historical trends',
      ],
      slaTarget: '≥ 99.5%',
    },
    {
      kpiName: 'Order Fallout',
      formula: 'Fallout % = ((Amdocs Fallout + LLA Fallout) / Total Orders) × 100',
      example: 'If 35 fallouts out of 4,500 orders → 35 / 4,500 × 100 = 0.78%',
      dataSource: 'Oracle DB: CBS_OWNER.DASH_ORDER_FALLOUT',
      notes: [
        'Lower percentage is better',
        'Split by workflow phases WP1 and WP2',
      ],
      slaTarget: '< 1%',
    },
    {
      kpiName: 'Governance (Report Delivery)',
      formula: 'On-Time % = (Reports Delivered On Schedule / Total Scheduled Reports) × 100',
      example: 'Last 30 days: If 13 out of 14 reports delivered on schedule → 13 / 14 × 100 = 93%',
      dataSource: 'JSON File: data/governance-deliveries.json',
      notes: [
        'Calculation Method: Last 30 days only',
        'Only delivered status counts as on-time',
      ],
      slaTarget: '≥ 95%',
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] flex items-center gap-3">
              <Calculator className="w-8 h-8 text-violet-400" />
              KPI Calculation Methods
            </h1>
            <p className="text-[var(--color-text-secondary)] mt-2">
              Detailed formulas, data sources, and calculation logic for individual KPIs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[var(--color-bg-hover)]/50 rounded-lg p-3 border border-[var(--color-border)]">
          <span className="text-sm text-[var(--color-text-secondary)] mr-2">View:</span>
          <a
            href="/reports"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] border border-[var(--color-control-border)] text-[var(--color-text-tertiary)] font-medium text-sm transition-all hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)]"
          >
            <BarChart3 className="w-4 h-4" />
            Analytics & Charts
          </a>
          <a
            href="/reports/calculations"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-500/20 border border-violet-500/30 text-violet-300 font-medium text-sm transition-all hover:bg-violet-500/30"
          >
            <Calculator className="w-4 h-4" />
            KPI Calculations
          </a>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-400" />
            Individual KPI Formulas
          </h2>
          {calculations.map((calc, index) => (
            <div key={index} className="bg-[var(--color-bg-hover)]/50 rounded-xl p-6 border border-[var(--color-border)] hover:border-violet-500/30 transition-all">
              <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">{calc.kpiName}</h3>
              
              <div className="mb-4">
                <p className="text-sm font-semibold text-violet-400 mb-2">Formula:</p>
                <p className="text-[var(--color-text-tertiary)] font-mono bg-surface-strong p-3 rounded border border-[var(--color-border)]">
                  {calc.formula}
                </p>
              </div>

              <div className="mb-4">
                <p className="text-sm font-semibold text-green-400 mb-2">Example Calculation:</p>
                <p className="text-[var(--color-text-tertiary)] bg-surface-strong p-3 rounded border border-[var(--color-border)]">
                  {calc.example}
                </p>
              </div>

              <div className="mb-4">
                <p className="text-sm font-semibold text-blue-400 mb-2">Data Source:</p>
                <p className="text-[var(--color-text-tertiary)] font-mono text-sm bg-surface-strong p-2 rounded border border-[var(--color-border)]">
                  {calc.dataSource}
                </p>
              </div>

              <div className="mb-4">
                <p className="text-sm font-semibold text-yellow-400 mb-2">Notes:</p>
                <ul className="list-disc list-inside space-y-1 text-[var(--color-text-secondary)] text-sm">
                  {calc.notes.map((note, noteIndex) => (
                    <li key={noteIndex}>{note}</li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-orange-400">SLA Target:</span>
                <span className="text-white font-semibold bg-orange-500/20 px-3 py-1 rounded">
                  {calc.slaTarget}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-blue-900/20 border border-blue-600/30 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <Database className="w-6 h-6 text-blue-500 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-blue-400 mb-3">KPI Calculation Note</h3>
              <div className="space-y-2 text-[var(--color-text-tertiary)]">
                <p>Each KPI is calculated independently using its own data source and formula.</p>
                <p>Individual KPI values range from 0-100% and are evaluated against specific SLA targets.</p>
                <p>For complete KPI history and trends, visit the individual KPI pages from the sidebar.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
