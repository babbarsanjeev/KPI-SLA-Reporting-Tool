// Order-Preview KPI API
// Mobile Orders Analysis - Prepaid, Postpaid, Conversions, Fixed Internet (HFC/DSL/IMS) & Hub TV

import { NextRequest, NextResponse } from 'next/server';
import { executeQueryWithTimeout } from '@/lib/db/oracle-client';

const DB_ID = 'DC-PROD-CUST';
const QUERY_TIMEOUT = 120000; // 120 seconds (2 minutes)

interface OrderStatusCount {
  ORDER_STATUS_ID: number;
  ORDER_COUNT: number;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get('type') || 'prepaid';
  const daysParam = searchParams.get('days') || '1';
  const days = Math.min(Math.max(parseInt(daysParam), 1), 60); // Between 1 and 60 days

  try {
    console.log(`📊 Order-Preview API: Fetching ${type} orders for ${days} day(s)...`);
    
    let sql = '';
    
    if (type === 'prepaid') {
      // Mobile Orders - Prepaid (User's query)
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('MobileFX2TP', 'UTS_MobConnect')
          AND PRIMARY_OFFER_ID IN (
            51000058,51000081,51000492,51000087,51008695,51009210,51013184,51011194,
            51000556,51005561,51013614,51015687,51015323,51015715,51015712,51002771,
            51000074,51000098,51000115,51000131,51002765,51011239,51000452,51000518,
            51000534,51015676,51015683,51015707,51015711,51015717,51005495,51000100,
            51000725,51012547,51015325,51015679,51015682,51015718,51002481,51005585,
            51000073,51000164,51002763,51003218,51013616,51015709,51015714,51000088,
            51000128,51013613,51015708,51015716,51001918,51001949,51000055,51000056,
            51000162,51002764,51000075,51013186,51012952,51003509,51015710,51001982,
            51013183,51005595,51013166,51000060,51000463,51013615,51000596,51000635,
            51000723,51008696,51015321,51015680,51015681,51001991,51005562,51005594,
            51013185,51000118,51016418,51007681
          )
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    } else if (type === 'postpaid') {
      // Mobile Orders - Postpaid (Coming soon)
      return NextResponse.json({
        success: false,
        error: 'Postpaid view coming soon',
        orders: [],
        total: 0,
        queryTime: 0,
      });
    } else if (type === 'conversions') {
      // Plan Conversions (Coming soon)
      return NextResponse.json({
        success: false,
        error: 'Conversions view coming soon',
        orders: [],
        total: 0,
        queryTime: 0,
      });
    } else if (type === 'hfc') {
      // DC-Fixed Internet (HFC)
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('HFC_InternetConn')
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    } else if (type === 'dsl') {
      // DC-Fixed Internet (DSL)
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('UTS_DSLConnect')
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    } else if (type === 'hubtv') {
      // DC-Flow Hub TV
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('HUB_TVConnect')
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    } else if (type === 'ims') {
      // DC-Fixed-IMS
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('IMS_FixConnect')
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    } else if (type === 'tvanu') {
      // Flow TV ANU
      sql = `
        SELECT 
          ORDER_STATUS_ID,
          COUNT(*) as ORDER_COUNT
        FROM CBS_OWNER.ORD_SERVICE_ORDER
        WHERE SERVICE_ORDER_TYPE_ID = 10
          AND TRUNC(CREATE_DT) >= TRUNC(SYSDATE - ${days})
          AND IS_SERVICE_LEVEL = 1
          AND WP_PROCESS_ID IN ('HFC_TVConnect_AG')
        GROUP BY ORDER_STATUS_ID
        ORDER BY ORDER_STATUS_ID
      `;
    }

    const queryStart = Date.now();
    const { rows } = await executeQueryWithTimeout<OrderStatusCount>(
      DB_ID,
      sql,
      {},
      QUERY_TIMEOUT
    );

    const orders = rows || [];
    const total = orders.reduce((sum, item) => sum + item.ORDER_COUNT, 0);
    const queryTime = Date.now() - queryStart;

    console.log(`✅ Order-Preview (${type}, ${days}d): Retrieved ${orders.length} status groups, ${total} total orders in ${queryTime}ms`);

    return NextResponse.json({
      success: true,
      orders,
      total,
      queryTime,
    });
  } catch (error: any) {
    console.error('❌ Order-Preview API Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch order preview data', 
        details: error?.message || 'Unknown error',
        orders: [],
        total: 0,
        queryTime: 0,
      },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;
