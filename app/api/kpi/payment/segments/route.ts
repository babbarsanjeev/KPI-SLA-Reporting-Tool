// Payment Segments API (MICR Banks, Kiosk, CASH) - Curacao / DC
// Digital COE Gen AI Team - Amdocs

import { NextRequest, NextResponse } from 'next/server';
import type { Market } from '@/lib/db/payment-segments-queries';
import {
  getMICRBanks,
  getKioskPayments,
  getCASHPayments,
  getMICRTrendByDay,
  getKioskTrendByDay,
  getCASHTrendByDay,
} from '@/lib/db/payment-segments-queries';

type SegmentType = 'micr' | 'kiosk' | 'cash';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const market = (searchParams.get('market') || 'curacao').toLowerCase() as Market;
  const segment = (searchParams.get('segment') || '').toLowerCase() as SegmentType | '';
  const withConsolidated = (searchParams.get('consolidated') || 'true').toLowerCase() !== 'false';

  if (!startDate || !endDate) {
    return NextResponse.json(
      { success: false, error: 'startDate and endDate are required (YYYY-MM-DD)' },
      { status: 400 }
    );
  }
  if (market !== 'curacao' && market !== 'dc') {
    return NextResponse.json(
      { success: false, error: 'market must be curacao or dc' },
      { status: 400 }
    );
  }

  const singleSegment = segment === 'micr' || segment === 'kiosk' || segment === 'cash';

  /** Fill trend with one entry per calendar day in [startDate, endDate]; use 0 for missing days (fixes MICR 3-day empty chart). */
  function fillTrendWithCalendarDays(
    startDate: string,
    endDate: string,
    trend: Array<{ PERIOD: string; COUNT: number }>
  ): Array<{ PERIOD: string; COUNT: number }> {
    const countByPeriod = new Map(trend.map((r) => [r.PERIOD, r.COUNT]));
    const out: Array<{ PERIOD: string; COUNT: number }> = [];
    const start = new Date(startDate + 'T12:00:00');
    const end = new Date(endDate + 'T12:00:00');
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const period = d.toISOString().slice(0, 10);
      out.push({ PERIOD: period, COUNT: countByPeriod.get(period) ?? 0 });
    }
    return out;
  }

  try {
    const toConsolidatedTrend = (
      micrTrend: Array<{ PERIOD: string; COUNT: number }>,
      kioskTrend: Array<{ PERIOD: string; COUNT: number }>,
      cashTrend: Array<{ PERIOD: string; COUNT: number }>
    ) => {
      const map = new Map<string, { period: string; micr: number; kiosk: number; cash: number; total: number }>();
      const add = (period: string, key: 'micr' | 'kiosk' | 'cash', value: number) => {
        const current = map.get(period) || { period, micr: 0, kiosk: 0, cash: 0, total: 0 };
        current[key] += value;
        current.total = current.micr + current.kiosk + current.cash;
        map.set(period, current);
      };
      micrTrend.forEach((r) => add(r.PERIOD, 'micr', r.COUNT));
      kioskTrend.forEach((r) => add(r.PERIOD, 'kiosk', r.COUNT));
      cashTrend.forEach((r) => add(r.PERIOD, 'cash', r.COUNT));
      return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
    };

    if (singleSegment) {
      // Single segment: one query only (faster, avoids timeout)
      if (segment === 'micr') {
        const [micr, trend, micrAll, kioskAll, cashAll, micrTrend, kioskTrend, cashTrend] = withConsolidated
          ? await Promise.all([
              getMICRBanks(startDate, endDate, market),
              getMICRTrendByDay(startDate, endDate, market),
              getMICRBanks(startDate, endDate, market),
              getKioskPayments(startDate, endDate, market),
              getCASHPayments(startDate, endDate, market),
              getMICRTrendByDay(startDate, endDate, market),
              getKioskTrendByDay(startDate, endDate, market),
              getCASHTrendByDay(startDate, endDate, market),
            ])
          : await Promise.all([
              getMICRBanks(startDate, endDate, market),
              getMICRTrendByDay(startDate, endDate, market),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
            ]);
        const total = micr.reduce((s, r) => s + r.COUNT, 0);
        return NextResponse.json({
          success: true,
          market,
          segment: 'micr',
          dateRange: { startDate, endDate },
          micr,
          kiosk: [],
          cash: [],
          trend: trend.map((t) => ({ period: t.PERIOD, count: t.COUNT })),
          summary: { micrTotal: total, kioskTotal: 0, cashTotal: 0, grandTotal: total },
          consolidated: withConsolidated
            ? {
                micr: micrAll,
                kiosk: kioskAll,
                cash: cashAll,
                summary: {
                  micrTotal: micrAll.reduce((s, r) => s + r.COUNT, 0),
                  kioskTotal: kioskAll.reduce((s, r) => s + r.COUNT, 0),
                  cashTotal: cashAll.reduce((s, r) => s + r.COUNT, 0),
                  grandTotal:
                    micrAll.reduce((s, r) => s + r.COUNT, 0) +
                    kioskAll.reduce((s, r) => s + r.COUNT, 0) +
                    cashAll.reduce((s, r) => s + r.COUNT, 0),
                },
                trend: toConsolidatedTrend(
                  fillTrendWithCalendarDays(startDate, endDate, micrTrend as Array<{ PERIOD: string; COUNT: number }>),
                  fillTrendWithCalendarDays(startDate, endDate, kioskTrend as Array<{ PERIOD: string; COUNT: number }>),
                  fillTrendWithCalendarDays(startDate, endDate, cashTrend as Array<{ PERIOD: string; COUNT: number }>)
                ),
              }
            : null,
        });
      }
      if (segment === 'kiosk') {
        const [kiosk, trend, micrAll, kioskAll, cashAll, micrTrend, kioskTrend, cashTrend] = withConsolidated
          ? await Promise.all([
              getKioskPayments(startDate, endDate, market),
              getKioskTrendByDay(startDate, endDate, market),
              getMICRBanks(startDate, endDate, market),
              getKioskPayments(startDate, endDate, market),
              getCASHPayments(startDate, endDate, market),
              getMICRTrendByDay(startDate, endDate, market),
              getKioskTrendByDay(startDate, endDate, market),
              getCASHTrendByDay(startDate, endDate, market),
            ])
          : await Promise.all([
              getKioskPayments(startDate, endDate, market),
              getKioskTrendByDay(startDate, endDate, market),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
              Promise.resolve([]),
            ]);
        const total = kiosk.reduce((s, r) => s + r.COUNT, 0);
        return NextResponse.json({
          success: true,
          market,
          segment: 'kiosk',
          dateRange: { startDate, endDate },
          micr: [],
          kiosk,
          cash: [],
          trend: trend.map((t) => ({ period: t.PERIOD, count: t.COUNT })),
          summary: { micrTotal: 0, kioskTotal: total, cashTotal: 0, grandTotal: total },
          consolidated: withConsolidated
            ? {
                micr: micrAll,
                kiosk: kioskAll,
                cash: cashAll,
                summary: {
                  micrTotal: micrAll.reduce((s, r) => s + r.COUNT, 0),
                  kioskTotal: kioskAll.reduce((s, r) => s + r.COUNT, 0),
                  cashTotal: cashAll.reduce((s, r) => s + r.COUNT, 0),
                  grandTotal:
                    micrAll.reduce((s, r) => s + r.COUNT, 0) +
                    kioskAll.reduce((s, r) => s + r.COUNT, 0) +
                    cashAll.reduce((s, r) => s + r.COUNT, 0),
                },
                trend: toConsolidatedTrend(
                  fillTrendWithCalendarDays(startDate, endDate, micrTrend as Array<{ PERIOD: string; COUNT: number }>),
                  fillTrendWithCalendarDays(startDate, endDate, kioskTrend as Array<{ PERIOD: string; COUNT: number }>),
                  fillTrendWithCalendarDays(startDate, endDate, cashTrend as Array<{ PERIOD: string; COUNT: number }>)
                ),
              }
            : null,
        });
      }
      const [cash, trend, micrAll, kioskAll, cashAll, micrTrend, kioskTrend, cashTrend] = withConsolidated
        ? await Promise.all([
            getCASHPayments(startDate, endDate, market),
            getCASHTrendByDay(startDate, endDate, market),
            getMICRBanks(startDate, endDate, market),
            getKioskPayments(startDate, endDate, market),
            getCASHPayments(startDate, endDate, market),
            getMICRTrendByDay(startDate, endDate, market),
            getKioskTrendByDay(startDate, endDate, market),
            getCASHTrendByDay(startDate, endDate, market),
          ])
        : await Promise.all([
            getCASHPayments(startDate, endDate, market),
            getCASHTrendByDay(startDate, endDate, market),
            Promise.resolve([]),
            Promise.resolve([]),
            Promise.resolve([]),
            Promise.resolve([]),
            Promise.resolve([]),
            Promise.resolve([]),
          ]);
      const total = cash.reduce((s, r) => s + r.COUNT, 0);
      return NextResponse.json({
        success: true,
        market,
        segment: 'cash',
        dateRange: { startDate, endDate },
        micr: [],
        kiosk: [],
        cash,
        trend: trend.map((t) => ({ period: t.PERIOD, count: t.COUNT })),
        summary: { micrTotal: 0, kioskTotal: 0, cashTotal: total, grandTotal: total },
        consolidated: withConsolidated
          ? {
              micr: micrAll,
              kiosk: kioskAll,
              cash: cashAll,
              summary: {
                micrTotal: micrAll.reduce((s, r) => s + r.COUNT, 0),
                kioskTotal: kioskAll.reduce((s, r) => s + r.COUNT, 0),
                cashTotal: cashAll.reduce((s, r) => s + r.COUNT, 0),
                grandTotal:
                  micrAll.reduce((s, r) => s + r.COUNT, 0) +
                  kioskAll.reduce((s, r) => s + r.COUNT, 0) +
                  cashAll.reduce((s, r) => s + r.COUNT, 0),
              },
              trend: toConsolidatedTrend(
                fillTrendWithCalendarDays(startDate, endDate, micrTrend as Array<{ PERIOD: string; COUNT: number }>),
                fillTrendWithCalendarDays(startDate, endDate, kioskTrend as Array<{ PERIOD: string; COUNT: number }>),
                fillTrendWithCalendarDays(startDate, endDate, cashTrend as Array<{ PERIOD: string; COUNT: number }>)
              ),
            }
          : null,
      });
    }

    // All segments (existing behaviour)
    const [micr, kiosk, cash, micrTrend, kioskTrend, cashTrend] = await Promise.all([
      getMICRBanks(startDate, endDate, market),
      getKioskPayments(startDate, endDate, market),
      getCASHPayments(startDate, endDate, market),
      getMICRTrendByDay(startDate, endDate, market),
      getKioskTrendByDay(startDate, endDate, market),
      getCASHTrendByDay(startDate, endDate, market),
    ]);

    return NextResponse.json({
      success: true,
      market,
      dateRange: { startDate, endDate },
      micr,
      kiosk,
      cash,
      summary: {
        micrTotal: micr.reduce((s, r) => s + r.COUNT, 0),
        kioskTotal: kiosk.reduce((s, r) => s + r.COUNT, 0),
        cashTotal: cash.reduce((s, r) => s + r.COUNT, 0),
        grandTotal:
          micr.reduce((s, r) => s + r.COUNT, 0) +
          kiosk.reduce((s, r) => s + r.COUNT, 0) +
          cash.reduce((s, r) => s + r.COUNT, 0),
      },
      consolidated: {
        micr,
        kiosk,
        cash,
        summary: {
          micrTotal: micr.reduce((s, r) => s + r.COUNT, 0),
          kioskTotal: kiosk.reduce((s, r) => s + r.COUNT, 0),
          cashTotal: cash.reduce((s, r) => s + r.COUNT, 0),
          grandTotal:
            micr.reduce((s, r) => s + r.COUNT, 0) +
            kiosk.reduce((s, r) => s + r.COUNT, 0) +
            cash.reduce((s, r) => s + r.COUNT, 0),
        },
        trend: toConsolidatedTrend(
          fillTrendWithCalendarDays(startDate, endDate, micrTrend),
          fillTrendWithCalendarDays(startDate, endDate, kioskTrend),
          fillTrendWithCalendarDays(startDate, endDate, cashTrend)
        ),
      },
    });
  } catch (error) {
    console.error('Payment Segments API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch payment segments',
      },
      { status: 500 }
    );
  }
}
