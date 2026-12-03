import { z } from "zod";

export const createReviewSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, "Please enter your name (at least 2 characters).")
      .max(80, "Name cannot exceed 80 characters."),
    customerEmail: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .toLowerCase()
      .optional()
      .or(z.literal("")),
    customerPhone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{8,20}$/, "Please enter a valid mobile number.")
      .optional()
      .or(z.literal("")),
    rating: z
      .number()
      .int("Rating must be a whole number.")
      .min(1, "Please select a rating between 1 and 5.")
      .max(5, "Rating cannot exceed 5."),
    comment: z
      .string()
      .trim()
      .min(10, "Please share at least 10 characters about your experience.")
      .max(800, "Review cannot exceed 800 characters."),
    orderReference: z
      .string()
      .trim()
      .max(40, "Order reference is too long.")
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (data) => Boolean(data.customerEmail?.trim() || data.customerPhone?.trim()),
    {
      message: "Please provide either a mobile number or an email address.",
      path: ["customerEmail"],
    }
  );

export const moderateReviewSchema = z.object({
  status: z.enum(["approved", "rejected", "pending"]),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;
