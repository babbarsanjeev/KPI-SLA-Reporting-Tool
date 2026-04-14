'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
  Legend
} from 'recharts';
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { KPI_DEFINITIONS, CATEGORY_INFO } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES, calculateDashboardSummary } from '@/data/sample-data';
import { KPICategory } from '@/types/kpi';

// Color palette
const COLORS = ['#10b981', '#22c55e', '#eab308', '#ef4444', '#6b7280'];
const CATEGORY_COLORS = {
  infrastructure: '#00A69C',
  incident: '#6B2D7B',
  billing: '#F5A623',
  delivery: '#E85D4C',
  operations: '#8B4CA0',
  governance: '#1A1F36'
};

export default function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<'1m' | '3m' | '6m' | '1y'>('6m');
  const [selectedCategory, setSelectedCategory] = useState<KPICategory | 'all'>('all');

  const summary = useMemo(() => calculateDashboardSummary(), []);

  // Status distribution data for pie chart
  const statusDistribution = [
    { name: 'Excellent', value: summary.excellent, color: COLORS[0] },
    { name: 'Good', value: summary.good, color: COLORS[1] },
    { name: 'Warning', value: summary.warning, color: COLORS[2] },
    { name: 'Critical', value: summary.critical, color: COLORS[3] }
  ].filter(item => item.value > 0);

  // Category performance: same status-to-score as Overall (Excellent=100, Good=85, Warning=65, Critical=40), then average per category
  const statusToScore: Record<string, number> = { excellent: 100, good: 85, warning: 65, critical: 40, na: 0 };
  const categoryPerformance = Object.keys(CATEGORY_INFO).map(cat => {
    const categoryKPIs = KPI_DEFINITIONS.filter(k => k.category === cat);
    const scores = categoryKPIs.map(k => {
      const value = SAMPLE_KPI_VALUES.find(v => v.kpiId === k.id);
      return value ? (statusToScore[value.status] ?? 0) : 0;
    });
    const avgScore = scores.length > 0
      ? scores.reduce((a, b) => a + b, 0) / scores.length
      : 0;
    return {
      name: CATEGORY_INFO[cat as KPICategory].name,
      shortName: cat,
      score: Math.round(avgScore * 10) / 10,
      count: categoryKPIs.length,
      color: CATEGORY_COLORS[cat as KPICategory]
    };
  });

  // Trend data: last 6 months, keyed by KPI shortName so chart series match
  const trendData = useMemo(() => {
    const months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'];
    return months.map((month, idx) => {
      const values: Record<string, number | string> = { month };
      SAMPLE_KPI_VALUES.forEach(kpi => {
        if (kpi.dataPoints[idx] != null) {
          const def = KPI_DEFINITIONS.find(d => d.id === kpi.kpiId);
          if (def) values[def.shortName] = kpi.dataPoints[idx].value;
        }
      });
      return values;
    });
  }, []);

  const trendSeries = useMemo(() => {
    const series: { dataKey: string; stroke: string; fill: string; label: string }[] = [
      { dataKey: 'System Availability', stroke: '#00A69C', fill: 'url(#colorAvailability)', label: 'System Availability' },
      { dataKey: 'Correct Invoices', stroke: '#F5A623', fill: 'url(#colorInvoice)', label: 'Correct Invoices' },
      { dataKey: 'Incident Management', stroke: '#8B4CA0', fill: 'url(#colorIncident)', label: 'Incident Management' },
    ];
    return series.filter(s => trendData.some(d => d[s.dataKey] != null));
  }, [trendData]);

  // KPI comparison data
  const kpiComparison = SAMPLE_KPI_VALUES.map(kpi => {
    const def = KPI_DEFINITIONS.find(d => d.id === kpi.kpiId);
    return {
      name: def?.shortName || kpi.kpiId,
      current: kpi.currentValue,
      target: kpi.target,
      gap: kpi.currentValue - kpi.target,
      status: kpi.status
    };
  }).sort((a, b) => a.gap - b.gap);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass rounded-lg p-3 border border-[var(--color-control-border)]">
          <p className="text-sm text-[var(--color-text-primary)] font-medium mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-[var(--color-border-subtle)]">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/"
                className="p-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500 to-teal-500">
                  <Activity className="w-5 h-5 text-[var(--color-text-primary)]" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Analytics</h1>
                  <p className="text-sm text-[var(--color-text-secondary)]">Deep dive into KPI performance</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Period Selector */}
              <div className="flex items-center bg-[var(--color-control-bg)] rounded-lg p-1">
                {(['1m', '3m', '6m', '1y'] as const).map(period => (
                  <button
                    key={period}
                    onClick={() => setSelectedPeriod(period)}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                      selectedPeriod === period
                        ? "bg-violet-500 text-white"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    )}
                  >
                    {period}
                  </button>
                ))}
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as any)}
                className="bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
              >
                <option value="all">All Categories</option>
                {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                  <option key={key} value={key}>{info.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <span className="text-sm text-[var(--color-text-secondary)]">Improving</span>
            </div>
            <p className="text-4xl font-bold text-emerald-400">
              {SAMPLE_KPI_VALUES.filter(v => v.trend === 'up').length}
            </p>
            <p className="text-sm text-[var(--color-text-muted)] mt-2">KPIs trending up</p>
          </div>

          <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-4">
              <TrendingDown className="w-5 h-5 text-red-400" />
              <span className="text-sm text-[var(--color-text-secondary)]">Declining</span>
            </div>
            <p className="text-4xl font-bold text-red-400">
              {SAMPLE_KPI_VALUES.filter(v => v.trend === 'down').length}
            </p>
            <p className="text-sm text-[var(--color-text-muted)] mt-2">KPIs trending down</p>
          </div>

          <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3 mb-4">
              <Activity className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-[var(--color-text-secondary)]">At Risk</span>
            </div>
            <p className="text-4xl font-bold text-yellow-400">
              {summary.warning + summary.critical}
            </p>
            <p className="text-sm text-[var(--color-text-muted)] mt-2">KPIs need attention</p>
          </div>
        </div>

        {/* How score is calculated */}
        <details className="mb-8 group rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
          <summary className="flex items-center gap-2 p-4 cursor-pointer list-none text-[var(--color-text-primary)] font-medium hover:bg-[var(--color-control-bg)]">
            <Info className="w-5 h-5 text-violet-400 shrink-0" />
            <span>How scores are calculated</span>
          </summary>
          <div className="px-4 pb-4 pt-0 text-sm text-[var(--color-text-secondary)] space-y-3 border-t border-[var(--color-border-subtle)] mt-0 pt-4">
            <p><strong className="text-[var(--color-text-tertiary)]">Total KPIs:</strong> Total number of KPIs being tracked across all categories (Infrastructure, Incident, Billing, Operations, Governance).</p>
            <p><strong className="text-[var(--color-text-tertiary)]">Improving:</strong> Number of KPIs whose trend is &quot;up&quot; (improving vs prior period).</p>
            <p><strong className="text-[var(--color-text-tertiary)]">Declining:</strong> Number of KPIs whose trend is &quot;down&quot; (declining vs prior period).</p>
            <p><strong className="text-[var(--color-text-tertiary)]">At Risk:</strong> Number of KPIs in Warning or Critical status (need attention).</p>
            <p><strong className="text-[var(--color-text-tertiary)]">Category Performance (0–100):</strong> Same status-to-score mapping per KPI; the bar is the average of those scores for all KPIs in that category.</p>
            <p><strong className="text-[var(--color-text-tertiary)]">Gap to Target:</strong> For each KPI, Gap = Current value − Target. Green = at or above target; red = below target (units depend on the KPI, e.g. % or count).</p>
          </div>
        </details>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Status Distribution */}
          <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6">Status Distribution</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value) => <span className="text-[var(--color-text-secondary)] text-sm">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Performance */}
          <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6">Category Performance</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    width={120}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {categoryPerformance.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Trend Chart */}
        <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] mb-8">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6">6-Month Trend Analysis</h3>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorAvailability" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A69C" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00A69C" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorInvoice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5A623" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#F5A623" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorIncident" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B4CA0" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8B4CA0" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} domain={['auto', 'auto']} />
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  verticalAlign="top" 
                  height={36}
                  formatter={(value) => <span className="text-[var(--color-text-secondary)] text-sm">{value}</span>}
                />
                {trendSeries.map((s) => (
                  <Area
                    key={s.dataKey}
                    type="monotone"
                    dataKey={s.dataKey}
                    name={s.label}
                    stroke={s.stroke}
                    fillOpacity={1}
                    fill={s.fill}
                    strokeWidth={2}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* KPI vs Target Comparison */}
        <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6">KPI vs Target Gap Analysis</h3>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpiComparison} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  width={100}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  verticalAlign="top" 
                  height={36}
                  formatter={(value) => <span className="text-[var(--color-text-secondary)] text-sm">{value}</span>}
                />
                <Bar dataKey="gap" name="Gap to Target" radius={[0, 4, 4, 0]}>
                  {kpiComparison.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.gap >= 0 ? '#22c55e' : '#ef4444'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border-subtle)] mt-12">
        <div className="max-w-[1600px] mx-auto px-6 py-6">
          <p className="text-sm text-[var(--color-text-muted)] text-center">
            © 2026 Digital COE Gen AI Team - Amdocs | KPI/SLA Governance Tool
          </p>
        </div>
      </footer>
    </div>
  );
}

