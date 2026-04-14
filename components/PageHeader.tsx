'use client';

import { useState } from 'react';
import { 
  Calendar,
  ChevronDown,
  RefreshCw,
  Download,
  Filter,
  Bell
} from 'lucide-react';
import { cn, getCurrentMonthLabel } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  currentMonth?: string;
  onRefresh?: () => void;
  onExportClick?: () => void;
  onFilterClick?: () => void;
  children?: React.ReactNode;
}

export default function PageHeader({ 
  title,
  subtitle,
  currentMonth = getCurrentMonthLabel(),
  onRefresh,
  onExportClick,
  onFilterClick,
  children
}: PageHeaderProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefresh?.();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-bg-primary)]/80 backdrop-blur-xl border-b border-[var(--color-border-subtle)]">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left: Title */}
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{title}</h1>
            {subtitle && (
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            {/* Month Selector */}
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-control-border)] transition-all">
              <Calendar className="w-4 h-4 text-violet-400" />
              <span className="text-sm font-medium text-[var(--color-text-primary)]">{currentMonth}</span>
              <ChevronDown className="w-4 h-4 text-[var(--color-text-secondary)]" />
            </button>

            {/* Divider */}
            <div className="w-px h-8 bg-[var(--color-border-subtle)]" />

            {/* Action Buttons */}
            {onFilterClick && (
              <button 
                onClick={onFilterClick}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
              >
                <Filter className="w-4 h-4" />
                <span className="text-sm hidden lg:inline">Filter</span>
              </button>
            )}

            <button 
              onClick={handleRefresh}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
              <span className="text-sm hidden lg:inline">Refresh</span>
            </button>

            {onExportClick && (
              <button 
                onClick={onExportClick}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm hidden lg:inline">Export</span>
              </button>
            )}

            {/* Additional children (e.g., extra buttons) */}
            {children}
          </div>
        </div>
      </div>
    </header>
  );
}

