import type { IngredientCategory } from "@/constants/inventory";
import type {
  DiscountType,
  OrderStatus,
  OrderType,
  PaymentMethod,
} from "@/constants/orders";
import { computeStockStatus, isExpiringSoon } from "@/lib/inventory-status";
import { calculateRecipeCosts } from "@/lib/recipe-calc";
import { roundQuantity, type UnitCode } from "@/lib/units";
import type {
  CategoryDTO,
  IngredientDTO,
  InventoryTransactionDTO,
  InventoryTransactionType,
  KitchenIngredientReportDTO,
  OrderDTO,
  PaymentDTO,
  ProductDTO,
  RecipeDTO,
  RecipeLineDTO,
} from "@/types";

interface IdLike {
  toString(): string;
}

export interface CategorySource {
  _id: IdLike;
  name: string;
  slug: string;
  description: string;
  image?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export function mapCategory(doc: CategorySource, productCount?: number): CategoryDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? "",
    image: doc.image || undefined,
    sortOrder: doc.sortOrder,
    isActive: doc.isActive,
    productCount,
  };
}

interface CategoryRef {
  _id: IdLike;
  name: string;
  slug: string;
}

export interface ProductSource {
  _id: IdLike;
  name: string;
  slug: string;
  category?: unknown;
  shortDescription: string;
  description: string;
  price: number;
  images: string[];
  variations: { name: string; price: number; portionCount?: number; isAvailable: boolean }[];
  dietaryType: ProductDTO["dietaryType"];
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  salesCount: number;
  tags: string[];
  preparationTimeMins: number;
}

export function mapProduct(doc: ProductSource, recipeCount?: number): ProductDTO {
  const category = (doc.category ?? null) as CategoryRef | null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    categoryId: category?._id.toString() ?? "",
    categoryName: category?.name ?? "",
    categorySlug: category?.slug ?? "",
    shortDescription: doc.shortDescription,
    description: doc.description,
    price: doc.price,
    images: doc.images ?? [],
    variations: (doc.variations ?? []).map((v) => ({
      name: v.name,
      price: v.price,
      portionCount: v.portionCount ?? 1,
      isAvailable: v.isAvailable,
    })),
    dietaryType: doc.dietaryType,
    isAvailable: doc.isAvailable,
    isFeatured: doc.isFeatured,
    isBestSeller: doc.isBestSeller,
    salesCount: doc.salesCount,
    tags: doc.tags ?? [],
    preparationTimeMins: doc.preparationTimeMins,
    recipeCount,
  };
}

