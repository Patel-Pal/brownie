"use client";

import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Chip,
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
import { calculateRecipeCosts } from "@/lib/recipe-calc";
import {
  formatBaseQuantity,
  UNIT_META,
  UNIT_OPTIONS,
  unitFamily,
  type UnitCode,
} from "@/lib/units";
import { recipeInputSchema, type RecipeInput, type RecipeUpdateInput } from "@/lib/validations/recipe";
import { formatCurrency } from "@/utils/format";
import type { IngredientDTO, ProductDTO, RecipeDTO } from "@/types";
import { useSaveRecipe } from "./recipes.api";

interface RecipeFormDialogProps {
  recipe: RecipeDTO | null;
  products: ProductDTO[];
  ingredients: IngredientDTO[];
  defaultProductId?: string;
  onClose: () => void;
}

/** Sensible default: grams for kg, millilitres for litres, pieces for count items. */
function defaultRecipeUnit(stockUnit: UnitCode): UnitCode {
  if (stockUnit === "kg") return "gram";
  if (stockUnit === "litre") return "ml";
  return stockUnit;
}

/** Mounted only while open so each open starts with a fresh form state. */
export function RecipeFormDialog({
  recipe,
  products,
  ingredients,
  defaultProductId,
  onClose,
}: RecipeFormDialogProps) {
  const isEdit = Boolean(recipe);
  const save = useSaveRecipe(recipe?.id);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const ingredientById = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RecipeInput>({
    resolver: zodResolver(recipeInputSchema),
    defaultValues: {
      productId: recipe?.productId ?? defaultProductId ?? products[0]?.id ?? "",
      name: recipe?.name ?? "",
      batchYield: recipe?.batchYield ?? 12,
      notes: recipe?.notes ?? "",
      isDefault: recipe?.isDefault ?? false,
      lines: recipe?.lines.length
        ? recipe.lines.map((l) => ({ ingredientId: l.ingredientId, quantity: l.quantity, unit: l.unit }))
        : [],
    },
  });

  const lines = useFieldArray({ control, name: "lines" });
  const watchedLines = useWatch({ control, name: "lines" });
  const batchYield = useWatch({ control, name: "batchYield" });

  // Live cost preview uses the same pure calculation as the server.
  // `lineCosts` is aligned with the form's line index so per-line numbers stay correct.
  const { preview, lineCosts } = useMemo(() => {
    const inputs = (watchedLines ?? []).map((line) => {
      const ing = line ? ingredientById.get(line.ingredientId) : undefined;
      if (!ing || !line?.quantity || !line.unit) return null;
      if (unitFamily(line.unit) !== unitFamily(ing.unit as UnitCode)) return null;
      return {
        quantity: line.quantity,
        unit: line.unit,
        ingredientUnit: ing.unit as UnitCode,
        purchasePrice: ing.purchasePrice,
      };
    });

    const valid = inputs.filter((x): x is NonNullable<typeof x> => x !== null);
    if (valid.length === 0 || !batchYield || batchYield <= 0) {
      return { preview: null, lineCosts: inputs.map(() => null) };
    }

    try {
      const total = calculateRecipeCosts(batchYield, valid);
      const perLine = inputs.map((input) =>
        input ? calculateRecipeCosts(batchYield, [input]).lines[0] : null
      );
      return { preview: total, lineCosts: perLine };
    } catch {
      return { preview: null, lineCosts: inputs.map(() => null) };
    }
  }, [watchedLines, batchYield, ingredientById]);

  function duplicateIngredientIds(): Set<string> {
    const seen = new Set<string>();
    const dupes = new Set<string>();
    for (const line of watchedLines ?? []) {
      if (!line.ingredientId) continue;
      if (seen.has(line.ingredientId)) dupes.add(line.ingredientId);
      seen.add(line.ingredientId);
    }
    return dupes;
  }
  const dupes = duplicateIngredientIds();

  async function onSubmit(values: RecipeInput) {
    setSubmitError(null);
    try {
      if (isEdit) {
        // The product link is fixed for an existing recipe, so it is not sent on update.
        const update: RecipeUpdateInput = {
          name: values.name,
          batchYield: values.batchYield,
          notes: values.notes,
          isDefault: values.isDefault,
          lines: values.lines,
        };
        await save.mutateAsync(update);
      } else {
        await save.mutateAsync(values);
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save this recipe.");
    }
  }

  return (
    <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
          {isEdit ? `Edit ${recipe?.name}` : "New recipe"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Controller
                control={control}
                name="productId"
                render={({ field }) => (
                  <TextField
                    label="Product"
                    select
                    fullWidth
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isEdit}
                    error={Boolean(errors.productId)}
                    helperText={errors.productId?.message ?? (isEdit ? "A recipe stays with its product." : undefined)}
                  >
                    {products.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <TextField
                label="Recipe name"
                fullWidth
                placeholder="e.g. Classic Crinkle Base"
                {...register("name")}
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
              <TextField
                label="Portions per batch"
                type="number"
                fullWidth
                {...register("batchYield", { valueAsNumber: true })}
                error={Boolean(errors.batchYield)}
                helperText={errors.batchYield?.message ?? "How many sellable pieces one full batch makes."}
              />
              <TextField label="Method notes" fullWidth {...register("notes")} error={Boolean(errors.notes)} helperText={errors.notes?.message} />
              <Controller
                control={control}
                name="isDefault"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />}
                    label="Default recipe"
                  />
                )}
              />
            </div>

            <Divider />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Typography variant="overline" sx={{ color: "#8F4E22", fontWeight: 700, letterSpacing: "0.16em" }}>
                  Ingredients per batch
                </Typography>
                <Button
                  size="small"
                  startIcon={<Plus className="h-4 w-4" />}
                  disabled={ingredients.length === 0}
                  onClick={() => {
                    const first = ingredients[0];
                    lines.append({
                      ingredientId: first?.id ?? "",
                      quantity: 0,
                      unit: first ? defaultRecipeUnit(first.unit as UnitCode) : "gram",
                    });
                  }}
                >
                  Add ingredient
                </Button>
              </div>

              {ingredients.length === 0 ? (
                <Alert severity="info">Add ingredients in Ingredients & Stock before building a recipe.</Alert>
              ) : null}

              {errors.lines?.root?.message ? <Alert severity="error">{errors.lines.root.message}</Alert> : null}

              {lines.fields.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No ingredients yet. Add the quantities required to make one batch.
                </Typography>
              ) : null}

              {lines.fields.map((field, index) => {
                const current = watchedLines?.[index];
                const ing = current ? ingredientById.get(current.ingredientId) : undefined;
                const stockUnit = (ing?.unit ?? "kg") as UnitCode;
                const compatibleUnits = UNIT_OPTIONS.filter((u) => u.family === unitFamily(stockUnit));
                const isDuplicate = Boolean(current?.ingredientId && dupes.has(current.ingredientId));
                const lineError = errors.lines?.[index];
                const linePreview = lineCosts[index];

                return (
                  <div
                    key={field.id}
                    className="grid gap-3 rounded-xl border border-[#EADCCB] bg-[#FFFCF8] p-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-start"
                  >
                    <Controller
                      control={control}
                      name={`lines.${index}.ingredientId`}
                      render={({ field: f }) => (
                        <TextField
                          label="Ingredient"
                          select
                          size="small"
                          value={f.value}
                          onChange={(e) => {
                            f.onChange(e.target.value);
                            const next = ingredientById.get(e.target.value);
                            if (next) {
                              setValue(`lines.${index}.unit`, defaultRecipeUnit(next.unit as UnitCode), {
                                shouldValidate: true,
                              });
                            }
                          }}
                          error={isDuplicate || Boolean(lineError?.ingredientId)}
                          helperText={
                            isDuplicate
                              ? "Already in this recipe — combine the quantities."
                              : ing
                                ? `In stock: ${formatBaseQuantity(ing.currentStock * UNIT_META[stockUnit].factor, unitFamily(stockUnit))} · ${formatCurrency(ing.purchasePrice)}/${UNIT_META[stockUnit].label}`
                                : undefined
                          }
                        >
                          {ingredients.map((i) => (
                            <MenuItem key={i.id} value={i.id}>
                              {i.name} <span className="ml-2 text-xs text-[#8A7062]">{i.sku}</span>
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                    <TextField
                      label="Quantity"
                      type="number"
                      size="small"
                      slotProps={{ htmlInput: { step: "any", min: 0 } }}
                      {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
                      error={Boolean(lineError?.quantity)}
                      helperText={lineError?.quantity?.message}
                    />
                    <Controller
                      control={control}
                      name={`lines.${index}.unit`}
                      render={({ field: f }) => (
                        <TextField
                          label="Unit"
                          select
                          size="small"
                          value={f.value}
                          onChange={f.onChange}
                          error={Boolean(lineError?.unit)}
                          helperText={
                            linePreview
                              ? `${formatBaseQuantity(linePreview.baseQuantity, unitFamily(stockUnit))} · ${formatCurrency(linePreview.perPortionCost)}/portion`
                              : undefined
                          }
                        >
                          {compatibleUnits.map((u) => (
                            <MenuItem key={u.value} value={u.value}>
                              {u.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                    <IconButton
                      aria-label={`Remove ingredient line ${index + 1}`}
                      onClick={() => lines.remove(index)}
                      sx={{ justifySelf: "end" }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                );
              })}
            </div>

            <Divider />

            <div className="rounded-2xl bg-[#24140D] p-4 text-[#FBF6EF]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4A373]">Live cost preview</p>
              {preview ? (
                <div className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
                  <Stat label="Cost per batch" value={formatCurrency(preview.costPerBatch)} />
                  <Stat label={`Cost per portion (÷ ${batchYield})`} value={formatCurrency(preview.costPerPortion)} strong />
                </div>
              ) : (
                <p className="mt-2 text-sm text-[#CBB8A6]">
                  Add ingredients with compatible units and a batch yield to see costs.
                </p>
              )}
              <Chip
                size="small"
                label="Costs use current purchase prices"
                sx={{ mt: 2, bgcolor: "#3D2317", color: "#D9C7B7" }}
              />
            </div>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={save.isPending} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={save.isPending || dupes.size > 0 || lines.fields.length === 0}
          >
            {save.isPending ? "Saving..." : isEdit ? "Save recipe" : "Create recipe"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <p className="text-xs text-[#CBB8A6]">{label}</p>
      <p className={strong ? "font-display text-2xl font-bold text-[#F4C58F]" : "font-display text-xl font-bold"}>
        {value}
      </p>
    </div>
  );
}
