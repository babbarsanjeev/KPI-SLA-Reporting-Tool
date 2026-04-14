'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import SummaryCards from '@/components/SummaryCards';
import KPICard from '@/components/KPICard';
import OverviewChart from '@/components/OverviewChart';
import TrendChart from '@/components/TrendChart';
import ExportModal from '@/components/ExportModal';
import SettingsPanel from '@/components/SettingsPanel';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { KPI_DEFINITIONS, CATEGORY_INFO, getKPIsByCategory } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES, calculateDashboardSummary, getKPIValue, mergeKPIValues } from '@/data/sample-data';
import { KPICategory, KPIDefinition, KPICurrentValue } from '@/types/kpi';
import { cn, getCurrentMonth, getCurrentMonthLabel, getStatusBgClass, fetchJson } from '@/lib/utils';
import { 
  LayoutGrid, 
  List, 
  TrendingUp,
  X,
  Settings,
  RefreshCw
} from 'lucide-react';

// KPI Detail Page Mapping
const KPI_DETAIL_PAGES: Record<string, string> = {
  'system-availability': '/kpi/system-availability',
  'incident-management': '/kpi/incident-management',
  'incident-escalation': '/kpi/noc-escalation',
  'app-config-management': '/kpi/app-config',
  'bill-cycle': '/kpi/billing',
  'correct-invoices': '/kpi/correct-invoices',
  'ordering-cicv': '/kpi/ordering',
  'order-preview': '/kpi/order-preview',
  'payment': '/kpi/payment',
  'payment-others': '/kpi/payment-others',
  'recharges': '/kpi/recharges',
  'journals': '/kpi/journals',
  'monthly-rcs': '/kpi/rcs',
  'recon': '/kpi/recon',
  'cbol': '/kpi/cbol',
  'governance': '/kpi/governance',
  'preliminary-rca': '/kpi/preliminary-rca',
  'final-rca': '/kpi/final-rca',
};

