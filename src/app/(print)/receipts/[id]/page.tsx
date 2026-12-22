import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PrintReceiptButton } from "@/components/orders/PrintReceiptButton";
import { ORDER_TYPE_LABELS, PAYMENT_METHOD_LABELS } from "@/constants/orders";
import { getSessionFromCookies } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { getReceiptData } from "@/services/billing.service";
import { formatCurrency } from "@/utils/format";

export const metadata: Metadata = {
  title: "Receipt",
};

export const dynamic = "force-dynamic";

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionFromCookies();
  if (!session) redirect(`/login?next=/receipts/${id}`);
  if (!hasPermission(session, "receipts:print")) redirect("/");

  let data;
  try {
    data = await getReceiptData(id, session);
  } catch {
    notFound();
  }

  const { order, store } = data;
  const payment = order.payment;
  const money = (value: number) => formatCurrency(value, store.currencySymbol);

  return (
    <main className="min-h-screen bg-[#EFE7DC] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-sm items-center justify-between gap-3 print:hidden">
        <p className="text-sm font-semibold text-[#5A301F]">Receipt {order.receiptNumber}</p>
        <div className="flex gap-2">
          <PrintReceiptButton />
          <a
            href={`/api/orders/${order.id}/receipt`}
            className="inline-flex items-center rounded-full border border-[#B86B35] px-4 py-2 text-sm font-semibold text-[#8F4E22] hover:bg-[#F6ECE0]"
          >
            Download PDF
          </a>
        </div>
      </div>

      <article className="mx-auto max-w-sm rounded-2xl bg-white p-6 text-[#24140D] shadow-sm print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <header className="text-center">
          <h1 className="font-display text-2xl font-bold">{store.storeName}</h1>
          {store.tagline && <p className="text-xs text-[#6E5547]">{store.tagline}</p>}
          <p className="mt-1 text-xs text-[#6E5547]">
            {[store.address, store.city].filter(Boolean).join(", ")}
          </p>
          {store.phone && <p className="text-xs text-[#6E5547]">Ph: {store.phone}</p>}
          {store.gstNumber && <p className="text-xs text-[#6E5547]">GSTIN: {store.gstNumber}</p>}
        </header>

        <dl className="mt-5 grid grid-cols-2 gap-y-1 border-y border-dashed border-[#CDBBA7] py-3 text-xs">
          <dt className="text-[#6E5547]">Receipt</dt>
          <dd className="text-right font-semibold">{order.receiptNumber}</dd>
          <dt className="text-[#6E5547]">Order</dt>
          <dd className="text-right font-semibold">{order.orderNumber}</dd>
          <dt className="text-[#6E5547]">Date</dt>
          <dd className="text-right">{formatDateTime(payment?.paidAt ?? order.placedAt)}</dd>
          <dt className="text-[#6E5547]">Customer</dt>
          <dd className="text-right">{order.customerName}</dd>
          {order.customerPhone ? (
            <>
              <dt className="text-[#6E5547]">Phone</dt>
              <dd className="text-right">{order.customerPhone}</dd>
            </>
          ) : null}
          <dt className="text-[#6E5547]">Type</dt>
          <dd className="text-right">
            {ORDER_TYPE_LABELS[order.orderType]}
            {order.tableNumber ? `, Table ${order.tableNumber}` : ""}
          </dd>
          <dt className="text-[#6E5547]">Served by</dt>
          <dd className="text-right">{order.waiterName}</dd>
        </dl>

        <table className="mt-4 w-full text-xs">
          <thead>
            <tr className="text-left text-[#6E5547]">
              <th className="pb-2 font-medium">Item</th>
              <th className="pb-2 text-right font-medium">Qty</th>
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={`${item.productId}-${index}`} className="align-top">
                <td className="py-1 pr-2">
                  <span className="font-semibold">{item.productName}</span>
                  <br />
                  <span className="text-[#6E5547]">
                    {item.variationName} @ {money(item.unitPrice)}
                  </span>
                  {item.addIceCream && (
                    <>
                      <br />
                      <span className="text-[#6E5547]">+ Ice cream @ {money(item.iceCreamPrice)}</span>
                    </>
                  )}
                  {item.instructions && (
                    <>
                      <br />
                      <span className="italic text-[#6E5547]">Note: {item.instructions}</span>
                    </>
                  )}
                </td>
                <td className="py-1 text-right">{item.quantity}</td>
                <td className="py-1 text-right">{money(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 space-y-1 border-t border-dashed border-[#CDBBA7] pt-3 text-xs">
          <div className="flex justify-between">
            <dt className="text-[#6E5547]">Subtotal</dt>
            <dd>{money(order.subtotal)}</dd>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between">
              <dt className="text-[#6E5547]">
                Discount{order.discountReason ? ` (${order.discountReason})` : ""}
              </dt>
              <dd>-{money(order.discountAmount)}</dd>
            </div>
          )}
          {order.taxPercentage > 0 && (
            <div className="flex justify-between">
              <dt className="text-[#6E5547]">GST {order.taxPercentage}%</dt>
              <dd>{money(order.taxAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-[#CDBBA7] pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{money(order.totalAmount)}</dd>
          </div>
        </dl>

        {payment && (
          <dl className="mt-4 space-y-1 border-t border-dashed border-[#CDBBA7] pt-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#6E5547]">Paid by</dt>
              <dd>
                {PAYMENT_METHOD_LABELS[payment.method]}
                {payment.reference ? ` (${payment.reference})` : ""}
              </dd>
            </div>
            {payment.method === "cash" && (
              <>
                <div className="flex justify-between">
                  <dt className="text-[#6E5547]">Received</dt>
                  <dd>{money(payment.amountReceived)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6E5547]">Change</dt>
                  <dd>{money(payment.changeGiven)}</dd>
                </div>
              </>
            )}
          </dl>
        )}

        {store.footerMessage && (
          <p className="mt-6 border-t border-dashed border-[#CDBBA7] pt-4 text-center text-xs text-[#6E5547]">
            {store.footerMessage}
          </p>
        )}
      </article>
    </main>
  );
}
