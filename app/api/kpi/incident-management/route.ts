/**
 * Incident Management KPI API
 * Source: SCCD export (Reference data/SCCD*.csv) - automatically uses latest file
 * SLA: Sev1 1.5 HR | Sev2 2 Biz Days | Sev3 4 Biz Days | Sev4 6 Biz Days
 * Digital COE Gen AI Team
 */

import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import {
  parseDate,
  isWithinSla,
  getResolutionMetric,
  getSlaLabel,
  getSevLabel,
  getTargetDeliveryDate,
  startOfToday,
  businessHoursUntilTarget,
  BUSINESS_HOURS_PER_DAY,
  type SeverityLevel,
} from '@/lib/incident-sla';

/**
 * Get the latest SCCD*.csv file from Reference data folder
 */
async function getLatestSCCDFile(): Promise<string> {
  const referenceDataDir = path.join(process.cwd(), 'Reference data');
  
  try {
    const files = await fs.readdir(referenceDataDir);
    const sccdFiles = files.filter(f => f.startsWith('SCCD') && f.endsWith('.csv'));
    
    if (sccdFiles.length === 0) {
      throw new Error('No SCCD*.csv files found in Reference data/ folder');
    }
    
    // Sort by filename (SCCD format includes date) - latest first
    sccdFiles.sort((a, b) => b.localeCompare(a));
    
    const latestFile = sccdFiles[0];
    console.log('📂 [Incident Mgmt] Using SCCD file:', latestFile);
    
    return path.join(referenceDataDir, latestFile);
  } catch (error) {
    console.error('❌ Error finding SCCD file:', error);
    throw new Error('Failed to locate SCCD CSV file in Reference data/ folder');
  }
}

/** In-memory cache: 60s TTL so repeat loads (e.g. refresh) are instant */
const CACHE_TTL_MS = 60_000;
let cache: { data: Awaited<ReturnType<typeof buildFullResponse>>; expiresAt: number } | null = null;

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getDueTodayIncidents(incidents: IncidentRecord[]): IncidentRecord[] {
  const today = new Date();
  return incidents.filter((i) => {
    if (i.actualFinish || !i.targetDeliveryDate) return false;
    const status = i.status.toUpperCase().trim();
    if (status === 'PENDING' || status === 'SLAHOLD') return false; // Exclude awaiting statuses
    return isSameCalendarDay(new Date(i.targetDeliveryDate), today);
  });
}

function getDueTomorrowIncidents(incidents: IncidentRecord[]): IncidentRecord[] {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return incidents.filter((i) => {
    if (i.actualFinish || !i.targetDeliveryDate) return false;
    const status = i.status.toUpperCase().trim();
    if (status === 'PENDING' || status === 'SLAHOLD') return false; // Exclude awaiting statuses
    return isSameCalendarDay(new Date(i.targetDeliveryDate), tomorrow);
  });
}

