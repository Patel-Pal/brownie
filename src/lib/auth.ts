import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Permission, RoleSlug, SessionUser } from "@/types";
import { ROLE_DEFINITIONS } from "@/constants/permissions";

export const AUTH_COOKIE_NAME = "bb_access_token";
const DEV_FALLBACK_SECRET = "brownie-buddies-dev-jwt-secret-change-in-production-32ch";

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: RoleSlug;
  phone?: string;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim() || DEV_FALLBACK_SECRET;
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(payload: JwtPayload): Promise<string> {
  const expiresIn =
    process.env.JWT_EXPIRES_IN?.trim() || process.env.JWT_EXPIRE?.trim() || "30d";
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
    phone: payload.phone,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecretKey());
}

export async function verifyAccessToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });

    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }

    const role = payload.role as RoleSlug;
    if (!(role in ROLE_DEFINITIONS)) {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Staff Member",
      role,
      phone: typeof payload.phone === "string" ? payload.phone : undefined,
    };
  } catch {
    return null;
  }
}

export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days (matches JWT_EXPIRES_IN=30d)
  };
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, "", {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });
}

export async function getSessionFromCookies(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyAccessToken(token);
  if (!payload) return null;

  // A token issued for a retired role (e.g. "reception") is no longer a valid session.
  const roleDef = ROLE_DEFINITIONS[payload.role] as
    | (typeof ROLE_DEFINITIONS)[RoleSlug]
    | undefined;
  if (!roleDef) return null;
  return {
    id: payload.sub,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    role: payload.role,
    permissions: roleDef.permissions as Permission[],
    isActive: true,
  };
}
