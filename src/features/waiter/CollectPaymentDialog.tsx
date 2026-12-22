"use client";

import { useRef, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Skeleton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { CheckCircle2 } from "lucide-react";
import {
  PAYMENT_METHOD_LABELS,
  type DiscountType,
  type PaymentMethod,
} from "@/constants/orders";
import { useCollectPayment, useOrderDetail, useTaxSettings } from "@/features/orders/orders.api";
import { orderPlacementLabel } from "@/features/orders/order-format";
import { calculateBill, effectiveTaxPercentage, roundMoney } from "@/lib/billing";
import { createClientId } from "@/lib/ids";
import { billSchema } from "@/lib/validations/order";
import { formatCurrency } from "@/utils/format";
import type { OrderDTO } from "@/types";
import { ReceiptButtons } from "./ReceiptButtons";

/** Waiters only need the three everyday ways to pay; "other" stays available through the API. */
const WAITER_PAYMENT_METHODS: PaymentMethod[] = ["cash", "upi", "card"];

interface CollectPaymentDialogProps {
  orderId: string | null;
  onClose: () => void;
}

export function CollectPaymentDialog({ orderId, onClose }: CollectPaymentDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const { data: order, isLoading, isError, refetch } = useOrderDetail(orderId);
  const { data: settings, isLoading: settingsLoading } = useTaxSettings();

  return (
    <Dialog open={Boolean(orderId)} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      {isLoading || settingsLoading ? (
        <DialogContent>
          <div className="space-y-3 py-2">
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={160} />
            <Skeleton variant="rounded" height={96} />
          </div>
        </DialogContent>
      ) : isError || !order || !settings ? (
        <>
          <DialogContent>
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}>
              Could not load this bill.
            </Alert>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose} color="inherit">Close</Button>
          </DialogActions>
        </>
      ) : (
        // Keyed by order so discount and payment inputs reset when another order is opened.
        <CheckoutForm key={order.id} order={order} taxPercentage={effectiveTaxPercentage(settings)} onClose={onClose} />
      )}
    </Dialog>
  );
}

