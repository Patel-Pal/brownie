"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Button,
  Chip,
  Dialog,
  DialogContent,
  IconButton,
} from "@mui/material";
import { Clock, MessageCircle, Sparkles, X } from "lucide-react";
import { useUiStore } from "@/stores/ui.store";
import { formatCurrency } from "@/utils/format";

interface ProductDetailDialogProps {
  whatsappNumber?: string;
  currencySymbol?: string;
}

export function ProductDetailDialog({
  whatsappNumber = "919823044812",
  currencySymbol = "₹",
}: ProductDetailDialogProps) {
  const { selectedProduct, closeProductModal } = useUiStore();
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!selectedProduct) return null;

  const activeVariation =
    selectedProduct.variations[selectedIndex] ?? selectedProduct.variations[0];
  const displayPrice = activeVariation?.price ?? selectedProduct.price;
  const imageUrl =
    selectedProduct.images[0] ||
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85";

  const whatsappText = encodeURIComponent(
    `Hi Brownie Buddies! I'd love to enquire about "${selectedProduct.name}"${
      activeVariation ? ` (${activeVariation.name})` : ""
    }.`
  );

  return (
    <Dialog
      open={Boolean(selectedProduct)}
      onClose={() => {
        setSelectedIndex(0);
        closeProductModal();
      }}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          overflow: "hidden",
          backgroundColor: "#FBF6EF",
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        <div className="grid md:grid-cols-2">
          {/* Image */}
          <div className="relative min-h-[280px] bg-[#2C1810] md:min-h-[420px]">
            <Image
              src={imageUrl}
              alt={selectedProduct.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
            <IconButton
              aria-label="Close product details"
              onClick={() => {
                setSelectedIndex(0);
                closeProductModal();
              }}
              sx={{
                position: "absolute",
                top: 12,
                right: 12,
                backgroundColor: "rgba(36, 20, 13, 0.72)",
                color: "#FBF6EF",
                "&:hover": { backgroundColor: "#24140D" },
              }}
            >
              <X className="h-4 w-4" />
            </IconButton>
          </div>

          {/* Details */}
          <div className="flex flex-col p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A5B2C]">
                {selectedProduct.categoryName}
              </span>
              {selectedProduct.isBestSeller && (
                <Chip
                  size="small"
                  icon={<Sparkles className="h-3 w-3" />}
                  label="Best Seller"
                  sx={{
                    backgroundColor: "#24140D",
                    color: "#E8C59E",
                    fontSize: "0.72rem",
                  }}
                />
              )}
            </div>

            <h2 className="mt-2 font-display text-3xl font-bold text-[#24140D]">
              {selectedProduct.name}
            </h2>

            <div className="mt-2 flex items-center gap-4 text-xs text-[#6E5547]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    selectedProduct.dietaryType === "contains_egg"
                      ? "bg-[#B86B35]"
                      : "bg-[#2F6F4E]"
                  }`}
                />
                {selectedProduct.dietaryType === "eggless"
                  ? "100% Eggless"
                  : selectedProduct.dietaryType === "veg"
                    ? "Vegetarian"
                    : "Contains Egg"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#B86B35]" />
                Fresh in ~{selectedProduct.preparationTimeMins} mins
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#5C4437]">
              {selectedProduct.description}
            </p>

            {/* Variations */}
            {selectedProduct.variations.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6E5547]">
                  Available Variations
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {selectedProduct.variations.map((v, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={v.name}
                        type="button"
                        disabled={!v.isAvailable}
                        onClick={() => setSelectedIndex(idx)}
                        className={`rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-all ${
                          active
                            ? "border-[#3B2117] bg-[#3B2117] text-[#FBF6EF]"
                            : "border-[#DFCBB6] bg-white text-[#3B2117] hover:border-[#B86B35]"
                        } ${!v.isAvailable ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <span className="block">{v.name}</span>
                        <span
                          className={`mt-0.5 block text-[11px] ${
                            active ? "text-[#E8C59E]" : "text-[#8F4E22]"
                          }`}
                        >
                          {formatCurrency(v.price, currencySymbol)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Price & Action */}
            <div className="mt-auto flex flex-col gap-3 border-t border-[#E6D5C3] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#6E5547]">
                  Selected Price
                </span>
                <p className="font-display text-3xl font-bold text-[#24140D]">
                  {formatCurrency(displayPrice, currencySymbol)}
                </p>
              </div>
              <Button
                component="a"
                href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                variant="contained"
                color="primary"
                startIcon={<MessageCircle className="h-4 w-4" />}
              >
                Enquire on WhatsApp
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
