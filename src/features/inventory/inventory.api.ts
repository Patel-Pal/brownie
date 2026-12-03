"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type {
  IngredientCreateInput,
  IngredientUpdateInput,
  StockAdjustmentInput,
} from "@/lib/validations/inventory";
import { useUiStore } from "@/stores/ui.store";
import type { IngredientDTO, InventoryTransactionDTO } from "@/types";

export const inventoryQueryKeys = {
  ingredients: ["admin", "inventory", "ingredients"] as const,
  transactions: (id: string) => ["admin", "inventory", "transactions", id] as const,
};

export function useIngredients() {
  return useQuery({
    queryKey: inventoryQueryKeys.ingredients,
    queryFn: async () =>
      (await apiRequest<{ ingredients: IngredientDTO[] }>("/api/ingredients")).data.ingredients,
  });
}

export function useIngredientTransactions(ingredientId: string | null) {
  return useQuery({
    queryKey: inventoryQueryKeys.transactions(ingredientId ?? "none"),
    enabled: Boolean(ingredientId),
    queryFn: async () =>
      (
        await apiRequest<{ transactions: InventoryTransactionDTO[] }>(
          `/api/ingredients/${ingredientId}/transactions`
        )
      ).data.transactions,
  });
}

/** Ingredient stock changes also affect recipes (costs) and the menu availability view. */
function useInvalidateInventory() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
}

export function useSaveIngredient(ingredientId?: string) {
  const invalidate = useInvalidateInventory();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: IngredientCreateInput | IngredientUpdateInput) => {
      const url = ingredientId ? `/api/ingredients/${ingredientId}` : "/api/ingredients";
      const res = await apiRequest<{ ingredient: IngredientDTO }>(url, {
        method: ingredientId ? "PATCH" : "POST",
        body: input,
      });
      return res.data.ingredient;
    },
    onSuccess: async (ingredient) => {
      await invalidate();
      showToast(`"${ingredient.name}" saved.`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useDeleteIngredient() {
  const invalidate = useInvalidateInventory();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (id: string) => apiRequest(`/api/ingredients/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await invalidate();
      showToast("Ingredient removed.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useAdjustStock(ingredientId: string) {
  const invalidate = useInvalidateInventory();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: StockAdjustmentInput) => {
      const res = await apiRequest<{ ingredient: IngredientDTO }>(
        `/api/ingredients/${ingredientId}/adjust`,
        { method: "POST", body: input }
      );
      return res.data.ingredient;
    },
    onSuccess: async (ingredient) => {
      await invalidate();
      await queryClient.invalidateQueries({ queryKey: inventoryQueryKeys.transactions(ingredientId) });
      showToast(`${ingredient.name} stock updated.`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}
