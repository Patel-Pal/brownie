import { describe, expect, it } from "vitest";
import { ACTION_RULES, actionFromStatuses, canCancelOrder } from "@/lib/order-status";

describe("chef one-tap Done", () => {
  it("lets the chef mark any open order done, straight from new", () => {
    expect(ACTION_RULES.ready).toMatchObject({ to: "ready", permission: "orders:ready", event: "order:ready" });
    expect(actionFromStatuses(ACTION_RULES.ready)).toEqual(["new", "confirmed", "preparing"]);
  });

  it("never lets a finished order be marked done again", () => {
    const from = actionFromStatuses(ACTION_RULES.ready);
    for (const status of ["ready", "completed", "rejected", "cancelled"] as const) {
      expect(from).not.toContain(status);
    }
  });

  it("always returns an array, even for single-status rules", () => {
    expect(actionFromStatuses(ACTION_RULES.reject)).toEqual(["new"]);
  });
});

describe("legacy kitchen transition rules", () => {
  it("keeps the older new -> confirmed -> preparing steps available through the API", () => {
    expect(ACTION_RULES.accept).toMatchObject({ from: "new", to: "confirmed", permission: "orders:confirm" });
    expect(ACTION_RULES.preparing).toMatchObject({ from: "confirmed", to: "preparing", permission: "orders:prepare" });
  });

  it("only allows rejecting from the new state", () => {
    expect(ACTION_RULES.reject).toMatchObject({ from: "new", to: "rejected", permission: "orders:reject" });
  });
});

describe("canCancelOrder", () => {
  const base = { role: "waiter" as const, isOwner: true, hasCancelPermission: false };

  it("lets the owning waiter cancel a brand-new order", () => {
    expect(canCancelOrder({ ...base, status: "new" })).toEqual({ allowed: true });
  });

  it("blocks a waiter from cancelling once the chef has accepted the order", () => {
    expect(canCancelOrder({ ...base, status: "confirmed" })).toMatchObject({ allowed: false, code: "FORBIDDEN" });
  });

  it("blocks any cancellation after preparation has started", () => {
    expect(canCancelOrder({ ...base, hasCancelPermission: true, status: "preparing" })).toMatchObject({
      allowed: false,
      code: "ORDER_CANNOT_CANCEL",
    });
    expect(canCancelOrder({ ...base, hasCancelPermission: true, status: "ready" })).toMatchObject({
      allowed: false,
      code: "ORDER_CANNOT_CANCEL",
    });
  });

  it("lets an admin with orders:cancel cancel a confirmed order", () => {
    expect(
      canCancelOrder({ role: "admin", isOwner: false, hasCancelPermission: true, status: "confirmed" })
    ).toEqual({ allowed: true });
  });

  it("does not let another waiter cancel someone else's order", () => {
    expect(canCancelOrder({ ...base, isOwner: false, status: "new" })).toMatchObject({ allowed: false });
  });
});
