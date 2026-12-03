"use client";

import { Button } from "@mui/material";
import { Download, Printer } from "lucide-react";

/** Print (browser print view) and PDF download for a paid order's receipt. */
export function ReceiptButtons({ orderId, compact = false }: { orderId: string; compact?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="contained"
        size={compact ? "small" : "medium"}
        startIcon={<Printer className="h-4 w-4" />}
        onClick={() => window.open(`/receipts/${orderId}`, "_blank", "noopener,noreferrer")}
        sx={{ textTransform: "none", fontWeight: 700, backgroundColor: "#24140D", "&:hover": { backgroundColor: "#3B2117" } }}
      >
        Print receipt
      </Button>
      <Button
        variant="outlined"
        size={compact ? "small" : "medium"}
        component="a"
        href={`/api/orders/${orderId}/receipt`}
        startIcon={<Download className="h-4 w-4" />}
        sx={{ textTransform: "none", fontWeight: 700, borderColor: "#B86B35", color: "#8F4E22" }}
      >
        PDF
      </Button>
    </div>
  );
}
