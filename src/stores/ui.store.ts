"use client";

import { create } from "zustand";
import type { ProductDTO } from "@/types";

export interface ToastMessage {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info" | "warning";
}

interface UiState {
  toast: ToastMessage;
  selectedProduct: ProductDTO | null;
  showToast: (
    message: string,
    severity?: "success" | "error" | "info" | "warning"
  ) => void;
  closeToast: () => void;
  openProductModal: (product: ProductDTO) => void;
  closeProductModal: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  toast: { open: false, message: "", severity: "info" },
  selectedProduct: null,
  showToast: (message, severity = "success") =>
    set({ toast: { open: true, message, severity } }),
  closeToast: () =>
    set((state) => ({ toast: { ...state.toast, open: false } })),
  openProductModal: (product) => set({ selectedProduct: product }),
  closeProductModal: () => set({ selectedProduct: null }),
}));