async function buildFullResponse(): Promise<{
  incidents: IncidentRecord[];
  summary: ReturnType<typeof buildSummary>;
  bySeverity: ReturnType<typeof getBySeverity>;
  byStatus: ReturnType<typeof getByStatus>;
  byOwner: ReturnType<typeof getByOwner>;
  atRiskIncidents: IncidentRecord[];
  dueTodayIncidents: IncidentRecord[];
  dueTomorrowIncidents: IncidentRecord[];
  sccdFilename: string;
}> {
  const csvPath = await getLatestSCCDFile();
  const sccdFilename = path.basename(csvPath);
  const fileContent = await fs.readFile(csvPath, 'utf8');
  const rawRows: Record<string, string>[] = [];

  if (isHtmlContent(fileContent)) {
    rawRows.push(...parseHtmlTable(fileContent));
    if (rawRows.length === 0) {
      const sheetRef = getExcelFramesetSheetPath(fileContent);
      if (sheetRef) {
        const sheetPath = path.join(path.dirname(csvPath), sheetRef);
        try {
          const sheetContent = await fs.readFile(sheetPath, 'utf8');
          rawRows.push(...parseHtmlTable(sheetContent));
        } catch {
          throw new Error(
            `SCCD file is an Excel "Web Page" export. The data is in ${sheetRef}, which was not found. ` +
              `Either place the "${sheetRef}" file (and folder) next to SCCD24Feb_extract.csv, or re-export from Excel as "CSV (Comma delimited)" and replace the file.`
          );
        }
      }
    }
  } else {
    const lines = fileContent.split(/\r?\n/).filter((l) => l.length > 0);
    if (lines.length >= 2) {
      const headerLine = lines[0];
      const headers = parseCSVLine(headerLine);
      for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        const row = normalizeRow(headers, values);
        if (row && row['Record']) rawRows.push(row);
      }
    }
  }

  if (rawRows.length === 0) {
    return {
      incidents: [],
      summary: buildSummary([]),
      bySeverity: [],
      byStatus: [],
      byOwner: [],
      atRiskIncidents: [],
      dueTodayIncidents: [],
      dueTomorrowIncidents: [],
      sccdFilename,
    };
  }

  const incidents: IncidentRecord[] = [];
  const seen = new Set<string>();
  const now = new Date();

  for (const row of rawRows) {
    if (seen.has(row['Record'])) continue;
    seen.add(row['Record']);

    const priority = row['Priority'] ? parseInt(row['Priority'], 10) : 0;
    const severity = priority >= 1 && priority <= 5 ? (priority as SeverityLevel) : 3;
    const reportedDate = parseDate(row['Reported Date'] || row['Target Start']);
    const actualFinish = parseDate(row['Actual Finish']); // only real resolution date; never use Target Finish
    const effectiveReportedDate =
      reportedDate || (actualFinish || startOfToday());
    const reportedDateIsFallback = !reportedDate;
    const assignedDateIso = effectiveReportedDate
      ? effectiveReportedDate.toISOString()
      : null;

    const targetDeliveryDate = getTargetDeliveryDate(severity, effectiveReportedDate);
    const status = (row['Status'] || '').toUpperCase().trim();
    const isAwaiting = status === 'PENDING' || status === 'SLAHOLD';
    
    const withinSla =
      actualFinish !== null
        ? isWithinSla(severity, effectiveReportedDate, actualFinish)
        : isAwaiting
          ? null // Pending/SLA Hold = Awaiting (not counted as breach)
          : targetDeliveryDate && now > targetDeliveryDate
            ? false
            : null;
    const resolution = getResolutionMetric(
      severity,
      effectiveReportedDate,
      actualFinish
    );
    let resolutionDisplay = '-';
    let resolutionHours: number | null = null;
    let resolutionBusinessDays: number | null = null;
    if (resolution) {
      if (resolution.unit === 'hours') {
        resolutionHours = Math.round(resolution.value * 10) / 10;
        resolutionDisplay = `${resolutionHours}h`;
      } else {
        resolutionBusinessDays = resolution.value;
        resolutionDisplay = `${resolution.value} biz days`;
      }
    }

    const targetDeliveryDateIso = targetDeliveryDate
      ? targetDeliveryDate.toISOString()
      : null;
    const calendarHours =
      targetDeliveryDate && !actualFinish
        ? (targetDeliveryDate.getTime() - now.getTime()) / (1000 * 60 * 60)
        : null;
    const bizHours =
      targetDeliveryDate && !actualFinish
        ? businessHoursUntilTarget(targetDeliveryDate, now)
        : null;

    incidents.push({
      record: row['Record'],
      class: row['Class'],
      description: row['Description'],
      owner: row['Owner'] || '',
      ownerGroup: row['Owner Group'] || '',
      priority: row['Priority'],
      reportedDate: row['Reported Date'] || null,
      targetStart: row['Target Start'] || null,
      targetFinish: row['Target Finish'] || null,
      actualFinish: row['Actual Finish'] || null,
      assignedDate: assignedDateIso,
      targetDeliveryDate: targetDeliveryDateIso,
      createdBy: row['Created By'],
      reportedBy: row['Reported By'],
      status: row['Status'] || '',
      severity,
      severityLabel: getSevLabel(severity),
      slaTarget: getSlaLabel(severity),
      withinSla,
      resolutionHours,
      resolutionBusinessDays,
      resolutionDisplay,
      hoursUntilTarget:
        calendarHours !== null ? Math.round(calendarHours * 10) / 10 : null,
      businessHoursUntilTarget:
        bizHours !== null ? Math.round(bizHours * 10) / 10 : null,
      reportedDateIsFallback: reportedDateIsFallback || undefined,
    });
  }

  const summary = buildSummary(incidents);
  const bySeverity = getBySeverity(incidents);
  const byStatus = getByStatus(incidents);
  const byOwner = getByOwner(incidents);
  const atRiskIncidents = getAtRiskIncidents(incidents, 7);
  const dueTodayIncidents = getDueTodayIncidents(incidents);
  const dueTomorrowIncidents = getDueTomorrowIncidents(incidents);

  return {
    incidents,
    summary,
    bySeverity,
    byStatus,
    byOwner,
    atRiskIncidents,
    dueTodayIncidents,
    dueTomorrowIncidents,
    sccdFilename,
  };
}

