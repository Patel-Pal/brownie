"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type { CategoryInput, ProductInput } from "@/lib/validations/menu";
import { useUiStore } from "@/stores/ui.store";
import type { CategoryDTO, ProductDTO } from "@/types";

export const menuQueryKeys = {
  products: ["admin", "menu", "products"] as const,
  categories: ["admin", "menu", "categories"] as const,
};

export function useAdminCategories() {
  return useQuery({
    queryKey: menuQueryKeys.categories,
    queryFn: async () =>
      (await apiRequest<{ categories: CategoryDTO[] }>("/api/categories?scope=all")).data.categories,
  });
}

export function useAdminProducts() {
  return useQuery({
    queryKey: menuQueryKeys.products,
    queryFn: async () =>
      (await apiRequest<{ products: ProductDTO[] }>("/api/products?scope=admin")).data.products,
  });
}

function useInvalidateMenu() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: menuQueryKeys.products }),
      queryClient.invalidateQueries({ queryKey: menuQueryKeys.categories }),
    ]);
}

export function useSaveProduct(productId?: string) {
  const invalidate = useInvalidateMenu();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const url = productId ? `/api/products/${productId}` : "/api/products";
      const res = await apiRequest<{ product: ProductDTO }>(url, {
        method: productId ? "PATCH" : "POST",
        body: input,
      });
      return res.data.product;
    },
    onSuccess: async (product) => {
      await invalidate();
      showToast(`"${product.name}" saved.`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useToggleProductAvailability() {
  const invalidate = useInvalidateMenu();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      apiRequest<{ product: ProductDTO }>(`/api/products/${id}`, {
        method: "PATCH",
        body: { isAvailable },
      }),
    onSuccess: async (res) => {
      await invalidate();
      showToast(
        `${res.data.product.name} is now ${res.data.product.isAvailable ? "available" : "hidden"}.`,
        "success"
      );
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateMenu();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (id: string) => apiRequest(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await invalidate();
      showToast("Product removed from the menu.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useSaveCategory(categoryId?: string) {
  const invalidate = useInvalidateMenu();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: CategoryInput) => {
      const url = categoryId ? `/api/categories/${categoryId}` : "/api/categories";
      const res = await apiRequest<{ category: CategoryDTO }>(url, {
        method: categoryId ? "PATCH" : "POST",
        body: input,
      });
      return res.data.category;
    },
    onSuccess: async (category) => {
      await invalidate();
      showToast(`Category "${category.name}" saved.`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateMenu();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (id: string) => apiRequest(`/api/categories/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await invalidate();
      showToast("Category deleted.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}
