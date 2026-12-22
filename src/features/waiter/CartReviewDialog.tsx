"use client";

import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Minus, Plus, Trash2 } from "lucide-react";
import { ORDER_TYPE_LABELS, type OrderType } from "@/constants/orders";
import { useCreateOrder, useIceCreamOption } from "@/features/orders/orders.api";
import { orderCreateSchema } from "@/lib/validations/order";
import { usePosCartStore, cartUnitPrice, type CartFields } from "@/stores/pos-cart.store";
import { formatCurrency } from "@/utils/format";

interface CartReviewDialogProps {
  open: boolean;
  onClose: () => void;
  onPlaced: (orderNumber: string) => void;
}

type FieldErrors = Partial<Record<"customerName" | "customerPhone" | "tableNumber" | "items" | "specialInstructions", string>>;

export function CartReviewDialog({ open, onClose, onPlaced }: CartReviewDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const lines = usePosCartStore((s) => s.lines);
  const customerName = usePosCartStore((s) => s.customerName);
  const customerPhone = usePosCartStore((s) => s.customerPhone);
  const orderType = usePosCartStore((s) => s.orderType);
  const tableNumber = usePosCartStore((s) => s.tableNumber);
  const specialInstructions = usePosCartStore((s) => s.specialInstructions);
  const setField = usePosCartStore((s) => s.setField);
  const setQuantity = usePosCartStore((s) => s.setQuantity);
  const setIceCream = usePosCartStore((s) => s.setIceCream);
  const removeLine = usePosCartStore((s) => s.removeLine);
  const ensureIdempotencyKey = usePosCartStore((s) => s.ensureIdempotencyKey);
  const clearOrder = usePosCartStore((s) => s.clearOrder);

  const [errors, setErrors] = useState<FieldErrors>({});
  const createOrder = useCreateOrder();
  const iceCream = useIceCreamOption();
  const subtotal = lines.reduce((sum, l) => sum + cartUnitPrice(l, iceCream) * l.quantity, 0);

  // Editing a field clears its stale validation message immediately.
  const updateField = <K extends keyof CartFields>(field: K, value: CartFields[K]) => {
    setField(field, value);
    setErrors((prev) => {
      const key = field as keyof FieldErrors;
      if (!prev[key]) return prev;
      return { ...prev, [key]: undefined };
    });
  };

  const handleSubmit = () => {
    const payload = {
      // Stable per cart: retries after a network failure reuse the key, so the order cannot be duplicated.
      idempotencyKey: ensureIdempotencyKey(),
      customerName,
      customerPhone,
      orderType,
      tableNumber,
      specialInstructions,
      items: lines.map((l) => ({
        productId: l.productId,
        variationName: l.variationName,
        quantity: l.quantity,
        instructions: l.instructions,
        // Only a yes/no: the server applies the admin's current price and rejects it if the option was switched off.
        addIceCream: iceCream.enabled && Boolean(l.addIceCream),
      })),
    };

    const parsed = orderCreateSchema.safeParse(payload);
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "items") next.items = issue.message;
        else if (key === "customerName" || key === "customerPhone" || key === "tableNumber" || key === "specialInstructions") {
          next[key] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});

    createOrder.mutate(payload, {
      onSuccess: (res) => {
        clearOrder();
        onPlaced(res.data.order.orderNumber);
      },
    });
  };

  return (
    <Dialog open={open} onClose={createOrder.isPending ? undefined : onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700, color: "#24140D" }}>
        Review order
      </DialogTitle>
      <DialogContent dividers>
        {lines.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6E5547]">Your cart is empty. Add items from the menu.</p>
        ) : (
          <ul className="space-y-2">
            {lines.map((line) => (
              <li key={line.key} className="flex items-start gap-3 rounded-xl border border-[#EFE3D5] bg-[#FBF6EF] p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#24140D]">{line.productName}</p>
                  <p className="text-xs text-[#6E5547]">
                    {line.variationName} · {formatCurrency(cartUnitPrice(line, iceCream))} each
                    {iceCream.enabled && line.addIceCream ? ` (incl. ice cream +${formatCurrency(iceCream.price)})` : ""}
                  </p>
                  {iceCream.enabled ? (
                    <FormControlLabel
                      sx={{ ml: 0, mt: 0.25 }}
                      label={<span className="text-xs font-semibold text-[#5A301F]">Add ice cream</span>}
                      control={
                        <Switch
                          size="small"
                          color="primary"
                          checked={Boolean(line.addIceCream)}
                          onChange={(e) => setIceCream(line.key, e.target.checked)}
                          slotProps={{ input: { "aria-label": `Add ice cream to ${line.productName}` } }}
                        />
                      }
                    />
                  ) : null}
                  {line.instructions ? (
                    <p className="mt-1 text-xs italic text-[#8F4E22]">Note: {line.instructions}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton aria-label={`Decrease ${line.productName}`} size="small" onClick={() => setQuantity(line.key, line.quantity - 1)} disabled={line.quantity <= 1}>
                    <Minus className="h-4 w-4" />
                  </IconButton>
                  <span className="w-6 text-center text-sm font-bold">{line.quantity}</span>
                  <IconButton aria-label={`Increase ${line.productName}`} size="small" onClick={() => setQuantity(line.key, line.quantity + 1)} disabled={line.quantity >= 50}>
                    <Plus className="h-4 w-4" />
                  </IconButton>
                  <IconButton aria-label={`Remove ${line.productName}`} size="small" color="error" onClick={() => removeLine(line.key)}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        )}
        {errors.items ? <p className="mt-2 text-xs text-[#B42318]">{errors.items}</p> : null}

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#24140D] px-4 py-3 text-white">
          <span className="text-sm font-semibold">Subtotal</span>
          <span className="text-lg font-bold">{formatCurrency(subtotal)}</span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField
            label="Customer name"
            required
            value={customerName}
            onChange={(e) => updateField("customerName", e.target.value)}
            error={Boolean(errors.customerName)}
            helperText={errors.customerName}
          />
          <TextField
            label="Mobile number (optional)"
            type="tel"
            value={customerPhone}
            onChange={(e) => updateField("customerPhone", e.target.value)}
            error={Boolean(errors.customerPhone)}
            helperText={errors.customerPhone}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ToggleButtonGroup
            exclusive
            value={orderType}
            onChange={(_, value: OrderType | null) => value && updateField("orderType", value)}
            aria-label="Order type"
            size="small"
          >
            <ToggleButton value="dine_in" sx={{ textTransform: "none", fontWeight: 700, px: 2 }}>
              {ORDER_TYPE_LABELS.dine_in}
            </ToggleButton>
            <ToggleButton value="takeaway" sx={{ textTransform: "none", fontWeight: 700, px: 2 }}>
              {ORDER_TYPE_LABELS.takeaway}
            </ToggleButton>
          </ToggleButtonGroup>
          {orderType === "dine_in" ? (
            <TextField
              label="Table (optional)"
              size="small"
              value={tableNumber}
              onChange={(e) => updateField("tableNumber", e.target.value)}
              error={Boolean(errors.tableNumber)}
              helperText={errors.tableNumber}
              sx={{ width: 160 }}
            />
          ) : null}
        </div>

        <TextField
          className="mt-4"
          label="Order notes (optional)"
          fullWidth
          multiline
          minRows={2}
          value={specialInstructions}
          onChange={(e) => updateField("specialInstructions", e.target.value)}
          error={Boolean(errors.specialInstructions)}
          helperText={errors.specialInstructions}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={createOrder.isPending} color="inherit">
          Keep adding
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={lines.length === 0 || createOrder.isPending}
          sx={{ textTransform: "none", fontWeight: 700, backgroundColor: "#B86B35", "&:hover": { backgroundColor: "#8F4E22" } }}
        >
          {createOrder.isPending ? "Sending..." : "Send to kitchen"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
