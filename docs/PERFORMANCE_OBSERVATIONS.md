# Backend Performance Observations (KPI Walkthrough)

**Date:** 2026-03-16  
**Context:** Full KPI walkthrough; backend logs monitored. Changes deferred for later.

---

## 1. Dashboard (`GET /api/dashboard`) – Critical

- **504 (Gateway Timeout):** Frequent; dashboard hits the **28s** request timeout.
- **200:** When successful, responses ~**2.8–4.5s**, sometimes 6–16s.
- **Cause:** 11+ parallel data sources; several DB queries time out (App Config, Journals, RECON, Ordering, Order Fallout, Payment, NOC Escalation). When those exceed limits, the full request runs to 28s and returns 504.

**Planned action:** Reduce dashboard concurrency (e.g. run in 2 batches) and/or optimize slow queries so dashboard completes under 28s.

---

## 2. Query Timeouts (Queries Killed)

| KPI / Source | Limit | Effect |
|--------------|-------|--------|
| **App Config** (getPCATSummary) | 15s | Timeout → App Config API sometimes 500 (e.g. 64,690ms) or missing data. |
| **Journals** (getJournalSummary) | 20s | Timeout → Journals data missing on dashboard. |
| **RECON** | 10s | Timeout → Collection KPI missing on dashboard. |
| **Ordering** (getPendingOrders) | 10s | Timeout → Ordering data missing. |
| **Order Fallout** | 10s | Timeout → Order Fallout data missing. |
| **Payment** (getPaymentKPIData) | 10s | Timeout → Payment KPI missing on dashboard. |
| **NOC Escalation** | 10s | Timeout → Escalation data missing. |

**Planned action:** DBA/backend to optimize these queries (execution plans, indexes, date/limit filters). Optionally raise timeouts only where justified after query optimization.

---

## 3. Connection Pool (NJS-040)

- **Error:** `NJS-040: connection request timeout. Request exceeded "queueTimeout" of 20000`
- **Seen for:** Final RCA, Preliminary RCA (could not get a connection in time).
- **Cause:** Under load, long-running queries hold connections; others wait and hit 20s queueTimeout.

**Planned action:** Pool already at 25 max and 20s queue; if 504s persist, consider batching dashboard calls and/or slightly higher poolMax if DB allows.

---

## 4. Missing Table (ORA-00942)

- **Error:** `ORA-00942: table or view does not exist` on **`CBS_OWNER.KPI_FINAL_RCA_ENTRIES`**.
- **When:** On almost every dashboard load (Final RCA fetch).
- **Effect:** Wasted connection, log noise, possible pool pressure. App falls back to empty data.

**Planned action:** Create table in DB if Final RCA is required; otherwise ensure app skips this query when table is absent and avoid logging as hard error.

---

## 5. Slow but Successful Requests

| Endpoint | Observed response times |
|----------|--------------------------|
| **GET /** (home) | ~11s first load (includes compile). |
| **GET /api/kpi/app-config?view=all** | 500 at 64,690ms; 200 at 4.7s, 1s. |
| **GET /api/kpi/ordering** | 200 in 2–6.3s. |
| **GET /api/kpi/payment/cbol?days=3** | 200 in 60,209ms then 11,624ms. |
| **GET /api/kpi/payment/segments** | 500 at 44,255ms; 200 in 1.5–15s (range-dependent). |
| **GET /api/kpi/payment/cbol/analytics** | 200 in 12,014ms and 58,970ms. |
| **GET /api/kpi/journals?period=7d** | 200 in 5.9s, 1.6s. |
| **GET /api/kpi/noc-escalation** | 200 in 1.3–3.6s. |
| **GET /api/kpi/recharges** | 200 in 1–2.8s. |
| **GET /api/kpi/billing** | 200 in 0.7–1.5s. |
| **GET /api/kpi/correct-invoices** | 200 in 29–681ms. |

CBOL (payment) and payment/segments with large date ranges are the slowest; dashboard 200s cluster around 2.8–4.5s when they don’t timeout.

---

## 6. Summary

| Issue | Severity | Action (later) |
|-------|----------|-----------------|
| Dashboard 504 (28s timeout) | High | Batch dashboard fetches and/or optimize slow DB queries. |
| App Config / Journals / RECON / Ordering / Fallout / Payment / NOC queries timing out | High | Optimize queries (indexes, limits); optionally adjust timeouts after. |
| NJS-040 (connection queue timeout) | Medium | Already mitigated by pool/queue; further reduce concurrency or add connections if needed. |
| ORA-00942 (KPI_FINAL_RCA_ENTRIES missing) | Medium | Create table or skip query and avoid noisy errors. |
| CBOL / payment-segments very slow (up to ~60s) | Medium | Optimize CBOL and segment queries; consider stricter limits for large ranges. |

---

*No code changes made at observation time; this file is for future implementation.*
