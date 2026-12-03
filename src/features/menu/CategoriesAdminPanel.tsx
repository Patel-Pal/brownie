"use client";

import { useState } from "react";
import { Alert, Button, Chip, Skeleton, Switch } from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import type { CategoryDTO } from "@/types";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { useAdminCategories, useDeleteCategory, useSaveCategory } from "./menu.api";

type DialogState = { mode: "create" } | { mode: "edit"; category: CategoryDTO } | null;

export function CategoriesAdminPanel() {
  const categoriesQuery = useAdminCategories();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<CategoryDTO | null>(null);
  const deleteCategory = useDeleteCategory();

  const categories = categoriesQuery.data ?? [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5C4538]">
          Categories group products on the public menu. Categories that still contain products cannot be deleted.
        </p>
        <Button
          variant="contained"
          startIcon={<Plus className="h-4 w-4" />}
          onClick={() => setDialog({ mode: "create" })}
        >
          New category
        </Button>
      </div>

      {categoriesQuery.isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => categoriesQuery.refetch()}>Retry</Button>}>
          {categoriesQuery.error.message}
        </Alert>
      ) : null}

      {categoriesQuery.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={112} />
          ))}
        </div>
      ) : categories.length === 0 && !categoriesQuery.isError ? (
        <EmptyState
          title="No categories yet"
          body="Create your first category, such as Classic Brownies or Desserts."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={() => setDialog({ mode: "edit", category })}
              onDelete={() => setToDelete(category)}
            />
          ))}
        </div>
      )}

      {dialog ? (
        <CategoryFormDialog
          category={dialog.mode === "edit" ? dialog.category : null}
          onClose={() => setDialog(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete category?"
        description={
          toDelete?.productCount
            ? `"${toDelete.name}" still has ${toDelete.productCount} product(s). Move or delete them first.`
            : `"${toDelete?.name}" will be removed from the menu structure.`
        }
        confirmLabel="Delete category"
        destructive
        pending={deleteCategory.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteCategory.mutateAsync(toDelete.id);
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

function CategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: CategoryDTO;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const toggle = useSaveCategory(category.id);

  return (
    <article className="flex gap-4 rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-sm">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F2E6D8]">
        {category.image ? (
          // Arbitrary admin-provided URLs are shown as plain images (next/image needs allow-listed hosts).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={category.image} alt="" className="h-full w-full object-cover" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-display text-lg font-bold text-[#24140D]">{category.name}</h3>
          <Chip
            size="small"
            label={category.isActive ? "Visible" : "Hidden"}
            sx={{
              bgcolor: category.isActive ? "#E7F4EA" : "#F3F0EE",
              color: category.isActive ? "#1F6B3A" : "#6B5C52",
              fontWeight: 600,
            }}
          />
        </div>
        <p className="mt-0.5 text-xs text-[#8A7062]">
          /{category.slug} · sort {category.sortOrder} · {category.productCount ?? 0} product(s)
        </p>
        {category.description ? (
          <p className="mt-1.5 line-clamp-2 text-sm text-[#5C4538]">{category.description}</p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="small" startIcon={<Pencil className="h-3.5 w-3.5" />} onClick={onEdit}>
            Edit
          </Button>
          <Button size="small" color="error" startIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete}>
            Delete
          </Button>
          <Switch
            size="small"
            checked={category.isActive}
            disabled={toggle.isPending}
            onChange={(_, checked) => toggle.mutate({ ...toCategoryInput(category), isActive: checked })}
            slotProps={{ input: { "aria-label": `Show ${category.name} on the menu` } }}
          />
        </div>
      </div>
    </article>
  );
}

function toCategoryInput(category: CategoryDTO) {
  return {
    name: category.name,
    description: category.description,
    image: category.image ?? "",
    sortOrder: category.sortOrder,
    isActive: category.isActive,
  };
}
