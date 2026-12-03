"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Chip, MenuItem, Skeleton, Switch, TextField } from "@mui/material";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/utils/format";
import type { CategoryDTO, ProductDTO } from "@/types";
import { ProductFormDialog } from "./ProductFormDialog";
import {
  useAdminCategories,
  useAdminProducts,
  useDeleteProduct,
  useToggleProductAvailability,
} from "./menu.api";

type DialogState = { mode: "create" } | { mode: "edit"; product: ProductDTO } | null;

export function ProductsAdminPanel() {
  const productsQuery = useAdminProducts();
  const categoriesQuery = useAdminCategories();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<ProductDTO | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const deleteProduct = useDeleteProduct();
  const toggleAvailability = useToggleProductAvailability();

  const categories: CategoryDTO[] = categoriesQuery.data ?? [];
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [products, search, categoryFilter]);

  const noCategories = categoriesQuery.isSuccess && categories.length === 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5C4538]">
          Prices, variations and portions feed billing and recipe costing. Unavailable products stay hidden from the public menu.
        </p>
        <Button
          variant="contained"
          startIcon={<Plus className="h-4 w-4" />}
          disabled={noCategories}
          onClick={() => setDialog({ mode: "create" })}
        >
          New product
        </Button>
      </div>

      {noCategories ? (
        <Alert severity="info">Create a category first. Every product must belong to one.</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <TextField
          size="small"
          placeholder="Search by name, category or tag"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
        />
        <TextField
          size="small"
          select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          label="Category"
        >
          <MenuItem value="all">All categories</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>
      </div>

      {productsQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => productsQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {productsQuery.error.message}
        </Alert>
      ) : null}

      {productsQuery.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={150} />
          ))}
        </div>
      ) : products.length === 0 && !productsQuery.isError ? (
        <EmptyState
          title="No products on the menu yet"
          body="Add your first brownie, dessert or beverage with its variations and portion sizes."
          action={
            noCategories ? undefined : (
              <Button variant="contained" onClick={() => setDialog({ mode: "create" })}>
                Add first product
              </Button>
            )
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching products" body="Try a different search or category." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              togglePending={toggleAvailability.isPending}
              onToggle={(isAvailable) => toggleAvailability.mutate({ id: product.id, isAvailable })}
              onEdit={() => setDialog({ mode: "edit", product })}
              onDelete={() => setToDelete(product)}
            />
          ))}
        </div>
      )}

      {dialog ? (
        <ProductFormDialog
          product={dialog.mode === "edit" ? dialog.product : null}
          categories={categories}
          onClose={() => setDialog(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove product?"
        description={`"${toDelete?.name}" will be removed from the menu. Past orders and receipts keep their price snapshots.`}
        confirmLabel="Remove product"
        destructive
        pending={deleteProduct.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteProduct.mutateAsync(toDelete.id);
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

function ProductCard({
  product,
  togglePending,
  onToggle,
  onEdit,
  onDelete,
}: {
  product: ProductDTO;
  togglePending: boolean;
  onToggle: (isAvailable: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const hasRecipe = (product.recipeCount ?? 0) > 0;
  const image = product.images[0];

  return (
    <article className="flex gap-4 rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F2E6D8]">
        {image ? (
          // Admin-provided URLs may come from any https host, so plain <img> is used here.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="truncate font-display text-base font-bold text-[#24140D]">{product.name}</h3>
          {product.isBestSeller ? <Chip size="small" label="Best seller" sx={chipSx("#FFF3E0", "#8F4E22")} /> : null}
          {product.isFeatured ? <Chip size="small" label="Featured" sx={chipSx("#EEF2FF", "#3730A3")} /> : null}
        </div>
        <p className="text-xs text-[#8A7062]">
          {product.categoryName} · {product.variations.length} variation(s) · from{" "}
          {formatCurrency(Math.min(...product.variations.map((v) => v.price), product.price))}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {hasRecipe ? (
            <Chip size="small" label={`${product.recipeCount} recipe(s)`} sx={chipSx("#E7F4EA", "#1F6B3A")} />
          ) : (
            <Chip
              size="small"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              label="No recipe — costing unavailable"
              sx={chipSx("#FDECEA", "#9B2C2C")}
            />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Switch
              size="small"
              checked={product.isAvailable}
              disabled={togglePending}
              onChange={(_, checked) => onToggle(checked)}
              slotProps={{ input: { "aria-label": `Make ${product.name} available` } }}
            />
            <span className="text-xs font-semibold text-[#5C4538]">
              {product.isAvailable ? "Available" : "Hidden"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button size="small" startIcon={<Pencil className="h-3.5 w-3.5" />} onClick={onEdit}>
              Edit
            </Button>
            <Button size="small" color="error" startIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete}>
              Remove
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

function chipSx(bg: string, color: string) {
  return { bgcolor: bg, color, fontWeight: 600 };
}
