'use client';

import { useState } from 'react';
import Link from 'next/link';
import { fetchJson } from '@/lib/utils';
import PageHeader from '@/components/PageHeader';
import { ArrowLeft, RefreshCw, ShoppingCart, Package, TrendingUp, Wifi, Tv, Network } from 'lucide-react';

interface OrderStatusCount {
  ORDER_STATUS_ID: number;
  ORDER_COUNT: number;
}

interface OrderData {
  success: boolean;
  orders: OrderStatusCount[];
  total: number;
  queryTime: number;
}

const TABS = [
  { id: 'prepaid', label: 'Connect : Mobile - Prepaid', icon: ShoppingCart },
  { id: 'postpaid', label: 'Connect : Mobile - Postpaid', icon: Package },
  { id: 'conversions', label: 'Connect : Post-Pre / Pre-Post', icon: TrendingUp },
  { id: 'hfc', label: 'Connect : DC-Fixed Internet (HFC)', icon: Wifi },
  { id: 'dsl', label: 'Connect : DC-Fixed Internet (DSL)', icon: Wifi },
  { id: 'hubtv', label: 'Connect : DC-Flow Hub TV', icon: Tv },
  { id: 'ims', label: 'Connect : DC-Fixed-IMS', icon: Network },
  { id: 'tvanu', label: 'Connect : Flow TV ANU', icon: Tv },
];

const TIME_PERIODS = [
  { value: 1, label: 'Today' },
  { value: 2, label: 'Yesterday' },
  { value: 3, label: '3 Days' },
  { value: 7, label: '1 Week' },
  { value: 14, label: '2 Weeks' },
  { value: 30, label: '1 Month' },
];

// Order status names
const STATUS_NAMES: Record<number, string> = {
  1: 'Pending',
  2: 'In Progress',
  3: 'Completed',
  4: 'Failed',
  5: 'Cancelled',
  6: 'On Hold',
  7: 'Suspended',
  8: 'Rejected',
  9: 'Awaiting Approval',
  10: 'In Progress',
  20: 'Committed',
  80: 'Completed',
  90: 'Cancelled',
};

export default function OrderPreviewPage() {
  const [activeTab, setActiveTab] = useState('prepaid');
  const [selectedPeriod, setSelectedPeriod] = useState(1);
  const [data, setData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (tab: string, days: number) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchJson<OrderData>(`/api/kpi/order-preview?type=${tab}&days=${days}`);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    fetchData(tabId, selectedPeriod);
  };

  const handlePeriodChange = (days: number) => {
    setSelectedPeriod(days);
    if (data) {
      fetchData(activeTab, days);
    }
  };

  return (
    <>
      <PageHeader
        title="Order-Preview"
        subtitle="Mobile Orders Analysis - Prepaid, Postpaid, Plan Conversions, Fixed Internet (HFC/DSL/IMS) & Hub TV"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-all border border-[var(--color-control-border)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </PageHeader>

      <div className="p-6 space-y-6">
        {/* Tab Navigation */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 flex-wrap">
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-blue-500 text-[var(--color-text-primary)] shadow-lg shadow-blue-500/30'
                      : 'bg-[var(--color-control-bg)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          
          {data && (
            <button
              onClick={() => fetchData(activeTab, selectedPeriod)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-all text-sm border border-[var(--color-control-border)] disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>

        {/* Time Period Selector */}
        {data && (
          <div className="p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-control-border)]">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="text-sm font-medium text-[var(--color-text-secondary)]">
                Time Period:
              </div>
              <div className="flex gap-2 flex-wrap">
                {TIME_PERIODS.map(period => (
                  <button
                    key={period.value}
                    onClick={() => handlePeriodChange(period.value)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedPeriod === period.value
                        ? 'bg-violet-500 text-white shadow-lg shadow-violet-500/30'
                        : 'bg-[var(--color-control-bg)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)] border border-[var(--color-control-border)]'
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-2" />
              <div className="text-[var(--color-text-secondary)]">Loading {TABS.find(t => t.id === activeTab)?.label}...</div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="text-red-400 mb-2">Error loading data</div>
              <div className="text-[var(--color-text-muted)] text-sm">{error}</div>
              <button
                onClick={() => fetchData(activeTab, selectedPeriod)}
                className="mt-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {!loading && !error && !data && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <ShoppingCart className="w-12 h-12 text-[var(--color-text-muted)] mx-auto mb-4" />
              <div className="text-[var(--color-text-secondary)] mb-2">Select a tab to view order data</div>
              <div className="text-[var(--color-text-muted)] text-sm">Click on Mobile - Prepaid, Postpaid, or Conversions above</div>
            </div>
          </div>
        )}

        {data && !loading && (
          <>
            {/* Summary Card */}
            <div className="p-6 rounded-xl bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-blue-400 text-sm font-medium mb-1">
                    {TABS.find(t => t.id === activeTab)?.label}
                  </div>
                  <div className="text-3xl font-bold text-[var(--color-text-primary)]">{data.total.toLocaleString()}</div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-1">
                    Orders created in last {TIME_PERIODS.find(p => p.value === selectedPeriod)?.label.toLowerCase()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[var(--color-text-muted)]">Query Time</div>
                  <div className="text-lg font-semibold text-[var(--color-text-primary)]">{(data.queryTime / 1000).toFixed(1)}s</div>
                </div>
              </div>
            </div>

            {/* Data Table */}
            <div className="rounded-xl bg-surface-strong border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="p-4 border-b border-[var(--color-border-subtle)] bg-surface-muted">
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Order Status Breakdown</h3>
                <div className="text-sm text-[var(--color-text-muted)] mt-1">
                  {data.orders.length} different status types
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-surface-strong">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                        #
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Order Status ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Status Name
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Order Count
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                        % of Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {data.orders.map((row, index) => {
                      const percentage = ((row.ORDER_COUNT / data.total) * 100).toFixed(2);
                      const statusName = STATUS_NAMES[row.ORDER_STATUS_ID] || `Status ${row.ORDER_STATUS_ID}`;
                      
                      return (
                        <tr key={row.ORDER_STATUS_ID} className="hover:bg-[var(--color-control-bg)] transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-[var(--color-text-muted)]">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-[var(--color-text-primary)]">
                            {row.ORDER_STATUS_ID}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[var(--color-text-primary)]">
                            {statusName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-[var(--color-text-primary)] font-mono">
                            {row.ORDER_COUNT.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-[var(--color-text-secondary)]">
                            {percentage}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-surface-strong">
                    <tr className="font-semibold">
                      <td colSpan={3} className="px-6 py-4 text-sm text-[var(--color-text-secondary)] uppercase">
                        Total
                      </td>
                      <td className="px-6 py-4 text-sm text-right text-[var(--color-text-primary)] font-mono">
                        {data.total.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-right text-[var(--color-text-primary)]">
                        100.00%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
