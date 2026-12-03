import { LandingClientWrapper } from "@/components/landing/LandingClientWrapper";
import { getLandingData } from "@/services/landing.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getLandingData();
  return <LandingClientWrapper data={data} />;
}
