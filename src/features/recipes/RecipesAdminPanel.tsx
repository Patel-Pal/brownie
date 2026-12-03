"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Chip, MenuItem, Skeleton, TextField } from "@mui/material";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAdminProducts } from "@/features/menu/menu.api";
import { useIngredients } from "@/features/inventory/inventory.api";
import { formatBaseQuantity, unitFamily, type UnitCode } from "@/lib/units";
import { formatCurrency } from "@/utils/format";
import type { RecipeDTO } from "@/types";
import { RecipeFormDialog } from "./RecipeFormDialog";
import { useDeleteRecipe, useRecipes } from "./recipes.api";

type DialogState =
  | { mode: "create"; productId?: string }
  | { mode: "edit"; recipe: RecipeDTO }
  | null;

export function RecipesAdminPanel() {
  const recipesQuery = useRecipes();
  const productsQuery = useAdminProducts();
  const ingredientsQuery = useIngredients();
  const deleteRecipe = useDeleteRecipe();

  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<RecipeDTO | null>(null);
  const [productFilter, setProductFilter] = useState("all");

  const recipes = useMemo(() => recipesQuery.data ?? [], [recipesQuery.data]);
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const ingredients = useMemo(() => ingredientsQuery.data ?? [], [ingredientsQuery.data]);

  const productsWithoutRecipe = useMemo(() => {
    const covered = new Set(recipes.map((r) => r.productId));
    return products.filter((p) => !covered.has(p.id));
  }, [products, recipes]);

  const visible = productFilter === "all" ? recipes : recipes.filter((r) => r.productId === productFilter);
  const loading = recipesQuery.isPending || productsQuery.isPending || ingredientsQuery.isPending;
  const error = recipesQuery.error ?? productsQuery.error ?? ingredientsQuery.error;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-[#5C4538]">
          A recipe lists the ingredients for one batch. Per-portion cost is calculated from current purchase prices and
          drives the margin view.
        </p>
        <Button
          variant="contained"
          startIcon={<Plus className="h-4 w-4" />}
          disabled={products.length === 0 || ingredients.length === 0}
          onClick={() => setDialog({ mode: "create" })}
        >
          New recipe
        </Button>
      </div>

      {products.length === 0 && productsQuery.isSuccess ? (
        <Alert severity="info">Create a product in Menu & Categories before adding a recipe.</Alert>
      ) : null}
      {ingredients.length === 0 && ingredientsQuery.isSuccess ? (
        <Alert severity="info">Add ingredients in Ingredients & Stock before building a recipe.</Alert>
      ) : null}

      {productsWithoutRecipe.length > 0 ? (
        <Alert severity="warning" icon={<AlertTriangle className="h-5 w-5" />}>
          <strong>{productsWithoutRecipe.length}</strong> product(s) have no recipe yet, so their cost and stock
          deduction cannot be calculated: {productsWithoutRecipe.slice(0, 4).map((p) => p.name).join(", ")}
          {productsWithoutRecipe.length > 4 ? "…" : ""}
        </Alert>
      ) : null}

      <TextField
        size="small"
        select
        label="Product"
        value={productFilter}
        onChange={(e) => setProductFilter(e.target.value)}
        sx={{ minWidth: 260 }}
      >
        <MenuItem value="all">All products</MenuItem>
        {products.map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.name}
          </MenuItem>
        ))}
      </TextField>

      {error ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                recipesQuery.refetch();
                productsQuery.refetch();
                ingredientsQuery.refetch();
              }}
            >
              Retry
            </Button>
          }
        >
          {error.message}
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={180} />
          ))}
        </div>
      ) : recipes.length === 0 && !error ? (
        <EmptyState
          title="No recipes yet"
          body="Recipes connect products to ingredients so the kitchen knows what to use and what each portion costs."
          action={
            products.length > 0 && ingredients.length > 0 ? (
              <Button variant="contained" onClick={() => setDialog({ mode: "create" })}>
                Create first recipe
              </Button>
            ) : undefined
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState title="No recipes for this product" body="Choose another product or create a recipe for it." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onEdit={() => setDialog({ mode: "edit", recipe })}
              onDelete={() => setToDelete(recipe)}
            />
          ))}
        </div>
      )}

      {dialog?.mode === "create" ? (
        <RecipeFormDialog
          recipe={null}
          products={products}
          ingredients={ingredients}
          defaultProductId={dialog.productId}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.mode === "edit" ? (
        <RecipeFormDialog
          recipe={dialog.recipe}
          products={products}
          ingredients={ingredients}
          onClose={() => setDialog(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete recipe?"
        description={`"${toDelete?.name}" will be removed. ${
          toDelete?.isDefault ? "Another recipe for the product will become the default if one exists." : ""
        }`}
        confirmLabel="Delete recipe"
        destructive
        pending={deleteRecipe.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteRecipe.mutateAsync(toDelete.id);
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

function RecipeCard({
  recipe,
  onEdit,
  onDelete,
}: {
  recipe: RecipeDTO;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-[#8F4E22]">
            {recipe.productName}
          </p>
          <h3 className="truncate font-display text-lg font-bold text-[#24140D]">{recipe.name}</h3>
        </div>
        <div className="flex flex-col items-end gap-1">
          {recipe.isDefault ? (
            <Chip size="small" label="Default" sx={{ bgcolor: "#E7F4EA", color: "#1F6B3A", fontWeight: 700 }} />
          ) : null}
          <span className="text-[11px] text-[#8A7062]">v{recipe.version}</span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-[#FBF6EF] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A7062]">Per batch</p>
          <p className="font-semibold text-[#24140D]">{formatCurrency(recipe.costPerBatch)}</p>
          <p className="text-xs text-[#8A7062]">{recipe.batchYield} portions</p>
        </div>
        <div className="rounded-xl bg-[#24140D] px-3 py-2 text-[#FBF6EF]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D4A373]">Per portion</p>
          <p className="font-display text-lg font-bold">{formatCurrency(recipe.costPerPortion)}</p>
        </div>
      </div>

      <ul className="mt-3 space-y-1 text-sm">
        {recipe.lines.slice(0, 6).map((line) => (
          <li key={line.ingredientId} className="flex justify-between gap-3 text-[#3B2117]">
            <span className="truncate">{line.ingredientName}</span>
            <span className="shrink-0 text-[#6B5C52]">
              {formatBaseQuantity(line.baseQuantity, unitFamily(line.ingredientUnit as UnitCode))}
            </span>
          </li>
        ))}
        {recipe.lines.length > 6 ? (
          <li className="text-xs text-[#8A7062]">+ {recipe.lines.length - 6} more ingredient(s)</li>
        ) : null}
      </ul>

      <p className="mt-2 text-[11px] text-[#8A7062]">Quantities shown are for one full batch.</p>

      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        <Button size="small" startIcon={<Pencil className="h-3.5 w-3.5" />} onClick={onEdit}>
          Edit
        </Button>
        <Button size="small" color="error" startIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete}>
          Delete
        </Button>
      </div>
    </article>
  );
}
