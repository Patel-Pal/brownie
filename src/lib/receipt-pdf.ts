import { PDFDocument, StandardFonts, type PDFFont } from "pdf-lib";
import { PAYMENT_METHOD_LABELS, ORDER_TYPE_LABELS } from "@/constants/orders";
import type { ReceiptData } from "@/services/billing.service";

const PAGE_WIDTH = 227; // ~80mm thermal roll in PDF points
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

interface Row {
  left: string;
  right?: string;
  size?: number;
  bold?: boolean;
  center?: boolean;
  rule?: boolean;
  gap?: number;
}

/** Standard PDF fonts only support Latin-1 characters, so rupee signs and other symbols are normalized. */
function toPdfText(value: string): string {
  return value.replace(/₹/g, "Rs. ").replace(/[^\x20-\x7E]/g, "");
}

function money(value: number): string {
  return value.toFixed(2);
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = toPdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function buildRows(data: ReceiptData, font: PDFFont): Row[] {
  const { order, store } = data;
  const payment = order.payment;
  const rule: Row = { left: "", rule: true };
  const rows: Row[] = [];

  rows.push({ left: store.storeName, size: 12, bold: true, center: true });
  if (store.tagline) rows.push({ left: store.tagline, size: 7, center: true });
  const addressLine = [store.address, store.city].filter(Boolean).join(", ");
  if (addressLine) rows.push({ left: addressLine, size: 7, center: true });
  if (store.phone) rows.push({ left: `Ph: ${store.phone}`, size: 7, center: true });
  if (store.gstNumber) rows.push({ left: `GSTIN: ${store.gstNumber}`, size: 7, center: true });
  rows.push(rule);

  rows.push({ left: `Receipt: ${order.receiptNumber ?? "-"}`, size: 8, bold: true });
  rows.push({ left: `Order: ${order.orderNumber}`, size: 8 });
  rows.push({ left: `Date: ${formatDateTime(payment?.paidAt ?? order.placedAt)}`, size: 8 });
  rows.push({ left: `Customer: ${order.customerName}`, size: 8 });
  if (order.customerPhone) rows.push({ left: `Phone: ${order.customerPhone}`, size: 8 });
  const typeLabel =
    order.orderType === "dine_in"
      ? `${ORDER_TYPE_LABELS.dine_in}${order.tableNumber ? `, Table ${order.tableNumber}` : ""}`
      : ORDER_TYPE_LABELS.takeaway;
  rows.push({ left: `Type: ${typeLabel}`, size: 8 });
  rows.push({ left: `Served by: ${order.waiterName}`, size: 8 });
  rows.push(rule);

  for (const item of order.items) {
    const title = `${item.quantity} x ${item.productName} (${item.variationName})`;
    const [first, ...rest] = wrapText(title, font, 8, CONTENT_WIDTH - 52);
    rows.push({ left: first, right: money(item.lineTotal), size: 8 });
    for (const line of rest) rows.push({ left: line, size: 8 });
    rows.push({ left: `  @ ${money(item.unitPrice)} each`, size: 7 });
    if (item.addIceCream) {
      rows.push({ left: `  + Ice cream @ ${money(item.iceCreamPrice)} each`, size: 7 });
    }
    if (item.instructions) {
      for (const line of wrapText(`  Note: ${item.instructions}`, font, 7, CONTENT_WIDTH)) {
        rows.push({ left: line, size: 7 });
      }
    }
  }
  rows.push(rule);

  rows.push({ left: "Subtotal", right: money(order.subtotal), size: 8 });
  if (order.discountAmount > 0) {
    const reason = order.discountReason ? ` (${order.discountReason})` : "";
    rows.push({ left: `Discount${reason}`, right: `-${money(order.discountAmount)}`, size: 8 });
  }
  if (order.taxAmount > 0 || order.taxPercentage > 0) {
    rows.push({ left: `GST ${order.taxPercentage}%`, right: money(order.taxAmount), size: 8 });
  }
  rows.push(rule);
  rows.push({
    left: `TOTAL (${store.currencySymbol.replace("₹", "Rs.")})`,
    right: money(order.totalAmount),
    size: 11,
    bold: true,
  });
  rows.push(rule);

  if (payment) {
    rows.push({ left: `Paid by: ${PAYMENT_METHOD_LABELS[payment.method]}`, size: 8 });
    if (payment.reference) rows.push({ left: `Ref: ${payment.reference}`, size: 8 });
    if (payment.method === "cash") {
      rows.push({ left: "Cash received", right: money(payment.amountReceived), size: 8 });
      rows.push({ left: "Change", right: money(payment.changeGiven), size: 8 });
    }
    rows.push({ left: `Cashier: ${payment.cashierName}`, size: 8 });
  }

  if (store.footerMessage) {
    rows.push({ left: "", gap: 6 });
    for (const line of wrapText(store.footerMessage, font, 7, CONTENT_WIDTH)) {
      rows.push({ left: line, size: 7, center: true });
    }
  }
  return rows;
}

/** Builds a thermal-width PDF receipt for a paid order. */
export async function buildReceiptPdf(data: ReceiptData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const rows = buildRows(data, regular);
  const lineHeight = (size: number) => size + 4;
  const height =
    rows.reduce((sum, row) => sum + (row.rule ? 10 : lineHeight(row.size ?? 8)) + (row.gap ?? 0), 0) +
    MARGIN * 2;

  const page = pdf.addPage([PAGE_WIDTH, Math.max(height, 200)]);
  let y = page.getHeight() - MARGIN;

  for (const row of rows) {
    if (row.rule) {
      y -= 5;
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_WIDTH - MARGIN, y },
        thickness: 0.6,
        dashArray: [2, 2],
      });
      y -= 5;
      continue;
    }

    const size = row.size ?? 8;
    const font = row.bold ? bold : regular;
    y -= size;

    if (row.right !== undefined) {
      const rightWidth = font.widthOfTextAtSize(row.right, size);
      page.drawText(toPdfText(row.left), { x: MARGIN, y, size, font });
      page.drawText(row.right, { x: PAGE_WIDTH - MARGIN - rightWidth, y, size, font });
    } else if (row.center) {
      const text = toPdfText(row.left);
      const width = font.widthOfTextAtSize(text, size);
      page.drawText(text, { x: (PAGE_WIDTH - width) / 2, y, size, font });
    } else {
      page.drawText(toPdfText(row.left), { x: MARGIN, y, size, font });
    }

    y -= lineHeight(size) - size + (row.gap ?? 0);
  }

  return pdf.save();
}
