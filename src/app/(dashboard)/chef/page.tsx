import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KitchenBoard } from "@/features/kitchen/KitchenBoard";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Chef Kitchen Display (KDS)",
};

export default async function ChefDashboardPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (session.role !== "chef" && session.role !== "admin") {
    redirect(getRoleHomePath(session.role));
  }

  return <KitchenBoard />;
}
