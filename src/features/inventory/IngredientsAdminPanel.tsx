"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Chip, MenuItem, Skeleton, TextField } from "@mui/material";
import { AlertTriangle, ArrowDownUp, History, Pencil, Plus, Trash2 } from "lucide-react";
import { INGREDIENT_CATEGORIES, INGREDIENT_CATEGORY_LABELS } from "@/constants/inventory";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatStock, UNIT_META, type UnitCode } from "@/lib/units";
import { formatCurrency, formatShortDate } from "@/utils/format";
import type { IngredientDTO } from "@/types";
import { IngredientFormDialog } from "./IngredientFormDialog";
import { IngredientHistoryDialog } from "./IngredientHistoryDialog";
import { StockAdjustDialog } from "./StockAdjustDialog";
import { useDeleteIngredient, useIngredients } from "./inventory.api";

type StatusFilter = "all" | "attention" | "out";

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; ingredient: IngredientDTO }
  | { mode: "adjust"; ingredient: IngredientDTO }
  | { mode: "history"; ingredient: IngredientDTO }
  | null;

const STATUS_STYLE = {
  in_stock: { label: "In stock", bg: "#E7F4EA", color: "#1F6B3A" },
  low_stock: { label: "Low stock", bg: "#FFF3E0", color: "#8F4E22" },
  out_of_stock: { label: "Out of stock", bg: "#FDECEA", color: "#9B2C2C" },
} as const;

export function IngredientsAdminPanel() {
  const ingredientsQuery = useIngredients();
  const deleteIngredient = useDeleteIngredient();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<IngredientDTO | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const ingredients = useMemo(() => ingredientsQuery.data ?? [], [ingredientsQuery.data]);

  const summary = useMemo(() => {
    return {
      total: ingredients.length,
      low: ingredients.filter((i) => i.stockStatus === "low_stock").length,
      out: ingredients.filter((i) => i.stockStatus === "out_of_stock").length,
      expiring: ingredients.filter((i) => i.isExpiringSoon).length,
    };
  }, [ingredients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (category !== "all" && i.category !== category) return false;
      if (status === "attention" && i.stockStatus === "in_stock" && !i.isExpiringSoon) return false;
      if (status === "out" && i.stockStatus !== "out_of_stock") return false;
      if (!q) return true;
      return i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q);
    });
  }, [ingredients, search, category, status]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-[#5C4538]">
          Stock never goes negative. Every purchase, correction and wastage is logged with who made it and when.
        </p>
        <Button variant="contained" startIcon={<Plus className="h-4 w-4" />} onClick={() => setDialog({ mode: "create" })}>
          New ingredient
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryTile label="Ingredients" value={summary.total} />
        <SummaryTile label="Low stock" value={summary.low} tone={summary.low ? "warn" : "ok"} />
        <SummaryTile label="Out of stock" value={summary.out} tone={summary.out ? "danger" : "ok"} />
        <SummaryTile label="Expiring within 7 days" value={summary.expiring} tone={summary.expiring ? "warn" : "ok"} />
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_200px_200px]">
        <TextField
          size="small"
          placeholder="Search by name or SKU"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
        />
        <TextField size="small" select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <MenuItem value="all">All categories</MenuItem>
          {INGREDIENT_CATEGORIES.map((c) => (
            <MenuItem key={c} value={c}>
              {INGREDIENT_CATEGORY_LABELS[c]}
            </MenuItem>
          ))}
        </TextField>
        <TextField size="small" select label="Show" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
          <MenuItem value="all">Everything</MenuItem>
          <MenuItem value="attention">Needs attention</MenuItem>
          <MenuItem value="out">Out of stock</MenuItem>
        </TextField>
      </div>

      {ingredientsQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => ingredientsQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {ingredientsQuery.error.message}
        </Alert>
      ) : null}

      {ingredientsQuery.isPending ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={170} />
          ))}
        </div>
      ) : ingredients.length === 0 && !ingredientsQuery.isError ? (
        <EmptyState
          title="No ingredients tracked yet"
          body="Add the raw materials you buy, such as chocolate, butter and flour. Recipes draw from these."
          action={
            <Button variant="contained" onClick={() => setDialog({ mode: "create" })}>
              Add first ingredient
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="Nothing matches these filters" body="Clear the search or change the filters." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ingredient) => (
            <IngredientCard
              key={ingredient.id}
              ingredient={ingredient}
              onAdjust={() => setDialog({ mode: "adjust", ingredient })}
              onHistory={() => setDialog({ mode: "history", ingredient })}
              onEdit={() => setDialog({ mode: "edit", ingredient })}
              onDelete={() => setToDelete(ingredient)}
            />
          ))}
        </div>
      )}

      {dialog?.mode === "create" ? <IngredientFormDialog ingredient={null} onClose={() => setDialog(null)} /> : null}
      {dialog?.mode === "edit" ? (
        <IngredientFormDialog ingredient={dialog.ingredient} onClose={() => setDialog(null)} />
      ) : null}
      {dialog?.mode === "adjust" ? (
        <StockAdjustDialog ingredient={dialog.ingredient} onClose={() => setDialog(null)} />
      ) : null}
      {dialog?.mode === "history" ? (
        <IngredientHistoryDialog ingredient={dialog.ingredient} onClose={() => setDialog(null)} />
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove ingredient?"
        description={`"${toDelete?.name}" will be hidden from inventory. Movement history is kept for audit. Ingredients used in active recipes cannot be removed.`}
        confirmLabel="Remove ingredient"
        destructive
        pending={deleteIngredient.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteIngredient.mutateAsync(toDelete.id);
          } catch {
            // Error toast is shown by the mutation.
          } finally {
            setToDelete(null);
          }
        }}
      />
    </section>
  );
}

