import { handleApiError } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/permissions";
import { buildReceiptPdf } from "@/lib/receipt-pdf";
import { getReceiptData } from "@/services/billing.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/orders/:id/receipt — downloads the paid order's receipt as a PDF. */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const guard = await requireApiAuth();
    if (guard.error) return guard.error;

    const data = await getReceiptData(id, guard.user);
    const pdf = await buildReceiptPdf(data);
    const filename = `${data.order.receiptNumber ?? data.order.orderNumber}.pdf`;

    return new Response(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
