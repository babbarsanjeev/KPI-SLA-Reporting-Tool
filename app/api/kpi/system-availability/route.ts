// System Availability KPI API Route - JSON Storage
// Sanjeev Babbar - Amdocs
// Simple design: JSON file, auto-calculate availability from downtime

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';

const JSON_FILE_PATH = path.join(process.cwd(), 'data', 'system-availability-weekly.json');

function readData(): any {
  try {
    const content = fs.readFileSync(JSON_FILE_PATH, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error('❌ Error reading JSON:', error);
    throw new Error('Failed to read availability data');
  }
}

function writeData(data: any): void {
  try {
    const json = JSON.stringify(data, null, 2);
    const tmpFile = path.join(os.tmpdir(), `sa-weekly-${Date.now()}.json`);
    fs.writeFileSync(tmpFile, json, 'utf8');
    fs.copyFileSync(tmpFile, JSON_FILE_PATH);
    fs.unlinkSync(tmpFile);
  } catch (error) {
    console.error('❌ Error writing JSON:', error);
    throw new Error('Failed to write availability data');
  }
}

// Calculate availability percentage from downtime
function calculateAvailability(downtimeMinutes: number): number {
  const totalMinutes = 10080; // 7 days * 24 hours * 60 minutes
  if (downtimeMinutes === 0) return 100.00;
  const uptimeMinutes = totalMinutes - downtimeMinutes;
  return Math.round((uptimeMinutes / totalMinutes) * 10000) / 100;
}

// Determine SLA status
function getSLAStatus(availabilityPct: number): string {
  return availabilityPct >= 99.50 ? 'MET' : 'BREACH';
}

// Week boundaries: Sunday–Saturday (match existing JSON)
function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Generate week entries from a given Sunday up to and including the current week. */
function getWeeksFromUpToCurrent(fromStartDate: string, maxWeeks: number = 12): Array<{ weekNumber: number; weekLabel: string; startDate: string; endDate: string; month: string }> {
  const weeks: Array<{ weekNumber: number; weekLabel: string; startDate: string; endDate: string; month: string }> = [];
  const from = new Date(fromStartDate + 'T00:00:00Z');
  const now = new Date();
  let weekStart = new Date(from);
  weekStart.setUTCHours(0, 0, 0, 0);
  let weekNumber = 1;
  while (weekNumber <= maxWeeks) {
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
    const startStr = toYMD(weekStart);
    const endStr = toYMD(weekEnd);
    const month = startStr.slice(0, 7); // YYYY-MM
    weeks.push({
      weekNumber,
      weekLabel: `Week ${weekNumber}`,
      startDate: startStr,
      endDate: endStr,
      month,
    });
    if (weekEnd >= now) break;
    weekStart.setUTCDate(weekStart.getUTCDate() + 7);
    weekNumber++;
  }
  return weeks;
}

/** Merge stored weeks with generated weeks up to current so recent weeks always appear. */
function mergeWeeksUpToCurrent(storedWeeks: Array<{ startDate: string; endDate: string; weekNumber: number; weekLabel: string; month?: string }>): Array<{ weekNumber: number; weekLabel: string; startDate: string; endDate: string; month: string }> {
  const last = storedWeeks[storedWeeks.length - 1];
  if (!last) return [];
  const lastEnd = new Date(last.endDate + 'T23:59:59.999Z');
  const now = new Date();
  if (lastEnd >= now) return storedWeeks as Array<{ weekNumber: number; weekLabel: string; startDate: string; endDate: string; month: string }>;
  const nextSunday = new Date(last.endDate + 'T00:00:00Z');
  nextSunday.setUTCDate(nextSunday.getUTCDate() + 1);
  const fromStr = toYMD(nextSunday);
  const extended = getWeeksFromUpToCurrent(fromStr, 12);
  const baseNumber = storedWeeks.length;
  const merged = [
    ...storedWeeks.map((w: any) => ({
      weekNumber: w.weekNumber,
      weekLabel: w.weekLabel,
      startDate: w.startDate,
      endDate: w.endDate,
      month: w.month || w.startDate.slice(0, 7),
    })),
    ...extended.map((w, i) => ({
      ...w,
      weekNumber: baseNumber + i + 1,
      weekLabel: `Week ${baseNumber + i + 1}`,
    })),
  ];
  return merged;
}

// GET - Fetch weekly data for a site
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const site = searchParams.get('site');

    if (!site) {
      return NextResponse.json({
        success: false,
        error: 'Site parameter is required',
      }, { status: 400 });
    }

    console.log(`📂 Loading System Availability for site: ${site.toUpperCase()}`);
    
    const data = readData();
    const siteCode = site.toUpperCase();
    const siteData = data.sites[siteCode];

    if (!siteData) {
      return NextResponse.json({
        success: false,
        error: `Site ${siteCode} not found`,
      }, { status: 404 });
    }

    // Get ALL weeks: stored history + extend up to current week so recent weeks are always visible
    const allWeeks = mergeWeeksUpToCurrent(data.weeks || []);

    // Build infrastructure array
    const infrastructure = Object.values(siteData.components)
      .filter((comp: any) => comp.componentType === 'INFRASTRUCTURE')
      .map((comp: any) => ({
        componentId: comp.componentId,
        componentName: comp.componentName,
        componentCategory: comp.componentCategory,
        weeklyData: allWeeks.map((week: any) => {
          const weekData = comp.weeklyData[week.startDate] || {
            downtimeMinutes: 0,
            availabilityPct: 100,
            slaStatus: 'MET',
          };
          return {
            weekNumber: week.weekNumber,
            weekLabel: week.weekLabel,
            weekStartDate: week.startDate,
            weekEndDate: week.endDate,
            downtimeMinutes: weekData.downtimeMinutes,
            availabilityPct: weekData.availabilityPct,
            slaStatus: weekData.slaStatus,
          };
        })
      }));

    // Build applications array
    const applications = Object.values(siteData.components)
      .filter((comp: any) => comp.componentType === 'APPLICATION')
      .map((comp: any) => ({
        componentId: comp.componentId,
        componentName: comp.componentName,
        weeklyData: allWeeks.map((week: any) => {
          const weekData = comp.weeklyData[week.startDate] || {
            downtimeMinutes: 0,
            availabilityPct: 100,
            slaStatus: 'MET',
          };
          return {
            weekNumber: week.weekNumber,
            weekLabel: week.weekLabel,
            weekStartDate: week.startDate,
            weekEndDate: week.endDate,
            downtimeMinutes: weekData.downtimeMinutes,
            availabilityPct: weekData.availabilityPct,
            slaStatus: weekData.slaStatus,
          };
        })
      }));

    return NextResponse.json({
      success: true,
      data: {
        siteName: siteData.siteName,
        siteVersion: siteData.siteVersion,
        infrastructure,
        applications,
      },
    });
  } catch (error) {
    console.error('❌ System Availability API error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch data',
    }, { status: 500 });
  }
}

