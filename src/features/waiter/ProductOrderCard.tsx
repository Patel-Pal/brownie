"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Button, Chip, IconButton, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { IceCreamCone, Minus, Plus, StickyNote } from "lucide-react";
import { useIceCreamOption } from "@/features/orders/orders.api";
import { formatCurrency } from "@/utils/format";
import { highlightedToggleSx } from "@/theme/toggle-styles";
import { usePosCartStore } from "@/stores/pos-cart.store";
import { useUiStore } from "@/stores/ui.store";
import type { ProductDTO } from "@/types";

export function ProductOrderCard({ product }: { product: ProductDTO }) {
  const addLine = usePosCartStore((s) => s.addLine);
  const showToast = useUiStore((s) => s.showToast);

  const availableVariations = useMemo(() => product.variations.filter((v) => v.isAvailable), [product.variations]);
  const [variationName, setVariationName] = useState(availableVariations[0]?.name ?? "");
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);
  const iceCream = useIceCreamOption();
  const [addIceCream, setAddIceCream] = useState(false);
  // If the admin switches the option off while this card is open, the choice no longer applies.
  const withIceCream = iceCream.enabled && addIceCream;

  const selected = product.variations.find((v) => v.name === variationName);
  const unavailable = !product.isAvailable || availableVariations.length === 0;
  const image = product.images[0];

  const handleAdd = () => {
    if (!selected || !selected.isAvailable || unavailable) return;
    addLine({
      productId: product.id,
      productName: product.name,
      categoryName: product.categoryName,
      variationName: selected.name,
      unitPrice: selected.price,
      addIceCream: withIceCream,
      quantity,
      instructions: instructions.trim(),
    });
    showToast(`${quantity} x ${product.name} (${selected.name})${withIceCream ? " with ice cream" : ""} added`, "success");
    setQuantity(1);
    setInstructions("");
    setNotesOpen(false);
    setAddIceCream(false);
  };

  return (
    <article className="rounded-2xl border border-[#E6D5C3] bg-white p-3 shadow-sm">
      <div className="flex gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F6ECE0] sm:h-24 sm:w-24">
          {image ? (
            <Image src={image} alt={product.name} fill sizes="96px" className="object-cover" />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#8F4E22]">{product.categoryName}</p>
            <h3 className="font-display text-lg font-bold leading-tight text-[#24140D]">{product.name}</h3>
            {unavailable ? <Chip size="small" label="Unavailable" color="default" sx={{ mt: 0.5 }} /> : null}
          </div>

          {!unavailable ? (
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size or variation">
              {product.variations.map((variation) => {
                const active = variation.name === variationName;
                return (
                  <Button
                    key={variation.name}
                    role="radio"
                    aria-checked={active}
                    disabled={!variation.isAvailable}
                    onClick={() => setVariationName(variation.name)}
                    variant={active ? "contained" : "outlined"}
                    size="small"
                    sx={{
                      minHeight: 36,
                      px: 1.25,
                      fontSize: "0.75rem",
                      whiteSpace: "nowrap",
                      textTransform: "none",
                      borderColor: "#B86B35",
                      color: active ? "#fff" : "#5A301F",
                      backgroundColor: active ? "#B86B35" : "transparent",
                      "&:hover": { backgroundColor: active ? "#8F4E22" : "#F6ECE0" },
                    }}
                  >
                    {variation.name} · {formatCurrency(variation.price)}
                  </Button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {!unavailable ? (
        <>
          {iceCream.enabled ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#FBF6EF] px-3 py-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[#24140D]">
                <IceCreamCone className="h-4 w-4 text-[#B86B35]" aria-hidden="true" />
                Add ice cream?
                <span className="text-xs font-medium text-[#6E5547]">+{formatCurrency(iceCream.price)} each</span>
              </span>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={addIceCream ? "yes" : "no"}
                onChange={(_, value: "yes" | "no" | null) => value && setAddIceCream(value === "yes")}
                aria-label={`Add ice cream to ${product.name}`}
              >
                <ToggleButton value="no" sx={[highlightedToggleSx, { px: 1.75, minHeight: 36 }]}>
                  No
                </ToggleButton>
                <ToggleButton value="yes" sx={[highlightedToggleSx, { px: 1.75, minHeight: 36 }]}>
                  Yes
                </ToggleButton>
              </ToggleButtonGroup>
            </div>
          ) : null}

          {/* Controls get the full card width so the Add label never wraps on small phones. */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex shrink-0 items-center rounded-full border border-[#E6D5C3] bg-[#FBF6EF]">
              <IconButton
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                sx={{ width: 44, height: 44 }}
              >
                <Minus className="h-4 w-4" />
              </IconButton>
              <span className="w-6 text-center text-base font-bold text-[#24140D]" aria-live="polite">
                {quantity}
              </span>
              <IconButton
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                disabled={quantity >= 50}
                sx={{ width: 44, height: 44 }}
              >
                <Plus className="h-4 w-4" />
              </IconButton>
            </div>

            <IconButton
              aria-label="Add item note"
              onClick={() => setNotesOpen((o) => !o)}
              color={instructions ? "primary" : "default"}
              sx={{ width: 44, height: 44, border: "1px solid #E6D5C3" }}
            >
              <StickyNote className="h-4 w-4" />
            </IconButton>

            <Button
              variant="contained"
              onClick={handleAdd}
              disabled={!selected?.isAvailable}
              sx={{
                flex: 1,
                minWidth: 0,
                minHeight: 44,
                whiteSpace: "nowrap",
                textTransform: "none",
                fontWeight: 700,
                backgroundColor: "#24140D",
                "&:hover": { backgroundColor: "#3B2117" },
              }}
            >
              Add {selected ? formatCurrency((selected.price + (withIceCream ? iceCream.price : 0)) * quantity) : ""}
            </Button>
          </div>

          {notesOpen ? (
            <TextField
              size="small"
              sx={{ mt: 1.5 }}
              placeholder="e.g. less sugar, extra fudge"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value.slice(0, 200))}
              slotProps={{ htmlInput: { "aria-label": "Item instructions" } }}
              fullWidth
            />
          ) : null}
        </>
      ) : null}
    </article>
  );
}
