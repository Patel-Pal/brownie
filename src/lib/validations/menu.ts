import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F\d]{24}$/, "Invalid identifier.");

const isHttpUrlOrEmpty = (value: string) => value === "" || /^https?:\/\/\S+$/i.test(value);

const optionalImageUrl = z
  .string()
  .trim()
  .refine(isHttpUrlOrEmpty, "Enter a valid http(s) image URL.");

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(80),
  description: z.string().trim().max(300, "Description cannot exceed 300 characters."),
  image: optionalImageUrl,
  sortOrder: z
    .number({ message: "Enter a sort order." })
    .int("Sort order must be a whole number.")
    .min(0)
    .max(999),
  isActive: z.boolean(),
});

export const categoryUpdateSchema = categoryInputSchema.partial();

export const productVariationSchema = z.object({
  name: z.string().trim().min(1, "Variation name is required.").max(60),
  price: z.number({ message: "Enter a price." }).min(0, "Price cannot be negative.").max(100000),
  portionCount: z
    .number({ message: "Enter portions." })
    .int("Portions must be a whole number.")
    .min(1)
    .max(100),
  isAvailable: z.boolean(),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters.").max(120),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description should be at least 10 characters.")
    .max(220),
  description: z.string().trim().min(10, "Description should be at least 10 characters.").max(1500),
  categoryId: objectIdSchema,
  price: z.number({ message: "Enter a price." }).min(0, "Price cannot be negative.").max(1000000),
  images: z.array(optionalImageUrl).max(8, "Maximum 8 images per product."),
  variations: z.array(productVariationSchema).max(12, "Maximum 12 variations per product."),
  dietaryType: z.enum(["veg", "eggless", "contains_egg"]),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10, "Maximum 10 tags."),
  preparationTimeMins: z
    .number({ message: "Enter preparation time." })
    .int("Preparation time must be a whole number.")
    .min(1)
    .max(240),
});

export const productUpdateSchema = productInputSchema.partial();

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
