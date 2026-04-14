'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
} from 'recharts';
import { KPIDefinition, KPIDataPoint } from '@/types/kpi';
import { formatValue } from '@/lib/utils';
import { useChartPalette, chartTickProps } from '@/lib/chart-theme';
import ChartDownloadWrapper from './ChartDownloadWrapper';

interface TrendChartProps {
  definition: KPIDefinition;
  dataPoints: KPIDataPoint[];
  height?: number;
  enableDownload?: boolean;
}

export default function TrendChart({ definition, dataPoints, height = 200, enableDownload = false }: TrendChartProps) {
  const ch = useChartPalette();
  const chartData = dataPoints.map(point => ({
    date: new Date(point.date).toLocaleDateString('en-US', { month: 'short' }),
    value: point.value,
    target: point.target,
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass rounded-lg p-3 border border-[var(--color-control-border)]">
          <p className="text-sm text-[var(--color-text-secondary)] mb-1">{label}</p>
          <p className="text-lg font-semibold text-[var(--color-text-primary)]">
            {formatValue(payload[0].value, definition.unit)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Target: {formatValue(payload[0].payload.target, definition.unit)}
          </p>
        </div>
      );
    }
    return null;
  };

  const chartContent = (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`gradient-${definition.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={definition.color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={definition.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke={ch.grid} 
            vertical={false}
          />
          <XAxis 
            dataKey="date" 
            axisLine={false}
            tickLine={false}
            stroke={ch.axis}
            tick={chartTickProps(ch)}
          />
          <YAxis 
            axisLine={false}
            tickLine={false}
            stroke={ch.axis}
            tick={chartTickProps(ch)}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine 
            y={dataPoints[0]?.target} 
            stroke="var(--color-accent-purple)" 
            strokeDasharray="5 5" 
            strokeOpacity={0.5}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={definition.color}
            strokeWidth={2}
            fill={`url(#gradient-${definition.id})`}
            dot={{ fill: definition.color, strokeWidth: 0, r: 4 }}
            activeDot={{ fill: definition.color, strokeWidth: 2, stroke: 'var(--color-bg-card)', r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  if (enableDownload) {
    return (
      <ChartDownloadWrapper filename={`${definition.shortName}-trend`}>
        {chartContent}
      </ChartDownloadWrapper>
    );
  }

  return chartContent;
}

