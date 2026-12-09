"use client";

import { useState } from "react";
import { Alert, Button, Skeleton, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Banknote, CheckCircle2, CreditCard, Landmark, Receipt, RefreshCw, Smartphone, Wallet } from "lucide-react";
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from "@/constants/orders";
import { useOrderRealtime } from "@/hooks/useOrderRealtime";
import { apiRequest } from "@/lib/api-client";
import { SALES_PERIODS, SALES_PERIOD_LABELS, type SalesPeriod } from "@/lib/sales-range";
import type { SalesSummaryDTO } from "@/services/analytics.service";
import { formatCurrency } from "@/utils/format";

const METHOD_ICONS: Record<PaymentMethod, typeof Banknote> = {
  cash: Banknote,
  upi: Smartphone,
  card: CreditCard,
  other: Wallet,
};

const METHOD_BAR_COLORS: Record<PaymentMethod, string> = {
  cash: "bg-emerald-600",
  upi: "bg-sky-600",
  card: "bg-violet-600",
  other: "bg-stone-500",
};

function StatCard({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#8F4E22]">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold text-[#24140D]">{value}</p>
      <p className="mt-1 text-xs text-[#6E5547]">{hint}</p>
    </div>
  );
}

/** Orders done, revenue and cash / UPI / card split for the admin dashboard. Updates live when orders are paid. */
export function SalesOverview() {
  const [period, setPeriod] = useState<SalesPeriod>("today");

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    // Starts with "orders" so the order socket events refresh these numbers automatically.
    queryKey: ["orders", "analytics", period],
    queryFn: async () =>
      (await apiRequest<{ summary: SalesSummaryDTO }>(`/api/analytics/summary?period=${period}`)).data.summary,
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });

  useOrderRealtime();

  return (
    <section aria-label="Sales overview" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-[#24140D]">Sales overview</h2>
        <div className="flex items-center gap-2">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={period}
            onChange={(_, next: SalesPeriod | null) => next && setPeriod(next)}
            aria-label="Sales period"
            sx={{ flexWrap: "wrap", "& .MuiToggleButton-root": { textTransform: "none", px: 1.5 } }}
          >
            {SALES_PERIODS.map((p) => (
              <ToggleButton key={p} value={p}>
                {SALES_PERIOD_LABELS[p]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button
            size="small"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh sales overview"
            startIcon={<RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}>
          Could not load the sales overview.
        </Alert>
      ) : null}

      {isLoading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={118} sx={{ borderRadius: 4 }} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Orders done"
              value={data.orders.completed}
              hint={`${data.orders.placed} placed - ${data.orders.active} in progress`}
            />
            <StatCard
              label="Revenue"
              value={formatCurrency(data.revenue.total)}
              hint={`${data.revenue.paymentsCount} payment${data.revenue.paymentsCount === 1 ? "" : "s"} received`}
            />
            <StatCard
              label="Average order"
              value={formatCurrency(data.revenue.averageOrderValue)}
              hint={`Tax ${formatCurrency(data.revenue.taxCollected)} - Discounts ${formatCurrency(data.revenue.discountGiven)}`}
            />
            <StatCard
              label="Cancelled / rejected"
              value={data.orders.cancelled + data.orders.rejected}
              hint={`${data.orders.cancelled} cancelled - ${data.orders.rejected} rejected`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* Payment methods */}
            <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5 lg:col-span-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#24140D]">
                <Landmark className="h-4 w-4 text-[#8F4E22]" aria-hidden="true" />
                Payments by method
              </h3>
              <ul className="mt-4 space-y-4">
                {data.payments.map((row) => {
                  const Icon = METHOD_ICONS[row.method];
                  return (
                    <li key={row.method}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-2 font-semibold text-[#24140D]">
                          <Icon className="h-4 w-4 text-[#8F4E22]" aria-hidden="true" />
                          {PAYMENT_METHOD_LABELS[row.method]}
                        </span>
                        <span className="text-[#6E5547]">
                          <strong className="text-[#24140D]">{row.count}</strong> order{row.count === 1 ? "" : "s"} -{" "}
                          <strong className="text-[#24140D]">{formatCurrency(row.amount)}</strong> ({row.percentage}%)
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F2E6D8]"
                        role="progressbar"
                        aria-label={`${PAYMENT_METHOD_LABELS[row.method]} share of revenue`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={row.percentage}
                      >
                        <div className={`h-full rounded-full ${METHOD_BAR_COLORS[row.method]}`} style={{ width: `${row.percentage}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Order status + type */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#24140D]">
                  <CheckCircle2 className="h-4 w-4 text-[#8F4E22]" aria-hidden="true" />
                  Orders by status
                </h3>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {(Object.keys(data.orders.byStatus) as (keyof typeof data.orders.byStatus)[]).map((status) => (
                    <div key={status} className="flex justify-between">
                      <dt className="text-[#6E5547]">{ORDER_STATUS_LABELS[status]}</dt>
                      <dd className="font-semibold text-[#24140D]">{data.orders.byStatus[status]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
                <h3 className="text-sm font-bold text-[#24140D]">Paid orders by type</h3>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {data.orders.byType.map((row) => (
                    <div key={row.type} className="flex justify-between">
                      <dt className="text-[#6E5547]">{ORDER_TYPE_LABELS[row.type]}</dt>
                      <dd className="font-semibold text-[#24140D]">
                        {row.count} - {formatCurrency(row.amount)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          {/* Waiters */}
          <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#24140D]">
              <Receipt className="h-4 w-4 text-[#8F4E22]" aria-hidden="true" />
              Sales by waiter
            </h3>
            {data.waiters.length === 0 ? (
              <p className="mt-3 text-sm text-[#6E5547]">No paid orders in this period yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[320px] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-[#8F4E22]">
                      <th scope="col" className="py-2 pr-4 font-semibold">Waiter</th>
                      <th scope="col" className="py-2 pr-4 text-right font-semibold">Orders</th>
                      <th scope="col" className="py-2 text-right font-semibold">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3D5]">
                    {data.waiters.map((w) => (
                      <tr key={w.name}>
                        <th scope="row" className="py-2 pr-4 font-medium text-[#24140D]">{w.name}</th>
                        <td className="py-2 pr-4 text-right text-[#24140D]">{w.orders}</td>
                        <td className="py-2 text-right font-semibold text-[#24140D]">{formatCurrency(w.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
