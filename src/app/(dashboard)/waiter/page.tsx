import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WaiterPosWorkspace } from "@/features/waiter/WaiterPosWorkspace";
import { getSessionFromCookies } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Waiter Ordering POS",
};

export default async function WaiterDashboardPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  if (session.role !== "waiter" && session.role !== "admin") {
    redirect(getRoleHomePath(session.role));
  }

  return <WaiterPosWorkspace />;
}
