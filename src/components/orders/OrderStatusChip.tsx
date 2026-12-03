"use client";

import { Chip } from "@mui/material";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/constants/orders";

const STATUS_STYLES: Record<OrderStatus, { bg: string; color: string }> = {
  new: { bg: "#FFF1E0", color: "#8F4E22" },
  confirmed: { bg: "#E8F0FB", color: "#1F4E8C" },
  preparing: { bg: "#FFF6D6", color: "#7A5A00" },
  ready: { bg: "#EDF5F0", color: "#2F6F4E" },
  completed: { bg: "#ECECEC", color: "#3A3A3A" },
  rejected: { bg: "#FDE8E8", color: "#A11D1D" },
  cancelled: { bg: "#F3E8F5", color: "#6B2C74" },
};

export function OrderStatusChip({ status, size = "small" }: { status: OrderStatus; size?: "small" | "medium" }) {
  const style = STATUS_STYLES[status];
  return (
    <Chip
      size={size}
      label={ORDER_STATUS_LABELS[status]}
      sx={{ backgroundColor: style.bg, color: style.color, fontWeight: 700, border: "1px solid rgba(0,0,0,0.04)" }}
    />
  );
}
