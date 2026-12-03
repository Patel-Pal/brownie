"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, InputAdornment, TextField } from "@mui/material";
import { motion } from "framer-motion";
import { ArrowRight, Search } from "lucide-react";
import { ProductCard } from "@/components/menu/ProductCard";
import type { CategoryDTO, ProductDTO } from "@/types";

interface MenuSectionProps {
  categories: CategoryDTO[];
  products: ProductDTO[];
  currencySymbol?: string;
  showFullCatalog?: boolean;
}

export function MenuSection({
  categories,
  products,
  currencySymbol = "₹",
  showFullCatalog = false,
}: MenuSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat =
        selectedCategory === "all" || p.categorySlug === selectedCategory;
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.shortDescription.toLowerCase().includes(query) ||
        p.categoryName.toLowerCase().includes(query) ||
        p.tags.some((tag) => tag.toLowerCase().includes(query));
      return matchesCat && matchesSearch;
    });
    return showFullCatalog ? list : list.slice(0, 9);
  }, [products, selectedCategory, searchQuery, showFullCatalog]);

  return (
    <section id="our-menu" className="bg-[#FBF6EF] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B86B35]">
              Our Menu
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold text-[#24140D] sm:text-5xl">
              Handcrafted Brownies &amp; Warm Indulgences
            </h2>
            <p className="mt-3 text-base text-[#6E5547]">
              Dynamically curated from our kitchen — choose your favorite flavor,
              portion size, or celebration box.
            </p>
          </div>

          <div className="w-full md:w-80">
            <TextField
              fullWidth
              size="small"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Brownie Bowl, Strawberry, Biscoff..."
              aria-label="Search menu items"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search className="h-4 w-4 text-[#8F4E22]" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </div>
        </div>

        {/* Dynamic Category Tabs */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="mt-8 flex gap-2 overflow-x-auto pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
              selectedCategory === "all"
                ? "bg-[#3B2117] text-[#FBF6EF] shadow-sm"
                : "border border-[#DFCBB6] bg-white text-[#5A301F] hover:border-[#B86B35]"
            }`}
          >
            All Creations ({products.length})
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "bg-[#3B2117] text-[#FBF6EF] shadow-sm"
                    : "border border-[#DFCBB6] bg-white text-[#5A301F] hover:border-[#B86B35]"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#E6D5C3] bg-white p-12 text-center">
            <p className="font-display text-2xl font-bold text-[#24140D]">
              No treats matched your search.
            </p>
            <p className="mt-2 text-sm text-[#6E5547]">
              Try clearing your filter or browsing another brownie category.
            </p>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              sx={{ mt: 3 }}
            >
              Show Full Menu
            </Button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25) }}
              >
                <ProductCard
                  product={product}
                  currencySymbol={currencySymbol}
                />
              </motion.div>
            ))}
          </div>
        )}

        {!showFullCatalog && products.length > filteredProducts.length && (
          <div className="mt-12 text-center">
            <Button
              component={Link}
              href="/menu"
              variant="contained"
              color="primary"
              size="large"
              endIcon={<ArrowRight className="h-4 w-4" />}
            >
              View Complete Menu ({products.length} Items)
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
