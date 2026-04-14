'use client';

import type { CSSProperties } from 'react';
import { useAppTheme } from '@/components/ThemeProvider';

export type ChartPalette = {
  axis: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipLabel: string;
  /** Line/point labels drawn on the chart plot area (often over white). */
  linePointLabel: string;
  /** Bar / column labels at position="top" (sits on white background). */
  barTopLabel: string;
  /** Labels inside saturated bar segments (green/red/purple fills). */
  barInsideLabel: string;
  tickFontSize: number;
  legendFontSize: number;
};

const dark: ChartPalette = {
  axis: '#e5e7eb',
  grid: '#404040',
  tooltipBg: '#1a1f36',
  tooltipBorder: '#333333',
  tooltipLabel: '#ffffff',
  linePointLabel: '#ffffff',
  barTopLabel: '#f4f4f5',
  barInsideLabel: '#ffffff',
  tickFontSize: 12,
  legendFontSize: 12,
};

/** Strong contrast on white cards — no light gray / white on white. */
const light: ChartPalette = {
  axis: '#18181b',
  grid: '#a1a1aa',
  tooltipBg: '#ffffff',
  tooltipBorder: '#a1a1aa',
  tooltipLabel: '#18181b',
  linePointLabel: '#18181b',
  barTopLabel: '#18181b',
  barInsideLabel: '#ffffff',
  tickFontSize: 14,
  legendFontSize: 14,
};

export function useChartPalette(): ChartPalette {
  const { theme } = useAppTheme();
  return theme === 'light' ? light : dark;
}

/** Default tick props for Recharts XAxis/YAxis */
export function chartTickProps(ch: ChartPalette) {
  return {
    fill: ch.axis,
    fontSize: ch.tickFontSize,
    fontWeight: 600 as const,
  };
}

export function chartLegendStyle(ch: ChartPalette): CSSProperties {
  return {
    fontSize: ch.legendFontSize,
    fontWeight: 600,
    color: ch.axis,
  };
}
