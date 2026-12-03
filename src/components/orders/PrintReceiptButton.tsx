"use client";

import { Button } from "@mui/material";
import { Printer } from "lucide-react";

export function PrintReceiptButton() {
  return (
    <Button
      variant="contained"
      onClick={() => window.print()}
      startIcon={<Printer className="h-4 w-4" />}
      sx={{ borderRadius: 999, textTransform: "none", fontWeight: 700, backgroundColor: "#8F4E22" }}
    >
      Print
    </Button>
  );
}
