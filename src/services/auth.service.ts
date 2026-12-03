import crypto from "crypto";
import { Resend } from "resend";
import { ROLE_DEFINITIONS } from "@/constants/permissions";
import { signAccessToken } from "@/lib/auth";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import { verifyPassword } from "@/lib/password";
import { User } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import type { Permission, RoleSlug, SessionUser } from "@/types";

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 401
  ) {
    super(message);
  }
}

export async function authenticateStaff(
  email: string,
  password: string,
  ipAddress?: string
): Promise<{ user: SessionUser; token: string }> {
  if (!isMongoConfigured()) {
    throw new AuthError(
      "DATABASE_UNCONFIGURED",
      "MongoDB is not configured. Set MONGODB_URI in .env.local and run npm run seed to enable staff login.",
      503
    );
  }

  await connectDB();

  const userDoc = await User.findOne({
    email: email.toLowerCase().trim(),
    deletedAt: null,
  }).select("+passwordHash");

  if (!userDoc) {
    throw new AuthError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
  }

  if (!userDoc.isActive) {
    throw new AuthError(
      "ACCOUNT_DISABLED",
      "Your staff account has been deactivated. Contact an administrator.",
      403
    );
  }

  const valid = await verifyPassword(password, userDoc.passwordHash);
  if (!valid) {
    throw new AuthError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
  }

  // Roles that were retired (e.g. the old "reception" role) no longer exist in code.
  const roleDef = ROLE_DEFINITIONS[userDoc.role as RoleSlug] as
    | (typeof ROLE_DEFINITIONS)[RoleSlug]
    | undefined;
  if (!roleDef) {
    throw new AuthError(
      "ROLE_RETIRED",
      "This account's role is no longer in use. Ask an administrator to assign you the Waiter or Chef role.",
      403
    );
  }

  userDoc.lastLoginAt = new Date();
  await userDoc.save();

  const sessionUser: SessionUser = {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    permissions: roleDef.permissions as Permission[],
    avatar: userDoc.avatar,
    isActive: userDoc.isActive,
  };

  const token = await signAccessToken({
    sub: sessionUser.id,
    email: sessionUser.email,
    name: sessionUser.name,
    role: sessionUser.role,
    phone: sessionUser.phone,
  });

  await recordAuditLog({
    actorId: sessionUser.id,
    actorName: sessionUser.name,
    actorRole: sessionUser.role,
    action: "auth.login",
    entityType: "User",
    entityId: sessionUser.id,
    ipAddress,
  });

  return { user: sessionUser, token };
}

export async function getFreshSessionUser(userId: string): Promise<SessionUser | null> {
  if (!isMongoConfigured()) return null;
  await connectDB();

  const userDoc = await User.findOne({ _id: userId, deletedAt: null, isActive: true }).lean();
  if (!userDoc) return null;

  const roleDef = ROLE_DEFINITIONS[userDoc.role as RoleSlug] as
    | (typeof ROLE_DEFINITIONS)[RoleSlug]
    | undefined;
  if (!roleDef) return null;
  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    permissions: roleDef.permissions as Permission[],
    avatar: userDoc.avatar,
    isActive: userDoc.isActive,
  };
}

export async function requestPasswordReset(email: string, ipAddress?: string): Promise<void> {
  if (!isMongoConfigured()) {
    return;
  }

  await connectDB();
  const userDoc = await User.findOne({
    email: email.toLowerCase().trim(),
    deletedAt: null,
    isActive: true,
  });

  if (!userDoc) {
    // Deliberately return silently to avoid account enumeration
    return;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  userDoc.resetTokenHash = tokenHash;
  userDoc.resetTokenExpiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 mins
  await userDoc.save();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetLink = `${appUrl}/login?resetToken=${rawToken}`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from:
          process.env.EMAIL_FROM ||
          process.env.RESEND_FROM_EMAIL ||
          "Brownie Buddies <hello@browniebuddies.in>",
        to: userDoc.email,
        subject: "Reset your Brownie Buddies staff password",
        html: `
          <div style="font-family: Georgia, serif; color: #2C1810; padding: 24px;">
            <h2>Brownie Buddies Staff Portal</h2>
            <p>Hello ${userDoc.name},</p>
            <p>We received a request to reset your staff account password. This link expires in 30 minutes.</p>
            <p><a href="${resetLink}" style="background:#5A301F;color:#FBF6EF;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block;">Reset Password</a></p>
            <p>If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    } catch (err) {
      console.error("[Auth] Failed to dispatch Resend password reset email:", err);
    }
  }

  await recordAuditLog({
    actorId: userDoc._id.toString(),
    actorName: userDoc.name,
    actorRole: userDoc.role,
    action: "auth.forgot_password_requested",
    entityType: "User",
    entityId: userDoc._id.toString(),
    ipAddress,
  });
}
