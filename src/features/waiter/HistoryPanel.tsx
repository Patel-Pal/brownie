"use client";

import { useState } from "react";
import { Alert, Button, InputAdornment, Skeleton, TextField } from "@mui/material";
import { Search } from "lucide-react";
import { PAYMENT_METHOD_LABELS, type OrderStatus } from "@/constants/orders";
import { formatIstTime } from "@/lib/order-number";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOrderList } from "@/features/orders/orders.api";
import { orderPlacementLabel, summarizeItems } from "@/features/orders/order-format";
import { OrderStatusChip } from "@/components/orders/OrderStatusChip";
import { formatCurrency } from "@/utils/format";
import type { OrderDTO } from "@/types";
import { ReceiptButtons } from "./ReceiptButtons";

const HISTORY_STATUSES: OrderStatus[] = ["completed", "rejected", "cancelled"];

/** Finished orders: paid (with receipt), rejected by the kitchen, or cancelled. Newest first. */
export function HistoryPanel() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data, isLoading, isError, refetch } = useOrderList("mine", {
    statuses: HISTORY_STATUSES,
    search: debouncedSearch,
    limit: 50,
  });
  const orders = data ?? [];

  return (
    <div className="space-y-4">
      <TextField
        size="small"
        fullWidth
        placeholder="Search history by customer name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{
          htmlInput: { "aria-label": "Search history by customer name" },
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
          Could not load your history.
        </Alert>
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={104} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#E6D5C3] bg-white p-8 text-center text-sm text-[#6E5547]">
          {debouncedSearch ? "No finished order for this customer." : "No finished orders yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <HistoryCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryCard({ order }: { order: OrderDTO }) {
  const isPaid = order.status === "completed" && order.paymentStatus === "paid";

  return (
    <article className="rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold text-[#24140D]">{order.customerName}</p>
          <p className="text-xs text-[#6E5547]">
            {orderPlacementLabel(order)} · {order.orderNumber} · {formatIstTime(order.placedAt)}
          </p>
        </div>
        <OrderStatusChip status={isPaid ? "completed" : order.status} />
      </div>

      <p className="mt-2 text-sm text-[#6E5547]">{summarizeItems(order.items)}</p>

      {order.status === "rejected" && order.rejectionReason ? (
        <p className="mt-2 rounded-lg bg-[#FDE8E8] px-3 py-2 text-xs font-semibold text-[#A11D1D]">
          Kitchen rejected: {order.rejectionReason}
        </p>
      ) : null}

      {isPaid ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#24140D]">
            {formatCurrency(order.totalAmount)}
            <span className="ml-2 text-xs font-normal text-[#6E5547]">
              Paid{order.payment ? ` by ${PAYMENT_METHOD_LABELS[order.payment.method]}` : ""}
              {order.discountAmount > 0 ? ` · ${formatCurrency(order.discountAmount)} off` : ""}
            </span>
          </span>
          <ReceiptButtons orderId={order.id} compact />
        </div>
      ) : (
        <p className="mt-2 text-sm font-bold text-[#8B786B]">{formatCurrency(order.subtotal)}</p>
      )}
    </article>
  );
}
