import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { RoleSlug } from "@/types";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: RoleSlug;
  roleRef?: mongoose.Types.ObjectId;
  avatar?: string;
  isActive: boolean;
  deletedAt?: Date | null;
  lastLoginAt?: Date;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ["admin", "waiter", "chef"],
      index: true,
    },
    roleRef: { type: Schema.Types.ObjectId, ref: "Role" },
    avatar: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    deletedAt: { type: Date, default: null },
    lastLoginAt: { type: Date },
    resetTokenHash: { type: String, select: false, default: null },
    resetTokenExpiresAt: { type: Date, select: false, default: null },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, isActive: 1, deletedAt: 1 });

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>("User", UserSchema);
