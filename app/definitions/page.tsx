'use client';

import PageHeader from '@/components/PageHeader';
import { FileText, Info } from 'lucide-react';

// SLA/KPI Definitions based on the official contract
const SLA_DEFINITIONS = [
  {
    id: 1,
    name: 'Incident Escalation on time',
    description: 'Incidents escalated to Customer',
    target: '100%',
    measure: [
      { severity: 'Sev1', value: '20 Mins' },
      { severity: 'Sev2', value: '1 HR' },
      { severity: 'Sev3', value: '8 HRs' },
      { severity: 'Sev4', value: '24 HRs' },
    ],
  },
  {
    id: 2,
    name: 'Incident Resolution Time',
    description: 'Resolution of incident definitive/temp solution by MGS',
    target: '95%',
    measure: [
      { severity: 'Sev1', value: '4 HRs', highlight: true },
      { severity: 'Sev2', value: '8 HRs' },
      { severity: 'Sev3', value: '24 HRs (Business Days)', highlight: true },
      { severity: 'Sev4', value: '96 HRs (Business Days)' },
    ],
  },
  {
    id: 3,
    name: 'SR (SCCD) Resolution Time',
    description: 'Resolution of SR definitive/temp solution by MGS',
    target: '95%',
    measure: [
      { severity: 'Sev1', value: '15 HR' },
      { severity: 'Sev2', value: '2 Business Days' },
      { severity: 'Sev3', value: '4 Business Days' },
      { severity: 'Sev4', value: '6 Business Days' },
    ],
  },
  {
    id: 4,
    name: 'Application Configuration Turnaround Time',
    description: 'Number of Application Configurations not delivered on the date agreed between the parties',
    target: '100%',
    measure: [
      { severity: 'Category 1', value: '2-3 Business Days' },
      { severity: 'Category 2', value: '4-6 Business Days' },
      { severity: 'Category 3', value: '8-14 Business Days' },
    ],
    notes: [
      '100% delivered according to the agreed deployment date (delays non-Amdocs is not considered)',
      'Note: * - only applicable one configuration at a time. SLA will not apply to simultaneous Bulk load configurations',
    ],
  },
  {
    id: 5,
    name: 'Application Configuration Delivery Quality',
    description: 'Configurations delivered with allowed number of defects or fewer',
    target: '90%',
    measure: [
      { severity: 'Category 1', value: '2 defects' },
      { severity: 'Category 2', value: '4 defects' },
      { severity: 'Category 3', value: '6 defects' },
    ],
    notes: [
      '90% of configurations delivered with allowed number of defects* or fewer - output from LLA UAT. LLA UAT must be completed no later than 15 days post go live.',
      'Note: * - Defects with some root cause will only count as one',
    ],
  },
  {
    id: 6,
    name: 'Bill Cycle',
    description: 'Invoice generation post approvals',
    target: '100%',
    measure: [],
    notes: [
      'Maximum allowed time for delivery is 3 business days after the bill cycle approvals. This indicator will apply only for the CICV system',
      '% of correct invoices generated in a month',
    ],
  },
  {
    id: 7,
    name: 'Correct Invoices (Billing)',
    description: 'Generated in a month',
    target: '100%',
    measure: [],
    notes: [
      'Total % of correct invoices delivered on time divided by the total number of invoices delivered',
      'This indicator includes the errors due to Offline CDR rejection, BIP errors and IGEN errors. Only Amdocs errors will be considered.',
      'The (<=) 12 errors goes to pure 100% Amdocs issues',
    ],
    highlight: true,
  },
  {
    id: 8,
    name: 'Ordering - CICV only',
    description: 'Fallout Rate',
    target: '<=1%',
    measure: [{ severity: '', value: 'Fallout' }],
  },
  {
    id: 9,
    name: 'Payment',
    description: 'Fallout Rate',
    target: '<=1%',
    measure: [{ severity: '', value: 'CBOL - Flow DC' }],
  },
  {
    id: 10,
    name: 'Small Project Estimation (post AM Request)',
    description: 'Estimates Turnaround time',
    target: '95%',
    measure: [
      { severity: 'Category 1', value: '2-3 Business Days' },
      { severity: 'Category 2', value: '4-6 Business Days' },
      { severity: 'Category 3', value: '8-14 Business Days' },
    ],
  },
  {
    id: 11,
    name: 'Preliminary RCA',
    description: 'Turnaround time in 24 Hours',
    target: '98%',
    measure: [],
    notes: [
      'Turnaround time is only valid for formal communication of Emergency Issues - S1 and S2 cases',
    ],
  },
  {
    id: 12,
    name: 'Final RCA',
    description: 'Turnaround time in 7 Business Days',
    target: '98%',
    measure: [],
    notes: [
      'Turnaround time is only valid for formal communication of Emergency Issues - S1 and S2 cases',
    ],
  },
  {
    id: 13,
    name: 'Governances',
    description: 'Per Plan',
    target: '100%',
    measure: [{ severity: '', value: 'Executed on Planned Day' }],
  },
  {
    id: 14,
    name: 'Monthly RCS (Rich Communication Services)',
    description: 'Monthly RC & Account Execution Success Rate',
    target: '100%',
    measure: [
      { severity: 'KPI 1437', value: 'Successful RCS Execution (RC)' },
      { severity: 'KPI 1438', value: 'Successful RCS Execution (Account)' },
      { severity: 'KPI 1439', value: 'Total Revenue (Monthly RCS)' },
    ],
    notes: [
      'Monitors RC Execution, Account Execution, and Total Revenue metrics from MON_RCS_KPI_DASH table',
      'Target is always 100% - all RCS executions must complete successfully',
    ],
  },
  {
    id: 15,
    name: 'Collection (Reconciliation)',
    description: 'Account Reconciliation Success Rate',
    target: '100%',
    measure: [
      { severity: 'Weekly', value: 'Success rate per week' },
      { severity: 'Monthly', value: 'Aggregated monthly success rate' },
    ],
    notes: [
      'Monitors collection reconciliation process from RECON_KPI_DASH table',
      'Measures percentage of accounts successfully reconciled against total accounts processed',
      'Target is 100% successful reconciliation of all accounts',
    ],
  },
];

