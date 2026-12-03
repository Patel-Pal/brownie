# Brownie Buddies — API Documentation (Phases 1–5)

All API responses use a consistent JSON envelope:

**Success**
```json
{
  "success": true,
  "data": {},
  "message": "Optional status message"
}
```

**Error**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": { "field": ["Validation detail"] }
  }
}
```

## Health

### `GET /api/health`
Returns service health along with live MongoDB and Redis connection states.

## Authentication

### `POST /api/auth/login`
Authenticates a staff member, verifies active status, sets `bb_access_token` HTTP-only cookie, records an audit entry, and returns the user + role home path.
- Rate limit: 10 attempts / 15 minutes per IP.
- Body: `{ "email": string, "password": string }`

### `POST /api/auth/logout`
Clears the HTTP-only auth cookie and records an audit entry.

### `GET /api/auth/me`
Returns the authenticated `SessionUser` verified against MongoDB.

### `POST /api/auth/forgot-password`
Rate-limited password reset request (5 / 15 min per IP). Generates a 30-minute hashed reset token and dispatches an email via Resend when `RESEND_API_KEY` is configured.

## RBAC & Team Management (Admin Only)

### `GET /api/roles`
- Permission required: `roles:read`
- Returns all 4 operational roles, their permission arrays, and live active staff counts.

### `GET /api/users`
- Permission required: `employees:read`
- Lists non-deleted staff accounts.

### `POST /api/users`
- Permission required: `employees:manage`
- Creates a new staff account with hashed password and audit log.

### `PATCH /api/users/:id`
- Permission required: `employees:manage`
- Updates staff role, active status, contact info, or password (prevents self-deactivation).

## Storefront & Public Content

### `GET /api/public/landing`
Redis-cached aggregate payload powering the public storefront (settings, categories, products, sales-ranked best sellers, approved reviews, gallery).

### `GET /api/categories`
Returns active menu categories sorted by `sortOrder`.

### `GET /api/products`
Query params: `?category=<slug>&search=<term>&bestSellers=true`
- Only products in active categories are returned. Variations include `portionCount`.

### `GET /api/reviews`
- Public: returns approved reviews.
- Admin (`?scope=all`, requires `reviews:manage`): returns all reviews including pending/rejected.

### `POST /api/reviews`
- Rate limit: 3 submissions / 30 minutes per IP + 24-hour duplicate email/phone guard.
- Requires either `customerEmail` or `customerPhone`, rating `1..5`, and comment.
- Saves review as `status: "pending"` until approved by Admin.

### `PATCH /api/reviews/:id`
- Permission required: `reviews:manage`
- Body: `{ "status": "approved" | "rejected" | "pending" }`
- Invalidates landing cache and records an audit entry.

### `GET /api/settings` & `PATCH /api/settings`
- `GET`: Public store settings.
- `PATCH` (requires `settings:manage`): Updates store address, phone, WhatsApp, Instagram, Maps link, GST, tax %, hero copy, and opening hours; invalidates Redis caches.

---

## Phase 2 — Menu, Ingredients, Stock & Recipes

All Phase 2 write endpoints require a session cookie plus the listed permission. Admins have every permission. Every mutation writes an audit log entry and invalidates the relevant Redis menu cache.

### Menu: categories

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/categories?scope=all` | `categories:manage` | Admin list including hidden categories and `productCount`. Without `scope` the public list is returned. |
| `POST` | `/api/categories` | `categories:manage` | Body: `{ name, description, image, sortOrder, isActive }`. Names are unique (case-insensitive) → `409 CATEGORY_NAME_EXISTS`. |
| `PATCH` | `/api/categories/:id` | `categories:manage` | Partial update. Same name-uniqueness rule. |
| `DELETE` | `/api/categories/:id` | `categories:manage` | Soft delete. Blocked with `409 CATEGORY_IN_USE` while active products belong to it. |

### Menu: products

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/products?scope=admin` | `products:manage` | Admin list including unavailable products, `recipeCount` and variations with `portionCount`. |
| `POST` | `/api/products` | `products:manage` | Validated by `productInputSchema`. Category must exist and be active (`422 CATEGORY_NOT_FOUND`). |
| `PATCH` | `/api/products/:id` | `products:manage` | Partial update. A price change writes a `product.price_changed` audit entry with `previousPrice` and `newPrice`. |
| `DELETE` | `/api/products/:id` | `products:manage` | Soft delete; the product is also marked unavailable and unfeatured. Past receipts keep their snapshots. |

Variation shape: `{ name, price, portionCount (1–100), isAvailable }`. `portionCount` is how many recipe portions one sale of that variation consumes (a Box of 4 = 4).

### Media uploads

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/uploads/signature` | `products:manage` | Returns `{ cloudName, apiKey, timestamp, signature, folder, allowedFormats, maxBytes }` for a direct browser upload to Cloudinary. The API secret never leaves the server. Returns `503 UPLOADS_UNCONFIGURED` when Cloudinary env vars are missing. |