function CheckoutForm({
  order,
  taxPercentage,
  onClose,
}: {
  order: OrderDTO;
  taxPercentage: number;
  onClose: () => void;
}) {
  const isPaid = order.paymentStatus === "paid";
  const isReady = order.status === "ready";

  const [showDiscount, setShowDiscount] = useState(false);
  const [discountType, setDiscountType] = useState<DiscountType>("none");
  const [discountValue, setDiscountValue] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [billError, setBillError] = useState<string | null>(null);

  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [received, setReceived] = useState("");
  const [reference, setReference] = useState("");
  // One key per checkout: a double tap or network retry reuses it, so the customer is never charged twice.
  const paymentKeyRef = useRef<string>(createClientId());

  const collect = useCollectPayment(order.id);

  const numericDiscount = discountType === "none" ? 0 : Number(discountValue || 0);
  const preview = calculateBill({
    subtotal: order.subtotal,
    discountType,
    discountValue: numericDiscount,
    taxPercentage,
  });
  const payable = preview.totalAmount;

  const receivedTyped = received.trim() !== "";
  const receivedAmount = receivedTyped ? Number(received) : payable;
  const cashShort = method === "cash" && receivedTyped && (!Number.isFinite(receivedAmount) || receivedAmount < payable);
  const change = method === "cash" && !cashShort ? Math.max(0, roundMoney(receivedAmount - payable)) : 0;

  const toggleDiscount = () => {
    if (showDiscount) {
      setShowDiscount(false);
      setDiscountType("none");
      setDiscountValue("");
      setDiscountReason("");
      setBillError(null);
    } else {
      setShowDiscount(true);
      setDiscountType("fixed");
    }
  };

  const handleCollect = () => {
    const bill = {
      discountType,
      discountValue: numericDiscount,
      discountReason: discountType === "none" ? "" : discountReason.trim(),
    };
    const parsed = billSchema.safeParse(bill);
    if (!parsed.success) {
      setBillError(parsed.error.issues[0]?.message ?? "Check the discount details.");
      return;
    }
    setBillError(null);
    if (cashShort) return;

    collect.mutate({
      bill,
      payment: {
        method,
        amountReceived: method === "cash" && receivedTyped ? receivedAmount : null,
        reference: reference.trim(),
        idempotencyKey: paymentKeyRef.current,
      },
    });
  };

  if (isPaid && order.payment) {
    return (
      <>
        <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700, color: "#2F6F4E" }}>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6" /> Paid · {order.customerName}
          </span>
        </DialogTitle>
        <DialogContent dividers>
          <div className="space-y-3">
            <p className="text-2xl font-bold text-[#24140D]">{formatCurrency(order.payment.amount)}</p>
            <p className="text-sm text-[#3B2117]">
              {PAYMENT_METHOD_LABELS[order.payment.method]}
              {order.payment.method === "cash" && order.payment.changeGiven > 0
                ? ` · give back ${formatCurrency(order.payment.changeGiven)} change`
                : ""}
            </p>
            <p className="font-mono text-xs text-[#5A301F]">
              {order.orderNumber} · Receipt {order.payment.receiptNumber}
            </p>
            <ReceiptButtons orderId={order.id} />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} variant="contained" sx={{ textTransform: "none", fontWeight: 700, backgroundColor: "#2F6F4E", "&:hover": { backgroundColor: "#255a3f" } }}>
            Done
          </Button>
        </DialogActions>
      </>
    );
  }

  return (
    <>
      <DialogTitle sx={{ pb: 0.5 }}>
        <span className="block font-display text-2xl font-bold text-[#24140D]">{order.customerName}</span>
        <span className="block text-sm font-normal text-[#6E5547]">
          {orderPlacementLabel(order)} · {order.orderNumber} · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
        </span>
      </DialogTitle>
      <DialogContent dividers>
        {!isReady ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            This order can be billed once the kitchen marks it <strong>done</strong>. Right now it is{" "}
            {order.status}.
          </Alert>
        ) : null}

        <ul className="divide-y divide-[#EFE3D5] rounded-xl border border-[#EFE3D5] bg-white">
          {order.items.map((item, index) => (
            <li key={`${item.productId}-${index}`} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-[#24140D]">
                  {item.quantity} x {item.productName}
                </p>
                <p className="text-xs text-[#6E5547]">{item.variationName}</p>
                {item.addIceCream ? (
                  <p className="text-xs font-semibold text-[#8F4E22]">
                    + Ice cream ({formatCurrency(item.iceCreamPrice)} each)
                  </p>
                ) : null}
              </div>
              <span className="font-semibold text-[#24140D]">{formatCurrency(item.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-1 rounded-xl bg-[#FBF6EF] p-4 text-sm">
          <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
          {preview.discountAmount > 0 ? (
            <Row label="Discount" value={`− ${formatCurrency(preview.discountAmount)}`} />
          ) : null}
          {taxPercentage > 0 ? (
            <Row label={`GST (${taxPercentage}%)`} value={formatCurrency(preview.taxAmount)} />
          ) : null}
          <div className="mt-2 flex items-center justify-between border-t border-[#E6D5C3] pt-2 text-lg font-bold text-[#24140D]">
            <dt>Total</dt>
            <dd>{formatCurrency(payable)}</dd>
          </div>
        </dl>

        <div className="mt-4">
          <Button
            size="small"
            onClick={toggleDiscount}
            disabled={collect.isPending}
            sx={{ textTransform: "none", fontWeight: 700, color: "#8F4E22", px: 0 }}
          >
            {showDiscount ? "Remove discount" : "+ Add discount"}
          </Button>
          {showDiscount ? (
            <div className="mt-2 space-y-3 rounded-xl border border-[#E6D5C3] bg-white p-3">
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={discountType}
                onChange={(_, value: DiscountType | null) => value && setDiscountType(value)}
                aria-label="Discount type"
              >
                <ToggleButton value="fixed" sx={{ textTransform: "none", fontWeight: 700 }}>₹ off</ToggleButton>
                <ToggleButton value="percentage" sx={{ textTransform: "none", fontWeight: 700 }}>% off</ToggleButton>
              </ToggleButtonGroup>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={discountType === "percentage" ? "Percent off" : "Amount off (₹)"}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "0.01", inputMode: "decimal" } }}
              />
              <TextField
                fullWidth
                size="small"
                label="Reason"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value.slice(0, 200))}
                helperText="Required. Saved in the audit log."
              />
              {billError ? <p className="text-xs font-semibold text-[#B42318]">{billError}</p> : null}
            </div>
          ) : null}
        </div>

        <div className="mt-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22]">Paid by</p>
          <ToggleButtonGroup
            exclusive
            fullWidth
            value={method}
            disabled={collect.isPending}
            onChange={(_, value: PaymentMethod | null) => value && setMethod(value)}
            aria-label="Payment method"
          >
            {WAITER_PAYMENT_METHODS.map((value) => (
              <ToggleButton key={value} value={value} sx={{ textTransform: "none", fontWeight: 700, minHeight: 44 }}>
                {PAYMENT_METHOD_LABELS[value]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {method === "cash" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                size="small"
                label="Cash received (optional)"
                type="number"
                value={received}
                placeholder={String(payable)}
                disabled={collect.isPending}
                onChange={(e) => setReceived(e.target.value)}
                error={cashShort}
                helperText={cashShort ? "Less than the total." : "Leave empty if exact."}
                slotProps={{ htmlInput: { min: 0, step: "0.01", inputMode: "decimal" } }}
              />
              <div className="flex items-center rounded-xl bg-[#FBF6EF] px-4 py-2 text-sm">
                <span className="text-[#6E5547]">Change:&nbsp;</span>
                <strong className="text-[#24140D]">{formatCurrency(change)}</strong>
              </div>
            </div>
          ) : (
            <TextField
              fullWidth
              size="small"
              label="Transaction reference (optional)"
              value={reference}
              disabled={collect.isPending}
              onChange={(e) => setReference(e.target.value.slice(0, 60))}
            />
          )}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, flexDirection: { xs: "column-reverse", sm: "row" }, gap: 1 }}>
        <Button onClick={onClose} color="inherit" disabled={collect.isPending} sx={{ textTransform: "none" }}>
          Close
        </Button>
        <Button
          variant="contained"
          color="success"
          onClick={handleCollect}
          disabled={!isReady || cashShort || collect.isPending}
          sx={{ minHeight: 48, minWidth: { sm: 220 }, width: { xs: "100%", sm: "auto" }, textTransform: "none", fontWeight: 800, fontSize: "1rem" }}
        >
          {collect.isPending ? "Collecting..." : `Collect ${formatCurrency(payable)}`}
        </Button>
      </DialogActions>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-[#6E5547]">{label}</dt>
      <dd className="font-semibold text-[#24140D]">{value}</dd>
    </div>
  );
}
