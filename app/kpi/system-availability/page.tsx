'use client';

import { useState, useEffect } from 'react';
import PageHeader from '@/components/PageHeader';
import { cn, fetchJson, getCurrentMonthLabel } from '@/lib/utils';
import {
  Server,
  Database,
  Monitor,
  Cpu,
  AlertTriangle,
  CheckCircle,
  Activity,
  RefreshCw,
} from 'lucide-react';

// Site definitions
const SITES = [
  { id: 'dc', name: 'DC', version: '3.7' },
  { id: 'jam', name: 'JAM', version: '5.0' },
  { id: 'bar', name: 'BAR', version: '3.5' },
];

type SystemAvailabilityApiJson = {
  success: boolean;
  data?: any;
  error?: string;
};

export default function SystemAvailabilityPage() {
  const [selectedSite, setSelectedSite] = useState('dc');
  const [loading, setLoading] = useState(false);
  const [siteData, setSiteData] = useState<any>(null);
  
  // Downtime form state
  const [selectedWeek, setSelectedWeek] = useState('');
  const [selectedComponent, setSelectedComponent] = useState('');
  const [downtimeMinutes, setDowntimeMinutes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch data on site change
  useEffect(() => {
    fetchData();
  }, [selectedSite]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchJson<SystemAvailabilityApiJson>(`/api/kpi/system-availability?site=${selectedSite}`);
      if (result.success) {
        setSiteData(result.data);
      } else {
        alert(`❌ Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Fetch error:', error);
      alert('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Submit downtime
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedWeek || !selectedComponent || !downtimeMinutes) {
      alert('❌ Please fill all fields');
      return;
    }

    const minutes = parseInt(downtimeMinutes, 10);
    if (isNaN(minutes) || minutes < 0 || minutes > 10080) {
      alert('❌ Invalid downtime (0-10080 minutes)');
      return;
    }

    setSubmitting(true);
    try {
      const result = await fetchJson<SystemAvailabilityApiJson>('/api/kpi/system-availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteCode: selectedSite.toUpperCase(),
          componentId: selectedComponent,
          weekStartDate: selectedWeek,
          downtimeMinutes: minutes,
        }),
      });
      if (result.success) {
        // Clear form
        setSelectedWeek('');
        setSelectedComponent('');
        setDowntimeMinutes('');
        
        // Refresh data
        await fetchData();
        
        // Show success
        const comp = result.data.component;
        alert(`✅ Downtime Recorded!\n\nComponent: ${comp.name}\nDowntime: ${minutes} mins\nAvailability: ${comp.availabilityPct}%\nSLA: ${comp.slaStatus}`);
      } else {
        alert(`❌ Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Submit error:', error);
      alert('Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  // Get all available weeks for dropdown
  const getAvailableWeeks = () => {
    if (!siteData || !siteData.infrastructure[0]) return [];
    return siteData.infrastructure[0].weeklyData.map((w: any) => ({
      value: w.weekStartDate,
      label: `${w.weekLabel} (${w.weekStartDate} to ${w.weekEndDate})`,
    }));
  };

  // Get all components for dropdown
  const getAllComponents = () => {
    if (!siteData) return [];
    const infra = siteData.infrastructure.map((c: any) => ({
      value: c.componentId,
      label: `${c.componentName} (Infrastructure)`,
    }));
    const apps = siteData.applications.map((c: any) => ({
      value: c.componentId,
      label: `${c.componentName} (Application)`,
    }));
    return [...infra, ...apps];
  };

  const getUptimeColor = (uptime: number, hasDowntime: boolean) => {
    // If there's ANY downtime, it's not perfect green
    if (uptime === 100 && !hasDowntime) return 'text-emerald-400';
    if (uptime >= 99.5) return 'text-yellow-400'; // MET but had downtime
    if (uptime >= 99.0) return 'text-orange-400';
    return 'text-red-400';
  };

  const getUptimeBg = (uptime: number, hasDowntime: boolean) => {
    if (uptime === 100 && !hasDowntime) return 'bg-emerald-500/10';
    if (uptime >= 99.5) return 'bg-yellow-500/10';
    if (uptime >= 99.0) return 'bg-orange-500/10';
    return 'bg-red-500/10';
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'database': return <Database className="w-4 h-4" />;
      case 'feNode': return <Monitor className="w-4 h-4" />;
      case 'beNode': return <Cpu className="w-4 h-4" />;
      default: return <Server className="w-4 h-4" />;
    }
  };

  return (
    <>
      <PageHeader
        title="System Availability - App & Infra"
        subtitle="Infrastructure and Application availability tracking (Weekly)"
        currentMonth={getCurrentMonthLabel()}
      />

      <div className="p-6 space-y-6">
        {/* Site Selector */}
        <div className="flex gap-4">
          {SITES.map(site => (
            <button
              key={site.id}
              onClick={() => setSelectedSite(site.id)}
              className={cn(
                "px-6 py-4 rounded-xl border transition-all",
                selectedSite === site.id
                  ? "bg-violet-500/20 border-violet-500/30 ring-2 ring-violet-500/20"
                  : "bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] hover:border-[var(--color-control-border)]"
              )}
            >
              <div className="text-lg font-bold text-[var(--color-text-primary)]">{site.name}</div>
              <div className="text-xs text-[var(--color-text-secondary)]">Version {site.version}</div>
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 text-violet-400 animate-spin mr-3" />
            <span className="text-[var(--color-text-secondary)]">Loading availability data...</span>
          </div>
        )}

        {!loading && siteData && (
          <>
            {/* DOWNTIME ENTRY FORM */}
            <div className="p-6 rounded-xl bg-gradient-to-r from-orange-500/10 to-red-500/10 border border-orange-500/20">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-400" />
                Record Downtime Event
              </h3>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">Week</label>
                  <select
                    value={selectedWeek}
                    onChange={(e) => setSelectedWeek(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#1e293b] border border-[var(--color-control-border)] rounded-lg text-[var(--color-text-primary)] text-sm focus:outline-none focus:border-orange-500/50"
                    style={{ colorScheme: 'dark' }}
                    required
                  >
                    <option value="" className="bg-[#1e293b] text-gray-400">Select Week...</option>
                    {getAvailableWeeks().map((week: any) => (
                      <option key={week.value} value={week.value} className="bg-[#1e293b] text-white">
                        {week.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">Component</label>
                  <select
                    value={selectedComponent}
                    onChange={(e) => setSelectedComponent(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#1e293b] border border-[var(--color-control-border)] rounded-lg text-[var(--color-text-primary)] text-sm focus:outline-none focus:border-orange-500/50"
                    style={{ colorScheme: 'dark' }}
                    required
                  >
                    <option value="" className="bg-[#1e293b] text-gray-400">Select Component...</option>
                    {getAllComponents().map((comp: any) => (
                      <option key={comp.value} value={comp.value} className="bg-[#1e293b] text-white">
                        {comp.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">Downtime (minutes)</label>
                  <input
                    type="number"
                    value={downtimeMinutes}
                    onChange={(e) => setDowntimeMinutes(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#1e293b] border border-[var(--color-control-border)] rounded-lg text-[var(--color-text-primary)] text-sm focus:outline-none focus:border-orange-500/50"
                    placeholder="e.g., 30"
                    min="0"
                    max="10080"
                    required
                  />
                </div>
                
                <div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-600 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Submit
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* INFRASTRUCTURE TABLE */}
            <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="p-4 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-teal-500/10 to-transparent">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                  <Server className="w-5 h-5 text-teal-400" />
                  INFRASTRUCTURE ({siteData.infrastructure.length} components)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[var(--color-control-border)]">
                      <th className="px-4 py-3 text-left text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wide">Component</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wide">Category</th>
                      {siteData.infrastructure[0]?.weeklyData.map((week: any, i: number) => (
                        <th key={i} className="px-3 py-3 text-center text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wide">
                          <div>{week.weekLabel}</div>
                          <div className="text-xs text-[var(--color-text-secondary)] font-medium mt-0.5">
                            {week.weekStartDate}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {siteData.infrastructure.map((comp: any) => (
                      <tr key={comp.componentId} className="hover:bg-[var(--color-control-bg)]">
                        <td className="px-4 py-3 text-sm font-semibold text-[var(--color-text-primary)]">{comp.componentName}</td>
                        <td className="px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)] flex items-center gap-2">
                          {getCategoryIcon(comp.componentCategory)}
                          {comp.componentCategory || 'N/A'}
                        </td>
                        {comp.weeklyData.map((week: any, i: number) => {
                          const hasDowntime = week.downtimeMinutes > 0;
                          return (
                            <td key={i} className="px-3 py-3 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className={cn(
                                  "px-2 py-1 rounded text-sm font-bold",
                                  getUptimeColor(week.availabilityPct, hasDowntime),
                                  getUptimeBg(week.availabilityPct, hasDowntime)
                                )}>
                                  {week.availabilityPct.toFixed(2)}%
                                </span>
                                <span className={cn(
                                  "text-xs font-semibold",
                                  week.slaStatus === 'MET' ? 'text-emerald-400' : 'text-red-400'
                                )}>
                                  {week.slaStatus}
                                </span>
                                {hasDowntime && (
                                  <span className="text-xs font-medium text-orange-400">
                                    DT: {week.downtimeMinutes}m
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* APPLICATIONS TABLE */}
            <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="p-4 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-violet-500/10 to-transparent">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                  <Activity className="w-5 h-5 text-violet-400" />
                  APPLICATIONS ({siteData.applications.length} services)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[var(--color-control-border)]">
                      <th className="px-4 py-3 text-left text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wide">Application</th>
                      {siteData.applications[0]?.weeklyData.map((week: any, i: number) => (
                        <th key={i} className="px-3 py-3 text-center text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wide">
                          <div>{week.weekLabel}</div>
                          <div className="text-xs text-[var(--color-text-secondary)] font-medium mt-0.5">
                            {week.weekStartDate}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {siteData.applications.map((app: any) => (
                      <tr key={app.componentId} className="hover:bg-[var(--color-control-bg)]">
                        <td className="px-4 py-3 text-sm font-semibold text-[var(--color-text-primary)]">{app.componentName}</td>
                        {app.weeklyData.map((week: any, i: number) => {
                          const hasDowntime = week.downtimeMinutes > 0;
                          return (
                            <td key={i} className="px-3 py-3 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className={cn(
                                  "px-2 py-1 rounded text-sm font-bold",
                                  getUptimeColor(week.availabilityPct, hasDowntime),
                                  getUptimeBg(week.availabilityPct, hasDowntime)
                                )}>
                                  {week.availabilityPct.toFixed(2)}%
                                </span>
                                <span className={cn(
                                  "text-xs font-semibold",
                                  week.slaStatus === 'MET' ? 'text-emerald-400' : 'text-red-400'
                                )}>
                                  {week.slaStatus}
                                </span>
                                {hasDowntime && (
                                  <span className="text-xs font-medium text-orange-400">
                                    DT: {week.downtimeMinutes}m
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-6 text-sm text-[var(--color-text-secondary)] px-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-emerald-500/20"></span>
                <span>100% (Perfect - No Downtime)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-yellow-500/20"></span>
                <span>≥99.5% (SLA MET - Had Downtime)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-orange-500/20"></span>
                <span>≥99.0% (Warning)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-red-500/20"></span>
                <span>&lt;99.0% (SLA BREACH)</span>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-[var(--color-text-muted)] py-4">
          Sanjeev Babbar - Amdocs © 2026
        </div>
      </div>
    </>
  );
}
