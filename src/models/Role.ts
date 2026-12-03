import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { Permission, RoleSlug } from "@/types";

export interface IRole extends Document {
  name: string;
  slug: RoleSlug;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RoleSchema = new Schema<IRole>(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      enum: ["admin", "waiter", "chef"],
      index: true,
    },
    description: { type: String, required: true, trim: true },
    permissions: [{ type: String, required: true }],
    isSystem: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Role: Model<IRole> =
  (mongoose.models.Role as Model<IRole>) || mongoose.model<IRole>("Role", RoleSchema);
