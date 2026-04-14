'use client';

import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Target,
  ChevronRight,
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
  Zap,
  CreditCard,
  ShoppingCart,
  LucideIcon
} from 'lucide-react';
import { KPIDefinition, KPICurrentValue, KPIStatus } from '@/types/kpi';
import { cn, getStatusBgClass, formatValue, formatTrend } from '@/lib/utils';

// Icon mapping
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
  Zap,
  CreditCard,
  ShoppingCart,
};

interface KPICardProps {
  definition: KPIDefinition;
  value: KPICurrentValue;
  onClick?: () => void;
}

export default function KPICard({ definition, value, onClick }: KPICardProps) {
  const Icon = iconMap[definition.icon] || BarChart3;
  
  const TrendIcon = value.trend === 'up' 
    ? TrendingUp 
    : value.trend === 'down' 
    ? TrendingDown 
    : Minus;

  const isPositiveTrend = definition.threshold.invertComparison
    ? value.trend === 'down'
    : value.trend === 'up';

  return (
    <div 
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl p-5 cursor-pointer",
        "bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]",
        "hover:border-[var(--color-control-border)] transition-all duration-300",
        "card-hover"
      )}
    >
      {/* Background gradient based on status */}
      <div 
        className={cn(
          "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500",
          "bg-gradient-to-br"
        )}
        style={{
          background: `linear-gradient(135deg, ${definition.color}10 0%, transparent 60%)`
        }}
      />

      {/* Header */}
      <div className="relative flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div 
            className="p-2.5 rounded-xl"
            style={{ backgroundColor: `${definition.color}20` }}
          >
            <Icon 
              className="w-5 h-5" 
              style={{ color: definition.color }}
            />
          </div>
          <div>
            <h3 className="font-semibold text-[var(--color-text-primary)] text-sm leading-tight">
              {definition.shortName}
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              {definition.category.charAt(0).toUpperCase() + definition.category.slice(1)}
            </p>
          </div>
        </div>
        
        {/* Status Badge */}
        <span className={cn(
          "px-2.5 py-1 rounded-full text-xs font-medium border",
          getStatusBgClass(value.status)
        )}>
          {value.status.charAt(0).toUpperCase() + value.status.slice(1)}
        </span>
      </div>

      {/* Value */}
      <div className="relative mb-4">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-[var(--color-text-primary)] font-display">
            {formatValue(value.currentValue, definition.unit)}
          </span>
        </div>
        
        {/* Target */}
        <div className="flex items-center gap-2 mt-2">
          <Target className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
          <span className="text-sm text-[var(--color-text-muted)]">
            Target: {formatValue(value.target, definition.unit)}
          </span>
        </div>
      </div>

      {/* Trend */}
      <div className="relative flex items-center justify-between">
        <div className={cn(
          "flex items-center gap-1.5 text-sm",
          isPositiveTrend ? "text-emerald-400" : "text-red-400"
        )}>
          <TrendIcon className="w-4 h-4" />
          <span>{formatTrend(Math.abs(value.trendPercentage))}</span>
          <span className="text-[var(--color-text-muted)]">vs last month</span>
        </div>

        <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)] group-hover:translate-x-1 transition-all" />
      </div>

      {/* Mini sparkline placeholder */}
      <div className="mt-4 h-12 flex items-end gap-0.5">
        {value.dataPoints.slice(-6).map((point, i) => {
          const maxValue = Math.max(...value.dataPoints.map(p => p.value));
          const height = (point.value / maxValue) * 100;
          const isLast = i === value.dataPoints.slice(-6).length - 1;
          
          return (
            <div
              key={i}
              className={cn(
                "flex-1 rounded-t transition-all duration-300",
                isLast ? "opacity-100" : "opacity-40 group-hover:opacity-70"
              )}
              style={{
                height: `${height}%`,
                backgroundColor: definition.color,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

