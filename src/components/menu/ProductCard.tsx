"use client";

import Image from "next/image";
import { Button, Chip } from "@mui/material";
import { Eye, Sparkles } from "lucide-react";
import { useUiStore } from "@/stores/ui.store";
import type { ProductDTO } from "@/types";
import { formatCurrency } from "@/utils/format";

interface ProductCardProps {
  product: ProductDTO;
  currencySymbol?: string;
  theme?: "light" | "dark";
}

export function ProductCard({
  product,
  currencySymbol = "₹",
  theme = "light",
}: ProductCardProps) {
  const openProductModal = useUiStore((s) => s.openProductModal);
  const imageUrl =
    product.images[0] ||
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85";

  const isDark = theme === "dark";

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
        isDark
          ? "border-[#4A2B1D] bg-[#2F1A11] text-[#FBF6EF] hover:border-[#B86B35]/70"
          : "border-[#EADCCF] bg-white text-[#2B1A12] shadow-[0_8px_24px_rgba(36,20,13,0.04)] hover:shadow-[0_18px_40px_rgba(36,20,13,0.1)]"
      }`}
    >
      {/* Image Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFE3D5]">
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF6EF]/95 px-2.5 py-1 text-[11px] font-semibold text-[#2B1A12] shadow-sm">
            <span
              className={`h-2 w-2 rounded-full ${
                product.dietaryType === "contains_egg"
                  ? "bg-[#B86B35]"
                  : "bg-[#2F6F4E]"
              }`}
            />
            {product.dietaryType === "eggless"
              ? "Eggless"
              : product.dietaryType === "veg"
                ? "Veg"
                : "Contains Egg"}
          </span>

          {product.isBestSeller && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#24140D]/90 px-2.5 py-1 text-[11px] font-semibold text-[#E8C59E]">
              <Sparkles className="h-3 w-3" />
              Best Seller
            </span>
          )}
        </div>

        {/* Availability pill */}
        <div className="absolute bottom-3 right-3">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
              product.isAvailable
                ? "bg-[#2F6F4E]/95 text-white"
                : "bg-[#B5382A]/95 text-white"
            }`}
          >
            {product.isAvailable ? "Available Today" : "Sold Out"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                isDark ? "text-[#D4A373]" : "text-[#9A5B2C]"
              }`}
            >
              {product.categoryName}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold leading-snug">
              {product.name}
            </h3>
          </div>
          <span
            className={`shrink-0 font-display text-2xl font-bold ${
              isDark ? "text-[#F4D5B1]" : "text-[#3B2117]"
            }`}
          >
            {formatCurrency(product.price, currencySymbol)}
          </span>
        </div>

        <p
          className={`mt-2.5 line-clamp-2 text-sm leading-relaxed ${
            isDark ? "text-[#D4C3B3]" : "text-[#6E5547]"
          }`}
        >
          {product.shortDescription}
        </p>

        {/* Variations preview */}
        {product.variations.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {product.variations.slice(0, 3).map((v) => (
              <Chip
                key={v.name}
                size="small"
                label={v.name}
                sx={{
                  fontSize: "0.72rem",
                  height: 24,
                  backgroundColor: isDark ? "#3F2418" : "#F6ECE0",
                  color: isDark ? "#E9D5C0" : "#5A301F",
                  border: isDark ? "1px solid #593524" : "1px solid #EAD8C5",
                }}
              />
            ))}
          </div>
        )}

        <div className="mt-auto pt-5">
          <Button
            fullWidth
            variant={isDark ? "contained" : "outlined"}
            color={isDark ? "secondary" : "primary"}
            startIcon={<Eye className="h-4 w-4" />}
            onClick={() => openProductModal(product)}
            sx={{
              py: 1.05,
              borderColor: isDark ? undefined : "#D4BFA9",
              "&:hover": isDark
                ? undefined
                : {
                    backgroundColor: "#3B2117",
                    color: "#FBF6EF",
                    borderColor: "#3B2117",
                  },
            }}
          >
            View Details
          </Button>
        </div>
      </div>
    </article>
  );
}
