// CBOL Analytics Tab API – Verification + Effective Payments
// Sanjeev Babbar - Amdocs
//
// Data from CBOL_PAYMENT_QUERY.sql (verification) and effective-payments query.
// Used only by DC-CBOL-Payment KPI Analytics tab.

import { NextResponse } from 'next/server';
import {
  getCBOLFileStats,
  getCBOLTransactionStats,
  getCBOLLast7DaysByBank,
  getCBOLBanksList,
  getCBOLEffectivePayments,
} from '@/lib/db/cbol-queries';

export async function GET() {
  try {
    const [fileStats, transactionStats, last7DaysByBank, banksList, effectivePayments] = await Promise.all([
      getCBOLFileStats().catch((err) => {
        console.error('CBOL analytics: getCBOLFileStats failed', err);
        return null;
      }),
      getCBOLTransactionStats().catch((err) => {
        console.error('CBOL analytics: getCBOLTransactionStats failed', err);
        return null;
      }),
      getCBOLLast7DaysByBank().catch((err) => {
        console.error('CBOL analytics: getCBOLLast7DaysByBank failed', err);
        return [] as Awaited<ReturnType<typeof getCBOLLast7DaysByBank>>;
      }),
      getCBOLBanksList().catch((err) => {
        console.error('CBOL analytics: getCBOLBanksList failed', err);
        return [] as Awaited<ReturnType<typeof getCBOLBanksList>>;
      }),
      getCBOLEffectivePayments(5000).catch((err) => {
        console.error('CBOL analytics: getCBOLEffectivePayments failed', err);
        return {
          rows: [],
          bySender: [],
          byTransType: [],
          byPaymentDate: [],
        };
      }),
    ]);

    return NextResponse.json({
      success: true,
      fileStats,
      transactionStats,
      last7DaysByBank,
      banksList,
      effectivePayments,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('CBOL Analytics API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch CBOL analytics',
      },
      { status: 500 }
    );
  }
}
