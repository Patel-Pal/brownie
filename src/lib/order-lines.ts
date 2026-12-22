import { DomainError } from "@/lib/errors";
import { roundMoney } from "@/lib/billing";
import type { OrderItemDTO } from "@/types";

export interface OrderLineRequest {
  productId: string;
  variationName: string;
  quantity: number;
  instructions: string;
  addIceCream?: boolean;
}

/** Ice cream add-on settings, read on the server from the admin's store settings. */
export interface IceCreamOption {
  enabled: boolean;
  price: number;
}

const NO_ICE_CREAM: IceCreamOption = { enabled: false, price: 0 };

export interface MenuProductSnapshot {
  id: string;
  name: string;
  isAvailable: boolean;
  categoryName: string;
  variations: { name: string; price: number; isAvailable: boolean }[];
}

/**
 * Converts requested lines into immutable order lines using the server-side price list.
 * Client-sent prices are never accepted: unit prices are always read from the product,
 * and the ice cream charge always comes from the admin's settings.
 */
export function buildOrderLines(
  requests: OrderLineRequest[],
  products: Map<string, MenuProductSnapshot>,
  iceCream: IceCreamOption = NO_ICE_CREAM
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

    const addIceCream = request.addIceCream === true;
    if (addIceCream && (!iceCream.enabled || iceCream.price <= 0)) {
      throw new DomainError(
        "ICE_CREAM_UNAVAILABLE",
        "Adding ice cream is not available right now. Please review the cart.",
        422
      );
    }
    const iceCreamPrice = addIceCream ? roundMoney(iceCream.price) : 0;

    const lineTotal = roundMoney((variation.price + iceCreamPrice) * request.quantity);
    return {
      productId: product.id,
      productName: product.name,
      categoryName: product.categoryName,
      variationName: variation.name,
      unitPrice: variation.price,
      addIceCream,
      iceCreamPrice,
      quantity: request.quantity,
      lineTotal,
      instructions: request.instructions,
    };
  });

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
  return { items, subtotal };
}
