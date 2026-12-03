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
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { ImageUploadField } from "@/components/forms/ImageUploadField";
import { categoryInputSchema, type CategoryInput } from "@/lib/validations/menu";
import type { CategoryDTO } from "@/types";
import { useSaveCategory } from "./menu.api";

interface CategoryFormDialogProps {
  category: CategoryDTO | null;
  onClose: () => void;
}

/** Mounted only while open so each open starts with a fresh form state. */
export function CategoryFormDialog({ category, onClose }: CategoryFormDialogProps) {
  const save = useSaveCategory(category?.id);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      image: category?.image ?? "",
      sortOrder: category?.sortOrder ?? 0,
      isActive: category?.isActive ?? true,
    },
  });

  async function onSubmit(values: CategoryInput) {
    setSubmitError(null);
    try {
      await save.mutateAsync(values);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save this category.");
    }
  }

  return (
    <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
          {category ? `Edit ${category.name}` : "New category"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}
            <TextField
              label="Category name"
              fullWidth
              {...register("name")}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              {...register("description")}
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
            />
            <Controller
              control={control}
              name="image"
              render={({ field }) => (
                <ImageUploadField
                  label="Category image"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  error={errors.image?.message}
                />
              )}
            />
            <TextField
              label="Sort order"
              type="number"
              fullWidth
              helperText={errors.sortOrder?.message ?? "Lower numbers appear first on the menu."}
              {...register("sortOrder", { valueAsNumber: true })}
              error={Boolean(errors.sortOrder)}
            />
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />}
                  label="Visible on the public menu"
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={save.isPending} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {save.isPending ? "Saving..." : category ? "Save changes" : "Create category"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
