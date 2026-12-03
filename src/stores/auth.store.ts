"use client";

import { create } from "zustand";
import type { Permission, SessionUser } from "@/types";

interface AuthState {
  user: SessionUser | null;
  hydrated: boolean;
  setUser: (user: SessionUser | null) => void;
  setHydrated: (hydrated: boolean) => void;
  hasPermission: (permission: Permission) => boolean;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  hydrated: false,
  setUser: (user) => set({ user, hydrated: true }),
  setHydrated: (hydrated) => set({ hydrated }),
  hasPermission: (permission) => {
    const user = get().user;
    if (!user) return false;
    if (user.role === "admin") return true;
    return user.permissions.includes(permission);
  },
  clear: () => set({ user: null, hydrated: true }),
}));
