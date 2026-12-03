import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminMenuWorkspace } from "@/features/menu/AdminMenuWorkspace";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath, hasPermission } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Menu & Categories",
};

export default async function AdminMenuPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (!hasPermission(session, "products:manage")) redirect(getRoleHomePath(session.role));

  return <AdminMenuWorkspace />;
}
