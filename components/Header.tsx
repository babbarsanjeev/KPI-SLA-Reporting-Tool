'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  BarChart3, 
  Settings, 
  Bell, 
  Calendar,
  ChevronDown,
  RefreshCw,
  Download,
  Filter,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeaderProps {
  currentMonth: string;
  onMonthChange?: (month: string) => void;
  onRefresh?: () => void;
  onExportClick?: () => void;
  onSettingsClick?: () => void;
}

export default function Header({ currentMonth, onMonthChange, onRefresh, onExportClick, onSettingsClick }: HeaderProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefresh?.();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <header className="sticky top-0 z-50 glass border-b border-[var(--color-border-subtle)]">
      <div className="max-w-[1600px] mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-teal-500 shadow-lg glow-purple">
              <BarChart3 className="w-6 h-6 text-[var(--color-text-primary)]" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display tracking-tight">
                <span className="text-gradient">KPI/SLA</span>{' '}
                <span className="text-white">Governance Tool</span>
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)]">
                LLA Customer Operations Dashboard
              </p>
            </div>
          </div>

          {/* Center: Month Selector */}
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-control-border)] transition-all">
              <Calendar className="w-4 h-4 text-violet-400" />
              <span className="text-sm font-medium">February 2026</span>
              <ChevronDown className="w-4 h-4 text-[var(--color-text-secondary)]" />
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <Link 
              href="/analytics"
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <Activity className="w-4 h-4" />
              <span className="text-sm hidden md:inline">Analytics</span>
            </Link>

            <button className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all">
              <Filter className="w-4 h-4" />
              <span className="text-sm hidden md:inline">Filter</span>
            </button>

            <button 
              onClick={handleRefresh}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
              <span className="text-sm hidden md:inline">Refresh</span>
            </button>

            <button 
              onClick={onExportClick}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm hidden md:inline">Export</span>
            </button>

            <div className="w-px h-8 bg-[var(--color-control-hover)] mx-2" />

            <button className="relative p-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            <button 
              onClick={onSettingsClick}
              className="p-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* User Avatar */}
            <div className="ml-2 flex items-center gap-3 pl-4 border-l border-[var(--color-control-border)]">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-teal-500 flex items-center justify-center text-sm font-bold">
                LLA
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