function SummaryTile({ label, value, tone = "ok" }: { label: string; value: number; tone?: "ok" | "warn" | "danger" }) {
  const toneClass = tone === "danger" ? "text-[#9B2C2C]" : tone === "warn" ? "text-[#8F4E22]" : "text-[#24140D]";
  return (
    <div className="rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8A7062]">{label}</p>
      <p className={`mt-1 font-display text-3xl font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}

function IngredientCard({
  ingredient,
  onAdjust,
  onHistory,
  onEdit,
  onDelete,
}: {
  ingredient: IngredientDTO;
  onAdjust: () => void;
  onHistory: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const unit = ingredient.unit as UnitCode;
  const style = STATUS_STYLE[ingredient.stockStatus];

  return (
    <article className="flex flex-col rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-bold text-[#24140D]">{ingredient.name}</h3>
          <p className="text-xs text-[#8A7062]">
            {ingredient.sku} · {INGREDIENT_CATEGORY_LABELS[ingredient.category]}
          </p>
        </div>
        <Chip size="small" label={style.label} sx={{ bgcolor: style.bg, color: style.color, fontWeight: 700 }} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <Stat label="On hand" value={formatStock(ingredient.currentStock, unit)} strong />
        <Stat label="Available" value={formatStock(ingredient.availableStock, unit)} />
        <Stat label="Minimum" value={formatStock(ingredient.minimumStock, unit)} />
        <Stat
          label="Price"
          value={`${formatCurrency(ingredient.purchasePrice)} / ${UNIT_META[unit].label}`}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {ingredient.expiryDate ? (
          <Chip
            size="small"
            icon={ingredient.isExpiringSoon ? <AlertTriangle className="h-3.5 w-3.5" /> : undefined}
            label={`Expires ${formatShortDate(ingredient.expiryDate)}`}
            sx={
              ingredient.isExpiringSoon
                ? { bgcolor: "#FDECEA", color: "#9B2C2C", fontWeight: 600 }
                : { bgcolor: "#F3F0EE", color: "#5C4538", fontWeight: 600 }
            }
          />
        ) : null}
        {ingredient.supplierName ? (
          <span className="truncate text-xs text-[#8A7062]">{ingredient.supplierName}</span>
        ) : null}
      </div>

      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        <Button size="small" variant="contained" startIcon={<ArrowDownUp className="h-3.5 w-3.5" />} onClick={onAdjust}>
          Adjust stock
        </Button>
        <Button size="small" startIcon={<History className="h-3.5 w-3.5" />} onClick={onHistory}>
          History
        </Button>
        <Button size="small" startIcon={<Pencil className="h-3.5 w-3.5" />} onClick={onEdit}>
          Edit
        </Button>
        <Button size="small" color="error" startIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete}>
          Remove
        </Button>
      </div>
    </article>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl bg-[#FBF6EF] px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A7062]">{label}</p>
      <p className={`truncate ${strong ? "font-bold text-[#24140D]" : "text-[#3B2117]"}`}>{value}</p>
    </div>
  );
}
