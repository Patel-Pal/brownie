import { ORDER_STATUSES, ORDER_TYPES, PAYMENT_METHODS, type OrderStatus, type OrderType, type PaymentMethod } from "@/constants/orders";
import { roundMoney } from "@/lib/billing";
import { connectDB } from "@/lib/mongodb";
import { rangeFilter, resolveSalesRange, type SalesPeriod } from "@/lib/sales-range";
import { Order, Payment } from "@/models";

export interface SalesSummaryDTO {
  period: SalesPeriod;
  generatedAt: string;
  orders: {
    /** Every order placed in the period, whatever its status. */
    placed: number;
    /** Paid and finished. */
    completed: number;
    /** Still in progress (new, confirmed, preparing or ready). */
    active: number;
    cancelled: number;
    rejected: number;
    byStatus: Record<OrderStatus, number>;
    byType: { type: OrderType; count: number; amount: number }[];
  };
  revenue: {
    total: number;
    paymentsCount: number;
    averageOrderValue: number;
    discountGiven: number;
    taxCollected: number;
  };
  payments: {
    method: PaymentMethod;
    count: number;
    amount: number;
    /** Share of total revenue, 0-100. */
    percentage: number;
  }[];
  waiters: { name: string; orders: number; amount: number }[];
}

interface CountAgg {
  _id: string;
  count: number;
}
interface AmountAgg extends CountAgg {
  amount: number;
}

/** Sales, order and payment-method totals for the admin dashboard. */
export async function getSalesSummary(period: SalesPeriod): Promise<SalesSummaryDTO> {
  await connectDB();
  const range = resolveSalesRange(period);

  const [statusRows, paymentRows, paidTotals, paidByType, paidByWaiter] = await Promise.all([
    // Orders by status, for orders placed in the period.
    Order.aggregate<CountAgg>([
      { $match: rangeFilter("placedAt", range) },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    // Money actually collected in the period, split by payment method.
    Payment.aggregate<AmountAgg>([
      { $match: rangeFilter("paidAt", range) },
      { $group: { _id: "$method", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
    ]),
    Order.aggregate<{ _id: null; discount: number; tax: number }>([
      { $match: { paymentStatus: "paid", ...rangeFilter("completedAt", range) } },
      { $group: { _id: null, discount: { $sum: "$discountAmount" }, tax: { $sum: "$taxAmount" } } },
    ]),
    Order.aggregate<AmountAgg>([
      { $match: { paymentStatus: "paid", ...rangeFilter("completedAt", range) } },
      { $group: { _id: "$orderType", count: { $sum: 1 }, amount: { $sum: "$totalAmount" } } },
    ]),
    Order.aggregate<AmountAgg>([
      { $match: { paymentStatus: "paid", ...rangeFilter("completedAt", range) } },
      { $group: { _id: "$waiterName", count: { $sum: 1 }, amount: { $sum: "$totalAmount" } } },
      { $sort: { amount: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const row of statusRows) {
    if (row._id in byStatus) byStatus[row._id as OrderStatus] = row.count;
  }
  const placed = ORDER_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);
  const active = byStatus.new + byStatus.confirmed + byStatus.preparing + byStatus.ready;

  const paymentsByMethod = new Map(paymentRows.map((row) => [row._id, row]));
  const totalRevenue = roundMoney(paymentRows.reduce((sum, row) => sum + row.amount, 0));
  const paymentsCount = paymentRows.reduce((sum, row) => sum + row.count, 0);

  // Every method is always listed, so the dashboard shows "0" instead of hiding it.
  const payments = PAYMENT_METHODS.map((method) => {
    const row = paymentsByMethod.get(method);
    const amount = roundMoney(row?.amount ?? 0);
    return {
      method,
      count: row?.count ?? 0,
      amount,
      percentage: totalRevenue > 0 ? Math.round((amount / totalRevenue) * 1000) / 10 : 0,
    };
  });

  const typeRows = new Map(paidByType.map((row) => [row._id, row]));

  return {
    period,
    generatedAt: new Date().toISOString(),
    orders: {
      placed,
      completed: byStatus.completed,
      active,
      cancelled: byStatus.cancelled,
      rejected: byStatus.rejected,
      byStatus,
      byType: ORDER_TYPES.map((type) => ({
        type,
        count: typeRows.get(type)?.count ?? 0,
        amount: roundMoney(typeRows.get(type)?.amount ?? 0),
      })),
    },
    revenue: {
      total: totalRevenue,
      paymentsCount,
      averageOrderValue: paymentsCount > 0 ? roundMoney(totalRevenue / paymentsCount) : 0,
      discountGiven: roundMoney(paidTotals[0]?.discount ?? 0),
      taxCollected: roundMoney(paidTotals[0]?.tax ?? 0),
    },
    payments,
    waiters: paidByWaiter.map((row) => ({ name: row._id, orders: row.count, amount: roundMoney(row.amount) })),
  };
}
