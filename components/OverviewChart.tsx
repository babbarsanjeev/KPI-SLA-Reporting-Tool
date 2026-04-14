'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { KPIDefinition, KPICurrentValue } from '@/types/kpi';
import { cn } from '@/lib/utils';
import ChartDownloadWrapper from './ChartDownloadWrapper';

interface OverviewChartProps {
  definitions: KPIDefinition[];
  values: KPICurrentValue[];
}

// Abbreviated names for radar chart to prevent overlap
const RADAR_LABELS: Record<string, string> = {
  'System Availability': 'Sys Avail',
  'Incident Management': 'Incident Mgmt',
  'Escalation On Time': 'Escalation',
  'App Config Mgmt': 'App Config',
  'Correct Invoices': 'Invoices',
  'Order Fallout': 'Ord Fallout',
  'Preliminary RCA': 'Prelim RCA',
  'Monthly RCS': 'RCS',
};

// Custom tick component to properly position labels and prevent overlap
const CustomTick = ({ payload, x, y, cx, cy, ...rest }: any) => {
  // Calculate angle from center
  const angle = Math.atan2(y - cy, x - cx) * (180 / Math.PI);
  
  // Determine text anchor and offset based on position
  let textAnchor: 'start' | 'middle' | 'end' = 'middle';
  let dx = 0;
  let dy = 0;
  
  // Right side (roughly -45 to 45 degrees)
  if (angle > -45 && angle < 45) {
    textAnchor = 'start';
    dx = 10;
  }
  // Left side (roughly 135 to 180 or -180 to -135)
  else if (angle > 135 || angle < -135) {
    textAnchor = 'end';
    dx = -10;
  }
  // Top-right (roughly -90 to -45)
  else if (angle >= -90 && angle <= -45) {
    textAnchor = 'start';
    dy = -5;
    dx = 5;
  }
  // Top-left (roughly -135 to -90)
  else if (angle >= -135 && angle < -90) {
    textAnchor = 'end';
    dy = -5;
    dx = -5;
  }
  // Bottom-right (roughly 45 to 90)
  else if (angle >= 45 && angle <= 90) {
    textAnchor = 'start';
    dy = 8;
    dx = 5;
  }
  // Bottom-left (roughly 90 to 135)
  else if (angle > 90 && angle <= 135) {
    textAnchor = 'end';
    dy = 8;
    dx = -5;
  }

  // Get abbreviated label
  const label = RADAR_LABELS[payload.value] || payload.value;

  return (
    <text
      x={x + dx}
      y={y + dy}
      fill="var(--color-chart-axis)"
      fontSize={11}
      fontWeight={500}
      textAnchor={textAnchor}
      dominantBaseline="central"
    >
      {label}
    </text>
  );
};

export default function OverviewChart({ definitions, values }: OverviewChartProps) {
  // Calculate actual percentage scores for each KPI
  const chartData = definitions.map(def => {
    const value = values.find(v => v.kpiId === def.id);
    if (!value) return { name: def.shortName, score: 0, actualValue: 0, unit: def.unit, fullMark: 100 };

    // Get the actual percentage value
    let score = value.currentValue;
    
    // For KPIs where lower is better (like pending orders, defects), invert the display
    // to show achievement percentage
    const { excellent, invertComparison } = def.threshold;
    
    if (invertComparison) {
      // Lower is better - calculate achievement as inverse
      // e.g., if excellent is <=5 and current is 3, achievement is ~100%
      // if current is 10 (twice the target), achievement is ~50%
      if (excellent > 0) {
        score = Math.min(100, Math.max(0, (excellent / value.currentValue) * 100));
      } else {
        // If target is 0, any value > 0 is bad
        score = value.currentValue === 0 ? 100 : Math.max(0, 100 - value.currentValue * 10);
      }
    } else {
      // Higher is better - score is the actual percentage (capped at 100)
      // For percentage KPIs, use the value directly
      if (def.unit === '%') {
        score = Math.min(100, value.currentValue);
      } else {
        // For count-based KPIs, calculate against target
        score = value.target > 0 
          ? Math.min(100, (value.currentValue / value.target) * 100)
          : value.currentValue;
      }
    }

    return {
      name: def.shortName,
      score: Math.round(score * 100) / 100,
      actualValue: value.currentValue,
      unit: def.unit,
      status: value.status,
      fullMark: 100,
    };
  });

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const statusColors: Record<string, string> = {
        excellent: 'text-emerald-400',
        good: 'text-green-400',
        warning: 'text-yellow-400',
        critical: 'text-red-400',
        na: 'text-[var(--color-text-secondary)]',
      };
      
      return (
        <div className="glass rounded-lg p-3 border border-[var(--color-control-border)] min-w-[120px]">
          <p className="text-sm text-[var(--color-text-primary)] font-medium mb-1">{data.name}</p>
          <p className={cn(
            "text-lg font-bold",
            statusColors[data.status] || 'text-violet-400'
          )}>
            {data.actualValue}{data.unit === '%' ? '%' : ` ${data.unit}`}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Score: {data.score}%
          </p>
        </div>
      );
    }
    return null;
  };

  // Calculate overall score for display
  const totalScore = chartData.reduce((sum, d) => sum + d.score, 0);
  const avgScore = chartData.length > 0 ? Math.round(totalScore / chartData.length) : 0;

  return (
    <ChartDownloadWrapper filename="kpi-overview-radar" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">KPI Overview</h3>
        <div className="text-right">
          <span className="text-3xl font-bold text-[var(--color-accent-purple)]">{avgScore}%</span>
          <p className="text-sm text-[var(--color-text-secondary)] font-medium">Avg Score</p>
        </div>
      </div>
      
      <div className="h-[500px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="58%" data={chartData}>
            <PolarGrid 
              stroke="var(--color-chart-grid)"
              strokeDasharray="3 3"
            />
            <PolarAngleAxis 
              dataKey="name" 
              tick={<CustomTick />}
              tickLine={false}
            />
            <PolarRadiusAxis 
              angle={90} 
              domain={[0, 100]} 
              tick={{ fill: 'var(--color-chart-axis)', fontSize: 9 }}
              axisLine={false}
              tickCount={5}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="var(--color-accent-purple)"
              fill="var(--color-accent-purple)"
              fillOpacity={0.3}
              strokeWidth={2}
            />
            <Tooltip content={<CustomTooltip />} />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap gap-4 justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span className="text-[var(--color-text-secondary)] font-medium">Excellent (≥95%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-[var(--color-text-secondary)] font-medium">Good (≥85%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="text-[var(--color-text-secondary)] font-medium">Warning (≥65%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-[var(--color-text-secondary)] font-medium">Critical (&lt;65%)</span>
        </div>
      </div>
    </ChartDownloadWrapper>
  );
}
