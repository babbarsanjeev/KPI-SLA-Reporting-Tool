// KPI Calculations API - Live calculation details with Overall Score breakdown
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

import { NextRequest, NextResponse } from 'next/server';
import { KPI_DEFINITIONS } from '@/data/kpi-definitions';

export async function GET(request: NextRequest) {
  try {
    // Fetch all KPI values from dashboard
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:4000';
    const dashboardUrl = request.nextUrl.origin + '/api/dashboard';
    
    const dashboardResponse = await fetch(dashboardUrl, {
      cache: 'no-store',
    });
    
    if (!dashboardResponse.ok) {
      throw new Error('Failed to fetch dashboard data');
    }
    
    const dashboardData = await dashboardResponse.json();
    const kpiValues = dashboardData.kpiValues || [];
    
    // Calculate overall score with detailed breakdown
    let totalWeight = 0;
    let weightedScore = 0;
    const breakdown: any[] = [];
    
    console.log(`\n📊 OVERALL SCORE CALCULATION DEBUG:`);
    console.log(`Total KPIs in definitions: ${KPI_DEFINITIONS.length}`);
    console.log(`Total KPIs received from dashboard: ${kpiValues.length}`);
    
    const missingKPIs: string[] = [];
    
    KPI_DEFINITIONS.forEach(definition => {
      const currentKPI = kpiValues.find((v: any) => v.kpiId === definition.id);
      if (!currentKPI) {
        console.warn(`❌ KPI MISSING: ${definition.shortName} (${definition.id}) - Weight: ${definition.weight}`);
        missingKPIs.push(`${definition.shortName} (weight ${definition.weight})`);
        return;
      }
      
      console.log(`✓ ${definition.shortName}: ${currentKPI.currentValue}% - ${currentKPI.status} - Weight: ${definition.weight}`);
      totalWeight += definition.weight;
      
      // Convert status to score
      let score = 0;
      switch (currentKPI.status) {
        case 'excellent': score = 100; break;
        case 'good': score = 85; break;
        case 'warning': score = 65; break;
        case 'critical': score = 40; break;
        default: score = 0;
      }
      
      const weighted = score * definition.weight;
      weightedScore += weighted;
      
      breakdown.push({
        kpiId: definition.id,
        kpiName: definition.shortName,
        currentValue: currentKPI.currentValue,
        status: currentKPI.status,
        statusLabel: currentKPI.status.charAt(0).toUpperCase() + currentKPI.status.slice(1),
        score: score,
        weight: definition.weight,
        weightedScore: weighted,
      });
    });
    
    const overallScore = totalWeight > 0 ? Math.round(weightedScore / totalWeight) : 0;
    
    console.log(`\n🎯 CALCULATION RESULT:`);
    console.log(`   Total Weighted Score: ${Math.round(weightedScore)}`);
    console.log(`   Total Weight: ${totalWeight} (Expected: 140 for all 15 KPIs)`);
    console.log(`   Overall Score: ${overallScore}`);
    console.log(`   Missing ${missingKPIs.length} KPIs${missingKPIs.length > 0 ? ': ' + missingKPIs.join(', ') : ''}\n`);
    
    // Determine overall status
    let overallStatus = 'good';
    if (overallScore >= 95) overallStatus = 'excellent';
    else if (overallScore >= 80) overallStatus = 'good';
    else if (overallScore >= 65) overallStatus = 'warning';
    else overallStatus = 'critical';

    return NextResponse.json({
      success: true,
      overallScore,
      overallStatus,
      totalWeight,
      totalWeightedScore: Math.round(weightedScore),
      breakdown,
      missingKPIs: missingKPIs,
      expectedTotalWeight: 140,
      kpisLoaded: breakdown.length,
      kpisExpected: 15,
      calculation: {
        formula: 'Σ(KPI Score × KPI Weight) ÷ Σ(All Weights)',
        numerator: Math.round(weightedScore),
        denominator: totalWeight,
        result: overallScore,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('❌ Calculations API Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        overallScore: 0,
        breakdown: [],
      },
      { status: 500 }
    );
  }
}
