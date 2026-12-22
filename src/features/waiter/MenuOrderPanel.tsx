"use client";

import { useMemo, useState } from "react";
import { Button, Chip, InputAdornment, Skeleton, TextField } from "@mui/material";
import { Search, ShoppingBag } from "lucide-react";
import { useHydrated } from "@/hooks/useHydrated";
import { usePosMenu, useIceCreamOption } from "@/features/orders/orders.api";
import { usePosCartStore, cartUnitPrice } from "@/stores/pos-cart.store";
import { formatCurrency } from "@/utils/format";
import { CartReviewDialog } from "./CartReviewDialog";
import { ProductOrderCard } from "./ProductOrderCard";

interface MenuOrderPanelProps {
  onPlaced: (orderNumber: string) => void;
}

export function MenuOrderPanel({ onPlaced }: MenuOrderPanelProps) {
  const { products, categories, isLoading, isError, refetch } = usePosMenu();
  const [categoryId, setCategoryId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);

  const hydrated = useHydrated();
  const lines = usePosCartStore((s) => s.lines);
  const iceCream = useIceCreamOption();
  const cartCount = hydrated ? lines.reduce((sum, l) => sum + l.quantity, 0) : 0;
  const cartTotal = hydrated ? lines.reduce((sum, l) => sum + cartUnitPrice(l, iceCream) * l.quantity, 0) : 0;

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryId !== "all" && product.categoryId !== categoryId) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.categoryName.toLowerCase().includes(query) ||
        product.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [products, categoryId, search]);

  if (isError) {
    return (
      <div className="rounded-2xl border border-[#F3C6C6] bg-[#FFF5F5] p-5 text-sm text-[#8A1F1F]">
        Could not load the menu.{" "}
        <button type="button" className="font-bold underline" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      <TextField
        size="small"
        fullWidth
        placeholder="Search menu items"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{
          htmlInput: { "aria-label": "Search menu items" },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search className="h-4 w-4 text-[#8F4E22]" />
              </InputAdornment>
            ),
          },
        }}
      />

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categories">
        {[{ id: "all", name: "All items" }, ...categories.map((c) => ({ id: c.id, name: c.name }))].map((cat) => {
          const active = categoryId === cat.id;
          return (
            <Chip
              key={cat.id}
              role="tab"
              aria-selected={active}
              label={cat.name}
              onClick={() => setCategoryId(cat.id)}
              variant={active ? "filled" : "outlined"}
              sx={{
                flexShrink: 0,
                height: 36,
                fontWeight: 700,
                backgroundColor: active ? "#24140D" : "#fff",
                color: active ? "#fff" : "#5A301F",
                borderColor: "#E6D5C3",
                "&:hover": { backgroundColor: active ? "#3B2117" : "#F6ECE0" },
              }}
            />
          );
        })}
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={128} />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#E6D5C3] bg-white p-8 text-center text-sm text-[#6E5547]">
          No menu items match your search.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleProducts.map((product) => (
            <ProductOrderCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6D5C3] bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgba(36,20,13,0.12)] backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5 text-[#24140D]">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FBF1E6]">
                <ShoppingBag className="h-5 w-5 text-[#B86B35]" />
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#24140D] px-1 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-xs text-[#6E5547]">
                  {cartCount} item{cartCount === 1 ? "" : "s"}
                </span>
                <span className="block text-base font-bold">{formatCurrency(cartTotal)}</span>
              </span>
            </div>
            <Button
              variant="contained"
              onClick={() => setReviewOpen(true)}
              sx={{
                minHeight: 48,
                px: 3,
                whiteSpace: "nowrap",
                textTransform: "none",
                fontWeight: 700,
                backgroundColor: "#B86B35",
                "&:hover": { backgroundColor: "#8F4E22" },
              }}
            >
              Review order
            </Button>
          </div>
        </div>
      ) : null}

      <CartReviewDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        onPlaced={(orderNumber) => {
          setReviewOpen(false);
          onPlaced(orderNumber);
        }}
      />
    </div>
  );
}
