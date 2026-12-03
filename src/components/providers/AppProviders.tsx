"use client";

import { useState, type ReactNode } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { Alert, CssBaseline, Snackbar, ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { brownieTheme } from "@/theme/mui-theme";
import { useUiStore } from "@/stores/ui.store";

function GlobalToast() {
  const { toast, closeToast } = useUiStore();
  return (
    <Snackbar
      open={toast.open}
      autoHideDuration={4500}
      onClose={closeToast}
      anchorOrigin={{ vertical: "top", horizontal: "center" }}
      // Top of the screen so it never covers the cart bar or bottom actions; respects the phone notch.
      sx={{ top: { xs: "calc(env(safe-area-inset-top, 0px) + 8px)", sm: 24 } }}
    >
      <Alert
        onClose={closeToast}
        severity={toast.severity}
        variant="filled"
        sx={{
          width: "100%",
          maxWidth: 480,
          borderRadius: 3,
          fontWeight: 500,
          boxShadow: "0 10px 28px rgba(36,20,13,0.25)",
        }}
      >
        {toast.message}
      </Alert>
    </Snackbar>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <AppRouterCacheProvider options={{ key: "bb" }}>
      <ThemeProvider theme={brownieTheme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          {children}
          <GlobalToast />
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
