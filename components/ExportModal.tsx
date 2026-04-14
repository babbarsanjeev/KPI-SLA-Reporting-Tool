'use client';

import { useState } from 'react';
import { 
  Download,
  X,
  FileSpreadsheet,
  FileText,
  File,
  Check,
  Loader2,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { KPI_DEFINITIONS, CATEGORY_INFO } from '@/data/kpi-definitions';
import { KPICategory } from '@/types/kpi';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport?: (format: string, options: ExportOptions) => Promise<void>;
}

interface ExportOptions {
  format: 'excel' | 'csv' | 'pdf';
  kpiIds: string[];
  category: string | null;
  includeTrends: boolean;
  includeRawData: boolean;
  dateRange: {
    start: string;
    end: string;
  } | null;
}

const FORMATS = [
  {
    id: 'excel',
    name: 'Excel',
    extension: '.xlsx',
    icon: FileSpreadsheet,
    description: 'Spreadsheet with multiple sheets and formatting',
    color: 'text-green-400',
    bgColor: 'bg-green-500/20'
  },
  {
    id: 'csv',
    name: 'CSV',
    extension: '.csv',
    icon: FileText,
    description: 'Simple comma-separated values file',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20'
  },
  {
    id: 'pdf',
    name: 'PDF',
    extension: '.pdf',
    icon: File,
    description: 'Formatted report document',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20'
  }
];

export default function ExportModal({ isOpen, onClose, onExport }: ExportModalProps) {
  const [selectedFormat, setSelectedFormat] = useState<'excel' | 'csv' | 'pdf'>('excel');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>([]);
  const [includeTrends, setIncludeTrends] = useState(true);
  const [includeRawData, setIncludeRawData] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const categories = Object.keys(CATEGORY_INFO) as KPICategory[];

  const filteredKPIs = selectedCategory
    ? KPI_DEFINITIONS.filter(kpi => kpi.category === selectedCategory)
    : KPI_DEFINITIONS;

  const toggleKPI = (kpiId: string) => {
    setSelectedKPIs(prev =>
      prev.includes(kpiId)
        ? prev.filter(id => id !== kpiId)
        : [...prev, kpiId]
    );
  };

  const selectAllKPIs = () => {
    setSelectedKPIs(filteredKPIs.map(kpi => kpi.id));
  };

  const clearSelection = () => {
    setSelectedKPIs([]);
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      // Simulate export for demo
      await new Promise(resolve => setTimeout(resolve, 1500));

      // In production, this would call the API
      if (onExport) {
        await onExport(selectedFormat, {
          format: selectedFormat,
          kpiIds: selectedKPIs.length > 0 ? selectedKPIs : filteredKPIs.map(k => k.id),
          category: selectedCategory,
          includeTrends,
          includeRawData,
          dateRange: null
        });
      } else {
        // Demo: create a simple download
        const content = selectedFormat === 'csv' 
          ? generateCSV()
          : 'Demo export - API integration required';
        
        const blob = new Blob([content], { 
          type: selectedFormat === 'csv' ? 'text/csv' : 'application/octet-stream' 
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kpi_report.${FORMATS.find(f => f.id === selectedFormat)?.extension?.slice(1) || 'txt'}`;
        a.click();
        URL.revokeObjectURL(url);
      }

      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const generateCSV = () => {
    const kpis = selectedKPIs.length > 0 
      ? KPI_DEFINITIONS.filter(k => selectedKPIs.includes(k.id))
      : filteredKPIs;

    const headers = ['ID', 'Name', 'Category', 'SLA Target', 'Unit', 'Weight'];
    const rows = kpis.map(kpi => [
      kpi.id,
      kpi.name,
      kpi.category,
      kpi.slaTarget,
      kpi.unit,
      kpi.weight
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-control-border)] shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-6 border-b border-[var(--color-border-subtle)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-violet-500/20">
                <Download className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Export Report</h2>
                <p className="text-sm text-[var(--color-text-secondary)]">Generate KPI/SLA report for download</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-3">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-3">
              {FORMATS.map(format => (
                <button
                  key={format.id}
                  onClick={() => setSelectedFormat(format.id as any)}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all text-left",
                    selectedFormat === format.id
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-[var(--color-control-border)] hover:border-[var(--color-border-light)] bg-[var(--color-control-bg)]"
                  )}
                >
                  <div className={cn("p-2 rounded-lg w-fit mb-2", format.bgColor)}>
                    <format.icon className={cn("w-5 h-5", format.color)} />
                  </div>
                  <p className="font-medium text-[var(--color-text-primary)]">{format.name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{format.extension}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-3">
              Filter by Category
            </label>
            <select
              value={selectedCategory || ''}
              onChange={(e) => {
                setSelectedCategory(e.target.value || null);
                setSelectedKPIs([]);
              }}
              className="w-full bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {CATEGORY_INFO[cat].name}
                </option>
              ))}
            </select>
          </div>

          {/* KPI Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                Select KPIs ({selectedKPIs.length} selected)
              </label>
              <div className="flex gap-2">
                <button
                  onClick={selectAllKPIs}
                  className="text-xs text-violet-400 hover:text-violet-300"
                >
                  Select All
                </button>
                <span className="text-[var(--color-text-muted)]">|</span>
                <button
                  onClick={clearSelection}
                  className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {filteredKPIs.map(kpi => (
                <button
                  key={kpi.id}
                  onClick={() => toggleKPI(kpi.id)}
                  className={cn(
                    "flex items-center gap-2 p-3 rounded-lg border transition-all text-left",
                    selectedKPIs.includes(kpi.id)
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-[var(--color-control-border)] hover:border-[var(--color-border-light)] bg-[var(--color-control-bg)]"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded border-2 flex items-center justify-center transition-all",
                    selectedKPIs.includes(kpi.id)
                      ? "border-violet-500 bg-violet-500"
                      : "border-gray-500"
                  )}>
                    {selectedKPIs.includes(kpi.id) && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                  <span className="text-sm text-[var(--color-text-primary)] truncate">{kpi.shortName}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTrends}
                onChange={(e) => setIncludeTrends(e.target.checked)}
                className="w-4 h-4 rounded border-gray-500 bg-[var(--color-control-bg)] text-violet-500 focus:ring-violet-500"
              />
              <span className="text-sm text-[var(--color-text-primary)]">Include trend data (6-month history)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRawData}
                onChange={(e) => setIncludeRawData(e.target.checked)}
                className="w-4 h-4 rounded border-gray-500 bg-[var(--color-control-bg)] text-violet-500 focus:ring-violet-500"
              />
              <span className="text-sm text-[var(--color-text-primary)]">Include raw metrics data</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-[var(--color-border-subtle)] flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] font-medium hover:bg-[var(--color-control-hover)] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className={cn(
              "flex-1 py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2",
              exportSuccess
                ? "bg-emerald-500 text-white"
                : "bg-gradient-to-r from-violet-500 to-teal-500 text-white hover:opacity-90"
            )}
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Exporting...
              </>
            ) : exportSuccess ? (
              <>
                <Check className="w-4 h-4" />
                Exported!
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export {FORMATS.find(f => f.id === selectedFormat)?.name}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Backdrop close */}
      <div 
        className="absolute inset-0 -z-10"
        onClick={onClose}
      />
    </div>
  );
}

