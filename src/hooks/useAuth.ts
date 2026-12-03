"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { useUiStore } from "@/stores/ui.store";
import type { SessionUser } from "@/types";

async function fetchMe(): Promise<SessionUser | null> {
  const res = await fetch("/api/auth/me", { credentials: "include" });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data?.user ?? null;
}

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, setUser, clear } = useAuthStore();
  const { showToast } = useUiStore();

  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchMe,
    retry: false,
  });

  useEffect(() => {
    if (!query.isLoading) {
      setUser(query.data ?? null);
    }
  }, [query.data, query.isLoading, setUser]);

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    },
    onSuccess: () => {
      clear();
      queryClient.clear();
      showToast("You have been signed out.", "info");
      router.push("/login");
      router.refresh();
    },
  });

  return {
    user: query.data ?? user,
    isLoading: query.isLoading,
    logout: () => logoutMutation.mutate(),
    isLoggingOut: logoutMutation.isPending,
  };
}
