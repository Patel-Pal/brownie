import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPhaseOneWorkspace } from "@/features/users/AdminPhaseOneWorkspace";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect(getRoleHomePath(session.role));

  return <AdminPhaseOneWorkspace />;
}
