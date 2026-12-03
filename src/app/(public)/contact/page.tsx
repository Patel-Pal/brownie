import type { Metadata } from "next";
import { ContactSection } from "@/components/landing/ContactSection";
import { getPublicSettings } from "@/services/landing.service";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Find our bakery address, opening hours, WhatsApp enquiry link, and Instagram.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getPublicSettings();

  return (
    <>
      <section className="border-b border-[#E6D5C3] bg-[#24140D] py-16 text-[#FBF6EF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A373]">
            Visit Our Store
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-6xl">
            We&apos;d Love To Welcome You
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#CBB8A6]">
            Drop in for warm brownies straight out of the oven, or reach out for
            gifting boxes and corporate dessert trays.
          </p>
        </div>
      </section>
      <ContactSection settings={settings} />
    </>
  );
}
