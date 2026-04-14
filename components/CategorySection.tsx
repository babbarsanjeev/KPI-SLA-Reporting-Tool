'use client';

import { 
  Server,
  AlertCircle,
  Receipt,
  Truck,
  Cog,
  Building2,
  LucideIcon
} from 'lucide-react';
import { KPICategory, KPIDefinition, KPICurrentValue } from '@/types/kpi';
import { CATEGORY_INFO } from '@/data/kpi-definitions';
import KPICard from './KPICard';
import { cn } from '@/lib/utils';

const categoryIcons: Record<KPICategory, LucideIcon> = {
  infrastructure: Server,
  incident: AlertCircle,
  billing: Receipt,
  delivery: Truck,
  operations: Cog,
  governance: Building2,
};

interface CategorySectionProps {
  category: KPICategory;
  definitions: KPIDefinition[];
  values: KPICurrentValue[];
  onKPIClick?: (kpiId: string) => void;
}

export default function CategorySection({ 
  category, 
  definitions, 
  values,
  onKPIClick 
}: CategorySectionProps) {
  const info = CATEGORY_INFO[category];
  const Icon = categoryIcons[category];

  return (
    <section className="mb-8">
      {/* Category Header */}
      <div className="flex items-center gap-3 mb-4">
        <div 
          className="p-2 rounded-lg"
          style={{ backgroundColor: `${info.color}20` }}
        >
          <Icon 
            className="w-5 h-5" 
            style={{ color: info.color }}
          />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{info.name}</h2>
          <p className="text-sm text-[var(--color-text-muted)]">{definitions.length} KPIs</p>
        </div>
        
        {/* Category average badge */}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm text-[var(--color-text-secondary)]">Category Avg:</span>
          <span 
            className="px-3 py-1 rounded-full text-sm font-medium"
            style={{ 
              backgroundColor: `${info.color}20`,
              color: info.color
            }}
          >
            Good
          </span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {definitions.map((def) => {
          const value = values.find(v => v.kpiId === def.id);
          if (!value) return null;
          
          return (
            <KPICard
              key={def.id}
              definition={def}
              value={value}
              onClick={() => onKPIClick?.(def.id)}
            />
          );
        })}
      </div>
    </section>
  );
}

