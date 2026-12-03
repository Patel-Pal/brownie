import { ROLE_DEFINITIONS } from "@/constants/permissions";
import { getSessionFromCookies } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import type { Permission, RoleSlug, SessionUser } from "@/types";
import type { NextResponse } from "next/server";

export function getPermissionsForRole(role: RoleSlug): Permission[] {
  return ROLE_DEFINITIONS[role]?.permissions ?? [];
}

export function getRoleHomePath(role: RoleSlug): string {
  return ROLE_DEFINITIONS[role]?.homePath ?? "/login";
}

export function hasPermission(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
  permission: Permission
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(
  user: Pick<SessionUser, "role" | "permissions"> | null | undefined,
  permissions: Permission[]
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return permissions.some((permission) => user.permissions.includes(permission));
}

export function canAccessDashboardPath(role: RoleSlug, pathname: string): boolean {
  if (role === "admin") return true;
  if (pathname.startsWith("/waiter")) return role === "waiter";
  if (pathname.startsWith("/chef")) return role === "chef";
  if (pathname.startsWith("/admin")) return false;
  return true;
}

export async function requireApiAuth(): Promise<
  { user: SessionUser; error: null } | { user: null; error: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      user: null,
      error: errorResponse("UNAUTHORIZED", "Authentication required. Please sign in.", 401),
    };
  }
  return { user: session, error: null };
}

export async function requireApiPermission(
  permission: Permission
): Promise<{ user: SessionUser; error: null } | { user: null; error: NextResponse }> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  if (!hasPermission(auth.user, permission)) {
    return {
      user: null,
      error: errorResponse(
        "FORBIDDEN",
        `You do not have permission (${permission}) to perform this action.`,
        403
      ),
    };
  }

  return { user: auth.user, error: null };
}

export async function requireApiRoles(
  allowedRoles: RoleSlug[]
): Promise<{ user: SessionUser; error: null } | { user: null; error: NextResponse }> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  if (!allowedRoles.includes(auth.user.role)) {
    return {
      user: null,
      error: errorResponse(
        "FORBIDDEN",
        "Your role is not authorized to access this resource.",
        403
      ),
    };
  }

  return { user: auth.user, error: null };
}