export interface IngredientSource {
  _id: IdLike;
  name: string;
  sku: string;
  category: string;
  unit: string;
  currentStock: number;
  reservedStock?: number;
  minimumStock: number;
  purchasePrice: number;
  supplierName?: string;
  expiryDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function mapIngredient(doc: IngredientSource, now: Date = new Date()): IngredientDTO {
  const reserved = doc.reservedStock ?? 0;
  const expiry = doc.expiryDate ?? null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    sku: doc.sku,
    category: doc.category as IngredientCategory,
    unit: doc.unit as UnitCode,
    currentStock: roundQuantity(doc.currentStock),
    reservedStock: roundQuantity(reserved),
    availableStock: roundQuantity(doc.currentStock - reserved),
    minimumStock: roundQuantity(doc.minimumStock),
    purchasePrice: doc.purchasePrice,
    supplierName: doc.supplierName ?? "",
    expiryDate: expiry ? expiry.toISOString() : null,
    stockStatus: computeStockStatus(doc.currentStock, doc.minimumStock),
    isExpiringSoon: isExpiringSoon(expiry, now),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export interface TransactionSource {
  _id: IdLike;
  ingredient: IdLike;
  type: InventoryTransactionType;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  unitCost: number;
  notes: string;
  actorName: string;
  actorRole: string;
  createdAt: Date;
}

export function mapTransaction(doc: TransactionSource): InventoryTransactionDTO {
  return {
    id: doc._id.toString(),
    ingredientId: doc.ingredient.toString(),
    type: doc.type,
    quantity: roundQuantity(doc.quantity),
    quantityBefore: roundQuantity(doc.quantityBefore),
    quantityAfter: roundQuantity(doc.quantityAfter),
    unitCost: doc.unitCost,
    notes: doc.notes ?? "",
    actorName: doc.actorName,
    actorRole: doc.actorRole,
    createdAt: doc.createdAt.toISOString(),
  };
}

export interface OrderSource {
  _id: IdLike;
  orderNumber: string;
  status: OrderStatus;
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  customerPhone: string;
  waiter: IdLike;
  waiterName: string;
  items: {
    product?: IdLike | null;
    productName: string;
    categoryName: string;
    variationName: string;
    unitPrice: number;
    addIceCream?: boolean;
    iceCreamPrice?: number;
    quantity: number;
    lineTotal: number;
    instructions: string;
  }[];
  itemCount: number;
  specialInstructions: string;
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  discountReason: string;
  taxPercentage: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: "unpaid" | "paid";
  receiptNumber?: string | null;
  rejectionReason: string;
  cancellationReason: string;
  statusHistory?: { status: OrderStatus; at: Date; byName: string; byRole: string }[];
  placedAt: Date;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentSource {
  _id: IdLike;
  method: PaymentMethod;
  amount: number;
  amountReceived: number;
  changeGiven: number;
  reference: string;
  receiptNumber: string;
  cashierName: string;
  paidAt: Date;
}

export function mapPayment(doc: PaymentSource): PaymentDTO {
  return {
    id: doc._id.toString(),
    method: doc.method,
    amount: doc.amount,
    amountReceived: doc.amountReceived,
    changeGiven: doc.changeGiven,
    reference: doc.reference ?? "",
    receiptNumber: doc.receiptNumber,
    cashierName: doc.cashierName,
    paidAt: doc.paidAt.toISOString(),
  };
}

export function mapOrder(doc: OrderSource, payment?: PaymentSource | null): OrderDTO {
  return {
    id: doc._id.toString(),
    orderNumber: doc.orderNumber,
    status: doc.status,
    orderType: doc.orderType,
    tableNumber: doc.tableNumber ?? "",
    customerName: doc.customerName,
    customerPhone: doc.customerPhone,
    waiterId: doc.waiter.toString(),
    waiterName: doc.waiterName,
    items: doc.items.map((item) => ({
      productId: item.product ? item.product.toString() : "",
      productName: item.productName,
      categoryName: item.categoryName ?? "",
      variationName: item.variationName,
      unitPrice: item.unitPrice,
      // Orders placed before this feature have no such fields, so they read as "no ice cream".
      addIceCream: item.addIceCream === true,
      iceCreamPrice: item.iceCreamPrice ?? 0,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      instructions: item.instructions ?? "",
    })),
    itemCount: doc.itemCount,
    specialInstructions: doc.specialInstructions ?? "",
    subtotal: doc.subtotal,
    discountType: doc.discountType ?? "none",
    discountValue: doc.discountValue ?? 0,
    discountAmount: doc.discountAmount ?? 0,
    discountReason: doc.discountReason ?? "",
    taxPercentage: doc.taxPercentage ?? 0,
    taxAmount: doc.taxAmount ?? 0,
    totalAmount: doc.totalAmount,
    paymentStatus: doc.paymentStatus,
    receiptNumber: doc.receiptNumber ?? null,
    rejectionReason: doc.rejectionReason ?? "",
    cancellationReason: doc.cancellationReason ?? "",
    // List queries leave statusHistory out to keep payloads small, so it can be missing here.
    statusHistory: (doc.statusHistory ?? []).map((entry) => ({
      status: entry.status,
      at: entry.at.toISOString(),
      byName: entry.byName,
      byRole: entry.byRole,
    })),
    placedAt: doc.placedAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    completedAt: doc.completedAt ? doc.completedAt.toISOString() : null,
    payment: payment ? mapPayment(payment) : null,
  };
}

export interface KitchenReportSource {
  _id: IdLike;
  entityId?: string;
  metadata?: Record<string, unknown>;
  actorName: string;
  createdAt: Date;
}

export function mapKitchenReport(doc: KitchenReportSource): KitchenIngredientReportDTO {
  return {
    id: doc._id.toString(),
    ingredientId: doc.entityId ?? "",
    ingredientName: String(doc.metadata?.ingredientName ?? "Unknown ingredient"),
    note: String(doc.metadata?.note ?? ""),
    reportedByName: doc.actorName,
    createdAt: doc.createdAt.toISOString(),
  };
}

export interface RecipeSource {
  _id: IdLike;
  product: IdLike;
  name: string;
  batchYield: number;
  notes: string;
  isDefault: boolean;
  version: number;
  lines: { ingredient: IdLike; quantity: number; unit: string }[];
  createdAt: Date;
  updatedAt: Date;
}

export function mapRecipe(
  doc: RecipeSource,
  ingredients: Map<string, IngredientSource>,
  productName: string
): RecipeDTO {
  const resolvedLines = doc.lines.map((line) => {
    const ingredient = ingredients.get(line.ingredient.toString());
    return {
      ingredientId: line.ingredient.toString(),
      ingredientName: ingredient?.name ?? "Removed ingredient",
      ingredientUnit: (ingredient?.unit ?? line.unit) as UnitCode,
      quantity: line.quantity,
      unit: line.unit as UnitCode,
      purchasePrice: ingredient?.purchasePrice ?? 0,
    };
  });

  const costs = calculateRecipeCosts(
    doc.batchYield,
    resolvedLines.map((l) => ({
      quantity: l.quantity,
      unit: l.unit,
      ingredientUnit: l.ingredientUnit,
      purchasePrice: l.purchasePrice,
    }))
  );

  const lines: RecipeLineDTO[] = resolvedLines.map((l, idx) => ({
    ingredientId: l.ingredientId,
    ingredientName: l.ingredientName,
    ingredientUnit: l.ingredientUnit,
    quantity: l.quantity,
    unit: l.unit,
    baseQuantity: costs.lines[idx].baseQuantity,
    perPortionBaseQuantity: costs.lines[idx].perPortionBaseQuantity,
    lineCost: costs.lines[idx].lineCost,
    perPortionCost: costs.lines[idx].perPortionCost,
  }));

  return {
    id: doc._id.toString(),
    productId: doc.product.toString(),
    productName,
    name: doc.name,
    batchYield: doc.batchYield,
    notes: doc.notes ?? "",
    isDefault: doc.isDefault,
    version: doc.version,
    lines,
    costPerBatch: costs.costPerBatch,
    costPerPortion: costs.costPerPortion,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
