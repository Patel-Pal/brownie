"use client";

import { useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { Plus, Trash2 } from "lucide-react";
import { ImageUploadField } from "@/components/forms/ImageUploadField";
import { productInputSchema, type ProductInput } from "@/lib/validations/menu";
import type { CategoryDTO, ProductDTO } from "@/types";
import { useSaveProduct } from "./menu.api";

const MAX_IMAGES = 8;
const MAX_VARIATIONS = 12;

const DIETARY_OPTIONS = [
  { value: "veg", label: "Vegetarian" },
  { value: "eggless", label: "Eggless" },
  { value: "contains_egg", label: "Contains egg" },
] as const;

function parseTags(text: string): string[] {
  return text
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);
}

interface ProductFormDialogProps {
  product: ProductDTO | null;
  categories: CategoryDTO[];
  onClose: () => void;
}

/** Mounted only while open so each open starts with a fresh form state. */
export function ProductFormDialog({ product, categories, onClose }: ProductFormDialogProps) {
  const isEdit = Boolean(product);
  const save = useSaveProduct(product?.id);
  const [tagsText, setTagsText] = useState(product?.tags.join(", ") ?? "");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues: {
      name: product?.name ?? "",
      shortDescription: product?.shortDescription ?? "",
      description: product?.description ?? "",
      categoryId: product?.categoryId ?? categories[0]?.id ?? "",
      price: product?.price ?? 0,
      images: product?.images?.length ? product.images : [""],
      variations: product?.variations?.length
        ? product.variations.map((v) => ({ ...v }))
        : [{ name: "Single Square", price: 0, portionCount: 1, isAvailable: true }],
      dietaryType: product?.dietaryType ?? "veg",
      isAvailable: product?.isAvailable ?? true,
      isFeatured: product?.isFeatured ?? false,
      isBestSeller: product?.isBestSeller ?? false,
      tags: product?.tags ?? [],
      preparationTimeMins: product?.preparationTimeMins ?? 10,
    },
  });

  const variations = useFieldArray({ control, name: "variations" });
  const images = useWatch({ control, name: "images" });
  const categoryId = useWatch({ control, name: "categoryId" });
  const dietaryType = useWatch({ control, name: "dietaryType" });

  async function onSubmit(values: ProductInput) {
    setSubmitError(null);
    // Empty image rows are dropped so only real URLs are stored.
    const payload: ProductInput = {
      ...values,
      images: values.images.filter((url) => url.trim() !== ""),
    };
    try {
      await save.mutateAsync(payload);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save this product.");
    }
  }

  return (
    <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
          {isEdit ? `Edit ${product?.name}` : "New product"}
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2.5}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}

            <Section title="Details">
              <TextField
                label="Product name"
                fullWidth
                {...register("name")}
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
              />
              <TextField
                label="Category"
                select
                fullWidth
                value={categoryId}
                onChange={(e) => setValue("categoryId", e.target.value, { shouldValidate: true })}
                error={Boolean(errors.categoryId)}
                helperText={
                  errors.categoryId?.message ??
                  (categories.length === 0 ? "Create a category first." : undefined)
                }
              >
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                    {!c.isActive ? " (inactive)" : ""}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Short description"
                fullWidth
                multiline
                minRows={2}
                {...register("shortDescription")}
                error={Boolean(errors.shortDescription)}
                helperText={errors.shortDescription?.message ?? "Shown on menu cards (10–220 characters)."}
              />
              <TextField
                label="Full description"
                fullWidth
                multiline
                minRows={3}
                {...register("description")}
                error={Boolean(errors.description)}
                helperText={errors.description?.message}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <TextField
                  label="Base price (₹)"
                  type="number"
                  fullWidth
                  slotProps={{ htmlInput: { step: 1, min: 0 } }}
                  {...register("price", { valueAsNumber: true })}
                  error={Boolean(errors.price)}
                  helperText={errors.price?.message}
                />
                <TextField
                  label="Prep time (mins)"
                  type="number"
                  fullWidth
                  {...register("preparationTimeMins", { valueAsNumber: true })}
                  error={Boolean(errors.preparationTimeMins)}
                  helperText={errors.preparationTimeMins?.message}
                />
                <TextField
                  label="Dietary type"
                  select
                  fullWidth
                  value={dietaryType}
                  onChange={(e) =>
                    setValue("dietaryType", e.target.value as ProductInput["dietaryType"], {
                      shouldValidate: true,
                    })
                  }
                >
                  {DIETARY_OPTIONS.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </TextField>
              </div>
              <TextField
                label="Tags"
                fullWidth
                value={tagsText}
                onChange={(e) => {
                  setTagsText(e.target.value);
                  setValue("tags", parseTags(e.target.value), { shouldValidate: true });
                }}
                error={Boolean(errors.tags)}
                helperText={errors.tags?.message ?? "Comma separated, e.g. Real Chocolate, Gift Pick"}
              />
            </Section>

            <Section title="Variations & portions">
              <Typography variant="body2" color="text.secondary">
                Portions tell the kitchen how many recipe portions a variation consumes (a Box of 4 uses 4).
              </Typography>
              {variations.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-xl border border-[#EADCCB] bg-[#FFFCF8] p-3 sm:grid-cols-[1.6fr_1fr_1fr_auto_auto] sm:items-start"
                >
                  <TextField
                    label="Variation"
                    size="small"
                    {...register(`variations.${index}.name`)}
                    error={Boolean(errors.variations?.[index]?.name)}
                    helperText={errors.variations?.[index]?.name?.message}
                  />
                  <TextField
                    label="Price (₹)"
                    type="number"
                    size="small"
                    {...register(`variations.${index}.price`, { valueAsNumber: true })}
                    error={Boolean(errors.variations?.[index]?.price)}
                    helperText={errors.variations?.[index]?.price?.message}
                  />
                  <TextField
                    label="Portions"
                    type="number"
                    size="small"
                    {...register(`variations.${index}.portionCount`, { valueAsNumber: true })}
                    error={Boolean(errors.variations?.[index]?.portionCount)}
                    helperText={errors.variations?.[index]?.portionCount?.message}
                  />
                  <Controller
                    control={control}
                    name={`variations.${index}.isAvailable`}
                    render={({ field: f }) => (
                      <FormControlLabel
                        sx={{ m: 0, pt: 0.75 }}
                        control={<Switch checked={f.value} onChange={(_, v) => f.onChange(v)} />}
                        label="On"
                      />
                    )}
                  />
                  <IconButton
                    aria-label={`Remove variation ${index + 1}`}
                    disabled={variations.fields.length === 1}
                    onClick={() => variations.remove(index)}
                    sx={{ justifySelf: "end" }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              ))}
              {errors.variations?.root?.message ? (
                <Alert severity="error">{errors.variations.root.message}</Alert>
              ) : null}
              <div>
                <Button
                  size="small"
                  startIcon={<Plus className="h-4 w-4" />}
                  disabled={variations.fields.length >= MAX_VARIATIONS}
                  onClick={() =>
                    variations.append({ name: "", price: 0, portionCount: 1, isAvailable: true })
                  }
                >
                  Add variation
                </Button>
              </div>
            </Section>

            <Section title="Images">
              {images.map((url, index) => (
                <ImageUploadField
                  key={index}
                  label={`Image ${index + 1}`}
                  value={url}
                  error={errors.images?.[index]?.message}
                  onChange={(next) => {
                    const copy = [...images];
                    copy[index] = next;
                    setValue("images", copy, { shouldValidate: true });
                  }}
                />
              ))}
              <div className="flex gap-2">
                <Button
                  size="small"
                  disabled={images.length >= MAX_IMAGES}
                  startIcon={<Plus className="h-4 w-4" />}
                  onClick={() => setValue("images", [...images, ""])}
                >
                  Add image
                </Button>
                {images.length > 1 ? (
                  <Button
                    size="small"
                    color="inherit"
                    onClick={() => setValue("images", images.slice(0, -1))}
                  >
                    Remove last
                  </Button>
                ) : null}
              </div>
            </Section>

            <Section title="Visibility">
              <Controller
                control={control}
                name="isAvailable"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />}
                    label="Available to order"
                  />
                )}
              />
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />}
                    label="Featured on the homepage"
                  />
                )}
              />
              <Controller
                control={control}
                name="isBestSeller"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />}
                    label="Best seller badge"
                  />
                )}
              />
            </Section>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={save.isPending} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {save.isPending ? "Saving..." : isEdit ? "Save changes" : "Create product"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.75}>
      <div>
        <Divider />
        <Typography
          variant="overline"
          sx={{ display: "block", mt: 1.5, color: "#8F4E22", fontWeight: 700, letterSpacing: "0.16em" }}
        >
          {title}
        </Typography>
      </div>
      {children}
    </Stack>
  );
}
