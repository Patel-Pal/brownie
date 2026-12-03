import type { Permission, RoleSlug } from "@/types";

export const ALL_PERMISSIONS: Permission[] = [
  "products:read",
  "products:manage",
  "categories:read",
  "categories:manage",
  "ingredients:read",
  "ingredients:manage",
  "recipes:read",
  "recipes:manage",
  "inventory:read",
  "inventory:manage",
  "inventory:reports",
  "employees:read",
  "employees:manage",
  "roles:read",
  "roles:manage",
  "orders:create",
  "orders:read_own",
  "orders:read_all",
  "orders:kitchen_view",
  "orders:confirm",
  "orders:reject",
  "orders:prepare",
  "orders:ready",
  "orders:cancel",
  "orders:complete",
  "billing:read",
  "billing:generate",
  "billing:apply_discount",
  "payments:record",
  "receipts:print",
  "analytics:read",
  "expenses:read",
  "expenses:manage",
  "discounts:manage",
  "reviews:read",
  "reviews:manage",
  "settings:read",
  "settings:manage",
  "suppliers:manage",
  "purchases:manage",
  "wastage:report",
  "wastage:manage",
  "audit:read",
];

export const ROLE_DEFINITIONS: Record<
  RoleSlug,
  {
    name: string;
    slug: RoleSlug;
    description: string;
    homePath: string;
    permissions: Permission[];
  }
> = {
  admin: {
    name: "Administrator",
    slug: "admin",
    description:
      "Full operational access across menu, inventory, recipes, staff, billing, analytics, reviews, and store settings.",
    homePath: "/admin",
    permissions: [...ALL_PERMISSIONS],
  },
  waiter: {
    name: "Waiter",
    slug: "waiter",
    description:
      "Mobile-first access to take orders, follow them live, and bill and collect payment for the orders they placed.",
    homePath: "/waiter",
    permissions: [
      "products:read",
      "categories:read",
      "orders:create",
      "orders:read_own",
      "orders:complete",
      "billing:generate",
      "billing:apply_discount",
      "payments:record",
      "receipts:print",
      "settings:read",
    ],
  },
  chef: {
    name: "Chef",
    slug: "chef",
    description:
      "Kitchen Display System (KDS) access to confirm/reject orders, manage preparation states, and report ingredient shortages.",
    homePath: "/chef",
    permissions: [
      "products:read",
      "recipes:read",
      "ingredients:read",
      "orders:kitchen_view",
      "orders:confirm",
      "orders:reject",
      "orders:prepare",
      "orders:ready",
      "wastage:report",
    ],
  },
};

export const ROLE_LABELS: Record<RoleSlug, string> = {
  admin: "Admin",
  waiter: "Waiter",
  chef: "Chef",
};
