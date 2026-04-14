'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import ChartCard from '@/components/ChartCard';
import ChartDownloadWrapper from '@/components/ChartDownloadWrapper';
import { cn, getCurrentMonthLabel, fetchJson } from '@/lib/utils';
import { useChartPalette, chartTickProps, chartLegendStyle } from '@/lib/chart-theme';
import { downloadElementAsImage } from '@/lib/chart-download';
import {
  ArrowLeft,
  ShoppingCart,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Building2,
  Users,
  BarChart3,
  LineChart,
  Table,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  PieChart,
  Activity,
  Package,
  CheckSquare,
  Clock,
  Target,
  Zap,
  Info,
  Layers,
  Download,
  Check,
  Loader2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  LineChart as RechartsLineChart,
  Line,
  LabelList,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ReferenceLine,
  ComposedChart,
} from 'recharts';

interface PendingOrdersSummary {
  reportDate: string;
  totalPending: number;
  amdocs: {
    anu: number;
    dc: number;
    total: number;
  };
  lla: {
    anu: number;
    dc: number;
    total: number;
  };
  byBusinessUnit: {
    anu: number;
    dc: number;
  };
}

interface OrdersTrendData {
  date: string;
  total: number;
  amdocsTotal: number;
  llaTotal: number;
  amdocsDC: number;
  amdocsANU: number;
  llaDC: number;
  llaANU: number;
}

interface DailyChange {
  totalChange: number;
  totalChangePercent: number;
  amdocsChange: number;
  llaChange: number;
}

// Order Status by Market interfaces
interface DailyOrderStatus {
  date: string;
  dc: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
  anu: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
  combined: {
    total: number;
    closed: number;
    pending: number;
    closureRate: number;
  };
}

interface OrderStatusTrendData {
  date: string;
  dcTotal: number;
  dcClosed: number;
  dcPending: number;
  anuTotal: number;
  anuClosed: number;
  anuPending: number;
  totalOrders: number;
  totalClosed: number;
  totalPending: number;
  overallClosureRate: number;
}

interface OrderStatusData {
  latest: DailyOrderStatus | null;
  trend: OrderStatusTrendData[];
  recordCount: number;
}

// Order Fallout interfaces
interface OrderFalloutData {
  month: string;
  monthLabel: string;
  totalOrders: number;
  totalPending: number;
  pendingWP1: number;
  pendingWP2: number;
  amdocsPending: number;
  llaPending: number;
  overallFalloutRate: number;
  amdocsFalloutRate: number;
  llaFalloutRate: number;
  successRate: number;
  startDate: string;
  endDate: string;
  runDate: string;
}

interface OrderFalloutApiData {
  latest: OrderFalloutData | null;
  trend: OrderFalloutData[];
  recordCount: number;
}

// Service Orders Fallout - TMP_WP_NODE_STATUS (DC / ANU only)
interface WpNodeStatusResult {
  columns: string[];
  allRows: Record<string, unknown>[];
  dcRows: Record<string, unknown>[];
  anuRows: Record<string, unknown>[];
}

interface OrderingData {
  latest: PendingOrdersSummary | null;
  previous: PendingOrdersSummary | null;
  dailyChange: DailyChange;
  trend: OrdersTrendData[];
  recordCount: number;
  orderStatus?: OrderStatusData;
  orderFallout?: OrderFalloutApiData;
  wpNodeStatus?: WpNodeStatusResult;
  wpNodeStatusError?: string;
}

type ViewMode = 'cards' | 'chart' | 'table' | 'status' | 'fallout' | 'serviceFallout';

// Updated color scheme to avoid confusion
const COLORS = {
  amdocs: '#8b5cf6',     // Purple for Amdocs
  lla: '#06b6d4',        // Cyan for LLA
  dc: '#10b981',         // Emerald/Green for DC (Dutch Caribbean)
  anu: '#3b82f6',        // Blue for ANU (Antigua) - Changed from orange
  total: '#ec4899',      // Pink for total
  pending: '#f43f5e',    // Rose/Red for pending (action needed)
  closed: '#22c55e',     // Green for closed (completed)
};

