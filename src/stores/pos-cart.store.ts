"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { OrderType } from "@/constants/orders";
import { createClientId } from "@/lib/ids";

export interface CartLine {
  key: string;
  productId: string;
  productName: string;
  categoryName: string;
  variationName: string;
  unitPrice: number;
  quantity: number;
  instructions: string;
}

export interface CartFields {
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber: string;
  specialInstructions: string;
}

interface PosCartState extends CartFields {
  lines: CartLine[];
  /** Generated when the waiter opens the review step; reused on retries so a double tap cannot duplicate an order. */
  idempotencyKey: string | null;
  addLine: (line: Omit<CartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  setField: <K extends keyof CartFields>(field: K, value: CartFields[K]) => void;
  ensureIdempotencyKey: () => string;
  clearOrder: () => void;
}

const EMPTY_FIELDS: CartFields = {
  customerName: "",
  customerPhone: "",
  orderType: "dine_in",
  tableNumber: "",
  specialInstructions: "",
};

export const usePosCartStore = create<PosCartState>()(
  persist(
    (set, get) => ({
      ...EMPTY_FIELDS,
      lines: [],
      idempotencyKey: null,
      addLine: (line) =>
        set((state) => {
          const existing = state.lines.find(
            (l) =>
              l.productId === line.productId &&
              l.variationName === line.variationName &&
              l.instructions === line.instructions
          );
          // Any edit invalidates the idempotency key, so a retry can never replay an older cart.
          if (existing) {
            return {
              idempotencyKey: null,
              lines: state.lines.map((l) =>
                l.key === existing.key ? { ...l, quantity: Math.min(l.quantity + line.quantity, 50) } : l
              ),
            };
          }
          return { idempotencyKey: null, lines: [...state.lines, { ...line, key: createClientId() }] };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          idempotencyKey: null,
          lines: state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(Math.max(quantity, 1), 50) } : l)),
        })),
      removeLine: (key) =>
        set((state) => ({ idempotencyKey: null, lines: state.lines.filter((l) => l.key !== key) })),
      setField: (field, value) => set({ [field]: value, idempotencyKey: null } as Partial<PosCartState>),
      ensureIdempotencyKey: () => {
        const current = get().idempotencyKey;
        if (current) return current;
        const key = createClientId();
        set({ idempotencyKey: key });
        return key;
      },
      clearOrder: () => set({ ...EMPTY_FIELDS, lines: [], idempotencyKey: null }),
    }),
    {
      name: "bb-pos-cart",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
