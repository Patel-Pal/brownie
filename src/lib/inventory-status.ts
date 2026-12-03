export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeStockStatus(currentStock: number, minimumStock: number): StockStatus {
  if (currentStock <= 0) return "out_of_stock";
  if (currentStock <= minimumStock) return "low_stock";
  return "in_stock";
}

/** True when the expiry date is within `windowDays` from now (including already expired items). */
export function isExpiringSoon(
  expiryDate: Date | null | undefined,
  now: Date = new Date(),
  windowDays = 7
): boolean {
  if (!expiryDate) return false;
  return expiryDate.getTime() - now.getTime() <= windowDays * DAY_MS;
}
