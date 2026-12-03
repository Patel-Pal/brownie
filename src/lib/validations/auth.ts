import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address.").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(128, "Password is too long."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter your registered email address.").toLowerCase(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
