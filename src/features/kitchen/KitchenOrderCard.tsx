"use client";

import { Button } from "@mui/material";
import { Check, Clock, Flame, IceCreamCone } from "lucide-react";
import { useOrderAction } from "@/features/orders/orders.api";
import { orderPlacementLabel } from "@/features/orders/order-format";
import { formatIstTime } from "@/lib/order-number";
import type { OrderDTO } from "@/types";

interface KitchenOrderCardProps {
  order: OrderDTO;
  /** Current time in ms, owned by the board so every card ticks together. */
  now: number;
}

/** Minutes waiting, coloured calmer to urgent so a busy chef can scan the list. */
function waitingStyle(minutes: number): { bg: string; color: string } {
  if (minutes >= 20) return { bg: "#FDE8E8", color: "#A11D1D" };
  if (minutes >= 10) return { bg: "#FFF1D6", color: "#8A5A00" };
  return { bg: "#F2E6D8", color: "#5A301F" };
}

export function KitchenOrderCard({ order, now }: KitchenOrderCardProps) {
  const action = useOrderAction();
  const isDone = order.status === "ready";
  const minutes = Math.max(0, Math.floor((now - new Date(order.placedAt).getTime()) / 60_000));
  const waiting = waitingStyle(minutes);

  return (
    <article
      className={`overflow-hidden rounded-3xl border bg-white shadow-sm ${
        isDone ? "border-[#CFE6D8]" : "border-[#E6D5C3]"
      }`}
    >
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h3 className="truncate font-display text-2xl font-bold leading-tight text-[#24140D]">
            {order.customerName}
          </h3>
          <p className="mt-0.5 text-sm text-[#6E5547]">
            <span className="font-semibold text-[#3B2117]">{orderPlacementLabel(order)}</span> · {order.orderNumber}
          </p>
        </div>
        {isDone ? null : (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
            style={{ backgroundColor: waiting.bg, color: waiting.color }}
            title={`Placed at ${formatIstTime(order.placedAt)}`}
          >
            <Clock className="h-3.5 w-3.5" />
            {minutes < 1 ? "Just now" : `${minutes} min`}
          </span>
        )}
      </header>

      <ul className="mt-3 space-y-2 px-4">
        {order.items.map((item, index) => (
          <li key={`${item.productId}-${item.variationName}-${index}`} className="flex items-start gap-3 rounded-2xl bg-[#FBF6EF] p-3">
            <span className="flex h-9 min-w-9 items-center justify-center rounded-xl bg-[#24140D] px-2 text-base font-bold text-white">
              {item.quantity}
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold leading-snug text-[#24140D]">{item.productName}</p>
              <p className="text-xs text-[#6E5547]">{item.variationName}</p>
              {item.addIceCream ? (
                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FCE4EC] px-2 py-0.5 text-xs font-bold text-[#A3154E]">
                  <IceCreamCone className="h-3.5 w-3.5" aria-hidden="true" /> With ice cream
                </p>
              ) : null}
              {item.instructions ? (
                <p className="mt-1 flex items-start gap-1 text-xs font-semibold text-[#8A4B00]">
                  <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {item.instructions}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {order.specialInstructions ? (
        <p className="mx-4 mt-3 rounded-2xl border border-[#F3D9A8] bg-[#FFF8E8] px-3 py-2 text-sm font-semibold text-[#7A5A00]">
          Note: {order.specialInstructions}
        </p>
      ) : null}

      <footer className="p-4">
        {isDone ? (
          <p className="rounded-2xl bg-[#EDF5F0] px-4 py-3 text-center text-sm font-bold text-[#2F6F4E]">
            Done · waiter {order.waiterName} will collect payment
          </p>
        ) : (
          <Button
            fullWidth
            variant="contained"
            color="success"
            disabled={action.isPending}
            onClick={() => action.mutate({ orderId: order.id, action: "ready" })}
            startIcon={<Check className="h-5 w-5" />}
            sx={{ minHeight: 56, borderRadius: 4, textTransform: "none", fontWeight: 800, fontSize: "1.1rem" }}
          >
            {action.isPending ? "Saving..." : "Done"}
          </Button>
        )}
      </footer>
    </article>
  );
}