export default function DefinitionsPage() {
  return (
    <>
      <PageHeader
        title="SLA/KPI Definitions"
        subtitle="Official Service Level Agreement definitions and targets"
      />

      <div className="p-6">
        {/* Info Banner */}
        <div className="mb-6 p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-start gap-3">
          <Info className="w-5 h-5 text-teal-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-teal-300 font-medium">Reference Document</p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              This table contains the official SLA/KPI definitions as per the service agreement. 
              All metrics are measured and reported based on these definitions.
            </p>
          </div>
        </div>

        {/* Definitions Table */}
        <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-teal-500/10">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-teal-400 uppercase tracking-wider w-12">#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-teal-400 uppercase tracking-wider min-w-[200px]">SLA Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-teal-400 uppercase tracking-wider min-w-[250px]">Description</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-teal-400 uppercase tracking-wider w-24">Target</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-teal-400 uppercase tracking-wider min-w-[300px]">SLA Measure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {SLA_DEFINITIONS.map((sla, index) => (
                  <tr 
                    key={sla.id} 
                    className={`hover:bg-[var(--color-control-bg)] transition-colors ${index % 2 === 0 ? 'bg-white/[0.02]' : ''}`}
                  >
                    <td className="px-4 py-4 text-sm text-[var(--color-text-muted)] font-medium">{sla.id}</td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-semibold text-[var(--color-text-primary)]">{sla.name}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-[var(--color-text-secondary)]">{sla.description}</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-bold ${
                        sla.target === '100%' ? 'bg-emerald-500/20 text-emerald-400' :
                        sla.target.includes('<=') ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-teal-500/20 text-teal-400'
                      }`}>
                        {sla.target}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {sla.measure.length > 0 && (
                        <div className="space-y-1">
                          {sla.measure.map((m, i) => (
                            <div key={i} className="flex items-center gap-2">
                              {m.severity && (
                                <span className={`text-xs px-2 py-0.5 rounded ${
                                  'highlight' in m && m.highlight ? 'bg-teal-500/20 text-teal-400' : 'bg-[var(--color-control-hover)] text-[var(--color-text-secondary)]'
                                }`}>
                                  {m.severity}
                                </span>
                              )}
                              <span className={`text-sm ${'highlight' in m && m.highlight ? 'text-teal-300 font-medium' : 'text-[var(--color-text-tertiary)]'}`}>
                                {m.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {sla.notes && (
                        <div className="mt-2 space-y-1">
                          {sla.notes.map((note, i) => (
                            <p key={i} className={`text-xs ${
                              note.startsWith('Note:') ? 'text-yellow-400/80 italic' : 'text-[var(--color-text-muted)]'
                            }`}>
                              {note}
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-6 p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-[var(--color-text-secondary)]" />
            <span className="text-sm font-medium text-[var(--color-text-tertiary)]">Document Information</span>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Sanjeev Babbar - Amdocs © 2026. All SLA definitions are subject to the terms outlined in the service agreement.
          </p>
        </div>
      </div>
    </>
  );
}

