"use client";

import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton } from "@mui/material";
import { formatStock, type UnitCode } from "@/lib/units";
import { EmptyState } from "@/components/ui/EmptyState";
import type { IngredientDTO, InventoryTransactionType } from "@/types";
import { useIngredientTransactions } from "./inventory.api";

const TYPE_LABELS: Record<InventoryTransactionType, string> = {
  opening_stock: "Opening stock",
  purchase: "Purchase",
  adjustment: "Adjustment",
  wastage: "Wastage",
  consumption: "Consumed (batch)",
  reservation: "Reserved",
  release: "Released",
  return: "Returned",
};

interface IngredientHistoryDialogProps {
  ingredient: IngredientDTO;
  onClose: () => void;
}

export function IngredientHistoryDialog({ ingredient, onClose }: IngredientHistoryDialogProps) {
  const query = useIngredientTransactions(ingredient.id);
  const unit = ingredient.unit as UnitCode;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
        Stock history · {ingredient.name}
      </DialogTitle>
      <DialogContent dividers>
        {query.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" height={52} />
            ))}
          </div>
        ) : query.isError ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          >
            {query.error.message}
          </Alert>
        ) : (query.data ?? []).length === 0 ? (
          <EmptyState title="No movements yet" body="Stock changes for this ingredient will appear here." />
        ) : (
          <ul className="divide-y divide-[#EFE3D4]">
            {(query.data ?? []).map((tx) => {
              const positive = tx.quantity >= 0;
              return (
                <li key={tx.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <div className="min-w-[160px] flex-1">
                    <p className="font-semibold text-[#24140D]">{TYPE_LABELS[tx.type]}</p>
                    <p className="text-xs text-[#8A7062]">
                      {new Date(tx.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {tx.actorName} ({tx.actorRole})
                    </p>
                    {tx.notes ? <p className="mt-0.5 text-xs text-[#5C4538]">{tx.notes}</p> : null}
                  </div>
                  <Chip
                    size="small"
                    label={`${positive ? "+" : "−"}${formatStock(Math.abs(tx.quantity), unit)}`}
                    sx={{
                      bgcolor: positive ? "#E7F4EA" : "#FDECEA",
                      color: positive ? "#1F6B3A" : "#9B2C2C",
                      fontWeight: 700,
                    }}
                  />
                  <p className="text-xs text-[#5C4538]">
                    {formatStock(tx.quantityBefore, unit)} → <strong>{formatStock(tx.quantityAfter, unit)}</strong>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
