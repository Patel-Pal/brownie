import { z } from "zod";

export const businessHourSchema = z.object({
  day: z.string().trim().min(2).max(20),
  open: z.string().trim().min(2).max(20),
  close: z.string().trim().min(2).max(20),
  isClosed: z.boolean(),
});

export const updateBusinessSettingsSchema = z
  .object({
  storeName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(4).max(160),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(30),
  whatsappNumber: z.string().trim().min(8).max(20),
  email: z.string().trim().email(),
  instagramUrl: z.string().trim().url(),
  googleMapsUrl: z.string().trim().url(),
  gstNumber: z.string().trim().max(30).optional().or(z.literal("")),
  gstEnabled: z.boolean(),
  taxPercentage: z.number().min(0).max(28),
  iceCreamEnabled: z.boolean(),
  iceCreamPrice: z
    .number({ message: "Enter the ice cream price." })
    .min(0, "Price cannot be negative.")
    .max(10000, "Price is too high."),
  currencySymbol: z.string().trim().min(1).max(5),
  receiptFooterMessage: z.string().trim().max(260),
  heroHeading: z.string().trim().min(4).max(120),
  heroSubheading: z.string().trim().min(4).max(180),
  openingHours: z.array(businessHourSchema).length(7),
  })
  .superRefine((value, ctx) => {
    if (value.iceCreamEnabled && value.iceCreamPrice <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["iceCreamPrice"],
        message: "Enter an ice cream price greater than zero, or switch the option off.",
      });
    }
  });

export type UpdateBusinessSettingsInput = z.infer<typeof updateBusinessSettingsSchema>;
