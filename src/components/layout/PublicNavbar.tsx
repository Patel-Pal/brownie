"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
} from "@mui/material";
import { Instagram, Lock, Menu as MenuIcon, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Our Menu", href: "/menu" },
  { label: "About Us", href: "/about" },
  { label: "Reviews", href: "/reviews" },
  { label: "Contact", href: "/contact" },
];

interface PublicNavbarProps {
  instagramUrl?: string;
}

export function PublicNavbar({
  instagramUrl = "https://www.instagram.com/brownie_buddies_/",
}: PublicNavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DACC] bg-[#FBF6EF]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo />

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative text-sm font-medium transition-colors ${
                  active
                    ? "text-[#3B2117] font-semibold"
                    : "text-[#6E5547] hover:text-[#24140D]"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute -bottom-1.5 left-0 right-0 h-0.5 rounded-full bg-[#B86B35]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 md:flex">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Brownie Buddies on Instagram"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFCBB6] text-[#3B2117] transition-colors hover:border-[#B86B35] hover:bg-[#F2E6D8]"
          >
            <Instagram className="h-4 w-4" />
          </a>
          <Button
            component={Link}
            href="/login"
            variant="outlined"
            color="primary"
            startIcon={<Lock className="h-3.5 w-3.5" />}
            sx={{
              borderColor: "#D6C0AA",
              px: 2.2,
              py: 0.9,
              fontSize: "0.85rem",
              "&:hover": {
                borderColor: "#3B2117",
                backgroundColor: "#F2E6D8",
              },
            }}
          >
            Staff Portal
          </Button>
          <Button
            component={Link}
            href="/menu"
            variant="contained"
            color="primary"
            sx={{ px: 2.5, py: 0.95, fontSize: "0.875rem" }}
          >
            Explore Menu
          </Button>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <IconButton
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            sx={{
              color: "#24140D",
              border: "1px solid #DFCBB6",
              borderRadius: 2.5,
            }}
          >
            <MenuIcon className="h-5 w-5" />
          </IconButton>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{
          sx: {
            width: 300,
            backgroundColor: "#FBF6EF",
            p: 2.5,
          },
        }}
      >
        <div className="flex items-center justify-between pb-4">
          <BrandLogo compact />
          <IconButton
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5 text-[#24140D]" />
          </IconButton>
        </div>
        <Divider sx={{ borderColor: "#E6D5C3", mb: 1.5 }} />
        <List disablePadding>
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                sx={{
                  borderRadius: 2.5,
                  mb: 0.5,
                  backgroundColor: active ? "#EFE3D5" : "transparent",
                }}
              >
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontWeight: active ? 700 : 500,
                    color: "#24140D",
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
        <Divider sx={{ borderColor: "#E6D5C3", my: 2 }} />
        <div className="flex flex-col gap-2.5">
          <Button
            component={Link}
            href="/menu"
            variant="contained"
            color="primary"
            fullWidth
            onClick={() => setMobileOpen(false)}
          >
            Explore Our Menu
          </Button>
          <Button
            component={Link}
            href="/login"
            variant="outlined"
            color="primary"
            fullWidth
            startIcon={<Lock className="h-4 w-4" />}
            onClick={() => setMobileOpen(false)}
          >
            Staff Portal
          </Button>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-full border border-[#DFCBB6] py-2.5 text-sm font-medium text-[#3B2117]"
          >
            <Instagram className="h-4 w-4" />
            @brownie_buddies_
          </a>
        </div>
      </Drawer>
    </header>
  );
}
