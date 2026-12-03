"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Avatar,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
} from "@mui/material";
import {
  BookOpen,
  ChefHat,
  ExternalLink,
  FlaskConical,
  LogOut,
  Menu as MenuIcon,
  Package,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ROLE_LABELS } from "@/constants/permissions";
import { useAuth } from "@/hooks/useAuth";
import type { RoleSlug, SessionUser } from "@/types";

interface NavItem {
  label: string;
  href: string;
  roles: RoleSlug[];
  icon: typeof ShieldCheck;
  /** When true, the item is active only on the exact path (so /admin does not highlight on sub-routes). */
  exact?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Admin Overview", href: "/admin", roles: ["admin"], icon: ShieldCheck, exact: true },
  { label: "Menu & Categories", href: "/admin/menu", roles: ["admin"], icon: BookOpen },
  { label: "Ingredients & Stock", href: "/admin/ingredients", roles: ["admin"], icon: Package },
  { label: "Recipes & Costing", href: "/admin/recipes", roles: ["admin"], icon: FlaskConical },
];

const WORKSPACE_NAV: NavItem[] = [
  ...ADMIN_NAV,
  {
    label: "Waiter POS",
    href: "/waiter",
    roles: ["admin", "waiter"],
    icon: UtensilsCrossed,
  },
  {
    label: "Chef Kitchen (KDS)",
    href: "/chef",
    roles: ["admin", "chef"],
    icon: ChefHat,
  },
];

interface DashboardShellProps {
  initialUser: SessionUser;
  children: ReactNode;
}

export function DashboardShell({ initialUser, children }: DashboardShellProps) {
  const pathname = usePathname();
  const { user, logout, isLoggingOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeUser = user ?? initialUser;
  const visibleNav = WORKSPACE_NAV.filter((item) =>
    item.roles.includes(activeUser.role)
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#24140D] text-[#FBF6EF]">
      <div className="flex items-center justify-between px-5 py-5">
        <BrandLogo variant="light" href={visibleNav[0]?.href ?? "/"} />
        <IconButton
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          sx={{ display: { lg: "none" }, color: "#FBF6EF" }}
        >
          <X className="h-5 w-5" />
        </IconButton>
      </div>

      <Divider sx={{ borderColor: "#3D2317" }} />

      <div className="px-4 py-5">
        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#A88C77]">
          Workspaces
        </p>
        <nav className="mt-2.5 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#B86B35] text-white shadow-sm"
                    : "text-[#D9C7B7] hover:bg-[#351E14] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Divider sx={{ borderColor: "#3D2317", my: 3 }} />

        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#D4A373] transition-colors hover:bg-[#351E14]"
        >
          <ExternalLink className="h-4 w-4" />
          View Public Storefront
        </Link>
      </div>

      <div className="mt-auto border-t border-[#3D2317] p-4">
        <div className="flex items-center gap-3 rounded-xl bg-[#2E1A11] p-3">
          <Avatar
            sx={{
              width: 38,
              height: 38,
              bgcolor: "#B86B35",
              fontSize: "0.9rem",
              fontWeight: 700,
            }}
          >
            {activeUser.name.slice(0, 2).toUpperCase()}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#FBF6EF]">
              {activeUser.name}
            </p>
            <p className="truncate text-xs text-[#CBB8A6]">
              {ROLE_LABELS[activeUser.role]}
            </p>
          </div>
        </div>
        <Button
          fullWidth
          variant="outlined"
          onClick={logout}
          disabled={isLoggingOut}
          startIcon={<LogOut className="h-4 w-4" />}
          sx={{
            mt: 1.5,
            borderColor: "#5A301F",
            color: "#FBF6EF",
            "&:hover": {
              borderColor: "#D4A373",
              backgroundColor: "#351E14",
            },
          }}
        >
          {isLoggingOut ? "Signing Out..." : "Sign Out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FBF6EF]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{ sx: { width: 288 } }}
      >
        {sidebarContent}
      </Drawer>

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6D5C3] bg-white/95 px-3 py-2.5 backdrop-blur sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              sx={{ display: { lg: "none" }, color: "#24140D" }}
            >
              <MenuIcon className="h-5 w-5" />
            </IconButton>
            <div className="min-w-0">
              <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22] sm:block">
                Brownie Buddies Operations
              </p>
              <h1 className="truncate font-display text-xl font-bold text-[#24140D] sm:text-2xl">
                {ROLE_LABELS[activeUser.role]} Workspace
              </h1>
            </div>
          </div>

          <div className="hidden items-center gap-2.5 sm:flex">
            <Chip
              label={ROLE_LABELS[activeUser.role]}
              size="small"
              sx={{
                backgroundColor: "#F2E6D8",
                color: "#3B2117",
                fontWeight: 700,
              }}
            />
          </div>
        </header>

        <main className="flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