### Ingredients & stock

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/ingredients` | `ingredients:read` | Active ingredients with `currentStock`, `reservedStock`, `availableStock`, `stockStatus` (`in_stock` / `low_stock` / `out_of_stock`) and `isExpiringSoon` (≤ 7 days). |
| `POST` | `/api/ingredients` | `ingredients:manage` | Body: `{ name, sku, category, unit, openingStock, minimumStock, purchasePrice, supplierName, expiryDate }`. A blank SKU is generated (`DRY-XXXXXX`). Opening stock is logged as an `opening_stock` transaction. |
| `PATCH` | `/api/ingredients/:id` | `ingredients:manage` | Edits metadata. `unit` and `openingStock` are fixed; stock changes go through `adjust`. |
| `DELETE` | `/api/ingredients/:id` | `ingredients:manage` | Soft delete. Blocked with `409 INGREDIENT_IN_USE` while an active recipe uses it. |
| `POST` | `/api/ingredients/:id/adjust` | `inventory:manage` | Body: `{ type, quantity (>0), unitCost, notes }` where `type` is `purchase`, `adjustment_increase`, `adjustment_decrease` or `wastage`. Runs in a transaction and guards against concurrent changes. Rejects with `422 INSUFFICIENT_STOCK` when stock would go negative. A `purchase` with `unitCost > 0` updates `purchasePrice`. |
| `GET` | `/api/ingredients/:id/transactions` | `inventory:read` | Latest 50 movements with `quantityBefore`, `quantityAfter`, actor and notes. |

### Recipes

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/recipes?productId=<id>` | `recipes:read` | Active recipes with per-line and per-batch / per-portion costs. |
| `POST` | `/api/recipes` | `recipes:manage` | Body: `{ productId, name, batchYield, notes, isDefault, lines: [{ ingredientId, quantity, unit }] }`. The first recipe for a product becomes its default. Validation errors: `DUPLICATE_INGREDIENT`, `INGREDIENT_NOT_FOUND`, `UNIT_MISMATCH` (all `422`). |
| `GET` | `/api/recipes/:id` | `recipes:read` | Single recipe DTO. |
| `PATCH` | `/api/recipes/:id` | `recipes:manage` | Partial update. Increments `version`. Setting `isDefault: true` demotes the previous default. |
| `DELETE` | `/api/recipes/:id` | `recipes:manage` | Soft delete. If the default is removed, the most recently updated remaining recipe is promoted. |

**Costing:** `perPortion = (lineQuantity converted to base units ÷ ingredient base factor) × purchasePrice ÷ batchYield`. Example: 500 g at ₹120/kg for a 4-portion batch → ₹60 per batch, ₹15 per portion.

### Error codes added in Phase 2

`CATEGORY_NAME_EXISTS`, `CATEGORY_IN_USE`, `CATEGORY_NOT_FOUND`, `INVALID_ID`, `SKU_EXISTS`, `INGREDIENT_IN_USE`, `INSUFFICIENT_STOCK`, `STOCK_CONFLICT`, `DUPLICATE_INGREDIENT`, `INGREDIENT_NOT_FOUND`, `UNIT_MISMATCH`, `PRODUCT_NOT_FOUND`, `UPLOADS_UNCONFIGURED`.

## Phase 3–5 — Orders, Kitchen, Billing & Receipts

Every route below requires a valid `bb_access_token` HTTP-only cookie and the listed permission. Mutations write an audit log entry. Prices are never trusted from the client: the server rebuilds every line from MongoDB and stores immutable price snapshots on the order.

Successful responses use the standard envelope `{ success: true, data, message? }`. Errors use `{ success: false, error: { code, message, details? } }`.

