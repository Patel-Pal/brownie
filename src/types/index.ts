import type { IngredientCategory } from "@/constants/inventory";
import type { UnitCode } from "@/lib/units";
import type { StockStatus } from "@/lib/inventory-status";
import type {
  DiscountType,
  OrderStatus,
  OrderType,
  PaymentMethod,
} from "@/constants/orders";

export type RoleSlug = "admin" | "waiter" | "chef";

export type Permission =
  | "products:read"
  | "products:manage"
  | "categories:read"
  | "categories:manage"
  | "ingredients:read"
  | "ingredients:manage"
  | "recipes:read"
  | "recipes:manage"
  | "inventory:read"
  | "inventory:manage"
  | "inventory:reports"
  | "employees:read"
  | "employees:manage"
  | "roles:read"
  | "roles:manage"
  | "orders:create"
  | "orders:read_own"
  | "orders:read_all"
  | "orders:kitchen_view"
  | "orders:confirm"
  | "orders:reject"
  | "orders:prepare"
  | "orders:ready"
  | "orders:cancel"
  | "orders:complete"
  | "billing:read"
  | "billing:generate"
  | "billing:apply_discount"
  | "payments:record"
  | "receipts:print"
  | "analytics:read"
  | "expenses:read"
  | "expenses:manage"
  | "discounts:manage"
  | "reviews:read"
  | "reviews:manage"
  | "settings:read"
  | "settings:manage"
  | "suppliers:manage"
  | "purchases:manage"
  | "wastage:report"
  | "wastage:manage"
  | "audit:read";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: RoleSlug;
  permissions: Permission[];
  avatar?: string;
  isActive: boolean;
}

export interface ProductVariation {
  name: string;
  price: number;
  /** Number of recipe portions one unit of this variation consumes (e.g. a box of 4 = 4). */
  portionCount: number;
  isAvailable: boolean;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  price: number;
  images: string[];
  variations: ProductVariation[];
  dietaryType: "veg" | "eggless" | "contains_egg";
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  salesCount: number;
  tags: string[];
  preparationTimeMins: number;
  recipeCount?: number;
}

export interface ReviewDTO {
  id: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  rating: number;
  comment: string;
  orderReference?: string;
  status: "pending" | "approved" | "rejected";
  isVerified: boolean;
  createdAt: string;
}

export interface BusinessHour {
  day: string;
  open: string;
  close: string;
  isClosed: boolean;
}

export interface GalleryItemDTO {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  category: string;
  aspect: "tall" | "square" | "wide";
}

export interface BusinessSettingsDTO {
  storeName: string;
  tagline: string;
  logoUrl?: string;
  address: string;
  city: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  googleMapsUrl: string;
  gstNumber?: string;
  /** Master switch: when false no GST is added to new bills (the rate below is kept for re-enabling). */
  gstEnabled: boolean;
  taxPercentage: number;
  /** Master switch for the waiter's "add ice cream" option on each order item. */
  iceCreamEnabled: boolean;
  /** Extra charge per unit when ice cream is added. Set by the admin; there is no built-in price. */
  iceCreamPrice: number;
  currencySymbol: string;
  receiptFooterMessage: string;
  heroHeading: string;
  heroSubheading: string;
  openingHours: BusinessHour[];
}

export interface RoleDTO {
  id: string;
  name: string;
  slug: RoleSlug;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  userCount?: number;
}

export interface EmployeeDTO {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: RoleSlug;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface IngredientDTO {
  id: string;
  name: string;
  sku: string;
  category: IngredientCategory;
  unit: UnitCode;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  minimumStock: number;
  purchasePrice: number;
  supplierName: string;
  expiryDate: string | null;
  stockStatus: StockStatus;
  isExpiringSoon: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InventoryTransactionType =
  | "opening_stock"
  | "purchase"
  | "adjustment"
  | "wastage"
  | "consumption"
  | "reservation"
  | "release"
  | "return";

export interface InventoryTransactionDTO {
  id: string;
  ingredientId: string;
  type: InventoryTransactionType;
  /** Signed quantity in the ingredient's stock unit. */
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  unitCost: number;
  notes: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export interface RecipeLineDTO {
  ingredientId: string;
  ingredientName: string;
  ingredientUnit: UnitCode;
  quantity: number;
  unit: UnitCode;
  /** Quantity per full batch in base units (g, ml or pc). */
  baseQuantity: number;
  /** Quantity consumed per portion in base units. */
  perPortionBaseQuantity: number;
  lineCost: number;
  perPortionCost: number;
}

export interface RecipeDTO {
  id: string;
  productId: string;
  productName: string;
  name: string;
  batchYield: number;
  notes: string;
  isDefault: boolean;
  version: number;
  lines: RecipeLineDTO[];
  costPerBatch: number;
  costPerPortion: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemDTO {
  productId: string;
  productName: string;
  categoryName: string;
  variationName: string;
  /** Immutable price snapshot taken when the order was placed (without any ice cream). */
  unitPrice: number;
  /** Whether the waiter added ice cream to this item. */
  addIceCream: boolean;
  /** Ice cream charge per unit, snapshotted at order time. 0 when ice cream was not added. */
  iceCreamPrice: number;
  quantity: number;
  /** (unitPrice + iceCreamPrice) x quantity. */
  lineTotal: number;
  instructions: string;
}

export interface OrderStatusEntryDTO {
  status: OrderStatus;
  at: string;
  byName: string;
  byRole: string;
}

export interface PaymentDTO {
  id: string;
  method: PaymentMethod;
  amount: number;
  amountReceived: number;
  changeGiven: number;
  reference: string;
  receiptNumber: string;
  cashierName: string;
  paidAt: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  customerPhone: string;
  waiterId: string;
  waiterName: string;
  items: OrderItemDTO[];
  itemCount: number;
  specialInstructions: string;
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  discountReason: string;
  taxPercentage: number;
  taxAmount: number;
  /** Payable amount. Equals the subtotal until a bill is generated. */
  totalAmount: number;
  paymentStatus: "unpaid" | "paid";
  receiptNumber: string | null;
  rejectionReason: string;
  cancellationReason: string;
  statusHistory: OrderStatusEntryDTO[];
  placedAt: string;
  updatedAt: string;
  completedAt: string | null;
  payment: PaymentDTO | null;
}

export interface KitchenIngredientReportDTO {
  id: string;
  ingredientId: string;
  ingredientName: string;
  note: string;
  reportedByName: string;
  createdAt: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