export interface IncidentRecord {
  record: string;
  class: string;
  description: string;
  owner: string;
  ownerGroup: string;
  priority: string;
  reportedDate: string | null;
  targetStart: string | null;
  targetFinish: string | null;
  actualFinish: string | null;
  assignedDate: string | null;
  targetDeliveryDate: string | null;
  createdBy: string;
  reportedBy: string;
  status: string;
  severity: number;
  severityLabel: string;
  slaTarget: string;
  withinSla: boolean | null;
  resolutionHours: number | null;
  resolutionBusinessDays: number | null;
  resolutionDisplay: string;
  /** Calendar hours until target (legacy); prefer businessHoursUntilTarget for display. */
  hoursUntilTarget: number | null;
  /** Business hours until target (9h per business day). Use for "Hours left" display. */
  businessHoursUntilTarget: number | null;
  /** True when Reported Date was missing and a fallback (today or actual finish) was used for SLA/target */
  reportedDateIsFallback?: boolean;
}

function parseCSVLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (inQuotes) {
      cur += c;
    } else if (c === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur.trim());
  return out;
}

const SR_ID_REGEX = /^SR\d+$/i;

const HTML_TABLE_KEYS = [
  'Record',
  'Class',
  'Description',
  'Owner',
  'Owner Group',
  'Priority',
  'Reported Date',
  'Target Start',
  'Target Finish',
  'Actual Finish',
  'Created By',
  'Reported By',
  'Status',
];

function decodeHtmlEntity(s: string): string {
  return s
    .replace(/\s+/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#040;/g, '(')
    .replace(/&#041;/g, ')')
    .trim();
}

/** Parse Excel-saved-as-HTML table into rows with same keys as CSV path. */
function parseHtmlTable(html: string): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch;
  let isHeader = true;
  while ((trMatch = trRegex.exec(html)) !== null) {
    const trContent = trMatch[1];
    const tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    const cells: string[] = [];
    let tdMatch;
    while ((tdMatch = tdRegex.exec(trContent)) !== null) {
      cells.push(decodeHtmlEntity(tdMatch[1].replace(/<[^>]+>/g, '')));
    }
    if (cells.length === 0) continue;
    if (isHeader) {
      isHeader = false;
      if (cells.some((c) => /^Record$/i.test(c))) continue;
    }
    if (cells.length >= 13 && SR_ID_REGEX.test(cells[0]?.trim() ?? '')) {
      const row: Record<string, string> = {};
      HTML_TABLE_KEYS.forEach((key, i) => {
        row[key] = (cells[i] ?? '').trim();
      });
      row['Status'] = inferStatusFromRow(cells, row['Status'] || '');
      rows.push(row);
    }
  }
  return rows;
}

function isHtmlContent(content: string): boolean {
  const t = content.trim();
  return t.includes('<html') || t.includes('<table') || (t.startsWith('<') && t.includes('<td'));
}

/** Extract referenced sheet path from Excel "Save as Web Page" frameset (e.g. 25330171_files/sheet001.htm). */
function getExcelFramesetSheetPath(html: string): string | null {
  const m = html.match(/WorksheetSource\s+HRef="([^"]+)"/i) || html.match(/frame\s+src="([^"]*sheet\d*\.htm[^"]*)"/i);
  return m ? m[1].trim() : null;
}

