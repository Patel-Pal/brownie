import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { IngredientsAdminPanel } from "@/features/inventory/IngredientsAdminPanel";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath, hasPermission } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Ingredients & Stock",
};

export default async function AdminIngredientsPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (!hasPermission(session, "ingredients:manage")) redirect(getRoleHomePath(session.role));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22]">Inventory</p>
        <h2 className="font-display text-2xl font-bold text-[#24140D]">Ingredients & Stock</h2>
      </header>
      <IngredientsAdminPanel />
    </div>
  );
}
