// Payment Segments KPI Queries (MICR Banks, Kiosk, CASH)
// Digital COE Gen AI Team - Amdocs
//
// Database: DC-PROD-CUST (CBS_OWNER)
// Tables: BMF, BMF_TRANS_DESCR, DESCRIPTIONS
// Markets: Curacao (currency_code = 105), DC (no currency filter)

import { executeQueryWithTimeout } from './oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 30000; // 30 seconds
const CURRENCY_CURACAO = '105';

export type Market = 'curacao' | 'dc';

export interface MICRRow {
  MICR_BANK_ID: string | number;
  COUNT: number;
}

export interface KioskRow {
  DESCRIPTION_TEXT: string;
  COUNT: number;
}

export interface CASHRow {
  TRANS_SUBMITTER: string;
  COUNT: number;
}

export interface TrendPoint {
  PERIOD: string;
  COUNT: number;
}

/**
 * MICR Banks (user recharge only: trans_submitter = 'RECHARGE')
 * Curacao: currency_code = 105; DC: no currency filter
 */
export async function getMICRBanks(
  startDate: string,
  endDate: string,
  market: Market
): Promise<MICRRow[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT
      a.MICR_BANK_ID,
      COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    JOIN CBS_OWNER.BMF_TRANS_DESCR b ON a.bmf_trans_type = b.bmf_trans_type
    JOIN CBS_OWNER.DESCRIPTIONS c ON b.description_code = c.description_code
    WHERE a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      AND a.action_code = 'APP'
      AND c.language_code = 1
      AND a.trans_submitter = 'RECHARGE'
      ${useCurrency ? "AND a.currency_code = :currencyCode" : ''}
    GROUP BY a.MICR_BANK_ID
    ORDER BY COUNT(*) DESC
  `;
  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ MICR_BANK_ID: string | number | null; CNT: number }>(
    DB_ID,
    sql,
    params,
    QUERY_TIMEOUT
  );
  return rows.map((r) => ({ MICR_BANK_ID: r.MICR_BANK_ID ?? 'Unknown', COUNT: r.CNT }));
}

/**
 * Kiosk Payments (trans_submitter = ESBUTSEM)
 * Curacao: currency_code = 105; DC: no currency filter
 */
export async function getKioskPayments(
  startDate: string,
  endDate: string,
  market: Market
): Promise<KioskRow[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT
      c.DESCRIPTION_TEXT,
      COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    JOIN CBS_OWNER.BMF_TRANS_DESCR b ON a.bmf_trans_type = b.bmf_trans_type
    JOIN CBS_OWNER.DESCRIPTIONS c ON b.description_code = c.description_code
    WHERE a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      AND a.action_code = 'APP'
      AND a.trans_submitter = 'ESBUTSEM'
      AND c.language_code = 1
      ${useCurrency ? "AND a.currency_code = :currencyCode" : ''}
    GROUP BY c.DESCRIPTION_TEXT
    ORDER BY COUNT(*) DESC
  `;
  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ DESCRIPTION_TEXT: string; CNT: number }>(
    DB_ID,
    sql,
    params,
    QUERY_TIMEOUT
  );
  return rows.map((r) => ({ DESCRIPTION_TEXT: r.DESCRIPTION_TEXT, COUNT: r.CNT }));
}

/**
 * CASH (exclude BIP, Arbor, BOL, ESBUTSEM, RECHARGE)
 * Curacao: currency_code = 105; DC: no currency filter
 */
