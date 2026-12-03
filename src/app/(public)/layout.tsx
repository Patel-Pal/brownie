import type { ReactNode } from "react";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { getPublicSettings } from "@/services/landing.service";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const settings = await getPublicSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF6EF]">
      <PublicNavbar instagramUrl={settings.instagramUrl} />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} />
    </div>
  );
}
