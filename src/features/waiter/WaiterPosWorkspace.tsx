"use client";

import { useState } from "react";
import { Badge, Tab, Tabs } from "@mui/material";
import { SoundToggle } from "@/components/orders/SoundToggle";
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

  // Orders the chef has finished: they are waiting for the waiter to tap Paid, so they get a badge.
  const { data: readyOrders } = useOrderList("mine", { statuses: ["ready"] });
  const readyCount = readyOrders?.length ?? 0;

  // The server only sends this waiter events for orders they placed (user room), so every toast here is relevant.
  useOrderRealtime({
    onOrderEvent: (event, payload) => {
      switch (event) {
        case "order:preparing":
          showToast(`${payload.customerName}'s order is being cooked`, "info");
          break;
        case "order:ready":
          showToast(
            `${payload.customerName} (${orderPlacementLabel(payload)}) is ready. Tap Paid in My orders to collect.`,
            "success"
          );
          if (soundEnabled) void playAlertTone("ready");
          break;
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
