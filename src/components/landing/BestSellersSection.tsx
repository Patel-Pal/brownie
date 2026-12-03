"use client";

import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { ProductCard } from "@/components/menu/ProductCard";
import type { ProductDTO } from "@/types";

interface BestSellersSectionProps {
  bestSellers: ProductDTO[];
  currencySymbol?: string;
}

export function BestSellersSection({
  bestSellers,
  currencySymbol = "₹",
}: BestSellersSectionProps) {
  if (bestSellers.length === 0) return null;

  return (
    <section className="bg-[#24140D] py-20 text-[#FBF6EF] sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#5A301F] bg-[#331C12] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#E8C59E]">
              <Flame className="h-3.5 w-3.5 text-[#D4A373]" />
              Ranked By Real Orders
            </div>
            <h2 className="mt-3 font-display text-4xl font-bold text-[#FBF6EF] sm:text-5xl">
              Most Loved Best Sellers
            </h2>
            <p className="mt-3 text-base text-[#CBB8A6]">
              The brownies and warm desserts our regulars reach for every single
              week, ordered by live bakery sales.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {bestSellers.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: Math.min(index * 0.06, 0.25) }}
            >
              <ProductCard
                product={product}
                currencySymbol={currencySymbol}
                theme="dark"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
