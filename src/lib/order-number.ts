const IST_TIME_ZONE = "Asia/Kolkata";

/** Returns the calendar day in India Standard Time as YYMMDD, e.g. "261203". */
export function getIstDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${pick("year")}${pick("month")}${pick("day")}`;
}

/** Customer-facing order number, e.g. "BB-261203-007". Sequence resets daily (IST). */
export function formatOrderNumber(date: Date, sequence: number): string {
  return `BB-${getIstDayKey(date)}-${String(sequence).padStart(3, "0")}`;
}

/** Receipt number, e.g. "RC-261203-0042". */
export function formatReceiptNumber(date: Date, sequence: number): string {
  return `RC-${getIstDayKey(date)}-${String(sequence).padStart(4, "0")}`;
}

export function formatIstTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
