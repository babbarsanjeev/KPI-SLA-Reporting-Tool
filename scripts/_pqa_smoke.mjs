/**
 * PQA smoke: sequential HTTP GET. Run: node scripts/_pqa_smoke.mjs
 */
const base = process.env.PQA_BASE || 'http://localhost:4000';
const end = new Date();
const start = new Date();
start.setDate(start.getDate() - 7);
const sd = start.toISOString().slice(0, 10);
const ed = end.toISOString().slice(0, 10);

const cases = [
  { id: 'PAGE_HOME', path: '/' },
  { id: 'PAGE_ANALYTICS', path: '/analytics' },
  { id: 'PAGE_REPORTS', path: '/reports' },
  { id: 'PAGE_REPORTS_CALC', path: '/reports/calculations' },
  { id: 'PAGE_DEFINITIONS', path: '/definitions' },
  { id: 'PAGE_KPI_ORDERING', path: '/kpi/ordering' },
  { id: 'PAGE_KPI_RECHARGES', path: '/kpi/recharges' },
  { id: 'PAGE_KPI_PAYMENT', path: '/kpi/payment' },
  { id: 'PAGE_KPI_PAYMENT_OTHERS', path: '/kpi/payment-others' },
  { id: 'PAGE_KPI_RECON', path: '/kpi/recon' },
  { id: 'PAGE_KPI_JOURNALS', path: '/kpi/journals' },
  { id: 'PAGE_KPI_NOC', path: '/kpi/noc-escalation' },
  { id: 'PAGE_KPI_SYSAVAIL', path: '/kpi/system-availability' },
  { id: 'PAGE_KPI_ORDER_PREVIEW', path: '/kpi/order-preview' },
  { id: 'PAGE_KPI_RCS', path: '/kpi/rcs' },
  { id: 'PAGE_KPI_FINAL_RCA', path: '/kpi/final-rca' },
  { id: 'PAGE_KPI_RCA', path: '/kpi/rca' },
  { id: 'PAGE_KPI_INCIDENT', path: '/kpi/incident-management' },
  { id: 'PAGE_KPI_APP_CONFIG', path: '/kpi/app-config' },
  { id: 'PAGE_KPI_APPCONFIG_ALT', path: '/kpi/appconfig' },
  { id: 'PAGE_KPI_GOVERNANCE', path: '/kpi/governance' },
  { id: 'PAGE_KPI_CORRECT_INV', path: '/kpi/correct-invoices' },
  { id: 'PAGE_KPI_BILL_CYCLE', path: '/kpi/bill-cycle' },
  { id: 'API_DASHBOARD', path: '/api/dashboard', timeout: 120000 },
  { id: 'API_ORDERING', path: '/api/kpi/ordering', timeout: 120000 },
  { id: 'API_RECHARGES', path: '/api/kpi/recharges?period=7d', timeout: 90000 },
  { id: 'API_PAYMENT_CBOL', path: '/api/kpi/payment/cbol?days=7', timeout: 120000 },
  { id: 'API_PAYMENT_CBOL_ANALYTICS', path: '/api/kpi/payment/cbol/analytics', timeout: 120000 },
  {
    id: 'API_PAYMENT_SEGMENTS',
    path: `/api/kpi/payment/segments?market=dc&startDate=${sd}&endDate=${ed}&segment=micr&consolidated=false`,
    timeout: 90000,
  },
  { id: 'API_RECON', path: '/api/kpi/recon?action=all&weeks=8&months=6&limit=50', timeout: 90000 },
  { id: 'API_JOURNALS', path: '/api/kpi/journals?period=7d', timeout: 90000 },
  {
    id: 'API_NOC_ESC',
    path: `/api/kpi/noc-escalation?kpi=true&startDate=${sd}&endDate=${ed}`,
    timeout: 60000,
  },
  { id: 'API_APP_CONFIG', path: '/api/kpi/app-config?view=all&limit=20', timeout: 90000 },
  { id: 'API_APPCONFIG_ALT', path: '/api/kpi/appconfig?view=all&limit=20', timeout: 90000 },
  { id: 'API_SYSAVAIL', path: '/api/kpi/system-availability?site=DC', timeout: 120000 },
  { id: 'API_ORDER_PREVIEW', path: '/api/kpi/order-preview?type=prepaid&days=7', timeout: 120000 },
  { id: 'API_RCS', path: '/api/kpi/rcs?action=all&limit=50&months=6', timeout: 90000 },
  { id: 'API_FINAL_RCA', path: '/api/kpi/final-rca?view=list', timeout: 60000 },
  { id: 'API_RCA', path: '/api/kpi/rca?view=all', timeout: 60000 },
  { id: 'API_INCIDENT', path: '/api/kpi/incident-management', timeout: 60000 },
  { id: 'API_CORRECT_INV', path: '/api/kpi/correct-invoices', timeout: 30000 },
  { id: 'API_BILLING', path: '/api/kpi/billing', timeout: 60000 },
  { id: 'API_PAYMENT_LEGACY', path: '/api/kpi/payment', timeout: 60000 },
  { id: 'API_GOVERNANCE', path: '/api/governance', timeout: 30000 },
  { id: 'API_REPORTS', path: '/api/reports?type=weekly-executive&range=7d', timeout: 120000 },
  { id: 'API_DB_TEST', path: '/api/db/test', timeout: 30000 },
];

async function one(c) {
  const msTimeout = c.timeout ?? 60000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), msTimeout);
  const t0 = Date.now();
  try {
    const res = await fetch(`${base}${c.path}`, {
      signal: ctrl.signal,
      headers: { Accept: c.path.startsWith('/api') ? 'application/json' : 'text/html' },
    });
    clearTimeout(timer);
    const ms = Date.now() - t0;
    const text = await res.text();
    let apiSuccess = null;
    let apiError = null;
    if (c.path.startsWith('/api') && res.headers.get('content-type')?.includes('application/json')) {
      try {
        const j = JSON.parse(text);
        if (typeof j.success === 'boolean') apiSuccess = j.success;
        if (j.error) apiError = String(j.error).slice(0, 100);
      } catch {
        apiError = 'invalid JSON';
      }
    }
    const ok = res.ok && (apiSuccess === null || apiSuccess === true);
    return {
      id: c.id,
      path: c.path,
      httpStatus: res.status,
      ms,
      ok,
      apiSuccess,
      apiError: apiError || (res.ok ? '' : text.slice(0, 100).replace(/\s+/g, ' ')),
    };
  } catch (e) {
    clearTimeout(timer);
    const ms = Date.now() - t0;
    return {
      id: c.id,
      path: c.path,
      httpStatus: 0,
      ms,
      ok: false,
      apiSuccess: null,
      apiError: e.name === 'AbortError' ? `TIMEOUT>${msTimeout}ms` : String(e.message || e).slice(0, 120),
    };
  }
}

const results = [];
for (const c of cases) {
  results.push(await one(c));
}

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log(JSON.stringify({ base, at: new Date().toISOString(), passed, failed, total: results.length, results }, null, 2));
