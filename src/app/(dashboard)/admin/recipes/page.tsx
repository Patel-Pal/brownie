import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RecipesAdminPanel } from "@/features/recipes/RecipesAdminPanel";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath, hasPermission } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Recipes & Costing",
};

export default async function AdminRecipesPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (!hasPermission(session, "recipes:manage")) redirect(getRoleHomePath(session.role));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22]">Kitchen Planning</p>
        <h2 className="font-display text-2xl font-bold text-[#24140D]">Recipes & Costing</h2>
      </header>
      <RecipesAdminPanel />
    </div>
  );
}
