'use client';

import { useState } from 'react';
import {
  Settings,
  X,
  Save,
  Bell,
  Palette,
  Shield,
  Database,
  Sliders,
  ChevronRight,
  Check,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { KPI_DEFINITIONS, CATEGORY_INFO } from '@/data/kpi-definitions';
import { KPIDefinition, KPICategory } from '@/types/kpi';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (settings: any) => void;
}

type SettingsTab = 'thresholds' | 'alerts' | 'display' | 'data';

export default function SettingsPanel({ isOpen, onClose, onSave }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('thresholds');
  const [selectedKPI, setSelectedKPI] = useState<KPIDefinition | null>(null);
  const [thresholds, setThresholds] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Alert settings
  const [alertSettings, setAlertSettings] = useState({
    emailEnabled: true,
    teamsEnabled: true,
    dashboardEnabled: true,
    emailRecipients: 'admin@amdocs.com',
    cooldownMinutes: 30,
    escalationEnabled: false
  });

  // Display settings
  const [displaySettings, setDisplaySettings] = useState({
    theme: 'dark',
    defaultView: 'grid',
    animationsEnabled: true,
    compactMode: false,
    showTrends: true
  });

  const tabs = [
    { id: 'thresholds', name: 'KPI Thresholds', icon: Sliders },
    { id: 'alerts', name: 'Alert Settings', icon: Bell },
    { id: 'display', name: 'Display', icon: Palette },
    { id: 'data', name: 'Data Sources', icon: Database }
  ];

  const handleThresholdChange = (kpiId: string, field: string, value: number) => {
    setThresholds(prev => ({
      ...prev,
      [kpiId]: {
        ...prev[kpiId],
        [field]: value
      }
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      onSave?.({
        thresholds,
        alertSettings,
        displaySettings
      });
      setHasChanges(false);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-4xl h-[80vh] rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-control-border)] shadow-2xl overflow-hidden animate-slide-up flex">
        {/* Sidebar */}
        <div className="w-64 border-r border-[var(--color-border-subtle)] flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-violet-500/20">
                <Settings className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Settings</h2>
                <p className="text-xs text-[var(--color-text-secondary)]">Configure KPI thresholds</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex-1 p-4 space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left",
                  activeTab === tab.id
                    ? "bg-violet-500/20 text-violet-400"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-bg)]"
                )}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </nav>

          {/* SOX Compliance Notice */}
          <div className="p-4 m-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-yellow-400 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-yellow-400">SOX Compliance</p>
                <p className="text-xs text-yellow-400/70 mt-1">
                  All changes require JIRA/SR reference
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-[var(--color-border-subtle)] flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
              {tabs.find(t => t.id === activeTab)?.name}
            </h3>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[var(--color-control-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'thresholds' && (
              <div className="space-y-4">
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Configure KPI thresholds to define performance levels. Changes require approval.
                </p>

                {selectedKPI ? (
                  <div className="space-y-6">
                    <button
                      onClick={() => setSelectedKPI(null)}
                      className="text-sm text-violet-400 hover:text-violet-300 flex items-center gap-1"
                    >
                      ← Back to KPI list
                    </button>

                    <div className="p-6 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-control-border)]">
                      <div className="flex items-center gap-4 mb-6">
                        <div 
                          className="w-3 h-12 rounded-full"
                          style={{ backgroundColor: selectedKPI.color }}
                        />
                        <div>
                          <h4 className="text-lg font-semibold text-[var(--color-text-primary)]">{selectedKPI.name}</h4>
                          <p className="text-sm text-[var(--color-text-secondary)]">{selectedKPI.description}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {(['excellent', 'good', 'warning', 'critical'] as const).map(level => (
                          <div key={level} className="space-y-2">
                            <label className={cn(
                              "block text-sm font-medium capitalize",
                              level === 'excellent' && "text-emerald-400",
                              level === 'good' && "text-green-400",
                              level === 'warning' && "text-yellow-400",
                              level === 'critical' && "text-red-400"
                            )}>
                              {level} Threshold
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                step="0.1"
                                value={thresholds[selectedKPI.id]?.[level] ?? selectedKPI.threshold[level]}
                                onChange={(e) => handleThresholdChange(
                                  selectedKPI.id,
                                  level,
                                  parseFloat(e.target.value)
                                )}
                                className="flex-1 bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
                              />
                              <span className="text-[var(--color-text-secondary)]">{selectedKPI.unit}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-6 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                        <label className="block text-sm font-medium text-yellow-400 mb-2">
                          Change Reference (Required)
                        </label>
                        <input
                          type="text"
                          placeholder="JIRA-12345 or SR-12345"
                          className="w-full bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-yellow-500"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {KPI_DEFINITIONS.map(kpi => (
                      <button
                        key={kpi.id}
                        onClick={() => setSelectedKPI(kpi)}
                        className="w-full flex items-center justify-between p-4 rounded-xl bg-[var(--color-control-bg)] hover:bg-[var(--color-control-hover)] border border-[var(--color-border-subtle)] hover:border-[var(--color-control-border)] transition-all group"
                      >
                        <div className="flex items-center gap-4">
                          <div 
                            className="w-2 h-10 rounded-full"
                            style={{ backgroundColor: kpi.color }}
                          />
                          <div className="text-left">
                            <h4 className="font-medium text-[var(--color-text-primary)]">{kpi.shortName}</h4>
                            <p className="text-xs text-[var(--color-text-muted)]">{CATEGORY_INFO[kpi.category].name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-[var(--color-text-secondary)]">
                            Target: {kpi.slaTarget}{kpi.unit}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)] group-hover:translate-x-1 transition-all" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="space-y-6">
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Configure how and when you receive alert notifications.
                </p>

                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-[var(--color-text-primary)]">Notification Channels</h4>
                  
                  {[
                    { key: 'emailEnabled', label: 'Email Notifications', icon: '📧' },
                    { key: 'teamsEnabled', label: 'Microsoft Teams', icon: '💬' },
                    { key: 'dashboardEnabled', label: 'Dashboard Alerts', icon: '🔔' }
                  ].map(channel => (
                    <label
                      key={channel.key}
                      className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)] cursor-pointer hover:bg-[var(--color-control-hover)] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{channel.icon}</span>
                        <span className="text-white">{channel.label}</span>
                      </div>
                      <div className={cn(
                        "w-12 h-6 rounded-full transition-colors relative",
                        alertSettings[channel.key as keyof typeof alertSettings]
                          ? "bg-violet-500"
                          : "bg-gray-600"
                      )}>
                        <div className={cn(
                          "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                          alertSettings[channel.key as keyof typeof alertSettings]
                            ? "translate-x-7"
                            : "translate-x-1"
                        )} />
                        <input
                          type="checkbox"
                          checked={alertSettings[channel.key as keyof typeof alertSettings] as boolean}
                          onChange={(e) => {
                            setAlertSettings(prev => ({
                              ...prev,
                              [channel.key]: e.target.checked
                            }));
                            setHasChanges(true);
                          }}
                          className="sr-only"
                        />
                      </div>
                    </label>
                  ))}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-[var(--color-text-primary)]">Alert Behavior</h4>
                  
                  <div className="space-y-2">
                    <label className="block text-sm text-[var(--color-text-secondary)]">
                      Cooldown Period (minutes between repeat alerts)
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="1440"
                      value={alertSettings.cooldownMinutes}
                      onChange={(e) => {
                        setAlertSettings(prev => ({
                          ...prev,
                          cooldownMinutes: parseInt(e.target.value)
                        }));
                        setHasChanges(true);
                      }}
                      className="w-full bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm text-[var(--color-text-secondary)]">
                      Email Recipients (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={alertSettings.emailRecipients}
                      onChange={(e) => {
                        setAlertSettings(prev => ({
                          ...prev,
                          emailRecipients: e.target.value
                        }));
                        setHasChanges(true);
                      }}
                      className="w-full bg-[var(--color-control-bg)] border border-[var(--color-control-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'display' && (
              <div className="space-y-6">
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Customize the dashboard appearance and behavior.
                </p>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm text-[var(--color-text-secondary)]">Theme</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['dark', 'light'].map(theme => (
                        <button
                          key={theme}
                          onClick={() => {
                            setDisplaySettings(prev => ({ ...prev, theme }));
                            setHasChanges(true);
                          }}
                          className={cn(
                            "p-4 rounded-xl border-2 transition-all capitalize",
                            displaySettings.theme === theme
                              ? "border-violet-500 bg-violet-500/10"
                              : "border-[var(--color-control-border)] hover:border-[var(--color-border-light)] bg-[var(--color-control-bg)]"
                          )}
                        >
                          {theme}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm text-[var(--color-text-secondary)]">Default View</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['grid', 'category'].map(view => (
                        <button
                          key={view}
                          onClick={() => {
                            setDisplaySettings(prev => ({ ...prev, defaultView: view }));
                            setHasChanges(true);
                          }}
                          className={cn(
                            "p-4 rounded-xl border-2 transition-all capitalize",
                            displaySettings.defaultView === view
                              ? "border-violet-500 bg-violet-500/10"
                              : "border-[var(--color-control-border)] hover:border-[var(--color-border-light)] bg-[var(--color-control-bg)]"
                          )}
                        >
                          {view}
                        </button>
                      ))}
                    </div>
                  </div>

                  {[
                    { key: 'animationsEnabled', label: 'Enable Animations' },
                    { key: 'compactMode', label: 'Compact Mode' },
                    { key: 'showTrends', label: 'Show Trend Indicators' }
                  ].map(option => (
                    <label
                      key={option.key}
                      className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)] cursor-pointer"
                    >
                      <span className="text-white">{option.label}</span>
                      <input
                        type="checkbox"
                        checked={displaySettings[option.key as keyof typeof displaySettings] as boolean}
                        onChange={(e) => {
                          setDisplaySettings(prev => ({
                            ...prev,
                            [option.key]: e.target.checked
                          }));
                          setHasChanges(true);
                        }}
                        className="w-4 h-4 rounded border-gray-500 bg-[var(--color-control-bg)] text-violet-500 focus:ring-violet-500"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-6">
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Configure data sources and integrations.
                </p>

                <div className="space-y-4">
                  {[
                    { name: 'JIRA', status: 'connected', icon: '🔗' },
                    { name: 'ServiceNow', status: 'not_configured', icon: '⚙️' },
                    { name: 'Billing System', status: 'connected', icon: '💰' },
                    { name: 'Order Management', status: 'connected', icon: '📦' }
                  ].map(source => (
                    <div
                      key={source.name}
                      className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-control-bg)] border border-[var(--color-border-subtle)]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{source.icon}</span>
                        <span className="text-white">{source.name}</span>
                      </div>
                      <span className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium",
                        source.status === 'connected'
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-gray-500/20 text-[var(--color-text-secondary)]"
                      )}>
                        {source.status === 'connected' ? 'Connected' : 'Not Configured'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <p className="text-sm text-blue-400">
                    💡 Contact your administrator to configure additional data sources.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
            {hasChanges && (
              <div className="flex items-center gap-2 text-yellow-400">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">You have unsaved changes</span>
              </div>
            )}
            <div className="flex gap-3 ml-auto">
              <button
                onClick={onClose}
                className="py-2 px-6 rounded-xl bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] font-medium hover:bg-[var(--color-control-hover)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
                className={cn(
                  "py-2 px-6 rounded-xl font-medium transition-all flex items-center gap-2",
                  hasChanges
                    ? "bg-gradient-to-r from-violet-500 to-teal-500 text-white hover:opacity-90"
                    : "bg-gray-600 text-[var(--color-text-secondary)] cursor-not-allowed"
                )}
              >
                {isSaving ? (
                  <>Saving...</>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop close */}
      <div 
        className="absolute inset-0 -z-10"
        onClick={onClose}
      />
    </div>
  );
}

