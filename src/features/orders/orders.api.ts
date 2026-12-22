"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { useSocketConnected } from "@/lib/socket/client";
import type { OrderStatus, OrderAction, DiscountType, PaymentMethod, OrderType } from "@/constants/orders";
import { useUiStore } from "@/stores/ui.store";
import type {
  BusinessSettingsDTO,
  CategoryDTO,
  IngredientDTO,
  KitchenIngredientReportDTO,
  OrderDTO,
  ProductDTO,
} from "@/types";

/** All order queries share the ["orders"] prefix so one socket event can refresh every view. */
export const orderKeys = {
  all: ["orders"] as const,
  list: (scope: string, filters: Record<string, unknown>) => ["orders", "list", scope, filters] as const,
  detail: (id: string) => ["orders", "detail", id] as const,
  kitchenReports: ["orders", "kitchen-reports"] as const,
};

export function useOrderList(
  scope: "mine" | "kitchen",
  options: { statuses?: OrderStatus[]; search?: string; limit?: number; enabled?: boolean } = {}
) {
  const statusKey = options.statuses?.join(",") ?? "";
  const search = options.search?.trim() ?? "";
  const limit = options.limit ?? null;
  const socketConnected = useSocketConnected();

  return useQuery({
    queryKey: orderKeys.list(scope, { statuses: statusKey, search, limit }),
    queryFn: async () => {
      const params = new URLSearchParams({ scope });
      if (statusKey) params.set("status", statusKey);
      if (search) params.set("q", search);
      if (limit) params.set("limit", String(limit));
      const res = await apiRequest<{ orders: OrderDTO[] }>(`/api/orders?${params.toString()}`);
      return res.data.orders;
    },
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    // Socket events drive live updates. If the socket is down (blocked proxy, serverless host,
    // restart) fall back to fast polling so the chef never has to refresh by hand.
    refetchInterval: socketConnected ? 45_000 : 5_000,
    refetchOnWindowFocus: true,
  });
}

/** Public business settings; the GST percentage shown in the billing preview comes from here. */
export function useTaxSettings() {
  return useQuery({
    queryKey: ["pos", "settings"],
    queryFn: async () => (await apiRequest<{ settings: BusinessSettingsDTO }>("/api/settings")).data.settings,
    // Short, because the admin can switch GST on or off at any time and the checkout total must match the server.
    staleTime: 15_000,
  });
}

/** Ice cream add-on set by the admin. `enabled` is false when it is switched off or has no price. */
export function useIceCreamOption(): { enabled: boolean; price: number } {
  const { data } = useTaxSettings();
  const price = data?.iceCreamPrice ?? 0;
  return { enabled: data?.iceCreamEnabled === true && price > 0, price };
}

export function useOrderDetail(orderId: string | null) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ""),
    queryFn: async () => (await apiRequest<{ order: OrderDTO }>(`/api/orders/${orderId}`)).data.order,
    enabled: Boolean(orderId),
  });
}

export function usePosMenu() {
  const products = useQuery({
    queryKey: ["pos", "products"],
    queryFn: async () => (await apiRequest<{ products: ProductDTO[] }>("/api/products")).data.products,
  });
  const categories = useQuery({
    queryKey: ["pos", "categories"],
    queryFn: async () => (await apiRequest<{ categories: CategoryDTO[] }>("/api/categories")).data.categories,
  });
  return {
    products: products.data ?? [],
    categories: categories.data ?? [],
    isLoading: products.isLoading || categories.isLoading,
    isError: products.isError || categories.isError,
    refetch: () => Promise.all([products.refetch(), categories.refetch()]),
  };
}

function useInvalidateOrders() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: orderKeys.all });
}

export interface CreateOrderInput {
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber: string;
  specialInstructions: string;
  items: { productId: string; variationName: string; quantity: number; instructions: string }[];
}

export function useCreateOrder() {
  const invalidate = useInvalidateOrders();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: CreateOrderInput) =>
      apiRequest<{ order: OrderDTO }>("/api/orders", { method: "POST", body: input }),
    onSuccess: async (res) => {
      await invalidate();
      showToast(res.message ?? `Order ${res.data.order.orderNumber} sent to the kitchen.`, "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}

export function useOrderAction() {
  const invalidate = useInvalidateOrders();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (vars: { orderId: string; action: OrderAction; reason?: string }) =>
      apiRequest<{ order: OrderDTO }>(`/api/orders/${vars.orderId}/status`, {
        method: "POST",
        body: { action: vars.action, reason: vars.reason ?? "" },
      }),
    onSuccess: async (res) => {
      await invalidate();
      showToast(res.message ?? "Order updated.", "success");
    },
    onError: async (err: Error) => {
      await invalidate();
      showToast(err.message, "error");
    },
  });
}

export interface BillInput {
  discountType: DiscountType;
  discountValue: number;
  discountReason: string;
}

export interface CollectPaymentInput {
  bill: BillInput;
  payment: {
    method: PaymentMethod;
    /** Cash handed over; null means "exact amount". Ignored for non-cash methods. */
    amountReceived: number | null;
    reference: string;
    idempotencyKey: string;
  };
}

/**
 * One-step checkout for the waiter: the server first stores the bill (totals are always recomputed
 * server-side), then the payment is recorded against exactly that total. The payment idempotency key
 * makes a double tap or network retry safe.
 */
export function useCollectPayment(orderId: string) {
  const invalidate = useInvalidateOrders();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async ({ bill, payment }: CollectPaymentInput) => {
      const billed = await apiRequest<{ order: OrderDTO }>(`/api/orders/${orderId}/bill`, {
        method: "PUT",
        body: bill,
      });
      const total = billed.data.order.totalAmount;
      return apiRequest<{ order: OrderDTO }>(`/api/orders/${orderId}/payments`, {
        method: "POST",
        body: {
          method: payment.method,
          amountReceived: payment.method === "cash" ? (payment.amountReceived ?? total) : total,
          reference: payment.method === "cash" ? "" : payment.reference,
          expectedTotal: total,
          idempotencyKey: payment.idempotencyKey,
        },
      });
    },
    onSuccess: async (res) => {
      await invalidate();
      showToast(res.message ?? "Payment collected.", "success");
    },
    onError: async (err: Error) => {
      await invalidate();
      showToast(err.message, "error");
    },
  });
}

export function useKitchenReports(enabled = true) {
  return useQuery({
    queryKey: orderKeys.kitchenReports,
    queryFn: async () =>
      (await apiRequest<{ reports: KitchenIngredientReportDTO[] }>("/api/kitchen/ingredient-reports")).data.reports,
    enabled,
  });
}

export function useIngredientOptions(enabled = true) {
  return useQuery({
    queryKey: ["pos", "ingredients"],
    queryFn: async () => (await apiRequest<{ ingredients: IngredientDTO[] }>("/api/ingredients")).data.ingredients,
    enabled,
  });
}

export function useReportIngredient() {
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (input: { ingredientId: string; note: string }) =>
      apiRequest<{ report: KitchenIngredientReportDTO }>("/api/kitchen/ingredient-reports", {
        method: "POST",
        body: input,
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: orderKeys.kitchenReports });
      showToast(res.message ?? "Ingredient reported.", "warning");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });
}
