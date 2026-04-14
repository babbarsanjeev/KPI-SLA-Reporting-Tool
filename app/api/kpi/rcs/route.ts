// RCS (Rich Communication Services) KPI API
// Sanjeev Babbar - Amdocs
// Performance Optimized: 2026-02-16 by Digital COE Gen AI Team

import { NextRequest, NextResponse } from 'next/server';
import {
  getRCSKPIData,
  getRCSKPIByDateRange,
  getRCSKPISummary,
  getRCSKPIMonthlyTrend,
  getRCSKPIIds,
  getRCSKPIByKPIId,
} from '@/lib/db/rcs-queries';

// Enable Next.js ISR (Incremental Static Regeneration) with 5-minute cache
export const revalidate = 300;

// Performance constraints
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const MAX_MONTHS = 24;

/** In-memory cache: 60s TTL so repeat loads (e.g. refresh, tab switch) are instant without hitting DB */
const CACHE_TTL_MS = 60_000;
const cache = new Map<
  string,
  { data: Record<string, unknown>; expiresAt: number }
>();

function cacheKey(
  action: string,
  limit: number,
  months: number,
  kpiId?: string,
  startDate?: string | null,
  endDate?: string | null
): string {
  if (action === 'all') return `all:${limit}:${months}`;
  if (action === 'byKpiId' && kpiId) return `byKpiId:${kpiId}:${limit}`;
  if (action === 'dateRange' && startDate && endDate) return `dateRange:${startDate}:${endDate}`;
  if (action === 'summary') return 'summary';
  if (action === 'trend') return `trend:${months}`;
  if (action === 'kpiIds') return 'kpiIds';
  return `${action}:${limit}:${months}`;
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const kpiId = searchParams.get('kpiId');

    const requestedLimit = parseInt(searchParams.get('limit') || String(DEFAULT_LIMIT), 10);
    const limit = Math.min(Math.max(requestedLimit, 1), MAX_LIMIT);

    const requestedMonths = parseInt(searchParams.get('months') || '12', 10);
    const months = Math.min(Math.max(requestedMonths, 1), MAX_MONTHS);

    const key = cacheKey(action, limit, months, kpiId ?? undefined, startDate, endDate);
    const now = Date.now();
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now) {
      return NextResponse.json(
        {
          success: true,
          ...hit.data,
          timestamp: new Date().toISOString(),
          executionTime: '0ms',
          performance: { cached: true, cacheAge: `${CACHE_TTL_MS / 1000}s` },
        },
        { headers: { 'Cache-Control': 'private, max-age=60' } }
      );
    }

    let response: Record<string, unknown> = {};

    switch (action) {
      case 'summary':
        // Get summary statistics
        const summary = await getRCSKPISummary();
        response = { summary };
        break;

      case 'trend':
        // Get monthly trend data
        const trend = await getRCSKPIMonthlyTrend(months);
        response = { trend };
        break;

      case 'kpiIds':
        // Get available KPI IDs
        const kpiIds = await getRCSKPIIds();
        response = { kpiIds };
        break;

      case 'byKpiId':
        // Get data for specific KPI ID
        if (!kpiId) {
          return NextResponse.json(
            { success: false, error: 'kpiId parameter is required for byKpiId action' },
            { status: 400 }
          );
        }
        const kpiData = await getRCSKPIByKPIId(parseInt(kpiId, 10), limit);
        response = { data: kpiData };
        break;

      case 'dateRange':
        // Get data for date range
        if (!startDate || !endDate) {
          return NextResponse.json(
            { success: false, error: 'startDate and endDate parameters are required for dateRange action' },
            { status: 400 }
          );
        }
        const rangeData = await getRCSKPIByDateRange(startDate, endDate);
        response = { data: rangeData };
        break;

      case 'all':
      default:
        // Get all data with summary and trend
        const [allData, allSummary, allTrend, allKpiIds] = await Promise.all([
          getRCSKPIData(limit),
          getRCSKPISummary(),
          getRCSKPIMonthlyTrend(months),
          getRCSKPIIds(),
        ]);
        response = {
          data: allData,
          summary: allSummary,
          trend: allTrend,
          kpiIds: allKpiIds,
        };
        break;
    }

    const executionTime = Date.now() - startTime;

    if (executionTime > 3000) {
      console.warn(`⚠️ [RCS API] Slow response (${executionTime}ms) - action: ${action}, limit: ${limit}, months: ${months}`);
    } else if (executionTime > 1000) {
      console.log(`⏱️ [RCS API] Response time: ${executionTime}ms - action: ${action}`);
    }

    const payload = {
      success: true,
      ...response,
      timestamp: new Date().toISOString(),
      executionTime: `${executionTime}ms`,
      performance: { cached: false, cacheAge: `${CACHE_TTL_MS / 1000}s` },
    };
    cache.set(key, { data: payload, expiresAt: now + CACHE_TTL_MS });

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, max-age=60' },
    });
  } catch (error) {
    const executionTime = Date.now() - startTime;
    console.error(`❌ [RCS API] Error after ${executionTime}ms:`, error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
        executionTime: `${executionTime}ms`,
      },
      { status: 500 }
    );
  }
}