// PATCH - Update downtime and auto-calculate availability
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteCode, componentId, weekStartDate, downtimeMinutes } = body;
    
    console.log('📝 Recording downtime:', { siteCode, componentId, weekStartDate, downtimeMinutes });
    
    // Validate
    if (!siteCode || !componentId || !weekStartDate || downtimeMinutes === undefined) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields',
      }, { status: 400 });
    }
    
    const downtime = Number(downtimeMinutes);
    if (isNaN(downtime) || downtime < 0 || downtime > 10080) {
      return NextResponse.json({
        success: false,
        error: 'Invalid downtime (must be 0-10080 minutes)',
      }, { status: 400 });
    }
    
    // Read, update, write
    const data = readData();
    const site = data.sites[siteCode];
    
    if (!site || !site.components[componentId]) {
      return NextResponse.json({
        success: false,
        error: 'Site or component not found',
      }, { status: 404 });
    }
    
    const component = site.components[componentId];
    let weekData = component.weeklyData[weekStartDate];
    
    if (!weekData) {
      // Week might be dynamically generated by mergeWeeksUpToCurrent but not yet in the JSON.
      // Validate it belongs to a legitimate week range, then auto-create the entry.
      const allWeeks = mergeWeeksUpToCurrent(data.weeks || []);
      const matchedWeek = allWeeks.find((w: any) => w.startDate === weekStartDate);
      if (!matchedWeek) {
        return NextResponse.json({
          success: false,
          error: 'Week not found',
        }, { status: 404 });
      }
      // Initialize the week entry in the stored data
      component.weeklyData[weekStartDate] = {
        downtimeMinutes: 0,
        uptimeMinutes: 10080,
        availabilityPct: 100,
        slaStatus: 'MET',
        incidentCount: 0,
      };
      // Also add the week definition to data.weeks if not present
      if (!data.weeks.some((w: any) => w.startDate === weekStartDate)) {
        data.weeks.push({
          weekNumber: matchedWeek.weekNumber,
          weekLabel: matchedWeek.weekLabel,
          startDate: matchedWeek.startDate,
          endDate: matchedWeek.endDate,
          month: matchedWeek.month,
        });
        data.weeks.sort((a: any, b: any) => a.startDate.localeCompare(b.startDate));
      }
      weekData = component.weeklyData[weekStartDate];
    }
    
    // AUTO-CALCULATE availability
    const availabilityPct = calculateAvailability(downtime);
    const slaStatus = getSLAStatus(availabilityPct);
    const uptimeMinutes = 10080 - downtime;
    
    // Update
    weekData.downtimeMinutes = downtime;
    weekData.availabilityPct = availabilityPct;
    weekData.uptimeMinutes = uptimeMinutes;
    weekData.slaStatus = slaStatus;
    weekData.incidentCount = downtime > 0 ? 1 : 0;
    weekData.lastUpdated = new Date().toISOString();
    
    // Save
    writeData(data);
    
    console.log(`✅ Updated ${componentId}: ${downtime}min → ${availabilityPct}% (${slaStatus})`);
    
    return NextResponse.json({
      success: true,
      data: {
        component: {
          id: componentId,
          name: component.componentName,
          availabilityPct,
          downtimeMinutes: downtime,
          slaStatus,
        },
      },
    });
  } catch (error) {
    console.error('❌ Update error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update',
    }, { status: 500 });
  }
}
