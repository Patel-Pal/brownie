"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, EyeOff, Lock, LogIn, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { useAuthStore } from "@/stores/auth.store";
import { useUiStore } from "@/stores/ui.store";

const DEMO_ROLES = [
  { role: "Admin", email: "admin@browniebuddies.in" },
  { role: "Waiter", email: "waiter@browniebuddies.in" },
  { role: "Chef", email: "chef@browniebuddies.in" },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const showToast = useUiStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginInput) => {
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMessage(
          json?.error?.message || "Sign-in failed. Please verify your credentials."
        );
        return;
      }

      const user = json.data.user;
      setUser(user);
      queryClient.setQueryData(["auth", "me"], user);
      showToast(json.message || `Welcome back, ${user.name}!`, "success");

      const nextPath = searchParams.get("next");
      const target =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : json.data.redirectTo || "/admin";

      router.push(target);
      router.refresh();
    } catch {
      setErrorMessage("Unable to connect to server. Please try again.");
    }
  };

  return (
    <div className="w-full max-w-md">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6E5547] transition-colors hover:text-[#24140D]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Storefront
      </Link>

      <div className="mb-7">
        <BrandLogo />
        <h1 className="mt-6 font-display text-4xl font-bold text-[#24140D]">
          Staff Portal Sign In
        </h1>
        <p className="mt-2 text-sm text-[#6E5547]">
          Authorized access for Administrators, Waiters, and Kitchen Chefs.
        </p>
      </div>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2.5 }}>
          {errorMessage}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <TextField
          fullWidth
          label="Work Email"
          type="email"
          autoComplete="email"
          {...register("email")}
          error={Boolean(errors.email)}
          helperText={errors.email?.message}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Mail className="h-4 w-4 text-[#8F4E22]" />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          fullWidth
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          {...register("password")}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Lock className="h-4 w-4 text-[#8F4E22]" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                    size="small"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        <div className="flex items-center justify-end">
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#8F4E22] hover:text-[#3B2117] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          disabled={isSubmitting}
          endIcon={<LogIn className="h-4 w-4" />}
        >
          {isSubmitting ? "Signing In..." : "Sign In to Workspace"}
        </Button>
      </form>

      {/* Seeded Accounts Helper */}
      <div className="mt-8 rounded-2xl border border-[#E6D5C3] bg-white p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8F4E22]">
          Seeded Team Accounts (Click to autofill)
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {DEMO_ROLES.map((item) => (
            <button
              key={item.email}
              type="button"
              onClick={() => {
                setValue("email", item.email, { shouldValidate: true });
                setValue("password", "Brownie@123", { shouldValidate: true });
              }}
              className="cursor-pointer rounded-xl border border-[#EFE3D5] bg-[#FBF6EF] px-3 py-2 text-left transition-colors hover:border-[#B86B35]"
            >
              <span className="block text-xs font-bold text-[#24140D]">
                {item.role}
              </span>
              <span className="block truncate text-[11px] text-[#6E5547]">
                {item.email}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] text-[#7D6354]">
          Run <code className="font-mono">npm run seed</code> with{" "}
          <code className="font-mono">MONGODB_URI</code> configured to initialize
          these accounts.
        </p>
      </div>
    </div>
  );
}
