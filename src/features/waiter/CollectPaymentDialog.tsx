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
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/constants/orders";
import { useCollectPayment, useOrderDetail, useTaxSettings } from "@/features/orders/orders.api";
import { orderPlacementLabel } from "@/features/orders/order-format";
import { calculateBill, effectiveTaxPercentage } from "@/lib/billing";
import { createClientId } from "@/lib/ids";
import { formatCurrency } from "@/utils/format";
import { highlightedToggleSx } from "@/theme/toggle-styles";
import type { OrderDTO } from "@/types";

/** The waiter only records how the customer paid: cash or UPI. */
const WAITER_PAYMENT_METHODS: PaymentMethod[] = ["cash", "upi"];

interface CollectPaymentDialogProps {
  orderId: string | null;
  onClose: () => void;
}

export function CollectPaymentDialog({ orderId, onClose }: CollectPaymentDialogProps) {
  const { data: order, isLoading, isError, refetch } = useOrderDetail(orderId);
  const { data: settings, isLoading: settingsLoading } = useTaxSettings();

  return (
    <Dialog open={Boolean(orderId)} onClose={onClose} fullWidth maxWidth="xs">
      {isLoading || settingsLoading ? (
        <DialogContent>
          <div className="space-y-3 py-2">
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
          </div>
        </DialogContent>
      ) : isError || !order || !settings ? (
        <>
          <DialogContent>
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}>
              Could not load this order.
            </Alert>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose} color="inherit">Close</Button>
          </DialogActions>
        </>
      ) : (
        // Keyed by order so the payment choice resets when another order is opened.
        <CollectForm key={order.id} order={order} taxPercentage={effectiveTaxPercentage(settings)} onClose={onClose} />
      )}
    </Dialog>
  );
}

function CollectForm({
  order,
  taxPercentage,
  onClose,
}: {
  order: OrderDTO;
  taxPercentage: number;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  // One key per checkout: a double tap or network retry reuses it, so the customer is never charged twice.
  const paymentKeyRef = useRef<string>(createClientId());
  const collect = useCollectPayment(order.id);

  const isPaid = order.paymentStatus === "paid";
  const isReady = order.status === "ready";
  // Same calculation the server uses (no discount), so the amount shown is the amount recorded.
  const total = calculateBill({ subtotal: order.subtotal, discountType: "none", discountValue: 0, taxPercentage }).totalAmount;

  const handleCollect = () => {
    collect.mutate(
      {
        bill: { discountType: "none", discountValue: 0, discountReason: "" },
        payment: { method, amountReceived: null, reference: "", idempotencyKey: paymentKeyRef.current },
      },
      // Paid: close straight away. The order moves to History; no receipt screen.
      { onSuccess: onClose }
    );
  };

  return (
    <>
      <DialogTitle sx={{ pb: 0.5 }}>
        <span className="block font-display text-2xl font-bold text-[#24140D]">{order.customerName}</span>
        <span className="block text-sm font-normal text-[#6E5547]">
          {orderPlacementLabel(order)} · {order.orderNumber}
        </span>
      </DialogTitle>
      <DialogContent>
        {isPaid ? (
          <Alert severity="success">This order is already paid.</Alert>
        ) : (
          <div className="space-y-3 pt-2">
            {!isReady ? (
              <Alert severity="info">Payment unlocks when the kitchen marks this order done.</Alert>
            ) : null}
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
                <ToggleButton key={value} value={value} sx={[highlightedToggleSx, { minHeight: 52, fontSize: "1rem" }]}>
                  {PAYMENT_METHOD_LABELS[value]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onClose} color="inherit" disabled={collect.isPending} sx={{ textTransform: "none", minHeight: 48 }}>
          Close
        </Button>
        {!isPaid ? (
          <Button
            variant="contained"
            color="success"
            onClick={handleCollect}
            disabled={!isReady || collect.isPending}
            sx={{ flex: 1, minHeight: 48, textTransform: "none", fontWeight: 800, fontSize: "1rem" }}
          >
            {collect.isPending ? "Collecting..." : `Collect ${formatCurrency(total)}`}
          </Button>
        ) : null}
      </DialogActions>
    </>
  );
}
