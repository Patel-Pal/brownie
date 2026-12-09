/** Date ranges for the admin sales overview. Days are India Standard Time (UTC+5:30, no DST). */
export const SALES_PERIODS = ["today", "yesterday", "7d", "30d", "all"] as const;
export type SalesPeriod = (typeof SALES_PERIODS)[number];

export const SALES_PERIOD_LABELS: Record<SalesPeriod, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  all: "All time",
};

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight (00:00 IST) of the IST calendar day that contains `date`, as an absolute instant. */
export function startOfIstDay(date: Date): Date {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

export interface SalesRange {
  /** Inclusive start, or null for no lower bound. */
  from: Date | null;
  /** Exclusive end, or null for no upper bound. */
  to: Date | null;
}

export function resolveSalesRange(period: SalesPeriod, now: Date = new Date()): SalesRange {
  const todayStart = startOfIstDay(now);
  switch (period) {
    case "today":
      return { from: todayStart, to: null };
    case "yesterday":
      return { from: new Date(todayStart.getTime() - DAY_MS), to: todayStart };
    case "7d":
      return { from: new Date(todayStart.getTime() - 6 * DAY_MS), to: null };
    case "30d":
      return { from: new Date(todayStart.getTime() - 29 * DAY_MS), to: null };
    case "all":
    default:
      return { from: null, to: null };
  }
}

/** Mongo match fragment for a date field, e.g. `{ placedAt: { $gte, $lt } }`; empty for "all". */
export function rangeFilter(field: string, range: SalesRange): Record<string, unknown> {
  const bounds: Record<string, Date> = {};
  if (range.from) bounds.$gte = range.from;
  if (range.to) bounds.$lt = range.to;
  return Object.keys(bounds).length > 0 ? { [field]: bounds } : {};
}