### Orders

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/orders?scope=mine\|kitchen&status=a,b&q=text&limit=N` | `orders:read_own` (mine: only the caller's own orders), `orders:kitchen_view` (kitchen) | Lists orders for the scope. `status` is a comma list (`new`, `confirmed`, `preparing`, `ready`, `completed`, `rejected`, `cancelled`). `q` searches order number, customer name and mobile (escaped, case-insensitive). `limit` is capped at 200. |
| `POST` | `/api/orders` | `orders:create` | Body: `{ idempotencyKey, customerName, customerPhone?, orderType: "dine_in" \| "takeaway", tableNumber?, specialInstructions, items: [{ productId, variationName, quantity, instructions }] }`. Returns `201`. A repeated `idempotencyKey` returns `200` with `meta.duplicate: true` and the original order. |
| `GET` | `/api/orders/:id` | `orders:read_own` (own orders only) or `orders:read_all` | Single order DTO with items, status history and payment. |
| `POST` | `/api/orders/:id/status` | depends on action (see below) | Body: `{ action, reason? }`. Transitions are atomic (`findOneAndUpdate` on the expected status); a stale action returns `409 ORDER_STATUS_CONFLICT`. |

**Status actions**

| Action | From → To | Permission | Event |
| --- | --- | --- | --- |
| `accept` | `new` → `confirmed` | `orders:confirm` | `order:accepted` (legacy two-step flow, not used by the UI) |
| `reject` | `new` → `rejected` | `orders:reject` | `order:rejected` (reason of at least 3 characters required) |
| `preparing` | `confirmed` → `preparing` | `orders:prepare` | `order:preparing` (legacy two-step flow) |
| `ready` | `new`, `confirmed` or `preparing` → `ready` | `orders:ready` | `order:ready` (the chef screen's single **Done** button) |
| `cancel` | `new` or `confirmed` → `cancelled` | `orders:cancel`, or the owning waiter while the order is still `new` | `order:cancelled` |

Preparation that has started cannot be cancelled from the POS (`409 ORDER_CANNOT_CANCEL`).

### Billing & payments

The waiter bills their own tables: the waiter role holds `billing:generate`, `billing:apply_discount`, `payments:record`, `orders:complete` and `receipts:print`, but every bill, payment and receipt call also checks that the order was placed by the caller (`403 FORBIDDEN` otherwise). Admins can bill any order. There is no separate cashier role.

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `PUT` | `/api/orders/:id/bill` | `billing:generate` (+ `billing:apply_discount` for discounts) | Body: `{ discountType: "none" \| "fixed" \| "percentage", discountValue, discountReason }`. Only for `ready` orders. Tax uses `BusinessSettings.taxPercentage` (GST, default 5) on the post-discount amount; all values are rounded to 2 decimals on the server. |
| `POST` | `/api/orders/:id/payments` | `payments:record` and `orders:complete` | Body: `{ method: "cash" \| "upi" \| "card" \| "other", amountReceived, reference, expectedTotal, idempotencyKey }`. Returns `201` with the paid order and a receipt number (`RC-YYMMDD-NNNN`), or `200` on an idempotent replay. `expectedTotal` must equal the saved bill total (`409 BILL_CHANGED` otherwise). The order is marked paid and completed in one transaction, guarded by a unique index on `Payment.order`. |
| `GET` | `/api/orders/:id/receipt` | `receipts:print` | `application/pdf` attachment (`RC-….pdf`). Paid orders only (`409 RECEIPT_UNAVAILABLE` otherwise). |
| `GET` | `/receipts/:id` (page) | `receipts:print` | Printable thermal-style receipt page. |

### Kitchen ingredient reports

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/kitchen/ingredient-reports` | `orders:kitchen_view` | Most recent unavailable-ingredient reports. |
| `POST` | `/api/kitchen/ingredient-reports` | `orders:kitchen_view` | Body: `{ ingredientId, note }` (note at least 3 characters). Stored in the audit log and broadcast to admin and chef as a `notification:new` event. Returns `201`. |

### Error codes added in Phases 3–5

`ORDER_NOT_FOUND` (404), `ORDER_STATUS_CONFLICT` (409), `ORDER_CANNOT_CANCEL` (409), `ORDER_NOT_READY` (409), `PRODUCT_UNAVAILABLE` (422), `VARIATION_NOT_FOUND` (422), `VARIATION_UNAVAILABLE` (422), `ALREADY_PAID` (409), `BILL_CHANGED` (409), `INSUFFICIENT_AMOUNT` (422), `IDEMPOTENCY_CONFLICT` (409), `RECEIPT_UNAVAILABLE` (409), `FORBIDDEN` (403).

## Real-time (Socket.IO)

- **Endpoint:** same origin as the app, path `/socket.io`. Served by the custom server (`server.ts`).
- **Authentication:** the handshake must carry the `bb_access_token` cookie. A missing or invalid token is rejected with `connect_error` message `UNAUTHORIZED`.
- **Rooms:** `role:admin`, `role:chef`, `role:waiter`, and `user:<id>` for each user. Order events go to `role:admin`, `role:chef` and to the placing waiter's `user:<id>` room. Waiters therefore only receive their own orders' events.
- **Server → client events:** `order:new`, `order:accepted`, `order:rejected`, `order:preparing`, `order:ready`, `order:completed`, `order:cancelled`, `notification:new`. Payloads are summaries (`orderId`, `orderNumber`, `status`, `customerName`, `orderType`, `tableNumber`, `waiterId`, `waiterName`, `itemCount`, `totalAmount`, `placedAt`, `updatedAt`, `reason`). The customer phone is never broadcast.
- **Push-only by design:** clients never mutate state over the socket. Every change goes through an authenticated REST route first, and the socket only tells clients to refetch from MongoDB. On reconnect the client refetches too, so missed events are recovered.
- **Multi-instance:** no Redis adapter yet. Run a single Node instance until a Socket.IO Redis adapter is added.