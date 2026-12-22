"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Tab, Tabs } from "@mui/material";
import { SoundToggle } from "@/components/orders/SoundToggle";
import { ACTIVE_ORDER_STATUSES } from "@/constants/orders";
import { playAlertTone } from "@/lib/alert-sound";
import { useOrderRealtime } from "@/hooks/useOrderRealtime";
import { useOrderList } from "@/features/orders/orders.api";
import { orderPlacementLabel } from "@/features/orders/order-format";
import { useSoundSettingsStore } from "@/stores/sound-settings.store";
import { useUiStore } from "@/stores/ui.store";
import { CollectPaymentDialog } from "./CollectPaymentDialog";
import { HistoryPanel } from "./HistoryPanel";
import { MenuOrderPanel } from "./MenuOrderPanel";
import { MyOrdersPanel } from "./MyOrdersPanel";

type WaiterTab = "order" | "mine" | "history";

const TAB_TITLES: Record<WaiterTab, string> = {
  order: "Take an order",
  mine: "My orders",
  history: "History",
};

export function WaiterPosWorkspace() {
  const [tab, setTab] = useState<WaiterTab>("order");
  const [collectOrderId, setCollectOrderId] = useState<string | null>(null);
  const soundEnabled = useSoundSettingsStore((s) => s.soundEnabled);
  const showToast = useUiStore((s) => s.showToast);

  // The waiter's active orders. Same query (and cache) as the My orders tab, polled in the background
  // on every tab, so status changes show up without a page refresh even when sockets are unavailable.
  const { data: activeOrders } = useOrderList("mine", { statuses: ACTIVE_ORDER_STATUSES });
  // Orders the chef has finished: they are waiting for the waiter to tap Paid, so they get a badge.
  const readyCount = activeOrders?.filter((o) => o.status === "ready" && o.paymentStatus === "unpaid").length ?? 0;

  // "orderId:status" pairs already announced, by a socket event or by polling, so nothing alerts twice.
  const announcedRef = useRef<Set<string> | null>(null);

  const announceReady = (key: string, customerName: string, placement: string) => {
    announcedRef.current?.add(key);
    showToast(`${customerName} (${placement}) is ready. Tap Paid in My orders to collect.`, "success");
    if (soundEnabled) void playAlertTone("ready");
  };

  // Polling path: compare each fetch with what was seen before and announce orders that just became ready.
  useEffect(() => {
    if (!activeOrders) return;
    if (announcedRef.current === null) {
      // First load: orders that are already ready are not news.
      announcedRef.current = new Set(activeOrders.map((o) => `${o.id}:${o.status}`));
      return;
    }
    for (const order of activeOrders) {
      const key = `${order.id}:${order.status}`;
      if (announcedRef.current.has(key)) continue;
      if (order.status === "ready") {
        announceReady(key, order.customerName, orderPlacementLabel(order));
      } else {
        announcedRef.current.add(key);
      }
    }
    // announceReady only reads the latest toast/sound settings; re-running on its identity is not needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrders]);

  // Socket path (when the custom server runs): instant alerts. The server only sends this waiter events
  // for orders they placed (user room), so every toast here is relevant.
  useOrderRealtime({
    onOrderEvent: (event, payload) => {
      switch (event) {
        case "order:preparing":
          showToast(`${payload.customerName}'s order is being cooked`, "info");
          break;
        case "order:ready": {
          const key = `${payload.orderId}:ready`;
          if (announcedRef.current?.has(key)) break;
          announceReady(key, payload.customerName, orderPlacementLabel(payload));
          break;
        }
        case "order:rejected":
          showToast(`${payload.customerName}'s order was rejected: ${payload.reason || "no reason given"}`, "error");
          break;
        case "order:cancelled":
          showToast(`${payload.orderNumber} was cancelled`, "info");
          break;
        default:
          break;
      }
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-5">
      <header className="flex items-center justify-between gap-3 sm:items-end">
        <div>
          <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22] sm:block">Waiter POS</p>
          <h2 className="font-display text-xl font-bold text-[#24140D] sm:text-2xl">
            {TAB_TITLES[tab]}
          </h2>
        </div>
        <SoundToggle />
      </header>

      <Tabs
        value={tab}
        onChange={(_, value: WaiterTab) => setTab(value)}
        variant="fullWidth"
        sx={{
          borderBottom: "1px solid #E6D5C3",
          "& .MuiTab-root": { textTransform: "none", fontWeight: 700, color: "#6B5C52", minHeight: 48 },
          "& .Mui-selected": { color: "#8F4E22" },
          "& .MuiTabs-indicator": { backgroundColor: "#B86B35" },
        }}
      >
        <Tab value="order" label="New order" />
        <Tab
          value="mine"
          label={
            <Badge color="success" badgeContent={readyCount} sx={{ "& .MuiBadge-badge": { right: -14, top: 2 } }}>
              My orders
            </Badge>
          }
        />
        <Tab value="history" label="History" />
      </Tabs>

      {tab === "order" ? <MenuOrderPanel onPlaced={() => setTab("mine")} /> : null}
      {tab === "mine" ? <MyOrdersPanel onCollect={setCollectOrderId} /> : null}
      {tab === "history" ? <HistoryPanel /> : null}

      <CollectPaymentDialog orderId={collectOrderId} onClose={() => setCollectOrderId(null)} />
    </div>
  );
}
