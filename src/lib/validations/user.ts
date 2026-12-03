import { z } from "zod";

export const roleSlugSchema = z.enum(["admin", "waiter", "chef"]);

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Full name is required.").max(80),
  email: z.string().trim().email("Valid email address is required.").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  role: roleSlugSchema,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  role: roleSlugSchema.optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
