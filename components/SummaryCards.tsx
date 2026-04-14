'use client';

import { 
  TrendingUp, 
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Target
} from 'lucide-react';
import { DashboardSummary } from '@/types/kpi';
import { cn, getStatusColor } from '@/lib/utils';

interface SummaryCardsProps {
  summary: DashboardSummary;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const statusCards = [
    {
      label: 'Excellent',
      count: summary.excellent,
      icon: Sparkles,
      color: 'from-emerald-500 to-emerald-600',
      textColor: 'text-emerald-400',
      bgGlow: 'shadow-emerald-500/20',
    },
    {
      label: 'Good',
      count: summary.good,
      icon: CheckCircle2,
      color: 'from-green-500 to-green-600',
      textColor: 'text-green-400',
      bgGlow: 'shadow-green-500/20',
    },
    {
      label: 'Warning',
      count: summary.warning,
      icon: AlertTriangle,
      color: 'from-yellow-500 to-amber-500',
      textColor: 'text-yellow-400',
      bgGlow: 'shadow-yellow-500/20',
    },
    {
      label: 'Critical',
      count: summary.critical,
      icon: XCircle,
      color: 'from-red-500 to-red-600',
      textColor: 'text-red-400',
      bgGlow: 'shadow-red-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Status Cards */}
      {statusCards.map((card) => (
        <div key={card.label} className="card-hover">
          <div className={cn(
            "relative overflow-hidden rounded-2xl p-5 h-full",
            "bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]",
            "hover:border-[var(--color-control-border)] transition-all duration-300"
          )}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-[var(--color-text-secondary)] mb-1">{card.label}</p>
                <p className={cn("text-4xl font-bold font-display", card.textColor)}>
                  {card.count}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-2">
                  of {summary.totalKPIs} KPIs
                </p>
              </div>
              
              <div className={cn(
                "p-3 rounded-xl bg-gradient-to-br",
                card.color,
                card.bgGlow,
                "shadow-lg"
              )}>
                <card.icon className="w-5 h-5 text-white" />
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="h-1.5 bg-[var(--color-control-bg)] rounded-full overflow-hidden">
                <div 
                  className={cn("h-full rounded-full bg-gradient-to-r", card.color)}
                  style={{ width: `${summary.totalKPIs > 0 ? (card.count / summary.totalKPIs) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

