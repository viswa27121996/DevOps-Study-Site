const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_WEEK = SECONDS_PER_DAY * 7;
const SECONDS_PER_30_DAYS = SECONDS_PER_DAY * 30;
const SECONDS_PER_YEAR = SECONDS_PER_DAY * 365;

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0s";
  let remaining = Math.round(totalSeconds);

  const days = Math.floor(remaining / SECONDS_PER_DAY);
  remaining -= days * SECONDS_PER_DAY;
  const hours = Math.floor(remaining / 3600);
  remaining -= hours * 3600;
  const minutes = Math.floor(remaining / 60);
  remaining -= minutes * 60;
  const seconds = remaining;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

  return parts.slice(0, 3).join(" ");
}

export interface DowntimeBudget {
  perYear: number;
  perMonth: number;
  perWeek: number;
  perDay: number;
}

/** Allowed downtime (in seconds) for a given SLO percentage, across common windows. */
export function calculateDowntimeBudget(sloPercent: number): DowntimeBudget {
  const failureFraction = Math.max(0, Math.min(100, 100 - sloPercent)) / 100;
  return {
    perYear: SECONDS_PER_YEAR * failureFraction,
    perMonth: SECONDS_PER_30_DAYS * failureFraction,
    perWeek: SECONDS_PER_WEEK * failureFraction,
    perDay: SECONDS_PER_DAY * failureFraction,
  };
}

export interface ErrorBudgetResult {
  sli: number;
  totalBudgetEvents: number;
  consumedEvents: number;
  remainingEvents: number;
  consumedPercent: number;
  remainingPercent: number;
  breached: boolean;
}

/**
 * Given an SLO (%) and observed traffic/failures over a window, compute the error budget in
 * "allowed failed events" terms rather than time — works for both time-based and request-based SLIs.
 */
export function calculateErrorBudget(
  sloPercent: number,
  totalEvents: number,
  failedEvents: number,
): ErrorBudgetResult {
  const allowedFailureFraction = Math.max(0, Math.min(100, 100 - sloPercent)) / 100;
  const totalBudgetEvents = totalEvents * allowedFailureFraction;
  const consumedEvents = Math.min(failedEvents, totalEvents);
  const remainingEvents = totalBudgetEvents - consumedEvents;
  const sli = totalEvents > 0 ? ((totalEvents - failedEvents) / totalEvents) * 100 : 100;
  const consumedPercent = totalBudgetEvents > 0 ? (consumedEvents / totalBudgetEvents) * 100 : 0;

  return {
    sli,
    totalBudgetEvents,
    consumedEvents,
    remainingEvents,
    consumedPercent,
    remainingPercent: 100 - consumedPercent,
    breached: consumedEvents > totalBudgetEvents,
  };
}