export default function OrderingKPIPage() {
  const ch = useChartPalette();
  const [data, setData] = useState<OrderingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [daysToShow, setDaysToShow] = useState<number>(14);
  const [wpNodeViewAllRows, setWpNodeViewAllRows] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchJson('/api/kpi/ordering');
      if (result.success) {
        setData(result);
      } else {
        setError(result.error || 'Failed to fetch data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatFullDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Check if date is yesterday (day-1)
  const isYesterday = (dateStr: string) => {
    const date = new Date(dateStr);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.toDateString() === yesterday.toDateString();
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return <ArrowUpRight className="w-4 h-4 text-red-600 dark:text-red-400" />;
    if (change < 0) return <ArrowDownRight className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />;
    return <Minus className="w-4 h-4 text-[var(--color-text-primary)] dark:text-[var(--color-text-secondary)]" />;
  };

  const getChangeColor = (change: number, invert: boolean = false) => {
    // For pending orders, increase is bad (red), decrease is good (green)
    if (invert) {
      if (change > 0) return 'text-emerald-700 dark:text-emerald-400';
      if (change < 0) return 'text-red-600 dark:text-red-400';
    } else {
      if (change > 0) return 'text-red-600 dark:text-red-400';
      if (change < 0) return 'text-emerald-700 dark:text-emerald-400';
    }
    return 'text-[var(--color-text-primary)] dark:text-[var(--color-text-secondary)]';
  };

  // Chart data for trend
  const chartData = useMemo(() => {
    if (!data?.trend) return [];
    return data.trend.slice(-daysToShow).map(item => ({
      ...item,
      date: formatDate(item.date),
      fullDate: item.date,
    }));
  }, [data?.trend, daysToShow]);

  // Pie chart data for responsibility distribution
  const pieDataResponsibility = useMemo(() => {
    if (!data?.latest) return [];
    return [
      { name: 'Amdocs', value: data.latest.amdocs.total, color: COLORS.amdocs },
      { name: 'LLA', value: data.latest.lla.total, color: COLORS.lla },
    ];
  }, [data?.latest]);

  const renderRespPieLabel = useCallback(
    (props: {
      cx: number;
      cy: number;
      midAngle: number;
      innerRadius: number;
      outerRadius: number;
      name: string;
      value: number;
      percent: number;
    }) => {
      const RADIAN = Math.PI / 180;
      const bx = props.cx + props.outerRadius * Math.cos(-props.midAngle * RADIAN);
      const by = props.cy + props.outerRadius * Math.sin(-props.midAngle * RADIAN);
      const lx = props.cx + (props.outerRadius + 26) * Math.cos(-props.midAngle * RADIAN);
      const ly = props.cy + (props.outerRadius + 26) * Math.sin(-props.midAngle * RADIAN);
      return (
        <g>
          <line x1={bx} y1={by} x2={lx} y2={ly} stroke={ch.axis} strokeWidth={1.5} />
          <text
            x={lx + (lx > props.cx ? 6 : -6)}
            y={ly}
            textAnchor={lx > props.cx ? 'start' : 'end'}
            dominantBaseline="central"
            fill={ch.axis}
            fontSize={15}
            fontWeight={700}
          >
            {`${props.name}: ${props.value.toLocaleString()} (${(props.percent * 100).toFixed(1)}%)`}
          </text>
        </g>
      );
    },
    [ch.axis]
  );

  // Bar chart data for business unit distribution (horizontal comparison)
  const buComparisonData = useMemo(() => {
    if (!data?.latest) return [];
    const total = data.latest.byBusinessUnit.dc + data.latest.byBusinessUnit.anu;
    return [
      { 
        name: 'DC (Dutch Caribbean)', 
        value: data.latest.byBusinessUnit.dc, 
        percentage: ((data.latest.byBusinessUnit.dc / total) * 100).toFixed(1),
        fill: COLORS.dc,
        amdocs: data.latest.amdocs.dc,
        lla: data.latest.lla.dc,
      },
      { 
        name: 'ANU (Antigua)', 
        value: data.latest.byBusinessUnit.anu, 
        percentage: ((data.latest.byBusinessUnit.anu / total) * 100).toFixed(1),
        fill: COLORS.anu,
        amdocs: data.latest.amdocs.anu,
        lla: data.latest.lla.anu,
      },
    ];
  }, [data?.latest]);

  // Compute statistics and insights
  const statistics = useMemo(() => {
    if (!data?.trend || data.trend.length === 0) return null;
    
    const last7Days = data.trend.slice(-7);
    const last14Days = data.trend.slice(-14);
    
    // Averages
    const avg7Day = Math.round(last7Days.reduce((sum, d) => sum + d.total, 0) / last7Days.length);
    const avg14Day = Math.round(last14Days.reduce((sum, d) => sum + d.total, 0) / last14Days.length);
    
    // Min/Max in last 7 days
    const min7Day = Math.min(...last7Days.map(d => d.total));
    const max7Day = Math.max(...last7Days.map(d => d.total));
    
    // Trend direction (comparing last 7 days to previous 7 days)
    const prev7Days = data.trend.slice(-14, -7);
    const avgPrev7 = prev7Days.length > 0 
      ? prev7Days.reduce((sum, d) => sum + d.total, 0) / prev7Days.length 
      : avg7Day;
    const trendPercent = avgPrev7 > 0 
      ? (((avg7Day - avgPrev7) / avgPrev7) * 100).toFixed(1) 
      : '0';
    const trendDirection = parseFloat(trendPercent) > 0 ? 'up' : parseFloat(trendPercent) < 0 ? 'down' : 'stable';
    
    // LLA vs Amdocs ratio
    const llaRatio = data.latest 
      ? ((data.latest.lla.total / data.latest.totalPending) * 100).toFixed(1)
      : '0';
    
    // DC vs ANU ratio  
    const dcRatio = data.latest
      ? ((data.latest.byBusinessUnit.dc / data.latest.totalPending) * 100).toFixed(1)
      : '0';

    return {
      avg7Day,
      avg14Day,
      min7Day,
      max7Day,
      trendPercent: Math.abs(parseFloat(trendPercent)),
      trendDirection,
      llaRatio,
      dcRatio,
    };
  }, [data?.trend, data?.latest]);

  const daysOptions = [7, 14, 21, 30];

  // Order Status chart data
  const orderStatusChartData = useMemo(() => {
    if (!data?.orderStatus?.trend) return [];
    return data.orderStatus.trend.slice(-daysToShow).map(item => ({
      ...item,
      date: formatDate(item.date),
      fullDate: item.date,
    }));
  }, [data?.orderStatus?.trend, daysToShow]);

  // Order Fallout chart data
  const falloutChartData = useMemo(() => {
    if (!data?.orderFallout?.trend) return [];
    return data.orderFallout.trend.slice(-12); // Last 12 months
  }, [data?.orderFallout?.trend]);

  // Service Fallout: DC / ANU only (from wpNodeStatus)
  const wpNode = useMemo(() => {
    const w = data?.wpNodeStatus;
    if (!w) return { columns: [] as string[], dcRows: [], anuRows: [], allRows: [] };
    return { columns: w.columns, dcRows: w.dcRows, anuRows: w.anuRows, allRows: w.allRows };
  }, [data?.wpNodeStatus]);

  // Node name → Ownership (no "team"/"UTS"; Amdocs-only = "Amdocs", else add "(LLA)")
  const NODE_OWNERSHIP: Record<string, string> = {
    'SOComplete': 'Amdocs',
    'Fix TPSO': 'VAS/Switching (LLA)',
    'Create NIMS Work Order': 'APPDEV (LLA)',
    'NIMS job Status check': 'APPDEV (LLA)',
    'Create CRM Work Order-HFC': 'Dispatcher (LLA)',
    'Create CRM Work Order': 'Dispatcher (LLA)',
    'Create CRM WO': 'Dispatcher (LLA)',
    'CancelOrder': 'Amdocs',
    'Fix CancelOrder': 'Amdocs',
    'Fix SOA': 'Amdocs',
    'Fix SOActivate': 'Amdocs',
    'Fix NPextract': 'Amdocs',
    'Fix Access Charges': 'Amdocs',
    'Fix SOComplete': 'Amdocs',
    'Fix Middleware Adapter': 'Amdocs',
    'Fix Extract': 'Amdocs',
    'Node 21': 'Amdocs',
    'Wait for Update': 'Amdocs',
    'Check LI Test': 'Amdocs',
    'Fix fetch Inv': 'Inventory (LLA)',
    'Wait for inventory': 'Inventory (LLA)',
    'WaitForTestResult': 'Inventory (LLA)',
    'Fix Esim Notif': 'Inventory (LLA)',
    'Assign Inv details': 'Amdocs',
    'Fix Business Connector': 'APPDEV (LLA)',
    'Fix CRM Work Order': 'CRM team (LLA)',
    'Check CRM Work Order': 'Dispatcher (LLA)',
    'Complete CRM Work Order': 'Dispatcher (LLA)',
    'Check Placeholder': 'Amdocs',
    'Call CRM Retention': 'CSC (LLA)',
    'Complete CRM WO': 'Dispatcher (LLA)',
    'CRM Work Order-Complete': 'Dispatcher (LLA)',
    'Test CRM Work Order-NA': 'Dispatcher (LLA)',
    'Fix fetch Inv Details': 'Inventory (LLA)',
    'Fix CRM WO- Complete': 'CRM team (LLA)',
    'Fix CRM WO Complete': 'CRM team (LLA)',
    'Fix Inv assign': 'Amdocs',
    'Fix CRM Work Order NR': 'BPMC/Automation (LLA)',
    'Fix NIMS Work Order': 'APPDEV (LLA)',
    'Fix NIMSStatus': 'APPDEV (LLA)',
    'Fix Internal Updates': 'IIB (LLA)',
    'Call Business Connector': 'IIB (LLA)',
    'Fix Profile check call to NIMS': 'APPDEV (LLA)',
    'HFC Voice provisioning': 'BPMC/Automation (LLA)',
    'Fix SigmaProvisioning_DATA': 'BPMC/Automation (LLA)',
    'Fix HFC Voice provisioning': 'BPMC/Automation (LLA)',
    'Fix SigmaProvisioning_VOICE': 'BPMC/Automation (LLA)',
    'Fix SigmaProvisioning_TV': 'BPMC/Automation (LLA)',
    'Fix SigamReProvisioning_TV': 'BPMC/Automation (LLA)',
    'SigmaProvisioning_TV': 'BPMC/Automation (LLA)',
    'Fix SigmaDeProvisioning_VOICE': 'BPMC/Automation (LLA)',
    'SigmaDeProvisioning_VOICE': 'BPMC/Automation (LLA)',
    'Fix SigmaDeProvisioning_DATA': 'BPMC/Automation (LLA)',
    'SigmaProvisioning_VOICE': 'BPMC/Automation (LLA)',
    'SigmaProvisioning_DATA': 'BPMC/Automation (LLA)',
    'SigmaDeProvisioning_TV': 'BPMC/Automation (LLA)',
    'Fix IMS': 'VAS/Switching (LLA)',
    'Fix AXE/IMS Terminate': 'VAS/Switching (LLA)',
    'TPSO': 'VAS/Switching (LLA)',
  };
  const getNodeOwnership = (nodeName: string): string => {
    const key = String(nodeName ?? '').trim();
    const ownership = NODE_OWNERSHIP[key] ?? NODE_OWNERSHIP[key.replace(/^Fix\s+/i, '')];
    return ownership ?? 'LLA (LLA)';
  };
  const wpNodeNameColumn = useMemo(
    () => data?.wpNodeStatus?.columns?.find((c) => c === 'NODE_NAME' || c.replace(/_/g, ' ') === 'NODE NAME') ?? data?.wpNodeStatus?.columns?.[0],
    [data?.wpNodeStatus]
  );

  // Service Fallout summary: DC/ANU × LLA/AMD = SUM of count columns per ownership.
  // Table can have (A) separate DC_COUNT + ANU_COUNT per row, or (B) MARKET column + single count.
  const wpNodeSummaryCounts = useMemo(() => {
    const nodeCol = wpNodeNameColumn;
    const columns = data?.wpNodeStatus?.columns ?? [];
    if (!nodeCol || !data?.wpNodeStatus) return { dcLla: 0, dcAmd: 0, anuLla: 0, anuAmd: 0, hasMarket: false, countColumn: null as string | null };
    const isAmd = (name: string) => getNodeOwnership(name).toUpperCase().includes('AMDOCS');
    const toNum = (v: unknown): number => {
      if (typeof v === 'number' && !Number.isNaN(v)) return Math.max(0, v);
      if (typeof v === 'string' && v.trim() !== '') { const n = Number(v); if (!Number.isNaN(n)) return Math.max(0, n); }
      return 0;
    };
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toUpperCase().replace(/\s/g, '_');
    const dcCountCol = columns.find((c) => norm(c) === 'DC_COUNT' || (norm(c).startsWith('DC') && norm(c).includes('COUNT')));
    const anuCountCol = columns.find((c) => norm(c) === 'ANU_COUNT' || (norm(c).startsWith('ANU') && norm(c).includes('COUNT')));
    const hasDcAnuColumns = Boolean(dcCountCol && anuCountCol);
    let dcLla = 0, dcAmd = 0, anuLla = 0, anuAmd = 0;
    if (hasDcAnuColumns && wpNode.allRows.length > 0) {
      wpNode.allRows.forEach((row) => {
        const amd = isAmd(String(row[nodeCol] ?? ''));
        const dcVal = toNum(row[dcCountCol!]);
        const anuVal = toNum(row[anuCountCol!]);
        if (amd) { dcAmd += dcVal; anuAmd += anuVal; } else { dcLla += dcVal; anuLla += anuVal; }
      });
      return { dcLla, dcAmd, anuLla, anuAmd, hasMarket: true, countColumn: `${dcCountCol} / ${anuCountCol}` };
    }
    const skipCols = new Set([nodeCol, ...columns.filter((c) => /MARKET|MKT|NODE|DATE|REPORT/i.test(c))]);
    const countCol =
      columns.find((c) => /COUNT|PENDING|ORDER_CNT|CNT|QTY|NUM|TOTAL|ORDERS|^N$/i.test(c) && !skipCols.has(c)) ??
      columns.find((c) => !skipCols.has(c) && (typeof wpNode.allRows[0]?.[c] === 'number')) ??
      null;
    const getRowValue = (row: Record<string, unknown>): number => {
      if (!countCol) return 1;
      const v = row[countCol];
      if (typeof v === 'number' && !Number.isNaN(v)) return Math.max(0, v);
      if (typeof v === 'string' && v.trim() !== '') { const n = Number(v); if (!Number.isNaN(n)) return Math.max(0, n); }
      return 1;
    };
    const addRow = (row: Record<string, unknown>, isDC: boolean) => {
      const val = getRowValue(row);
      const amd = isAmd(String(row[nodeCol] ?? ''));
      if (isDC) { if (amd) dcAmd += val; else dcLla += val; } else { if (amd) anuAmd += val; else anuLla += val; }
    };
    wpNode.dcRows.forEach((row) => addRow(row, true));
    wpNode.anuRows.forEach((row) => addRow(row, false));
    const hasMarket = wpNode.dcRows.length > 0 || wpNode.anuRows.length > 0;
    if (!hasMarket && wpNode.allRows.length > 0) {
      dcLla = 0; dcAmd = 0;
      wpNode.allRows.forEach((row) => {
        const val = getRowValue(row);
        const amd = isAmd(String(row[nodeCol] ?? ''));
        if (amd) dcAmd += val; else dcLla += val;
      });
      return { dcLla, dcAmd, anuLla: 0, anuAmd: 0, hasMarket: false, countColumn: countCol };
    }
    return { dcLla, dcAmd, anuLla, anuAmd, hasMarket, countColumn: countCol };
  }, [data?.wpNodeStatus, wpNode.dcRows, wpNode.anuRows, wpNode.allRows, wpNodeNameColumn]);

  // Node-wise groups: CRM, SIGMA_DATA, SIGMA_TV, SIGMA_VOICE, TPSO, NIMS (from NODE_NAME column)
  const WP_NODE_CATEGORIES = ['CRM', 'SIGMA_DATA', 'SIGMA_TV', 'SIGMA_VOICE', 'TPSO', 'NIMS'] as const;
  const getNodeCategory = (nodeName: string): string => {
    const n = String(nodeName ?? '').toUpperCase();
    if (n.includes('CRM')) return 'CRM';
    if (n.includes('NIMS')) return 'NIMS';
    if (n.includes('TPSO')) return 'TPSO';
    if (n.includes('VOICE') || n.includes('HFC')) return 'SIGMA_VOICE';
    if (n.includes('TV')) return 'SIGMA_TV';
    if (n.includes('DATA') || n.includes('SIGMA')) return 'SIGMA_DATA';
    return 'Other';
  };
  const wpNodeGrouped = useMemo(() => {
    const rows = data?.wpNodeStatus?.allRows ?? [];
    const nodeCol = data?.wpNodeStatus?.columns?.find((c) => c === 'NODE_NAME' || c.replace(/_/g, ' ') === 'NODE NAME') ?? data?.wpNodeStatus?.columns?.[0];
    if (!nodeCol) return {} as Record<string, Record<string, unknown>[]>;
    const groups: Record<string, Record<string, unknown>[]> = {};
    WP_NODE_CATEGORIES.forEach((cat) => { groups[cat] = []; });
    groups['Other'] = [];
    rows.forEach((row) => {
      const cat = getNodeCategory(String(row[nodeCol] ?? ''));
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(row);
    });
    return groups;
  }, [data?.wpNodeStatus]);

  const viewModeOptions: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'cards', icon: <PieChart className="w-4 h-4" />, label: 'Summary' },
    { mode: 'status', icon: <Activity className="w-4 h-4" />, label: 'Daily Status' },
    { mode: 'fallout', icon: <BarChart3 className="w-4 h-4" />, label: 'Fallout' },
    { mode: 'serviceFallout', icon: <Layers className="w-4 h-4" />, label: 'Service Fallout' },
    { mode: 'chart', icon: <LineChart className="w-4 h-4" />, label: 'Trend' },
    { mode: 'table', icon: <Table className="w-4 h-4" />, label: 'Table' },
  ];

  return (
    <>
      <PageHeader
        title="Ordering KPI - Pending Service Orders"
        subtitle="DC-3.7.7 System | Pending orders breakdown by responsibility (Amdocs/LLA) and business unit (DC/ANU)"
        currentMonth={getCurrentMonthLabel()}
      />

      <div className="p-6 space-y-6">
        {/* Back Link & Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <div className="flex items-center gap-4">
            <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
              {viewModeOptions.map((option) => (
                <button
                  key={option.mode}
                  onClick={() => setViewMode(option.mode)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                    viewMode === option.mode
                      ? "bg-violet-500 text-white"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                  )}
                >
                  {option.icon}
                  <span className="hidden sm:inline">{option.label}</span>
                </button>
              ))}
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-light)] transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
            <p>Error: {error}</p>
            <button onClick={fetchData} className="mt-2 text-sm underline hover:no-underline">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && data.latest && (
          <>
            {/* Report Date Banner */}
            <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-violet-400" />
              <span className="text-sm text-[var(--color-text-secondary)]">
                Data as of: <strong className="text-[var(--color-text-primary)]">{formatFullDate(data.latest.reportDate)}</strong>
                <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-400 rounded">Day-1</span>
              </span>
              {data.dailyChange.totalChange !== 0 && (
                <span className={cn("text-sm flex items-center gap-1", getChangeColor(data.dailyChange.totalChange))}>
                  {getChangeIcon(data.dailyChange.totalChange)}
                  {Math.abs(data.dailyChange.totalChange)} orders ({data.dailyChange.totalChangePercent > 0 ? '+' : ''}{data.dailyChange.totalChangePercent}%)
                </span>
              )}
            </div>

            {/* Summary Cards View */}
            {viewMode === 'cards' && (
              <>
                {/* Main KPI Cards - Row 1 */}
                <ChartDownloadWrapper filename="ordering-summary-cards" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Total Pending Orders */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-pink-500/20 to-violet-500/20 border border-pink-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-pink-500/20 text-pink-400">
                          <ShoppingCart className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">Total Pending</h3>
                      </div>
                      <p className="text-4xl font-bold text-pink-400 mb-2">
                        {data.latest.totalPending.toLocaleString()}
                      </p>
                      <div className={cn("flex items-center gap-1 text-base font-semibold", getChangeColor(data.dailyChange.totalChange))}>
                        {getChangeIcon(data.dailyChange.totalChange)}
                        <span>{Math.abs(data.dailyChange.totalChange)} from yesterday</span>
                      </div>
                    </div>

                    {/* Amdocs Pending */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">Pending on Amdocs</h3>
                      </div>
                      <p className="text-4xl font-bold text-violet-400 mb-2">
                        {data.latest.amdocs.total.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-4 text-sm font-medium text-[var(--color-text-primary)]">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          DC: <strong className="text-emerald-700 dark:text-emerald-400">{data.latest.amdocs.dc}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                          ANU: <strong className="text-blue-800 dark:text-blue-400">{data.latest.amdocs.anu}</strong>
                        </span>
                      </div>
                      <div className={cn("flex items-center gap-1 text-base font-semibold mt-2", getChangeColor(data.dailyChange.amdocsChange))}>
                        {getChangeIcon(data.dailyChange.amdocsChange)}
                        <span>{Math.abs(data.dailyChange.amdocsChange)} from yesterday</span>
                      </div>
                    </div>

                    {/* LLA Pending */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                          <Users className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">Pending on LLA</h3>
                      </div>
                      <p className="text-4xl font-bold text-cyan-400 mb-2">
                        {data.latest.lla.total.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-4 text-sm font-medium text-[var(--color-text-primary)]">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          DC: <strong className="text-emerald-700 dark:text-emerald-400">{data.latest.lla.dc}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                          ANU: <strong className="text-blue-800 dark:text-blue-400">{data.latest.lla.anu}</strong>
                        </span>
                      </div>
                      <div className={cn("flex items-center gap-1 text-base font-semibold mt-2", getChangeColor(data.dailyChange.llaChange))}>
                        {getChangeIcon(data.dailyChange.llaChange)}
                        <span>{Math.abs(data.dailyChange.llaChange)} from yesterday</span>
                      </div>
                    </div>

                    {/* Amdocs Percentage */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                          {data.latest.amdocs.total <= 20 ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <AlertTriangle className="w-5 h-5" />
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">Amdocs Share</h3>
                      </div>
                      <p className={cn(
                        "text-4xl font-bold mb-2",
                        data.latest.amdocs.total <= 20 ? "text-emerald-400" : "text-amber-400"
                      )}>
                        {((data.latest.amdocs.total / data.latest.totalPending) * 100).toFixed(1)}%
                      </p>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {data.latest.amdocs.total} of {data.latest.totalPending} orders
                      </p>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Statistics Row - Better use of space */}
                {statistics && (
                  <ChartDownloadWrapper filename="ordering-statistics" className="rounded-xl">
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-4 h-4 text-blue-400" />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">7-Day Avg</p>
                        </div>
                        <p className="text-2xl font-bold text-blue-800 dark:text-blue-400">{statistics.avg7Day.toLocaleString()}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-4 h-4 text-purple-400" />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">14-Day Avg</p>
                        </div>
                        <p className="text-2xl font-bold text-violet-800 dark:text-purple-400">{statistics.avg14Day.toLocaleString()}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingDown className="w-4 h-4 text-emerald-400" />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">7-Day Low</p>
                        </div>
                        <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-400">{statistics.min7Day.toLocaleString()}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-rose-400" />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">7-Day High</p>
                        </div>
                        <p className="text-2xl font-bold text-rose-700 dark:text-rose-400">{statistics.max7Day.toLocaleString()}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <Zap className={cn("w-4 h-4", statistics.trendDirection === 'down' ? "text-emerald-400" : statistics.trendDirection === 'up' ? "text-rose-400" : "text-[var(--color-text-secondary)]")} />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">Week Trend</p>
                        </div>
                        <p className={cn(
                          "text-2xl font-bold flex items-center gap-1",
                          statistics.trendDirection === 'down' ? "text-emerald-800 dark:text-emerald-400" : statistics.trendDirection === 'up' ? "text-rose-700 dark:text-rose-400" : "text-[var(--color-text-primary)] dark:text-[var(--color-text-secondary)]"
                        )}>
                          {statistics.trendDirection === 'down' ? '↓' : statistics.trendDirection === 'up' ? '↑' : '→'}
                          {statistics.trendPercent}%
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center gap-2 mb-2">
                          <Layers className="w-4 h-4 text-cyan-400" />
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">LLA Share</p>
                        </div>
                        <p className="text-2xl font-bold text-cyan-800 dark:text-cyan-400">{statistics.llaRatio}%</p>
                      </div>
                    </div>
                  </ChartDownloadWrapper>
                )}

                {/* Distribution Charts - Updated Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Responsibility Distribution - Pie Chart with labels */}
                  <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                      <PieChart className="w-5 h-5 text-violet-400" />
                      By Responsibility (Amdocs vs LLA)
                    </h2>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={pieDataResponsibility}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="value"
                            label={renderRespPieLabel}
                            labelLine={false}
                          >
                            {pieDataResponsibility.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                            labelStyle={{ color: ch.tooltipLabel }}
                            formatter={(value: number) => [value.toLocaleString(), 'Orders']}
                          />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center gap-6 mt-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.amdocs }} />
                        <span className="text-sm font-semibold text-[var(--color-text-primary)]">Amdocs ({data.latest.amdocs.total})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.lla }} />
                        <span className="text-sm font-semibold text-[var(--color-text-primary)]">LLA ({data.latest.lla.total})</span>
                      </div>
                    </div>
                  </div>

                  {/* Business Unit Distribution - Horizontal Stacked Bar */}
                  <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-emerald-400" />
                      By Business Unit (DC vs ANU)
                    </h2>
                    <div className="space-y-6">
                      {buComparisonData.map((bu, idx) => (
                        <div key={idx} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: bu.fill }} />
                              <span className="text-sm font-medium text-[var(--color-text-primary)]">{bu.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-bold" style={{ color: bu.fill }}>{bu.value.toLocaleString()}</span>
                              <span className="text-sm text-[var(--color-text-secondary)]">({bu.percentage}%)</span>
                            </div>
                          </div>
                          <div className="h-10 bg-[var(--color-control-bg)] rounded-lg overflow-hidden flex">
                            <div 
                              className="h-full flex items-center justify-center text-sm font-bold text-white drop-shadow-sm"
                              style={{ 
                                width: `${(bu.amdocs / bu.value) * 100}%`, 
                                backgroundColor: COLORS.amdocs,
                                minWidth: bu.amdocs > 0 ? '60px' : '0'
                              }}
                            >
                              {bu.amdocs > 0 && `AMD: ${bu.amdocs}`}
                            </div>
                            <div 
                              className="h-full flex items-center justify-center text-sm font-bold text-white drop-shadow-sm"
                              style={{ 
                                width: `${(bu.lla / bu.value) * 100}%`, 
                                backgroundColor: COLORS.lla,
                                minWidth: bu.lla > 0 ? '60px' : '0'
                              }}
                            >
                              {bu.lla > 0 && `LLA: ${bu.lla.toLocaleString()}`}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-center gap-6 mt-6 pt-4 border-t border-[var(--color-control-border)]">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.dc }} />
                        <span className="text-sm font-semibold text-[var(--color-text-primary)]">DC (Emerald)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.anu }} />
                        <span className="text-sm font-semibold text-[var(--color-text-primary)]">ANU (Blue)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key Observations Section */}
                <div className="rounded-2xl bg-gradient-to-br from-violet-500/10 to-cyan-500/10 border border-violet-500/20 p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <Info className="w-5 h-5 text-violet-400" />
                    Key Observations
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Observation 1: Responsibility Split */}
                    <div className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                      <p className="text-sm text-[var(--color-text-tertiary)] mb-2">
                        <strong className="text-cyan-400">{((data.latest.lla.total / data.latest.totalPending) * 100).toFixed(1)}%</strong> of pending orders are waiting on <strong className="text-cyan-400">LLA</strong>
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Only {data.latest.amdocs.total} orders ({((data.latest.amdocs.total / data.latest.totalPending) * 100).toFixed(1)}%) pending on Amdocs
                      </p>
                    </div>
                    
                    {/* Observation 2: Business Unit Split */}
                    <div className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                      <p className="text-sm text-[var(--color-text-tertiary)] mb-2">
                        <strong className="text-emerald-400">DC</strong> accounts for <strong className="text-emerald-400">{((data.latest.byBusinessUnit.dc / data.latest.totalPending) * 100).toFixed(1)}%</strong> of all pending orders
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {data.latest.byBusinessUnit.dc.toLocaleString()} DC orders vs {data.latest.byBusinessUnit.anu.toLocaleString()} ANU orders
                      </p>
                    </div>
                    
                    {/* Observation 3: Trend */}
                    {statistics && (
                      <div className="p-4 rounded-xl bg-[var(--color-control-bg)]">
                        <p className="text-sm text-[var(--color-text-tertiary)] mb-2">
                          {statistics.trendDirection === 'down' ? (
                            <>Pending orders <strong className="text-emerald-400">decreased {statistics.trendPercent}%</strong> this week</>
                          ) : statistics.trendDirection === 'up' ? (
                            <>Pending orders <strong className="text-rose-400">increased {statistics.trendPercent}%</strong> this week</>
                          ) : (
                            <>Pending orders <strong className="text-[var(--color-text-secondary)]">stable</strong> this week</>
                          )}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          7-day avg: {statistics.avg7Day.toLocaleString()} | Range: {statistics.min7Day.toLocaleString()} - {statistics.max7Day.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Detailed Breakdown - Matrix View */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6">Detailed Matrix Breakdown</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase"></th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-emerald-400 uppercase">DC</th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-blue-400 uppercase">ANU</th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        <tr className="hover:bg-[var(--color-control-bg)]">
                          <td className="px-4 py-4 text-sm font-medium text-violet-400 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-violet-500"></div>
                            Amdocs
                          </td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-emerald-400">{data.latest.amdocs.dc}</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-blue-400">{data.latest.amdocs.anu}</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-violet-400">{data.latest.amdocs.total}</td>
                        </tr>
                        <tr className="hover:bg-[var(--color-control-bg)]">
                          <td className="px-4 py-4 text-sm font-medium text-cyan-400 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                            LLA
                          </td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-emerald-400">{data.latest.lla.dc}</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-blue-400">{data.latest.lla.anu}</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-cyan-400">{data.latest.lla.total}</td>
                        </tr>
                        <tr className="bg-[var(--color-control-bg)]">
                          <td className="px-4 py-4 text-sm font-semibold text-[var(--color-text-primary)]">Total</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-emerald-400">{data.latest.byBusinessUnit.dc}</td>
                          <td className="px-4 py-4 text-center text-lg font-bold text-blue-400">{data.latest.byBusinessUnit.anu}</td>
                          <td className="px-4 py-4 text-center text-xl font-bold text-pink-400">{data.latest.totalPending}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Daily Order Status View */}
            {viewMode === 'status' && data.orderStatus?.latest && (
              <>
                {/* Order Status Date Banner */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    Daily Order Status: <strong className="text-[var(--color-text-primary)]">{formatFullDate(data.orderStatus.latest.date)}</strong>
                  </span>
                  <span className="text-sm text-emerald-400 ml-auto">
                    Closure Rate: <strong>{data.orderStatus.latest.combined.closureRate}%</strong>
                  </span>
                </div>

                {/* Order Status Summary Cards */}
                <ChartDownloadWrapper filename="order-status-summary" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Combined Stats */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                          <Package className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">
                          Total Orders ({new Date(data.orderStatus.latest.date).toDateString() === new Date().toDateString() ? 'Today' : formatFullDate(data.orderStatus.latest.date)})
                        </h3>
                      </div>
                      <p className="text-4xl font-bold text-emerald-400 mb-2">
                        {data.orderStatus.latest.combined.total.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1 text-[var(--color-kpi-good)]">
                          <CheckSquare className="w-3 h-3" />
                          Closed: {data.orderStatus.latest.combined.closed}
                        </span>
                        <span className="flex items-center gap-1 text-[var(--color-kpi-warning)]">
                          <Clock className="w-3 h-3" />
                          Pending: {data.orderStatus.latest.combined.pending}
                        </span>
                      </div>
                    </div>

                    {/* DC Stats */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-teal-500/20 text-teal-400">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">DC (Dutch Caribbean)</h3>
                      </div>
                      <p className="text-4xl font-bold text-teal-400 mb-2">
                        {data.orderStatus.latest.dc.total.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[var(--color-text-secondary)]">
                        <span>Closed: <strong className="text-emerald-400">{data.orderStatus.latest.dc.closed}</strong></span>
                        <span>Pending: <strong className="text-amber-400">{data.orderStatus.latest.dc.pending}</strong></span>
                      </div>
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-[var(--color-text-secondary)]">Closure Rate</span>
                          <span className={cn(
                            "font-semibold",
                            data.orderStatus.latest.dc.closureRate >= 90 ? "text-emerald-400" :
                            data.orderStatus.latest.dc.closureRate >= 70 ? "text-amber-400" : "text-red-400"
                          )}>
                            {data.orderStatus.latest.dc.closureRate}%
                          </span>
                        </div>
                        <div className="h-2 bg-[var(--color-control-hover)] rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full transition-all",
                              data.orderStatus.latest.dc.closureRate >= 90 ? "bg-emerald-500" :
                              data.orderStatus.latest.dc.closureRate >= 70 ? "bg-amber-500" : "bg-red-500"
                            )}
                            style={{ width: `${data.orderStatus.latest.dc.closureRate}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* ANU Stats */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">ANU (Antigua)</h3>
                      </div>
                      <p className="text-4xl font-bold text-blue-400 mb-2">
                        {data.orderStatus.latest.anu.total.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[var(--color-text-secondary)]">
                        <span>Closed: <strong className="text-emerald-400">{data.orderStatus.latest.anu.closed}</strong></span>
                        <span>Pending: <strong className="text-rose-400">{data.orderStatus.latest.anu.pending}</strong></span>
                      </div>
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-[var(--color-text-secondary)]">Closure Rate</span>
                          <span className={cn(
                            "font-semibold",
                            data.orderStatus.latest.anu.closureRate >= 90 ? "text-emerald-400" :
                            data.orderStatus.latest.anu.closureRate >= 70 ? "text-amber-400" : "text-red-400"
                          )}>
                            {data.orderStatus.latest.anu.closureRate}%
                          </span>
                        </div>
                        <div className="h-2 bg-[var(--color-control-hover)] rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full transition-all",
                              data.orderStatus.latest.anu.closureRate >= 90 ? "bg-emerald-500" :
                              data.orderStatus.latest.anu.closureRate >= 70 ? "bg-amber-500" : "bg-red-500"
                            )}
                            style={{ width: `${Math.min(data.orderStatus.latest.anu.closureRate, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Days Selector */}
                <div className="flex items-center justify-end gap-2">
                  <Calendar className="w-4 h-4 text-[var(--color-text-secondary)]" />
                  <span className="text-sm text-[var(--color-text-secondary)]">Show:</span>
                  <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                    {daysOptions.map((days) => (
                      <button
                        key={days}
                        onClick={() => setDaysToShow(days)}
                        className={cn(
                          "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                          daysToShow === days
                            ? "bg-teal-600 text-white dark:bg-teal-500"
                            : "text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)] dark:text-[var(--color-text-secondary)]"
                        )}
                      >
                        {days}D
                      </button>
                    ))}
                  </div>
                </div>

                {/* Order Volume Trend Chart */}
                <ChartDownloadWrapper filename="ordering-daily-volume-by-market" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-emerald-400" />
                    Daily Order Volume by Market
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={orderStatusChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="date" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Bar dataKey="dcTotal" name="DC (Emerald)" fill={COLORS.dc} radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="dcTotal" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                        </Bar>
                        <Bar dataKey="anuTotal" name="ANU (Blue)" fill={COLORS.anu} radius={[4, 4, 0, 0]}>
                          <LabelList dataKey="anuTotal" position="top" fill={ch.barTopLabel} fontSize={13} fontWeight={700} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Closure Rate Trend Chart */}
                <ChartDownloadWrapper filename="ordering-closure-rate-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-teal-400" />
                    Order Closure Rate Trend
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart data={orderStatusChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="date" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          domain={[0, 100]} 
                          tickFormatter={(v) => `${v}%`} 
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number) => [`${value}%`, 'Closure Rate']}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Line 
                          type="monotone" 
                          dataKey="overallClosureRate" 
                          name="Overall Closure Rate" 
                          stroke="#10b981" 
                          strokeWidth={3} 
                          dot={{ fill: '#10b981', r: 5 }}
                        >
                          <LabelList 
                            dataKey="overallClosureRate" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                            offset={8}
                            formatter={(value: number) => `${value}%`}
                          />
                        </Line>
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Order Status Table */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                  <div className="p-6 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-emerald-500/10 to-transparent">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-400" />
                      Daily Order Status History
                    </h2>
                    <div className="flex gap-4 mt-2 text-xs">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> DC (Emerald)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> ANU (Blue)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> Closed (Green)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Pending (Rose)</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Date</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-emerald-400 uppercase" colSpan={3}>DC (Emerald)</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-blue-400 uppercase" colSpan={3}>ANU (Blue)</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">Closure %</th>
                        </tr>
                        <tr className="border-b border-[var(--color-border-subtle)]">
                          <th></th>
                          <th className="px-3 py-2 text-center text-[10px] text-[var(--color-text-muted)]">Total</th>
                          <th className="px-3 py-2 text-center text-[10px] text-green-500">Closed</th>
                          <th className="px-3 py-2 text-center text-[10px] text-rose-500">Pending</th>
                          <th className="px-3 py-2 text-center text-[10px] text-[var(--color-text-muted)]">Total</th>
                          <th className="px-3 py-2 text-center text-[10px] text-green-500">Closed</th>
                          <th className="px-3 py-2 text-center text-[10px] text-rose-500">Pending</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {data.orderStatus.trend.slice().reverse().slice(0, 15).map((row, index) => (
                          <tr key={row.date} className={cn(
                            "hover:bg-[var(--color-control-bg)] transition-colors",
                            index === 0 && "bg-emerald-500/10"
                          )}>
                            <td className="px-6 py-3">
                              <div className="text-sm font-medium text-[var(--color-text-primary)]">
                                {formatFullDate(row.date)}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm font-semibold text-emerald-400">{row.dcTotal}</span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm text-green-400">{row.dcClosed}</span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm text-rose-400">{row.dcPending}</span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm font-semibold text-blue-400">{row.anuTotal}</span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm text-green-400">{row.anuClosed}</span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="text-sm text-rose-400">{row.anuPending}</span>
                            </td>
                            <td className="px-6 py-3 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center px-2 py-1 rounded-lg text-sm font-bold",
                                row.overallClosureRate >= 90 ? "bg-emerald-500/20 text-emerald-400" :
                                row.overallClosureRate >= 70 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"
                              )}>
                                {row.overallClosureRate}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Order Fallout View */}
            {viewMode === 'fallout' && data.orderFallout?.latest && (
              <>
                {/* Fallout Summary Banner with SLA Status */}
                <div className={cn(
                  "p-3 rounded-xl flex items-center gap-3 flex-wrap",
                  data.orderFallout.latest.overallFalloutRate < 1 
                    ? "bg-emerald-500/10 border border-emerald-500/20" 
                    : "bg-red-500/10 border border-red-500/20"
                )}>
                  {data.orderFallout.latest.overallFalloutRate < 1 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                  )}
                  <span className={cn(
                    "text-sm font-semibold px-2 py-0.5 rounded",
                    data.orderFallout.latest.overallFalloutRate < 1 
                      ? "bg-emerald-500/20 text-emerald-400" 
                      : "bg-red-500/20 text-red-400"
                  )}>
                    {data.orderFallout.latest.overallFalloutRate < 1 ? "WITHIN SLA" : "OUTSIDE SLA"}
                  </span>
                  <span className="text-sm text-[var(--color-text-tertiary)]">
                    Latest: <strong className="text-white">{data.orderFallout.latest.monthLabel}</strong>
                  </span>
                  <span className="text-sm text-[var(--color-text-secondary)]">|</span>
                  <span className="text-sm text-[var(--color-text-tertiary)]">
                    Fallout: <strong className={data.orderFallout.latest.overallFalloutRate < 1 ? "text-emerald-400" : "text-red-400"}>{data.orderFallout.latest.overallFalloutRate}%</strong>
                    <span className="text-[var(--color-text-muted)] ml-1">(SLA: &lt;1%)</span>
                  </span>
                  <span className="text-sm text-[var(--color-text-secondary)]">|</span>
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    {data.orderFallout.latest.totalOrders.toLocaleString()} orders, {data.orderFallout.latest.totalPending} fallout
                  </span>
                </div>

                {/* Fallout KPI Cards */}
                <ChartDownloadWrapper filename="fallout-summary-cards" className="rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Total Orders */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                          <Package className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Total Orders</h3>
                      </div>
                      <p className="text-4xl font-bold text-emerald-400 mb-2">
                        {data.orderFallout.latest.totalOrders.toLocaleString()}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{data.orderFallout.latest.monthLabel}</p>
                    </div>

                    {/* Order Success Rate */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-green-500/20 text-green-400">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Success Rate</h3>
                      </div>
                      <p className="text-4xl font-bold text-green-400 mb-2">
                        {data.orderFallout.latest.successRate}%
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">Target: ≥99%</p>
                    </div>

                    {/* Total Fallout with SLA */}
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      data.orderFallout.latest.overallFalloutRate < 1 
                        ? "bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border-emerald-500/20" 
                        : "bg-gradient-to-br from-red-500/20 to-rose-500/20 border-red-500/20"
                    )}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={cn(
                          "p-2 rounded-lg",
                          data.orderFallout.latest.overallFalloutRate < 1 
                            ? "bg-emerald-500/20 text-emerald-400" 
                            : "bg-red-500/20 text-red-400"
                        )}>
                          {data.orderFallout.latest.overallFalloutRate < 1 
                            ? <CheckCircle2 className="w-5 h-5" />
                            : <AlertTriangle className="w-5 h-5" />
                          }
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Overall Fallout</h3>
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded ml-auto",
                          data.orderFallout.latest.overallFalloutRate < 1 
                            ? "bg-emerald-500/30 text-emerald-300" 
                            : "bg-red-500/30 text-red-300"
                        )}>
                          {data.orderFallout.latest.overallFalloutRate < 1 ? "✓ SLA" : "✗ SLA"}
                        </span>
                      </div>
                      <p className={cn(
                        "text-4xl font-bold mb-2",
                        data.orderFallout.latest.overallFalloutRate < 1 ? "text-emerald-400" : "text-red-400"
                      )}>
                        {data.orderFallout.latest.overallFalloutRate}%
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)] mb-2">SLA Target: &lt;1%</p>
                      <div className="flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                        <span>WP1: {data.orderFallout.latest.pendingWP1}</span>
                        <span>WP2: {data.orderFallout.latest.pendingWP2}</span>
                      </div>
                    </div>

                    {/* Amdocs Fallout */}
                    <div className="p-6 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-pink-500/20 text-pink-400">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--color-text-primary)]">Amdocs Fallout</h3>
                      </div>
                      <p className="text-4xl font-bold text-pink-400 mb-2">
                        {data.orderFallout.latest.amdocsFalloutRate}%
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{data.orderFallout.latest.amdocsPending} orders pending</p>
                    </div>
                  </div>
                </ChartDownloadWrapper>

                {/* Order Fallout Distribution Chart - Main Visualization */}
                <ChartDownloadWrapper filename="ordering-fallout-distribution" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-400" />
                    Order Fallout Distribution by Time
                  </h2>
                  <div className="flex gap-4 mb-6 text-sm">
                    <span className="flex items-center gap-2 px-3 py-1 bg-pink-500/20 rounded-lg">
                      <span className="w-3 h-3 rounded-full bg-pink-500"></span>
                      <strong className="text-pink-400">Order Fallout Rate - Amdocs</strong>
                    </span>
                    <span className="flex items-center gap-2 px-3 py-1 bg-amber-500/20 rounded-lg">
                      <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                      <strong className="text-amber-400">Order Fallout Rate - Overall</strong>
                    </span>
                  </div>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={falloutChartData} margin={{ top: 40, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="monthLabel" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number, name: string) => [`${value}%`, name]}
                        />
                        <Legend verticalAlign="top" height={36} wrapperStyle={chartLegendStyle(ch)} />
                        <ReferenceLine 
                          y={1} 
                          stroke="#ef4444" 
                          strokeWidth={2}
                          strokeDasharray="8 4" 
                          label={{ 
                            value: 'SLA: 1%', 
                            fill: '#ef4444', 
                            fontSize: 12, 
                            fontWeight: 'bold',
                            position: 'right'
                          }} 
                        />
                        <Bar 
                          dataKey="amdocsFalloutRate" 
                          name="Amdocs Fallout %" 
                          fill="#ec4899" 
                          radius={[4, 4, 0, 0]}
                          barSize={20}
                        >
                          <LabelList 
                            dataKey="amdocsFalloutRate" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                          />
                        </Bar>
                        <Bar 
                          dataKey="overallFalloutRate" 
                          name="Overall Fallout %" 
                          fill="#f59e0b" 
                          radius={[4, 4, 0, 0]}
                          barSize={20}
                        >
                          <LabelList 
                            dataKey="overallFalloutRate" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Order Success Rate Trend */}
                <ChartDownloadWrapper filename="ordering-success-rate-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Order Success Rate Trend
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={falloutChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="monthLabel" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          domain={[98, 100]}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number) => [`${value}%`, 'Success Rate']}
                        />
                        <ReferenceLine y={99} stroke="#22c55e" strokeWidth={2} strokeDasharray="8 4" label={{ value: 'Target: 99%', fill: '#22c55e', fontSize: 12, position: 'right' }} />
                        <Area
                          type="monotone"
                          dataKey="successRate"
                          stroke="#10b981"
                          strokeWidth={3}
                          fill="url(#colorSuccess)"
                          name="Success Rate"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="successRate" 
                          stroke="#10b981" 
                          strokeWidth={0} 
                          dot={{ fill: '#10b981', r: 5 }}
                        >
                          <LabelList 
                            dataKey="successRate" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                            offset={10}
                            formatter={(value: number) => `${value}%`}
                          />
                        </Line>
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Order Volume Trend */}
                <ChartDownloadWrapper filename="ordering-monthly-volume" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <Package className="w-5 h-5 text-cyan-400" />
                    Monthly Order Volume
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={falloutChartData} margin={{ top: 30, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="monthLabel" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number) => [value.toLocaleString(), 'Orders']}
                        />
                        <Bar 
                          dataKey="totalOrders" 
                          name="Total Orders" 
                          fill="#06b6d4" 
                          radius={[6, 6, 0, 0]}
                        >
                          <LabelList 
                            dataKey="totalOrders" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                            formatter={(value: number) => `${(value / 1000).toFixed(1)}K`}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Fallout Data Table */}
                <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                  <div className="p-6 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-amber-500/10 to-transparent">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                      <Table className="w-5 h-5 text-amber-400" />
                      Monthly Order Fallout History
                    </h2>
                    <div className="flex gap-4 mt-2 text-xs flex-wrap">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Within SLA (Fallout &lt;1%)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> Outside SLA (Fallout ≥1%)</span>
                      <span className="text-[var(--color-text-muted)] ml-2">| SLA Target: &lt;1% Fallout Rate</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[var(--color-control-border)]">
                          <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Month</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-cyan-400 uppercase">Total Orders</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-amber-400 uppercase">Fallout %</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-pink-400 uppercase">Amdocs %</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-cyan-400 uppercase">LLA %</th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-primary)] uppercase">SLA Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {data.orderFallout.trend.slice().reverse().slice(0, 12).map((row, index) => (
                          <tr key={row.month} className={cn(
                            "hover:bg-[var(--color-control-bg)] transition-colors",
                            index === 0 && (row.overallFalloutRate < 1 ? "bg-emerald-500/10" : "bg-red-500/10")
                          )}>
                            <td className="px-6 py-4">
                              <div className="text-sm font-medium text-[var(--color-text-primary)]">{row.monthLabel}</div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className="text-sm font-semibold text-cyan-400">{row.totalOrders.toLocaleString()}</span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center px-2 py-1 rounded-lg text-sm font-bold",
                                row.overallFalloutRate < 1 ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                              )}>
                                {row.overallFalloutRate}%
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className="text-sm font-semibold text-pink-400">{row.amdocsFalloutRate}%</span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className="text-sm font-semibold text-cyan-400">{row.llaFalloutRate}%</span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={cn(
                                "inline-flex items-center justify-center gap-1 px-3 py-1 rounded-lg text-sm font-bold",
                                row.overallFalloutRate < 1 ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                              )}>
                                {row.overallFalloutRate < 1 ? (
                                  <>✓ Within SLA</>
                                ) : (
                                  <>✗ Outside SLA</>
                                )}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Service Orders Fallout (TMP_WP_NODE_STATUS) - DC/ANU, Amdocs vs LLA */}
            {viewMode === 'serviceFallout' && (
              <>
                {data.wpNodeStatusError && (
                  <div className="rounded-xl bg-red-500/20 border border-red-500/40 p-4 mb-6">
                    <h3 className="text-sm font-semibold text-red-300 mb-2">Could not load Service Fallout data</h3>
                    <p className="text-sm text-red-200/90 font-mono break-all">{data.wpNodeStatusError}</p>
                  </div>
                )}
                {!data.wpNodeStatusError && wpNode.allRows.length === 0 && (
                  <div className="rounded-xl bg-amber-500/20 border border-amber-500/40 p-4 mb-6">
                    <p className="text-sm text-amber-200">No rows in <code className="bg-[var(--color-control-hover)] px-1 rounded">TMP_WP_NODE_STATUS</code>.</p>
                  </div>
                )}
                {!data.wpNodeStatusError && wpNode.allRows.length > 0 && (
                  <div className="mb-6">
                    {!wpNodeSummaryCounts.hasMarket && (
                      <p className="text-xs text-amber-400/90 mb-2">Market column not in data; showing total LLA/AMD below.</p>
                    )}
                    <p className="text-xs text-[var(--color-text-muted)] mb-2">
                      Counts are sum of {wpNodeSummaryCounts.countColumn ? <code className="bg-[var(--color-control-hover)] px-1 rounded">{wpNodeSummaryCounts.countColumn}</code> : '1 per row'} by market (DC/ANU) and ownership (LLA/AMD).
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-4">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">DC : LLA</p>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)] mt-1">{wpNodeSummaryCounts.dcLla}</p>
                      </div>
                      <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-4">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">DC : AMD</p>
                        <p className="text-2xl font-bold text-amber-400 mt-1">{wpNodeSummaryCounts.dcAmd}</p>
                      </div>
                      <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-4">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">ANU : LLA</p>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)] mt-1">{wpNodeSummaryCounts.anuLla}</p>
                      </div>
                      <div className="rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-4">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">ANU : AMD</p>
                        <p className="text-2xl font-bold text-amber-400 mt-1">{wpNodeSummaryCounts.anuAmd}</p>
                      </div>
                    </div>
                  </div>
                )}
                <div className="rounded-xl bg-violet-500/10 border border-violet-500/20 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    <strong className="text-[var(--color-text-primary)]">Service Orders Fallout</strong> — Data from <code className="text-[var(--color-accent-purple)] bg-[var(--color-control-hover)] px-1 rounded font-mono text-xs">TMP_WP_NODE_STATUS</code>, grouped by node: <strong className="text-[var(--color-text-primary)]">CRM</strong>, <strong className="text-[var(--color-text-primary)]">SIGMA_DATA</strong>, <strong className="text-[var(--color-text-primary)]">SIGMA_TV</strong>, <strong className="text-[var(--color-text-primary)]">SIGMA_VOICE</strong>, <strong className="text-[var(--color-text-primary)]">TPSO</strong>, <strong className="text-[var(--color-text-primary)]">NIMS</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setWpNodeViewAllRows((v) => !v)}
                    className="px-4 py-2 rounded-lg bg-[var(--color-control-hover)] hover:bg-[var(--color-control-hover)] border border-[var(--color-border-light)] text-sm font-medium text-[var(--color-text-primary)] transition-colors"
                  >
                    {wpNodeViewAllRows ? 'Group by category' : `View all ${wpNode.allRows.length} rows`}
                  </button>
                </div>

                {wpNodeViewAllRows ? (
                  /* View all rows (flat table) */
                  <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                    <div className="p-4 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-amber-500/10 to-transparent">
                      <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                        <Table className="w-5 h-5 text-amber-400" />
                        All records ({wpNode.allRows.length})
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-[var(--color-control-border)]">
                            {wpNode.columns.map((col) => (
                              <th key={col} className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">{col.replace(/_/g, ' ')}</th>
                            ))}
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Ownership</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border-subtle)]">
                          {wpNode.allRows.map((row, i) => (
                            <tr key={`all-${i}`} className="hover:bg-[var(--color-control-bg)]">
                              {wpNode.columns.map((col) => (
                                <td key={col} className="px-4 py-3 text-sm text-[var(--color-text-primary)]">{row[col] != null ? String(row[col]) : '—'}</td>
                              ))}
                              <td className="px-4 py-3 text-sm text-[var(--color-text-primary)]">{getNodeOwnership(wpNodeNameColumn ? String(row[wpNodeNameColumn] ?? '') : '')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  /* Grouped by category: CRM, SIGMA_DATA, SIGMA_TV, SIGMA_VOICE, TPSO, NIMS */
                  <div className="space-y-6">
                    {[...WP_NODE_CATEGORIES, 'Other'].map((cat) => {
                      const rows = wpNodeGrouped[cat] ?? [];
                      if (rows.length === 0) return null;
                      return (
                        <ChartDownloadWrapper key={cat} filename={`ordering-wpnode-${cat.toLowerCase()}`} className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                          <div className="p-4 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-violet-500/10 to-transparent">
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                              <Layers className="w-5 h-5 text-violet-400" />
                              {cat} ({rows.length} nodes)
                            </h2>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-[var(--color-control-border)]">
                                  {wpNode.columns.map((col) => (
                                    <th key={col} className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">{col.replace(/_/g, ' ')}</th>
                                  ))}
                                  <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Ownership</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                                {rows.map((row, i) => (
                                  <tr key={`${cat}-${i}`} className="hover:bg-[var(--color-control-bg)]">
                                    {wpNode.columns.map((col) => (
                                      <td key={col} className="px-4 py-3 text-sm text-[var(--color-text-primary)]">{row[col] != null ? String(row[col]) : '—'}</td>
                                    ))}
                                    <td className="px-4 py-3 text-sm text-[var(--color-text-primary)]">{getNodeOwnership(wpNodeNameColumn ? String(row[wpNodeNameColumn] ?? '') : '')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </ChartDownloadWrapper>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* Chart View */}
            {viewMode === 'chart' && (
              <>
                {/* Days Selector */}
                <div className="flex items-center justify-end gap-2">
                  <Calendar className="w-4 h-4 text-[var(--color-text-secondary)]" />
                  <span className="text-sm text-[var(--color-text-secondary)]">Show:</span>
                  <div className="flex rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-control-border)] p-1">
                    {daysOptions.map((days) => (
                      <button
                        key={days}
                        onClick={() => setDaysToShow(days)}
                        className={cn(
                          "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                          daysToShow === days
                            ? "bg-teal-600 text-white dark:bg-teal-500"
                            : "text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)] dark:text-[var(--color-text-secondary)]"
                        )}
                      >
                        {days}D
                      </button>
                    ))}
                  </div>
                </div>

                {/* Total Orders Trend */}
                <ChartDownloadWrapper filename="ordering-total-pending-trend" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-pink-400" />
                    Total Pending Orders Trend
                  </h2>
                  {statistics && (
                    <div className="mb-4 text-sm text-amber-400 font-semibold bg-amber-500/10 px-3 py-1.5 rounded-lg inline-block">
                      📊 7-Day Average: {statistics.avg7Day.toLocaleString()} orders
                    </div>
                  )}
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData} margin={{ top: 40, right: 30, left: 20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="date" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number) => [value.toLocaleString(), 'Orders']}
                        />
                        {statistics && (
                          <ReferenceLine 
                            y={statistics.avg7Day} 
                            stroke="#fbbf24" 
                            strokeWidth={2}
                            strokeDasharray="8 4" 
                            label={{ 
                              value: `AVG: ${statistics.avg7Day}`, 
                              fill: '#fbbf24', 
                              fontSize: 13, 
                              fontWeight: 'bold',
                              position: 'right'
                            }} 
                          />
                        )}
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke="#ec4899"
                          strokeWidth={2}
                          fill="url(#colorTotal)"
                          name="Total Pending"
                        />
                        <Line type="monotone" dataKey="total" stroke="#ec4899" strokeWidth={0} dot={false}>
                          <LabelList 
                            dataKey="total" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                            offset={8}
                          />
                        </Line>
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Responsibility Comparison Chart */}
                <ChartDownloadWrapper filename="ordering-amd-vs-lla-comparison" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-violet-400" />
                    AMD vs LLA Comparison
                  </h2>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 35, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                        <XAxis 
                          dataKey="date" 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                          labelStyle={{ color: ch.tooltipLabel }}
                          formatter={(value: number) => [value.toLocaleString(), 'Orders']}
                        />
                        <Legend wrapperStyle={chartLegendStyle(ch)} />
                        <Bar dataKey="amdocsTotal" name="AMD (Purple)" fill={COLORS.amdocs} radius={[4, 4, 0, 0]}>
                          <LabelList 
                            dataKey="amdocsTotal" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                          />
                        </Bar>
                        <Bar dataKey="llaTotal" name="LLA (Cyan)" fill={COLORS.lla} radius={[4, 4, 0, 0]}>
                          <LabelList 
                            dataKey="llaTotal" 
                            position="top" 
                            fill={ch.barTopLabel} 
                            fontSize={13} 
                            fontWeight={700}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartDownloadWrapper>

                {/* Business Unit Breakdown - Segregated Views */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* LLA Orders by Business Unit */}
                  <ChartDownloadWrapper filename="ordering-lla-pending-dc-vs-anu" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <LineChart className="w-5 h-5 text-cyan-400" />
                      LLA Pending Orders (DC vs ANU)
                    </h2>
                    <div className="flex gap-4 mb-4 text-sm flex-wrap">
                      <span className="flex items-center gap-2 px-3 py-1 bg-emerald-500/20 rounded-lg">
                        <span className="w-3 h-3 rounded-full bg-emerald-500"></span> 
                        <strong className="text-emerald-400">DC</strong>
                      </span>
                      <span className="flex items-center gap-2 px-3 py-1 bg-blue-500/20 rounded-lg">
                        <span className="w-3 h-3 rounded-full bg-blue-500"></span> 
                        <strong className="text-blue-400">ANU</strong>
                      </span>
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsLineChart data={chartData} margin={{ top: 35, right: 30, left: 50, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis 
                            dataKey="date" 
                            stroke={ch.axis} 
                            tick={chartTickProps(ch)}
                          />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                            labelStyle={{ color: ch.tooltipLabel }}
                            formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                          />
                          <Legend wrapperStyle={chartLegendStyle(ch)} />
                          <Line type="monotone" dataKey="llaDC" name="LLA DC" stroke="#10b981" strokeWidth={3} dot={{ r: 5, fill: '#10b981' }}>
                            <LabelList 
                              dataKey="llaDC" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13} 
                              fontWeight={700}
                              offset={12}
                            />
                          </Line>
                          <Line type="monotone" dataKey="llaANU" name="LLA ANU" stroke="#3b82f6" strokeWidth={3} dot={{ r: 5, fill: '#3b82f6' }}>
                            <LabelList 
                              dataKey="llaANU" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13} 
                              fontWeight={700}
                              offset={12}
                            />
                          </Line>
                        </RechartsLineChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartDownloadWrapper>

                  {/* AMD Orders by Business Unit */}
                  <ChartDownloadWrapper filename="ordering-amd-pending-dc-vs-anu" className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                      <LineChart className="w-5 h-5 text-violet-400" />
                      AMD Pending Orders (DC vs ANU)
                    </h2>
                    <div className="flex gap-4 mb-4 text-sm flex-wrap">
                      <span className="flex items-center gap-2 px-3 py-1 bg-emerald-500/20 rounded-lg">
                        <span className="w-3 h-3 rounded-full bg-emerald-500"></span> 
                        <strong className="text-emerald-400">DC</strong>
                      </span>
                      <span className="flex items-center gap-2 px-3 py-1 bg-blue-500/20 rounded-lg">
                        <span className="w-3 h-3 rounded-full bg-blue-500"></span> 
                        <strong className="text-blue-400">ANU</strong>
                      </span>
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsLineChart data={chartData} margin={{ top: 35, right: 30, left: 30, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={ch.grid} />
                          <XAxis 
                            dataKey="date" 
                            stroke={ch.axis} 
                            tick={chartTickProps(ch)}
                          />
                        <YAxis 
                          stroke={ch.axis} 
                          tick={chartTickProps(ch)}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: ch.tooltipBg, border: `1px solid ${ch.tooltipBorder}`, borderRadius: '8px' }}
                            labelStyle={{ color: ch.tooltipLabel }}
                            formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                          />
                          <Legend wrapperStyle={chartLegendStyle(ch)} />
                          <Line type="monotone" dataKey="amdocsDC" name="AMD DC" stroke="#10b981" strokeWidth={3} dot={{ r: 5, fill: '#10b981' }}>
                            <LabelList 
                              dataKey="amdocsDC" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13} 
                              fontWeight={700}
                              offset={12}
                            />
                          </Line>
                          <Line type="monotone" dataKey="amdocsANU" name="AMD ANU" stroke="#3b82f6" strokeWidth={3} dot={{ r: 5, fill: '#3b82f6' }}>
                            <LabelList 
                              dataKey="amdocsANU" 
                              position="top" 
                              fill={ch.barTopLabel} 
                              fontSize={13} 
                              fontWeight={700}
                              offset={12}
                            />
                          </Line>
                        </RechartsLineChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartDownloadWrapper>
                </div>
              </>
            )}

            {/* Table View */}
            {viewMode === 'table' && (
              <div className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] overflow-hidden">
                <div className="p-6 border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-violet-500/10 to-transparent">
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-violet-400" />
                    Pending Service Orders History
                  </h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[var(--color-control-border)]">
                        <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Date</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-pink-400 uppercase">Total</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Amdocs DC</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-[var(--color-text-secondary)] uppercase">Amdocs ANU</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-cyan-400 uppercase">LLA DC</th>
                        <th className="px-6 py-4 text-center text-xs font-semibold text-cyan-400 uppercase">LLA ANU</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-subtle)]">
                      {data.trend.slice().reverse().map((row, index) => (
                        <tr key={row.date} className={cn(
                          "hover:bg-[var(--color-control-bg)] transition-colors",
                          index === 0 && "bg-violet-500/10"
                        )}>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-[var(--color-text-primary)]">
                              {formatFullDate(row.date)}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center px-3 py-1 rounded-lg text-sm font-bold bg-pink-500/10 text-pink-400">
                              {row.total.toLocaleString()}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)] text-[var(--color-text-primary)]">
                              {row.amdocsDC}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)] text-[var(--color-text-primary)]">
                              {row.amdocsANU}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-20 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)] text-cyan-400">
                              {row.llaDC.toLocaleString()}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-14 h-8 rounded-lg text-sm font-semibold bg-[var(--color-control-bg)] text-cyan-400">
                              {row.llaANU}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-[var(--color-text-muted)] py-4">
          Sanjeev Babbar - Amdocs © 2026 | Digital COE Gen AI Team
        </div>
      </div>
    </>
  );
}

