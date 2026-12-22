import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { BusinessHour } from "@/types";

export interface IBusinessSettings extends Document {
  singletonKey: string;
  storeName: string;
  tagline: string;
  logoUrl?: string;
  address: string;
  city: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  googleMapsUrl: string;
  gstNumber?: string;
  gstEnabled?: boolean;
  taxPercentage: number;
  iceCreamEnabled?: boolean;
  iceCreamPrice?: number;
  currencySymbol: string;
  receiptFooterMessage: string;
  heroHeading: string;
  heroSubheading: string;
  openingHours: BusinessHour[];
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessHourSchema = new Schema<BusinessHour>(
  {
    day: { type: String, required: true },
    open: { type: String, required: true },
    close: { type: String, required: true },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false }
);

const BusinessSettingsSchema = new Schema<IBusinessSettings>(
  {
    singletonKey: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    storeName: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    logoUrl: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    whatsappNumber: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    instagramUrl: { type: String, required: true, trim: true },
    googleMapsUrl: { type: String, required: true, trim: true },
    gstNumber: { type: String, trim: true },
    gstEnabled: { type: Boolean, default: true },
    taxPercentage: { type: Number, default: 5, min: 0, max: 28 },
    iceCreamEnabled: { type: Boolean, default: false },
    iceCreamPrice: { type: Number, default: 0, min: 0, max: 10000 },
    currencySymbol: { type: String, default: "₹" },
    receiptFooterMessage: { type: String, default: "" },
    heroHeading: { type: String, required: true, trim: true },
    heroSubheading: { type: String, required: true, trim: true },
    openingHours: { type: [BusinessHourSchema], default: [] },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const BusinessSettings: Model<IBusinessSettings> =
  (mongoose.models.BusinessSettings as Model<IBusinessSettings>) ||
  mongoose.model<IBusinessSettings>("BusinessSettings", BusinessSettingsSchema);
