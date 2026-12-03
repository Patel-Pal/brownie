import { DomainError } from "@/lib/errors";
import { roundMoney } from "@/lib/billing";
import type { OrderItemDTO } from "@/types";

export interface OrderLineRequest {
  productId: string;
  variationName: string;
  quantity: number;
  instructions: string;
}

export interface MenuProductSnapshot {
  id: string;
  name: string;
  isAvailable: boolean;
  categoryName: string;
  variations: { name: string; price: number; isAvailable: boolean }[];
}

/**
 * Converts requested lines into immutable order lines using the server-side price list.
 * Client-sent prices are never accepted: unit prices are always read from the product.
 */
export function buildOrderLines(
  requests: OrderLineRequest[],
  products: Map<string, MenuProductSnapshot>
): { items: OrderItemDTO[]; subtotal: number } {
  const items: OrderItemDTO[] = requests.map((request) => {
    const product = products.get(request.productId);
    if (!product || !product.isAvailable) {
      throw new DomainError(
        "PRODUCT_UNAVAILABLE",
        `An item in your order is no longer available. Please review the cart.`,
        422
      );
    }

    const variation = product.variations.find((v) => v.name === request.variationName);
    if (!variation) {
      throw new DomainError(
        "VARIATION_NOT_FOUND",
        `"${request.variationName}" is not a valid option for ${product.name}.`,
        422
      );
    }
    if (!variation.isAvailable) {
      throw new DomainError(
        "VARIATION_UNAVAILABLE",
        `${product.name} (${variation.name}) is currently unavailable.`,
        422
      );
    }

    const lineTotal = roundMoney(variation.price * request.quantity);
    return {
      productId: product.id,
      productName: product.name,
      categoryName: product.categoryName,
      variationName: variation.name,
      unitPrice: variation.price,
      quantity: request.quantity,
      lineTotal,
      instructions: request.instructions,
    };
  });

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
  return { items, subtotal };
}
