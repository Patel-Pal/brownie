"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, IconButton, Skeleton } from "@mui/material";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { SoundToggle } from "@/components/orders/SoundToggle";
import { playAlertTone } from "@/lib/alert-sound";
import { useOrderRealtime } from "@/hooks/useOrderRealtime";
import { REALTIME_ENABLED, useSocketConnected } from "@/lib/socket/client";
import { useOrderList } from "@/features/orders/orders.api";
import { useSoundSettingsStore } from "@/stores/sound-settings.store";
import { useUiStore } from "@/stores/ui.store";
import type { OrderStatus } from "@/constants/orders";
import { KitchenOrderCard } from "./KitchenOrderCard";
import { IngredientReportDialog } from "./IngredientReportDialog";

const KITCHEN_STATUSES: OrderStatus[] = ["new", "confirmed", "preparing", "ready"];

type KitchenTab = "new" | "done";

// "confirmed" and "preparing" are legacy steps; such orders simply stay in New until the chef taps Done.
const TABS: { id: KitchenTab; label: string; statuses: OrderStatus[]; empty: string }[] = [
  {
    id: "new",
    label: "New",
    statuses: ["new", "confirmed", "preparing"],
    empty: "No orders waiting. New orders show up here instantly.",
  },
  { id: "done", label: "Done", statuses: ["ready"], empty: "Nothing done yet. Finished orders wait here for the waiter." },
];

export function KitchenBoard() {
  const { data, isLoading, isError, isFetching, refetch } = useOrderList("kitchen", { statuses: KITCHEN_STATUSES });
  const [tab, setTab] = useState<KitchenTab>("new");
  const [reportOpen, setReportOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const soundEnabled = useSoundSettingsStore((s) => s.soundEnabled);
  const showToast = useUiStore((s) => s.showToast);

  // One shared clock keeps every "x min" badge ticking without a timer per card.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const socketConnected = useSocketConnected();
  // Order ids already announced (by a socket event or by the polling fallback below), so one order never alerts twice.
  const announcedRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;
    if (announcedRef.current === null) {
      // First load: existing orders are not "new" arrivals.
      announcedRef.current = new Set(data.map((order) => order.id));
      return;
    }
    const announced = announcedRef.current;
    const arrivals = data.filter((order) => order.status === "new" && !announced.has(order.id));
    for (const order of data) announced.add(order.id);
    if (arrivals.length === 0) return;
    // Reached only when the socket missed the event (offline / blocked / reconnecting).
    showToast(
      arrivals.length === 1 ? `New order for ${arrivals[0].customerName}` : `${arrivals.length} new orders`,
      "info"
    );
    if (soundEnabled) void playAlertTone("new");
  }, [data, showToast, soundEnabled]);

  useOrderRealtime({
    onOrderEvent: (event, payload) => {
      if (event === "order:new") {
        if (announcedRef.current?.has(payload.orderId)) return;
        announcedRef.current?.add(payload.orderId);
        showToast(`New order for ${payload.customerName}`, "info");
        if (soundEnabled) void playAlertTone("new");
      } else if (event === "order:cancelled") {
        showToast(`${payload.customerName}'s order was cancelled by the waiter`, "warning");
      }
    },
  });

  const grouped = useMemo(() => {
    const orders = data ?? [];
    const pick = (statuses: OrderStatus[]) => orders.filter((order) => statuses.includes(order.status));
    return {
      // Oldest first so the order that has waited longest is always at the top of the queue.
      new: pick(TABS[0].statuses).sort((a, b) => new Date(a.placedAt).getTime() - new Date(b.placedAt).getTime()),
      done: pick(TABS[1].statuses).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    };
  }, [data]);

  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0];
  const visible = grouped[activeTab.id];

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold leading-tight text-[#24140D]">Kitchen</h2>
          <p className="text-sm text-[#6E5547]">
            {grouped.new.length === 0
              ? "All caught up"
              : `${grouped.new.length} order${grouped.new.length === 1 ? "" : "s"} to make`}
            <span
              className={`ml-2 inline-flex items-center gap-1 text-xs font-semibold ${
                socketConnected ? "text-emerald-700" : "text-amber-700"
              }`}
              title={
                socketConnected
                  ? "Live updates connected"
                  : REALTIME_ENABLED
                    ? "Live connection lost, checking every 5 seconds"
                    : "Checking for new orders every 5 seconds"
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${socketConnected ? "bg-emerald-600" : "bg-amber-500"}`}
                aria-hidden="true"
              />
              {socketConnected ? "Live" : "Auto-refresh"}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-1">
          <SoundToggle />
          <IconButton
            aria-label="Report unavailable ingredient"
            title="Report unavailable ingredient"
            onClick={() => setReportOpen(true)}
            sx={{ width: 44, height: 44, color: "#8F4E22" }}
          >
            <AlertTriangle className="h-5 w-5" />
          </IconButton>
          <IconButton
            aria-label="Refresh orders"
            title="Refresh"
            onClick={() => void refetch()}
            disabled={isFetching}
            sx={{ width: 44, height: 44, color: "#5A301F" }}
          >
            <RefreshCw className={`h-5 w-5 ${isFetching ? "animate-spin" : ""}`} />
          </IconButton>
        </div>
      </header>

      <div role="tablist" aria-label="Order status" className="grid grid-cols-2 gap-1 rounded-full bg-[#F2E6D8] p-1">
        {TABS.map((t) => {
          const active = tab === t.id;
          const count = grouped[t.id].length;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-full text-base font-bold transition-colors ${
                active ? "bg-[#24140D] text-white shadow" : "text-[#5A301F]"
              }`}
            >
              {t.label}
              <span
                className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                  active ? "bg-white text-[#24140D]" : t.id === "new" && count > 0 ? "bg-[#B86B35] text-white" : "bg-white text-[#5A301F]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}>
          Could not load kitchen orders.
        </Alert>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={260} sx={{ borderRadius: 6 }} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-[#E6D5C3] bg-white p-10 text-center text-sm text-[#6E5547]">
          {activeTab.empty}
        </p>
      ) : (
        <ul className="space-y-4 pb-8" aria-label={`${activeTab.label} orders`}>
          {visible.map((order) => (
            <li key={order.id}>
              <KitchenOrderCard order={order} now={now} />
            </li>
          ))}
        </ul>
      )}

      <IngredientReportDialog open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}
