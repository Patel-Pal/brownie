"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { formatStock, UNIT_META, type UnitCode } from "@/lib/units";
import { stockAdjustmentSchema, type StockAdjustmentInput } from "@/lib/validations/inventory";
import { formatCurrency } from "@/utils/format";
import type { IngredientDTO } from "@/types";
import { useAdjustStock } from "./inventory.api";

const ADJUSTMENT_TYPES = [
  { value: "purchase", label: "Purchase received (stock in)", sign: 1 },
  { value: "adjustment_increase", label: "Stock count correction (add)", sign: 1 },
  { value: "adjustment_decrease", label: "Stock count correction (remove)", sign: -1 },
  { value: "wastage", label: "Wastage / spoilage (remove)", sign: -1 },
] as const;

interface StockAdjustDialogProps {
  ingredient: IngredientDTO;
  onClose: () => void;
}

/** Mounted only while open. Every change is logged; stock can never go negative. */
export function StockAdjustDialog({ ingredient, onClose }: StockAdjustDialogProps) {
  const adjust = useAdjustStock(ingredient.id);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const unit = ingredient.unit as UnitCode;

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StockAdjustmentInput>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      type: "purchase",
      quantity: 0,
      unitCost: ingredient.purchasePrice,
      notes: "",
    },
  });

  const type = useWatch({ control, name: "type" });
  const quantity = useWatch({ control, name: "quantity" });
  const unitCost = useWatch({ control, name: "unitCost" });
  const sign = ADJUSTMENT_TYPES.find((t) => t.value === type)?.sign ?? 1;
  const safeQuantity = Number.isFinite(quantity) ? quantity : 0;
  const safeUnitCost = Number.isFinite(unitCost) ? unitCost : 0;
  const projected = Math.round((ingredient.currentStock + sign * safeQuantity) * 1_000_000) / 1_000_000;
  const wouldGoNegative = projected < 0;

  async function onSubmit(values: StockAdjustmentInput) {
    setSubmitError(null);
    try {
      await adjust.mutateAsync(values);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not update stock.");
    }
  }

  return (
    <Dialog open onClose={adjust.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
          Adjust stock · {ingredient.name}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}

            <div className="rounded-xl bg-[#FBF6EF] p-4 text-sm text-[#3B2117]">
              <p>
                Current stock: <strong>{formatStock(ingredient.currentStock, unit)}</strong>
                {ingredient.reservedStock > 0 ? (
                  <span className="text-[#6B5C52]"> · reserved {formatStock(ingredient.reservedStock, unit)}</span>
                ) : null}
              </p>
              <p className="mt-1">
                After this change:{" "}
                <strong className={wouldGoNegative ? "text-[#9B2C2C]" : ""}>
                  {formatStock(Math.max(projected, 0), unit)}
                </strong>
              </p>
            </div>

            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <TextField label="Movement type" select fullWidth value={field.value} onChange={field.onChange}>
                  {ADJUSTMENT_TYPES.map((t) => (
                    <MenuItem key={t.value} value={t.value}>
                      {t.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={`Quantity (${UNIT_META[unit].label})`}
                type="number"
                fullWidth
                slotProps={{ htmlInput: { step: "any", min: 0 } }}
                {...register("quantity", { valueAsNumber: true })}
                error={Boolean(errors.quantity)}
                helperText={errors.quantity?.message}
              />
              <TextField
                label={`Unit cost (₹ per ${UNIT_META[unit].label})`}
                type="number"
                fullWidth
                slotProps={{ htmlInput: { step: "any", min: 0 } }}
                {...register("unitCost", { valueAsNumber: true })}
                error={Boolean(errors.unitCost)}
                helperText={
                  errors.unitCost?.message ??
                  (type === "purchase" ? "Updates the purchase price used for costing." : "Used to value the movement.")
                }
              />
            </div>

            <TextField
              label="Notes"
              fullWidth
              multiline
              minRows={2}
              placeholder="e.g. Supplier invoice #2281, or 2 trays dropped during service"
              {...register("notes")}
              error={Boolean(errors.notes)}
              helperText={errors.notes?.message}
            />

            {wouldGoNegative ? (
              <Alert severity="warning">
                Not enough stock for this movement. Stock cannot go below zero.
              </Alert>
            ) : null}
            <Typography variant="caption" color="text.secondary">
              Movement value: {formatCurrency(Math.round(safeQuantity * safeUnitCost * 100) / 100)}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={adjust.isPending} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={adjust.isPending || wouldGoNegative}>
            {adjust.isPending ? "Saving..." : "Record movement"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
