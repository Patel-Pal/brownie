"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { INGREDIENT_CATEGORIES, INGREDIENT_CATEGORY_LABELS } from "@/constants/inventory";
import { UNIT_OPTIONS } from "@/lib/units";
import {
  ingredientCreateSchema,
  type IngredientCreateInput,
  type IngredientUpdateInput,
} from "@/lib/validations/inventory";
import type { IngredientDTO } from "@/types";
import { useSaveIngredient } from "./inventory.api";

interface IngredientFormDialogProps {
  ingredient: IngredientDTO | null;
  onClose: () => void;
}

/** Mounted only while open so each open starts with a fresh form state. */
export function IngredientFormDialog({ ingredient, onClose }: IngredientFormDialogProps) {
  const isEdit = Boolean(ingredient);
  const save = useSaveIngredient(ingredient?.id);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IngredientCreateInput>({
    resolver: zodResolver(ingredientCreateSchema),
    defaultValues: {
      name: ingredient?.name ?? "",
      sku: ingredient?.sku ?? "",
      category: ingredient?.category ?? "dry_goods",
      unit: ingredient?.unit ?? "kg",
      openingStock: ingredient?.currentStock ?? 0,
      minimumStock: ingredient?.minimumStock ?? 0,
      purchasePrice: ingredient?.purchasePrice ?? 0,
      supplierName: ingredient?.supplierName ?? "",
      expiryDate: ingredient?.expiryDate ? ingredient.expiryDate.slice(0, 10) : "",
    },
  });

  async function onSubmit(values: IngredientCreateInput) {
    setSubmitError(null);
    try {
      if (isEdit) {
        // Opening stock and unit are fixed once created; stock changes go through adjustments.
        const update: IngredientUpdateInput = {
          name: values.name,
          sku: values.sku,
          category: values.category,
          minimumStock: values.minimumStock,
          purchasePrice: values.purchasePrice,
          supplierName: values.supplierName,
          expiryDate: values.expiryDate,
        };
        await save.mutateAsync(update);
      } else {
        await save.mutateAsync(values);
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save this ingredient.");
    }
  }

  return (
    <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
          {isEdit ? `Edit ${ingredient?.name}` : "New ingredient"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}

            <TextField
              label="Ingredient name"
              fullWidth
              {...register("name")}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="SKU"
                fullWidth
                {...register("sku")}
                error={Boolean(errors.sku)}
                helperText={errors.sku?.message ?? (isEdit ? "Unique code used on purchase orders." : "Leave blank to auto-generate.")}
              />
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <TextField
                    label="Category"
                    select
                    fullWidth
                    value={field.value}
                    onChange={field.onChange}
                    error={Boolean(errors.category)}
                  >
                    {INGREDIENT_CATEGORIES.map((c) => (
                      <MenuItem key={c} value={c}>
                        {INGREDIENT_CATEGORY_LABELS[c]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Controller
                control={control}
                name="unit"
                render={({ field }) => (
                  <TextField
                    label="Stock unit"
                    select
                    fullWidth
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isEdit}
                    helperText={isEdit ? "Unit cannot change after creation." : "Recipes convert to this family (mass, volume or count)."}
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <MenuItem key={u.value} value={u.value}>
                        {u.label} ({u.family})
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              {isEdit ? (
                <TextField
                  label="Current stock"
                  value={ingredient?.currentStock ?? 0}
                  disabled
                  helperText="Change stock with Adjust stock."
                  fullWidth
                />
              ) : (
                <TextField
                  label="Opening stock"
                  type="number"
                  fullWidth
                  slotProps={{ htmlInput: { step: "any", min: 0 } }}
                  {...register("openingStock", { valueAsNumber: true })}
                  error={Boolean(errors.openingStock)}
                  helperText={errors.openingStock?.message}
                />
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Minimum stock (alert level)"
                type="number"
                fullWidth
                slotProps={{ htmlInput: { step: "any", min: 0 } }}
                {...register("minimumStock", { valueAsNumber: true })}
                error={Boolean(errors.minimumStock)}
                helperText={errors.minimumStock?.message}
              />
              <TextField
                label="Purchase price per unit (₹)"
                type="number"
                fullWidth
                slotProps={{ htmlInput: { step: "any", min: 0 } }}
                {...register("purchasePrice", { valueAsNumber: true })}
                error={Boolean(errors.purchasePrice)}
                helperText={errors.purchasePrice?.message}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Supplier"
                fullWidth
                {...register("supplierName")}
                error={Boolean(errors.supplierName)}
                helperText={errors.supplierName?.message}
              />
              <TextField
                label="Expiry date"
                type="date"
                fullWidth
                slotProps={{ inputLabel: { shrink: true } }}
                {...register("expiryDate")}
                error={Boolean(errors.expiryDate)}
                helperText={errors.expiryDate?.message ?? "Items expiring within 7 days are flagged."}
              />
            </div>

            <Typography variant="caption" color="text.secondary">
              Purchase price is per stock unit. Recipe costs are calculated from this value.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={save.isPending} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {save.isPending ? "Saving..." : isEdit ? "Save changes" : "Add ingredient"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