/** Known status values from SCCD – used to infer status when column is misaligned */
const KNOWN_STATUSES = new Set([
  'INPROG',
  'IN PROGRESS',
  'QUEUED',
  'PENDING',
  'SLAHOLD',
  'COMPLETED',
  'CLOSED',
  'RESOLVED',
  'CANCELLED',
  'TO BE OBTAINED',
]);

function looksLikeStatus(s: string): boolean {
  const u = String(s).trim().toUpperCase();
  if (!u) return false;
  if (KNOWN_STATUSES.has(u)) return true;
  if (/^(INPROG|QUEUED|PENDING|SLAHOLD|COMPLETE|CLOSED|RESOLV|CANCEL)/i.test(u)) return true;
  return false;
}

function inferStatusFromRow(values: string[], alignedStatus: string): string {
  if (alignedStatus && looksLikeStatus(alignedStatus)) return alignedStatus.trim();
  for (const v of values) {
    const t = String(v || '').trim();
    if (t && looksLikeStatus(t)) return t;
  }
  return alignedStatus || 'Open';
}

function normalizeRow(headers: string[], values: string[]): Record<string, string> | null {
  const recordIdx = values.findIndex((v) => SR_ID_REGEX.test(String(v).trim()));
  if (recordIdx < 0) return null;
  const rec: Record<string, string> = {};
  const keys = [
    'Record',
    'Class',
    'Description',
    'Owner',
    'Owner Group',
    'Priority',
    'Reported Date',
    'Target Start',
    'Target Finish',
    'Actual Finish',
    'Created By',
    'Reported By',
    'Status',
  ];
  for (let i = 0; i < keys.length && recordIdx + i < values.length; i++) {
    rec[keys[i]] = String(values[recordIdx + i] || '').trim();
  }
  rec['Status'] = inferStatusFromRow(values, rec['Status'] || '');
  return rec;
}

export async function GET() {
  try {
    const now = Date.now();
    if (cache && cache.expiresAt > now) {
      return NextResponse.json(
        { success: true, data: cache.data },
        { headers: { 'Cache-Control': 'private, max-age=30' } }
      );
    }

    let data: Awaited<ReturnType<typeof buildFullResponse>>;
    try {
      data = await buildFullResponse();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('ENOENT') || msg.includes('no such file') || msg.includes('No SCCD')) {
        return NextResponse.json(
          {
            success: false,
            error:
              'SCCD data file not found. Please ensure at least one SCCD*.csv file exists in the Reference data/ folder (e.g., SCCD02Mar_extract.csv)',
          },
          { status: 404 }
        );
      }
      throw err;
    }

    cache = { data, expiresAt: now + CACHE_TTL_MS };

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'private, max-age=30' } }
    );
  } catch (err) {
    console.error('Incident Management API error:', err);
    const msg = err instanceof Error ? err.message : String(err);
    const isDataExportError = msg.includes('Excel') || msg.includes('Web Page') || msg.includes('re-export');
    return NextResponse.json(
      {
        success: false,
        error: msg || 'Failed to load incident data',
      },
      { status: isDataExportError ? 400 : 500 }
    );
  }
}