export default function Dashboard() {
  const router = useRouter();
  const [currentMonth] = useState(getCurrentMonth());
  const [selectedKPI, setSelectedKPI] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'category'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<KPICategory | 'all'>('all');
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [kpiValues, setKpiValues] = useState<KPICurrentValue[]>(SAMPLE_KPI_VALUES);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Handle KPI Click - Navigate to detail page if it exists, otherwise show modal
  const handleKPIClick = (kpiId: string) => {
    const detailPage = KPI_DETAIL_PAGES[kpiId];
    if (detailPage) {
      router.push(detailPage);
    } else {
      setSelectedKPI(kpiId);
    }
  };

  // Fetch real KPI data
  const fetchKPIData = async () => {
    setLoading(true);
    try {
      const data = await fetchJson<{ success: boolean; kpiValues?: KPICurrentValue[] }>('/api/dashboard');
      
      if (data.success && data.kpiValues && Array.isArray(data.kpiValues)) {
        const mergedValues = mergeKPIValues(data.kpiValues);
        if (mergedValues.length > 0) {
          setKpiValues(mergedValues);
          setLastUpdated(new Date().toLocaleTimeString());
        }
      }
    } catch (error) {
      console.error('Failed to fetch KPI data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKPIData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchKPIData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Always show at least sample data so the overall view is never empty
  const displayValues = kpiValues.length > 0 ? kpiValues : SAMPLE_KPI_VALUES;

  const summary = useMemo(() => {
    const statusCounts = {
      excellent: 0,
      good: 0,
      warning: 0,
      critical: 0,
      na: 0,
    };
    displayValues.forEach(kpi => {
      statusCounts[kpi.status]++;
    });
    return {
      totalKPIs: displayValues.length,
      ...statusCounts,
    };
  }, [displayValues]);

  const filteredKPIs = useMemo(() => {
    const base = selectedCategory === 'all' ? KPI_DEFINITIONS : getKPIsByCategory(selectedCategory);
    return base.filter(k => !k.hidden);
  }, [selectedCategory]);

  const selectedKPIData = useMemo(() => {
    if (!selectedKPI) return null;
    const definition = KPI_DEFINITIONS.find(d => d.id === selectedKPI);
    const value = displayValues.find(v => v.kpiId === selectedKPI);
    return definition && value ? { definition, value } : null;
  }, [selectedKPI, displayValues]);

  const categories = Object.keys(CATEGORY_INFO) as KPICategory[];

  return (
    <>
      {/* Page Header */}
      <PageHeader
        title="Dashboard"
        subtitle="KPI/SLA Performance Overview"
        currentMonth={getCurrentMonthLabel()}
        onExportClick={() => setShowExportModal(true)}
      >
        <button 
          onClick={() => setShowSettingsPanel(true)}
          className="p-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
        >
          <Settings className="w-5 h-5" />
        </button>
      </PageHeader>

      {/* Main Content */}
      <div className="p-6">
        {/* Summary Section */}
        <section className="mb-8 animate-fade-in">
          <ChartDownloadWrapper filename="dashboard-summary" className="rounded-xl">
            <SummaryCards summary={summary} />
          </ChartDownloadWrapper>
        </section>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Left Column - KPI Grid */}
          <div className="xl:col-span-3">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">KPI Performance</h2>
                <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--color-control-hover)] text-[var(--color-text-secondary)]">
                  {filteredKPIs.length} KPIs
                </span>
              </div>

              <div className="flex items-center gap-4">
                {/* Category Filter */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-muted)]">Category:</span>
                  <select 
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as KPICategory | 'all')}
                    className="bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-3 py-1.5 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">All Categories</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>
                        {CATEGORY_INFO[cat].name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* View Toggle */}
                <div className="flex items-center bg-[var(--color-control-bg)] rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      "p-2 rounded-md transition-all",
                      viewMode === 'grid' ? "bg-violet-500/20 text-violet-400" : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    )}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('category')}
                    className={cn(
                      "p-2 rounded-md transition-all",
                      viewMode === 'category' ? "bg-violet-500/20 text-violet-400" : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    )}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards Grid */}
            {viewMode === 'grid' ? (
              <ChartDownloadWrapper filename="dashboard-kpi-grid" className="rounded-xl p-4 bg-surface-muted">
                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                  {filteredKPIs.map((def, index) => {
                    const value = displayValues.find(v => v.kpiId === def.id);
                    if (!value) return null;
                    
                    return (
                      <div 
                        key={def.id}
                        className="animate-slide-up"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <KPICard
                          definition={def}
                          value={value}
                          onClick={() => handleKPIClick(def.id)}
                        />
                      </div>
                    );
                  })}
                </div>
              </ChartDownloadWrapper>
            ) : (
              // Category view
              <ChartDownloadWrapper filename="dashboard-kpi-categories" className="rounded-xl p-4 bg-surface-muted">
                <div className="space-y-6">
                  {categories
                    .filter(cat => selectedCategory === 'all' || cat === selectedCategory)
                    .map(category => {
                      const categoryKPIs = getKPIsByCategory(category).filter(k => !k.hidden);
                      if (categoryKPIs.length === 0) return null;
                      
                      return (
                        <div key={category} className="animate-fade-in">
                          <div className="flex items-center gap-3 mb-4">
                            <div 
                              className="w-2 h-8 rounded-full"
                              style={{ backgroundColor: CATEGORY_INFO[category].color }}
                            />
                            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
                              {CATEGORY_INFO[category].name}
                            </h3>
                            <span className="text-sm text-[var(--color-text-muted)]">
                              ({categoryKPIs.length})
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                            {categoryKPIs.map(def => {
                              const value = displayValues.find(v => v.kpiId === def.id);
                              if (!value) return null;
                              
                              return (
                                <KPICard
                                  key={def.id}
                                  definition={def}
                                  value={value}
                                  onClick={() => handleKPIClick(def.id)}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </ChartDownloadWrapper>
            )}
          </div>

          {/* Right Column - Overview & Stats */}
          <div className="xl:col-span-1 space-y-6">
            {/* Overview Chart */}
            <OverviewChart 
              definitions={KPI_DEFINITIONS.filter(k => !k.hidden)} 
              values={displayValues} 
            />

            {/* Quick Stats */}
            <ChartDownloadWrapper filename="dashboard-quick-stats" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Quick Stats</h3>
                <button
                  onClick={fetchKPIData}
                  disabled={loading}
                  className="p-1.5 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all disabled:opacity-50"
                  title="Refresh data"
                >
                  <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-text-secondary)]">Meeting SLA Target</span>
                  <span className="text-sm font-semibold text-emerald-400">
                    {displayValues.filter(v => v.status === 'excellent' || v.status === 'good').length}/{displayValues.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-text-secondary)]">Improving Trend</span>
                  <span className="text-sm font-semibold text-emerald-400">
                    {displayValues.filter(v => v.trend === 'up').length} KPIs
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-text-secondary)]">Declining Trend</span>
                  <span className="text-sm font-semibold text-red-400">
                    {displayValues.filter(v => v.trend === 'down').length} KPIs
                  </span>
                </div>
                {lastUpdated && (
                  <div className="pt-2 border-t border-[var(--color-border-subtle)]">
                    <span className="text-xs text-[var(--color-text-muted)]">Last updated: {lastUpdated}</span>
                  </div>
                )}
              </div>
            </ChartDownloadWrapper>
          </div>
        </div>
      </div>

      {/* KPI Detail Modal */}
      {selectedKPIData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="relative w-full max-w-2xl rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-control-border)] shadow-2xl overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div 
              className="p-6 border-b border-[var(--color-border-subtle)]"
              style={{ 
                background: `linear-gradient(135deg, ${selectedKPIData.definition.color}15 0%, transparent 60%)`
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className={cn(
                    "inline-flex px-3 py-1 rounded-full text-xs font-medium border mb-3",
                    getStatusBgClass(selectedKPIData.value.status)
                  )}>
                    {selectedKPIData.value.status.charAt(0).toUpperCase() + selectedKPIData.value.status.slice(1)}
                  </span>
                  <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
                    {selectedKPIData.definition.name}
                  </h2>
                  <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                    {selectedKPIData.definition.description}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedKPI(null)}
                  className="p-2 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {/* Current Value */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
                  <p className="text-sm text-[var(--color-text-secondary)] mb-1">Current Value</p>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                    {selectedKPIData.value.currentValue}{selectedKPIData.definition.unit === '%' ? '%' : ` ${selectedKPIData.definition.unit}`}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
                  <p className="text-sm text-[var(--color-text-secondary)] mb-1">SLA Target</p>
                  <p className="text-2xl font-bold text-violet-400">
                    {selectedKPIData.value.target}{selectedKPIData.definition.unit === '%' ? '%' : ` ${selectedKPIData.definition.unit}`}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]">
                  <p className="text-sm text-[var(--color-text-secondary)] mb-1">Trend</p>
                  <p className={cn(
                    "text-2xl font-bold flex items-center gap-2",
                    selectedKPIData.value.trend === 'up' ? "text-emerald-400" : "text-red-400"
                  )}>
                    <TrendingUp className={cn(
                      "w-5 h-5",
                      selectedKPIData.value.trend === 'down' && "rotate-180"
                    )} />
                    {selectedKPIData.value.trendPercentage > 0 ? '+' : ''}{selectedKPIData.value.trendPercentage.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Trend Chart */}
              <div className="mb-6">
                <ChartDownloadWrapper 
                  filename={`${selectedKPIData.definition.id}-trend`} 
                  className="bg-[var(--color-bg-hover)]/50 rounded-xl p-4"
                >
                  <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] mb-4">6-Month Trend</h3>
                  <TrendChart 
                    definition={selectedKPIData.definition}
                    dataPoints={selectedKPIData.value.dataPoints}
                    height={200}
                  />
                </ChartDownloadWrapper>
              </div>

              {/* Thresholds */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] mb-3">Thresholds</h3>
                <div className="grid grid-cols-4 gap-3">
                  {(['excellent', 'good', 'warning', 'critical'] as const).map(level => (
                    <div 
                      key={level}
                      className={cn(
                        "p-3 rounded-xl border text-center",
                        getStatusBgClass(level)
                      )}
                    >
                      <p className="text-xs opacity-70 mb-1 capitalize">{level}</p>
                      <p className="font-semibold">
                        {selectedKPIData.definition.threshold.invertComparison ? '≤' : '≥'} {selectedKPIData.definition.threshold[level]}{selectedKPIData.definition.unit === '%' ? '%' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          {/* Backdrop close */}
          <div 
            className="absolute inset-0 -z-10"
            onClick={() => setSelectedKPI(null)}
          />
        </div>
      )}

      {/* Export Modal */}
      <ExportModal 
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
      />

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={showSettingsPanel}
        onClose={() => setShowSettingsPanel(false)}
      />
    </>
  );
}
