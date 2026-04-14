/**
 * Incident Management SLA definitions
 * Digital COE Gen AI Team
 * SLA: Sev1 1.5 HR | Sev2 2 Biz Days | Sev3 4 Biz Days | Sev4 6 Biz Days
 * Business day = 9 hours (e.g. 09:00–18:00); all "hours left" use business hours.
 */

/** Hours per business day (9) for SLA and "hours left" calculations */
export const BUSINESS_HOURS_PER_DAY = 9;

/** Business day start hour (0–23) and end hour (exclusive): 9am–6pm = 9 hours */
export const BUSINESS_DAY_START_HOUR = 9;
export const BUSINESS_DAY_END_HOUR = 18;

export const INCIDENT_SLA_HOURS: Record<number, number> = {
  1: 1.5,
  2: 2 * 24, // 2 business days → treat as 48h for same-day comparison when time not available
  3: 4 * 24,
  4: 4 * 24,
  5: 6 * 24,
};

export const INCIDENT_SLA_BUSINESS_DAYS: Record<number, number> = {
  1: 0, // Sev1 uses hours only
  2: 2,
  3: 4,
  4: 6,
  5: 6,
};

export type SeverityLevel = 1 | 2 | 3 | 4 | 5;

export function getSlaLabel(severity: number): string {
  switch (severity) {
    case 1:
      return '1.5 HR';
    case 2:
      return '2 Business Days';
    case 3:
      return '4 Business Days';
    case 4:
      return '6 Business Days';
    case 5:
      return '6 Business Days';
    default:
      return 'N/A';
  }
}

export function getSevLabel(severity: number): string {
  if (severity >= 1 && severity <= 5) return `Sev${severity}`;
  return `Sev${severity}`;
}

/** Add business days to a date (excludes weekends) */
export function addBusinessDays(date: Date, days: number): Date {
  const d = new Date(date);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d;
}

/** Count business days between two dates (start exclusive, end inclusive logic: days to resolve) */
export function businessDaysBetween(start: Date, end: Date): number {
  const d = new Date(start);
  let count = 0;
  while (d <= end) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) count++;
    d.setDate(d.getDate() + 1);
  }
  return count;
}

/** Hours between two dates */
export function hoursBetween(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}

/** Start of current day (local time) – used as fallback when reported date is missing */
export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Parse date string (multiple formats) */
export function parseDate(s: string | null | undefined): Date | null {
  if (!s || typeof s !== 'string') return null;
  const t = s.trim();
  if (!t) return null;
  const d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
}

/** Check if incident is within SLA. Severity 1 = 1.5h; 2,3,4,5 = business days. */
export function isWithinSla(
  severity: number,
  reportedDate: Date | null,
  actualFinishDate: Date | null
): boolean | null {
  if (!reportedDate || !actualFinishDate) return null;
  if (actualFinishDate < reportedDate) return false;

  if (severity === 1) {
    const hours = hoursBetween(reportedDate, actualFinishDate);
    return hours <= INCIDENT_SLA_HOURS[1];
  }

  const bizDays = businessDaysBetween(reportedDate, actualFinishDate);
  const allowed = INCIDENT_SLA_BUSINESS_DAYS[severity] ?? INCIDENT_SLA_BUSINESS_DAYS[5];
  return bizDays <= allowed;
}

/** Resolution time in hours (for Sev1) or business days (for others) */
export function getResolutionMetric(
  severity: number,
  reportedDate: Date | null,
  actualFinishDate: Date | null
): { value: number; unit: 'hours' | 'business_days' } | null {
  if (!reportedDate || !actualFinishDate) return null;
  if (severity === 1) {
    return { value: hoursBetween(reportedDate, actualFinishDate), unit: 'hours' };
  }
  return {
    value: businessDaysBetween(reportedDate, actualFinishDate),
    unit: 'business_days',
  };
}

/** Target delivery date from reported date per SLA. Sev1: +1.5h; Sev2–5: +N business days. */
export function getTargetDeliveryDate(
  severity: number,
  reportedDate: Date | null
): Date | null {
  if (!reportedDate) return null;
  if (severity === 1) {
    const d = new Date(reportedDate.getTime() + INCIDENT_SLA_HOURS[1] * 60 * 60 * 1000);
    return d;
  }
  const days = INCIDENT_SLA_BUSINESS_DAYS[severity] ?? INCIDENT_SLA_BUSINESS_DAYS[5];
  return addBusinessDays(reportedDate, days);
}

/** For open incidents: calendar hours until target (negative = overdue). Prefer businessHoursUntilTarget for display. */
export function hoursUntilTarget(
  targetDeliveryDate: Date | null,
  asOf: Date = new Date()
): number | null {
  if (!targetDeliveryDate) return null;
  return (targetDeliveryDate.getTime() - asOf.getTime()) / (1000 * 60 * 60);
}

/**
 * Business hours between two timestamps (9 hours per business day, weekdays only).
 * Assumes business window 09:00–18:00. Returns negative if end < start.
 */
const MS_PER_MIN = 1000 * 60;
const MS_PER_HOUR = 1000 * 60 * 60;

export function businessHoursBetween(
  start: Date,
  end: Date,
  startHour: number = BUSINESS_DAY_START_HOUR,
  endHour: number = BUSINESS_DAY_END_HOUR
): number {
  const sign = end >= start ? 1 : -1;
  const [t0, t1] = end >= start ? [start, end] : [end, start];
  let totalMinutes = 0;
  const d = new Date(t0);
  const t1Ms = t1.getTime();
  const dayLenMs = (endHour - startHour) * MS_PER_HOUR;

  while (d.getTime() <= t1Ms) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      const dayStartMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), startHour, 0, 0, 0).getTime();
      const dayEndMs = dayStartMs + dayLenMs;
      const segmentStart = Math.max(d.getTime(), dayStartMs);
      const segmentEnd = Math.min(t1Ms, dayEndMs);
      if (segmentEnd > segmentStart) {
        totalMinutes += (segmentEnd - segmentStart) / MS_PER_MIN;
      }
      if (t1Ms <= dayEndMs) break;
    }
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
  }
  const hours = Math.min(totalMinutes / 60, (t1Ms - t0.getTime()) / MS_PER_HOUR);
  return sign * (Math.round(hours * 100) / 100);
}

/**
 * Business hours until target (from asOf to target). Uses 9 hours per business day.
 * Negative = overdue. Use this for "Hours left" display instead of calendar hours.
 */
export function businessHoursUntilTarget(
  targetDeliveryDate: Date | null,
  asOf: Date = new Date(),
  startHour: number = BUSINESS_DAY_START_HOUR,
  endHour: number = BUSINESS_DAY_END_HOUR
): number | null {
  if (!targetDeliveryDate) return null;
  return businessHoursBetween(asOf, targetDeliveryDate, startHour, endHour);
}

/** Format business hours for display: e.g. "14.4 biz hrs" or "2.1 biz days" (optional). */
export function formatBusinessHoursLeft(businessHours: number | null): string {
  if (businessHours === null) return '–';
  const h = Math.round(businessHours * 10) / 10;
  if (h < 0) return `${Math.abs(h).toFixed(1)} biz hrs overdue`;
  return `${h} biz hrs`;
}