function buildSummary(incidents: IncidentRecord[]) {
  const withSla = incidents.filter((i) => i.withinSla === true);
  const breach = incidents.filter((i) => i.withinSla === false);
  const openOrNa = incidents.filter((i) => i.withinSla === null);
  const total = incidents.length;
  const resolved = incidents.filter(
    (i) => i.actualFinish && (i.status === 'INPROG' || i.status === 'QUEUED' ? false : true)
  ).length;
  const withResolvedSla = incidents.filter((i) => i.actualFinish && i.withinSla !== null);
  const slaPercent =
    withResolvedSla.length > 0
      ? Math.round((withSla.length / withResolvedSla.length) * 1000) / 10
      : null; // N/A when no resolved incidents

  return {
    totalIncidents: total,
    withinSla: withSla.length,
    breach: breach.length,
    openOrNa: openOrNa.length,
    slaPercent,
    resolvedCount: resolved,
  };
}

function getBySeverity(incidents: IncidentRecord[]) {
  const map = new Map<number, { total: number; withinSla: number; breach: number; open: number }>();
  for (const i of incidents) {
    const s = map.get(i.severity) || { total: 0, withinSla: 0, breach: 0, open: 0 };
    s.total++;
    if (i.withinSla === true) s.withinSla++;
    else if (i.withinSla === false) s.breach++;
    else s.open++;
    map.set(i.severity, s);
  }
  return [1, 2, 3, 4, 5]
    .filter((sev) => map.has(sev))
    .map((sev) => ({
      severity: sev,
      label: getSevLabel(sev),
      slaTarget: getSlaLabel(sev),
      ...map.get(sev)!,
    }));
}

function getByStatus(incidents: IncidentRecord[]) {
  const map = new Map<string, number>();
  for (const i of incidents) {
    const s = i.status || 'Unknown';
    map.set(s, (map.get(s) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);
}

function getByOwner(incidents: IncidentRecord[]) {
  const map = new Map<string, { total: number; breach: number; withinSla: number; open: number }>();
  for (const i of incidents) {
    const owner = i.owner || 'Unassigned';
    const s = map.get(owner) || { total: 0, breach: 0, withinSla: 0, open: 0 };
    s.total++;
    if (i.withinSla === true) s.withinSla++;
    else if (i.withinSla === false) s.breach++;
    else s.open++;
    map.set(owner, s);
  }
  return Array.from(map.entries())
    .map(([owner, counts]) => ({ owner, ...counts }))
    .sort((a, b) => b.total - a.total);
}

/** At-risk = open incidents with target in the past or within 2 business days (18 business hours).
 * Excludes PENDING and SLAHOLD statuses (those are "awaiting", not at risk of breach).
 */
const AT_RISK_BUSINESS_HOURS_THRESHOLD = 2 * BUSINESS_HOURS_PER_DAY; // 18 biz hrs

function getAtRiskIncidents(incidents: IncidentRecord[], limit: number): IncidentRecord[] {
  // Exclude PENDING and SLAHOLD - these are "awaiting" status, not actual risk
  const open = incidents.filter((i) => {
    if (i.actualFinish || parseDate(i.actualFinish)) return false;
    const status = i.status.toUpperCase().trim();
    return status !== 'PENDING' && status !== 'SLAHOLD';
  });
  
  const withTarget = open.filter((i) => i.targetDeliveryDate !== null);
  const noReportedDate = open.filter((i) => !i.reportedDate || !parseDate(i.reportedDate));
  
  // Sort by business hours left (soonest to breach first); fallback to calendar hours for ordering
  const sorted = [...withTarget].sort((a, b) => {
    const ah = a.businessHoursUntilTarget ?? a.hoursUntilTarget ?? Infinity;
    const bh = b.businessHoursUntilTarget ?? b.hoursUntilTarget ?? Infinity;
    return ah - bh;
  });
  
  const atRisk = sorted.filter(
    (i) => (i.businessHoursUntilTarget ?? i.hoursUntilTarget ?? Infinity) <= AT_RISK_BUSINESS_HOURS_THRESHOLD
  );
  
  const result: IncidentRecord[] = [...atRisk];
  const added = new Set(result.map((r) => r.record));
  
  for (const next of noReportedDate) {
    if (result.length >= limit) break;
    if (!added.has(next.record)) {
      result.push(next);
      added.add(next.record);
    }
  }
  
  return result.slice(0, limit);
}
