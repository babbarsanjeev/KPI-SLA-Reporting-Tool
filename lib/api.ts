// API Client for KPI/SLA Reporting Tool
// Digital COE Gen AI Team - Amdocs

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

class APIClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    // Handle empty responses
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  // Authentication
  async login(username: string, password: string) {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(`${this.baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Invalid credentials');
    }

    return response.json();
  }

  async getCurrentUser() {
    return this.request('/api/v1/auth/me');
  }

  // Dashboard
  async getDashboardSummary() {
    return this.request('/api/v1/dashboard/summary');
  }

  async getFullDashboard(category?: string) {
    const params = category ? `?category=${category}` : '';
    return this.request(`/api/v1/dashboard/full${params}`);
  }

  async getKPIsWithValues(category?: string, status?: string) {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (status) params.append('status', status);
    return this.request(`/api/v1/dashboard/kpis?${params}`);
  }

  async getAttentionKPIs() {
    return this.request('/api/v1/dashboard/attention');
  }

  async getCategorySummaries() {
    return this.request('/api/v1/dashboard/categories');
  }

  // KPIs
  async getKPIDefinitions(category?: string, isActive?: boolean) {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (isActive !== undefined) params.append('is_active', String(isActive));
    return this.request(`/api/v1/kpi/definitions?${params}`);
  }

  async getKPIDefinition(kpiId: string) {
    return this.request(`/api/v1/kpi/definitions/${kpiId}`);
  }

  async createKPIDefinition(data: any) {
    return this.request('/api/v1/kpi/definitions', {
      method: 'POST',
      body: data,
    });
  }

  async updateKPIDefinition(kpiId: string, data: any) {
    return this.request(`/api/v1/kpi/definitions/${kpiId}`, {
      method: 'PATCH',
      body: data,
    });
  }

  async getKPIValues(kpiId: string, startDate?: string, endDate?: string, limit?: number) {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (limit) params.append('limit', String(limit));
    return this.request(`/api/v1/kpi/values/${kpiId}?${params}`);
  }

  async getCurrentKPIValue(kpiId: string) {
    return this.request(`/api/v1/kpi/values/${kpiId}/current`);
  }

  async recordKPIValue(data: any) {
    return this.request('/api/v1/kpi/values', {
      method: 'POST',
      body: data,
    });
  }

  // Alerts
  async getAlerts(status?: string, severity?: string, kpiId?: string, limit?: number) {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (severity) params.append('severity', severity);
    if (kpiId) params.append('kpi_id', kpiId);
    if (limit) params.append('limit', String(limit));
    return this.request(`/api/v1/alerts?${params}`);
  }

  async getAlertSummary() {
    return this.request('/api/v1/alerts/summary');
  }

  async acknowledgeAlert(alertId: number, notes?: string) {
    return this.request(`/api/v1/alerts/${alertId}/acknowledge`, {
      method: 'POST',
      body: { notes },
    });
  }

  async resolveAlert(alertId: number, resolutionNotes: string) {
    return this.request(`/api/v1/alerts/${alertId}/resolve`, {
      method: 'POST',
      body: { resolution_notes: resolutionNotes },
    });
  }

  async getAlertRules(kpiId?: string, isActive?: boolean) {
    const params = new URLSearchParams();
    if (kpiId) params.append('kpi_id', kpiId);
    if (isActive !== undefined) params.append('is_active', String(isActive));
    return this.request(`/api/v1/alerts/rules?${params}`);
  }

  async createAlertRule(data: any) {
    return this.request('/api/v1/alerts/rules', {
      method: 'POST',
      body: data,
    });
  }

  async updateAlertRule(ruleId: number, data: any) {
    return this.request(`/api/v1/alerts/rules/${ruleId}`, {
      method: 'PATCH',
      body: data,
    });
  }

  async deleteAlertRule(ruleId: number) {
    return this.request(`/api/v1/alerts/rules/${ruleId}`, {
      method: 'DELETE',
    });
  }

  // Export
  async getExportFormats() {
    return this.request('/api/v1/export/formats');
  }

  async exportDashboard(format: string, options?: any): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/api/v1/export/dashboard`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: JSON.stringify({ format, ...options }),
    });

    if (!response.ok) {
      throw new Error('Export failed');
    }

    return response.blob();
  }

  // Health
  async healthCheck() {
    return this.request('/health');
  }
}

export const api = new APIClient(API_BASE_URL);
export default api;

