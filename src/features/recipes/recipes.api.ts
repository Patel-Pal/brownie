"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type { RecipeInput, RecipeUpdateInput } from "@/lib/validations/recipe";
import { useUiStore } from "@/stores/ui.store";
import type { RecipeDTO } from "@/types";

export const recipeQueryKeys = {
  recipes: ["admin", "recipes"] as const,
};

export function useRecipes() {
  return useQuery({
    queryKey: recipeQueryKeys.recipes,
    queryFn: async () => (await apiRequest<{ recipes: RecipeDTO[] }>("/api/recipes")).data.recipes,
  });
}

function useInvalidateRecipeData() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: recipeQueryKeys.recipes }),
      // Recipe counts show on product cards.
      queryClient.invalidateQueries({ queryKey: ["admin", "menu", "products"] }),
    ]);
}

export function useSaveRecipe(recipeId?: string) {
  const invalidate = useInvalidateRecipeData();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: RecipeInput | RecipeUpdateInput) => {
      const url = recipeId ? `/api/recipes/${recipeId}` : "/api/recipes";
      const res = await apiRequest<{ recipe: RecipeDTO }>(url, {
        method: recipeId ? "PATCH" : "POST",
        body: input,
      });
      return res.data.recipe;
    },
    onSuccess: async (recipe) => {
      await invalidate();
      showToast(`"${recipe.name}" saved (v${recipe.version}).`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useDeleteRecipe() {
  const invalidate = useInvalidateRecipeData();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (id: string) => apiRequest(`/api/recipes/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await invalidate();
      showToast("Recipe deleted.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}
