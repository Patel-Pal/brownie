"use client";

import { useState } from "react";
import { Alert, Button, InputAdornment, Skeleton, TextField } from "@mui/material";
import { Check, Search } from "lucide-react";
import { ACTIVE_ORDER_STATUSES } from "@/constants/orders";
import { CANCELLABLE_STATUSES } from "@/lib/order-status";
import { calculateBill, effectiveTaxPercentage } from "@/lib/billing";
import { formatIstTime } from "@/lib/order-number";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOrderAction, useOrderList, useTaxSettings } from "@/features/orders/orders.api";
import { orderPlacementLabel, summarizeItems } from "@/features/orders/order-format";
import { OrderStatusChip } from "@/components/orders/OrderStatusChip";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatCurrency } from "@/utils/format";
import type { OrderDTO } from "@/types";

/** Active orders only. Finished ones (paid, rejected, cancelled) live in the History tab. */
export function MyOrdersPanel({ onCollect }: { onCollect: (orderId: string) => void }) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data, isLoading, isError, refetch } = useOrderList("mine", {
    statuses: ACTIVE_ORDER_STATUSES,
    search: debouncedSearch,
  });
  const { data: settings } = useTaxSettings();
  const [cancelTarget, setCancelTarget] = useState<OrderDTO | null>(null);
  const action = useOrderAction();

  const orders = data ?? [];

  return (
    <div className="space-y-4">
      <TextField
        size="small"
        fullWidth
        placeholder="Find an order by customer name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{
          htmlInput: { "aria-label": "Search by customer name" },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search className="h-4 w-4 text-[#8F4E22]" />
              </InputAdornment>
            ),
          },
        }}
      />

      {isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}>
          Could not load your orders.
        </Alert>
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={140} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#E6D5C3] bg-white p-8 text-center text-sm text-[#6E5547]">
          {debouncedSearch ? "No active order for this customer." : "No active orders. Finished orders are in History."}
        </p>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderCard
                order={order}
                taxPercentage={settings ? effectiveTaxPercentage(settings) : undefined}
                onCancel={setCancelTarget}
                onPaid={() => onCollect(order.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        description={
          cancelTarget
            ? `${cancelTarget.customerName}'s order (${cancelTarget.orderNumber}) will be cancelled and the kitchen will be notified. This cannot be undone.`
            : ""
        }
        confirmLabel="Cancel order"
        destructive
        pending={action.isPending}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          action.mutate(
            { orderId: cancelTarget.id, action: "cancel", reason: "Cancelled by waiter" },
            { onSettled: () => setCancelTarget(null) }
          );
        }}
      />
    </div>
  );
}

function OrderCard({
  order,
  taxPercentage,
  onCancel,
  onPaid,
}: {
  order: OrderDTO;
  taxPercentage: number | undefined;
  onCancel: (order: OrderDTO) => void;
  onPaid: () => void;
}) {
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const canPay = order.status === "ready" && order.paymentStatus === "unpaid";

  // Once ready, show what the customer will actually pay (GST included); before that, the item subtotal.
  const total =
    canPay && taxPercentage !== undefined
      ? calculateBill({ subtotal: order.subtotal, discountType: "none", discountValue: 0, taxPercentage }).totalAmount
      : order.subtotal;

  return (
    <article
      className={`rounded-2xl border bg-white p-4 shadow-sm ${canPay ? "border-[#CFE6D8]" : "border-[#E6D5C3]"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-bold text-[#24140D]">{order.customerName}</p>
          <p className="text-sm text-[#6E5547]">
            <strong className="text-[#3B2117]">{orderPlacementLabel(order)}</strong> · {order.orderNumber} ·{" "}
            {formatIstTime(order.placedAt)}
          </p>
        </div>
        <OrderStatusChip status={order.status} />
      </div>

      <p className="mt-2 text-sm text-[#6E5547]">{summarizeItems(order.items)}</p>
      <p className="mt-2 text-base font-bold text-[#24140D]">
        {formatCurrency(total)}
        <span className="ml-2 text-xs font-normal text-[#6E5547]">{canPay ? (taxPercentage ? "Total with GST" : "Total") : "Subtotal"}</span>
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          variant="contained"
          color="success"
          disabled={!canPay}
          onClick={onPaid}
          startIcon={<Check className="h-4 w-4" />}
          sx={{ minHeight: 46, textTransform: "none", fontWeight: 800 }}
        >
          Paid
        </Button>
        <Button
          variant="outlined"
          color="error"
          disabled={!canCancel}
          onClick={() => onCancel(order)}
          sx={{ minHeight: 46, textTransform: "none", fontWeight: 700 }}
        >
          Cancel order
        </Button>
      </div>

      {!canPay ? (
        <p className="mt-2 text-xs text-[#8B786B]">
          {canCancel ? "Paid unlocks when the chef marks it done." : "Cooking has started, so it can't be cancelled. Paid unlocks when the chef is done."}
        </p>
      ) : null}
    </article>
  );
}
