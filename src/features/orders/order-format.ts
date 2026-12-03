import type { OrderItemDTO } from "@/types";

/** "2 x Hot Chocolate Brownie (500 ML), 1 x Biscoff (300 ML)" style summary for compact cards. */
export function summarizeItems(items: OrderItemDTO[], max = 3): string {
  const shown = items.slice(0, max).map((item) => `${item.quantity} x ${item.productName} (${item.variationName})`);
  const remaining = items.length - shown.length;
  return remaining > 0 ? `${shown.join(", ")} +${remaining} more` : shown.join(", ");
}

export function orderPlacementLabel(order: { orderType: string; tableNumber: string }): string {
  if (order.orderType !== "dine_in") return "Takeaway";
  // A table number is optional, so fall back to plain "Dine-in" instead of "Table ".
  return order.tableNumber ? `Table ${order.tableNumber}` : "Dine-in";
}
