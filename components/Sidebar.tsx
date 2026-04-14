'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Home,
  Activity,
  Settings,
  FileText,
  Server,
  Search,
  FileSearch,
  AlertTriangle,
  FileCheck,
  Send,
  XCircle,
  Shield,
  Users,
  PanelLeftClose,
  PanelLeft,
  LucideIcon,
  Clock,
  CheckCircle,
  Zap,
  TrendingUp,
  CreditCard,
  BookOpen,
  Receipt,
  ShoppingCart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import ThemeToggle from '@/components/ThemeToggle';
import { KPI_DEFINITIONS } from '@/data/kpi-definitions';
import { SAMPLE_KPI_VALUES, mergeKPIValues } from '@/data/sample-data';
import { KPICurrentValue } from '@/types/kpi';

// Icon mapping for KPIs
const iconMap: Record<string, LucideIcon> = {
  Server,
  Search,
  FileSearch,
  AlertTriangle,
  FileCheck,
  FileText,
  Send,
  Settings,
  XCircle,
  BarChart3,
  Shield,
  Users,
  Clock,
  CheckCircle,
  Zap,
  TrendingUp,
  CreditCard,
  Receipt,
  ShoppingCart,
};

interface SidebarProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

const mainNavItems: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'SLA/KPI Definitions', href: '/definitions', icon: BookOpen },
  { name: 'Analytics', href: '/analytics', icon: Activity },
  { name: 'Reports', href: '/reports', icon: FileText },
];

export default function Sidebar({ 
  isCollapsed = false, 
  onToggle
}: SidebarProps) {
  const pathname = usePathname();
  const [kpiValues, setKpiValues] = useState<KPICurrentValue[]>(SAMPLE_KPI_VALUES);

  // Fetch real KPI data
  useEffect(() => {
    const fetchKPIData = async () => {
      try {
        const response = await fetch('/api/dashboard');
        const data = await response.json();
        
        if (data.success && data.kpiValues) {
          const mergedValues = mergeKPIValues(data.kpiValues);
          setKpiValues(mergedValues);
        }
      } catch (error) {
        console.error('Failed to fetch KPI data for sidebar:', error);
      }
    };

    fetchKPIData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchKPIData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getKPIStatus = (kpiId: string) => {
    const value = kpiValues.find(v => v.kpiId === kpiId);
    return value?.status || 'na';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'bg-emerald-500';
      case 'good': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusRingColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'ring-emerald-500/30';
      case 'good': return 'ring-green-500/30';
      case 'warning': return 'ring-yellow-500/30';
      case 'critical': return 'ring-red-500/30';
      default: return 'ring-gray-500/30';
    }
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-[var(--color-bg-secondary)] border-r border-[var(--color-border-subtle)] transition-all duration-300 flex flex-col",
        isCollapsed ? "w-[70px]" : "w-[280px]"
      )}
    >
      {/* Logo Header */}
      <div className="h-20 flex items-center justify-between px-3 border-b border-[var(--color-border-subtle)]">
        {!isCollapsed && (
          <img
            src="/darpan-logo-with-text.svg"
            alt="Darpan - KPI & SLA Performance Tool"
            className="h-14"
          />
        )}
        {isCollapsed && (
          <img
            src="/darpan-logo.svg"
            alt="Darpan"
            className="w-10 h-10 mx-auto"
          />
        )}
        <button
          onClick={onToggle}
          className={cn(
            "p-2 rounded-lg hover:bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all",
            isCollapsed && "mx-auto mt-2"
          )}
        >
          {isCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="p-3 border-b border-[var(--color-border-subtle)]">
        {!isCollapsed && (
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] px-3 mb-2">Main Menu</p>
        )}
        <ul className="space-y-1">
          {mainNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative",
                    isActive
                      ? "bg-violet-500/20 text-violet-400"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]",
                    isCollapsed && "justify-center"
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {!isCollapsed && (
                    <>
                      <span className="font-medium text-sm">{item.name}</span>
                      {item.badge && (
                        <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                  {isCollapsed && item.badge && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold bg-red-500 text-white flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* KPI List - Flat Structure (No Categories) */}
      <div className="flex-1 overflow-y-auto p-3">
        {!isCollapsed && (
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] px-3 mb-3">All KPIs</p>
        )}
        
        <div className="space-y-1">
          {KPI_DEFINITIONS.filter(k => !k.hidden).map((kpi) => {
            const status = getKPIStatus(kpi.id);
            const Icon = iconMap[kpi.icon] || BarChart3;
            // Special routes for dedicated KPI pages
            const getKpiRoute = (id: string) => {
              if (id === 'sys-availability' || id === 'system-availability') return '/kpi/system-availability';
              if (id === 'bill-cycle') return '/kpi/bill-cycle';
              if (id === 'ordering-cicv') return '/kpi/ordering';
              if (id === 'payment') return '/kpi/payment';
              if (id === 'recharges') return '/kpi/recharges';
              if (id === 'preliminary-rca') return '/kpi/rca';
              if (id === 'final-rca') return '/kpi/final-rca';
              if (id === 'app-config-management') return '/kpi/app-config';
              if (id === 'governances' || id === 'governance') return '/kpi/governance';
              if (id === 'correct-invoices') return '/kpi/correct-invoices';
              if (id === 'journals-delivery') return '/kpi/journals';
              if (id === 'incident-escalation') return '/kpi/noc-escalation';
              if (id === 'incident-management') return '/kpi/incident-management';
              if (id === 'monthly-rcs') return '/kpi/rcs';
              if (id === 'collection') return '/kpi/recon';
              return `/kpi/${id}`;
            };
            const kpiRoute = getKpiRoute(kpi.id);
            const isActive = pathname === kpiRoute || pathname.startsWith(`${kpiRoute}/`);
            const value = kpiValues.find(v => v.kpiId === kpi.id);
            
            return (
              <Link
                key={kpi.id}
                href={kpiRoute}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left group",
                  isActive
                    ? "bg-violet-500/20 text-violet-400 ring-1 ring-violet-500/30"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]",
                  isCollapsed && "justify-center px-2"
                )}
                title={isCollapsed ? kpi.name : undefined}
              >
                {/* Status Indicator */}
                <div className={cn(
                  "w-2 h-2 rounded-full flex-shrink-0 ring-2",
                  getStatusColor(status),
                  getStatusRingColor(status)
                )} />
                
                {!isCollapsed && (
                  <>
                    {/* Icon */}
                    <Icon className="w-4 h-4 flex-shrink-0 opacity-60" />
                    
                    {/* KPI Name */}
                    <span className="text-sm font-medium flex-1 truncate">
                      {kpi.shortName}
                    </span>
                    
                    {/* Current Value */}
                    {value && (
                      <span className={cn(
                        "text-xs font-semibold",
                        status === 'excellent' || status === 'good' ? 'text-emerald-400' :
                        status === 'warning' ? 'text-yellow-400' : 
                        status === 'critical' ? 'text-red-400' : 'text-[var(--color-text-secondary)]'
                      )}>
                        {value.currentValue}{kpi.unit === '%' ? '%' : ''}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-[var(--color-border-subtle)] space-y-2">
        <ThemeToggle collapsed={isCollapsed} className="w-full" />
        {!isCollapsed ? (
          <div className="px-3 py-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">Sanjeev Babbar</p>
            <p className="text-[10px] text-[var(--color-text-muted)] opacity-80">Amdocs © 2026</p>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500/20 to-teal-500/20 flex items-center justify-center mx-auto">
            <span className="text-[10px] font-bold text-violet-400">A</span>
          </div>
        )}
      </div>
    </aside>
  );
}