export async function getCASHPayments(
  startDate: string,
  endDate: string,
  market: Market
): Promise<CASHRow[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT a.trans_submitter, COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    WHERE a.action_code = 'APP'
      AND a.trans_submitter NOT LIKE '%bip%'
      AND a.trans_submitter NOT LIKE '%arbor%'
      AND a.trans_submitter NOT LIKE '%BOL%'
      AND a.trans_submitter <> 'ESBUTSEM'
      AND a.trans_submitter <> 'RECHARGE'
      AND a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      ${useCurrency ? 'AND a.currency_code = :currencyCode' : ''}
    GROUP BY a.trans_submitter
    ORDER BY COUNT(*) DESC
  `;
  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ TRANS_SUBMITTER: string; CNT: number }>(
    DB_ID,
    sql,
    params,
    QUERY_TIMEOUT
  );
  return rows.map((r) => ({ TRANS_SUBMITTER: r.TRANS_SUBMITTER, COUNT: r.CNT }));
}

/**
 * Segment trend by day for MICR (user recharge only: trans_submitter = 'RECHARGE').
 */
export async function getMICRTrendByDay(
  startDate: string,
  endDate: string,
  market: Market
): Promise<TrendPoint[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT
      TO_CHAR(TRUNC(a.trans_date), 'YYYY-MM-DD') AS PERIOD,
      COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    JOIN CBS_OWNER.BMF_TRANS_DESCR b ON a.bmf_trans_type = b.bmf_trans_type
    JOIN CBS_OWNER.DESCRIPTIONS c ON b.description_code = c.description_code
    WHERE a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      AND a.action_code = 'APP'
      AND c.language_code = 1
      AND a.trans_submitter = 'RECHARGE'
      ${useCurrency ? "AND a.currency_code = :currencyCode" : ''}
    GROUP BY TRUNC(a.trans_date)
    ORDER BY TRUNC(a.trans_date)
  `;

  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ PERIOD: string; CNT: number }>(DB_ID, sql, params, QUERY_TIMEOUT);
  return rows.map((r) => ({ PERIOD: r.PERIOD, COUNT: r.CNT }));
}

/**
 * Segment trend by day for Kiosk.
 */
export async function getKioskTrendByDay(
  startDate: string,
  endDate: string,
  market: Market
): Promise<TrendPoint[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT
      TO_CHAR(TRUNC(a.trans_date), 'YYYY-MM-DD') AS PERIOD,
      COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    JOIN CBS_OWNER.BMF_TRANS_DESCR b ON a.bmf_trans_type = b.bmf_trans_type
    JOIN CBS_OWNER.DESCRIPTIONS c ON b.description_code = c.description_code
    WHERE a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      AND a.action_code = 'APP'
      AND a.trans_submitter = 'ESBUTSEM'
      AND c.language_code = 1
      ${useCurrency ? "AND a.currency_code = :currencyCode" : ''}
    GROUP BY TRUNC(a.trans_date)
    ORDER BY TRUNC(a.trans_date)
  `;

  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ PERIOD: string; CNT: number }>(DB_ID, sql, params, QUERY_TIMEOUT);
  return rows.map((r) => ({ PERIOD: r.PERIOD, COUNT: r.CNT }));
}

/**
 * Segment trend by day for CASH.
 */
export async function getCASHTrendByDay(
  startDate: string,
  endDate: string,
  market: Market
): Promise<TrendPoint[]> {
  const useCurrency = market === 'curacao';
  const sql = `
    SELECT
      TO_CHAR(TRUNC(a.trans_date), 'YYYY-MM-DD') AS PERIOD,
      COUNT(*) AS CNT
    FROM CBS_OWNER.BMF a
    WHERE a.action_code = 'APP'
      AND a.trans_submitter NOT LIKE '%bip%'
      AND a.trans_submitter NOT LIKE '%arbor%'
      AND a.trans_submitter NOT LIKE '%BOL%'
      AND a.trans_submitter <> 'ESBUTSEM'
      AND a.trans_submitter <> 'RECHARGE'
      AND a.trans_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
      AND a.trans_date < TO_DATE(:endDate, 'YYYY-MM-DD') + 1
      ${useCurrency ? 'AND a.currency_code = :currencyCode' : ''}
    GROUP BY TRUNC(a.trans_date)
    ORDER BY TRUNC(a.trans_date)
  `;

  const params: Record<string, unknown> = { startDate, endDate };
  if (useCurrency) params.currencyCode = CURRENCY_CURACAO;
  const { rows } = await executeQueryWithTimeout<{ PERIOD: string; CNT: number }>(DB_ID, sql, params, QUERY_TIMEOUT);
  return rows.map((r) => ({ PERIOD: r.PERIOD, COUNT: r.CNT }));
}

export { DB_ID };
