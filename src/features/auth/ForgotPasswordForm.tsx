"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, InputAdornment, TextField } from "@mui/material";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";

export function ForgotPasswordForm() {
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setErrorMsg(null);
    setSubmittedMsg(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message || "Unable to process request.");
        return;
      }
      setSubmittedMsg(
        json?.message ||
          "If an active staff account exists for that email, a reset link has been sent."
      );
    } catch {
      setErrorMsg("Network error. Please try again.");
    }
  };

  return (
    <div className="w-full max-w-md">
      <Link
        href="/login"
        className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6E5547] hover:text-[#24140D]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Sign In
      </Link>

      <BrandLogo />
      <h1 className="mt-6 font-display text-4xl font-bold text-[#24140D]">
        Reset Staff Password
      </h1>
      <p className="mt-2 text-sm text-[#6E5547]">
        Enter your registered Brownie Buddies work email to receive a secure
        password reset link.
      </p>

      {submittedMsg && (
        <Alert severity="success" sx={{ mt: 3, borderRadius: 2.5 }}>
          {submittedMsg}
        </Alert>
      )}
      {errorMsg && (
        <Alert severity="error" sx={{ mt: 3, borderRadius: 2.5 }}>
          {errorMsg}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 space-y-4"
      >
        <TextField
          fullWidth
          label="Registered Work Email"
          type="email"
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

        <Button
          type="submit"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          disabled={isSubmitting}
          endIcon={<Send className="h-4 w-4" />}
        >
          {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
        </Button>
      </form>
    </div>
  );
}
