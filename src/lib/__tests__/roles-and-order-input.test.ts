import { describe, expect, it } from "vitest";
import { ROLE_DEFINITIONS } from "@/constants/permissions";
import { orderPlacementLabel } from "@/features/orders/order-format";
import { assertOrderAccess } from "@/lib/order-access";
import { hasPermission } from "@/lib/permissions";
import { orderCreateSchema, orderStatusActionSchema } from "@/lib/validations/order";

const item = { productId: "a".repeat(24), variationName: "500 ML", quantity: 1, instructions: "" };
const baseOrder = {
  idempotencyKey: "order-key-12345",
  customerName: "Riya Shah",
  orderType: "dine_in" as const,
  tableNumber: "7",
  items: [item],
};

describe("waiter, chef and admin roles", () => {
  it("has no reception role any more", () => {
    expect(Object.keys(ROLE_DEFINITIONS).sort()).toEqual(["admin", "chef", "waiter"]);
  });

  it("lets a waiter bill, collect payment and print receipts", () => {
    const waiter = { role: "waiter" as const, permissions: ROLE_DEFINITIONS.waiter.permissions };
    for (const permission of ["billing:generate", "payments:record", "orders:complete", "receipts:print"] as const) {
      expect(hasPermission(waiter, permission)).toBe(true);
    }
  });

  it("does not let a waiter see every order or work the kitchen board", () => {
    const waiter = { role: "waiter" as const, permissions: ROLE_DEFINITIONS.waiter.permissions };
    expect(hasPermission(waiter, "orders:read_all")).toBe(false);
    expect(hasPermission(waiter, "orders:kitchen_view")).toBe(false);
    expect(hasPermission(waiter, "orders:prepare")).toBe(false);
  });

  it("does not let the chef take payment", () => {
    const chef = { role: "chef" as const, permissions: ROLE_DEFINITIONS.chef.permissions };
    expect(hasPermission(chef, "payments:record")).toBe(false);
    expect(hasPermission(chef, "billing:generate")).toBe(false);
  });
});

describe("billing ownership", () => {
  const waiterA = { id: "waiter-a", role: "waiter" as const, permissions: ROLE_DEFINITIONS.waiter.permissions };
  const admin = { id: "admin-1", role: "admin" as const, permissions: ROLE_DEFINITIONS.admin.permissions };
  const orderOfA = { waiter: "waiter-a" };

  it("lets a waiter bill their own order", () => {
    expect(() => assertOrderAccess(waiterA, orderOfA, "bill")).not.toThrow();
  });

  it("stops a waiter billing another waiter's order", () => {
    const waiterB = { ...waiterA, id: "waiter-b" };
    expect(() => assertOrderAccess(waiterB, orderOfA, "bill")).toThrowError(/only bill orders you placed/);
  });

  it("lets an admin bill any order", () => {
    expect(() => assertOrderAccess(admin, orderOfA, "bill")).not.toThrow();
  });
});

describe("order input", () => {
  it("accepts an order without a mobile number", () => {
    const parsed = orderCreateSchema.safeParse(baseOrder);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.customerPhone).toBe("");
  });

  it("still validates a mobile number when one is typed", () => {
    expect(orderCreateSchema.safeParse({ ...baseOrder, customerPhone: "12345" }).success).toBe(false);
    expect(orderCreateSchema.safeParse({ ...baseOrder, customerPhone: "98230 44812" }).success).toBe(true);
  });

  it("still needs a customer name", () => {
    expect(orderCreateSchema.safeParse({ ...baseOrder, customerName: "" }).success).toBe(false);
  });

  it("does not need a table number, even for dine-in", () => {
    const parsed = orderCreateSchema.safeParse({ ...baseOrder, tableNumber: "" });
    expect(parsed.success).toBe(true);
    expect(orderCreateSchema.safeParse({ ...baseOrder, tableNumber: "x".repeat(11) }).success).toBe(false);
  });

  it("labels a dine-in order without a table as plain Dine-in", () => {
    expect(orderPlacementLabel({ orderType: "dine_in", tableNumber: "" })).toBe("Dine-in");
    expect(orderPlacementLabel({ orderType: "dine_in", tableNumber: "7" })).toBe("Table 7");
    expect(orderPlacementLabel({ orderType: "takeaway", tableNumber: "" })).toBe("Takeaway");
  });

  it("accepts the done action without a reason but still requires one to reject", () => {
    expect(orderStatusActionSchema.safeParse({ action: "ready" }).success).toBe(true);
    expect(orderStatusActionSchema.safeParse({ action: "reject" }).success).toBe(false);
  });
});
