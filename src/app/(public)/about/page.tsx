import type { Metadata } from "next";
import { AboutSection } from "@/components/landing/AboutSection";
import { GallerySection } from "@/components/landing/GallerySection";
import { getLandingData } from "@/services/landing.service";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover the craft, ingredients, and story behind Brownie Buddies.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const data = await getLandingData();

  return (
    <>
      <section className="border-b border-[#E6D5C3] bg-[#24140D] py-16 text-[#FBF6EF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A373]">
            The Brownie Buddies Philosophy
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-6xl">
            Honest Cocoa. Zero Shortcuts.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#CBB8A6]">
            Every brownie begins with pure Belgian couverture melted gently over
            steam, folded by hand in small trays, and served at peak fudginess.
          </p>
        </div>
      </section>
      <AboutSection />
      <GallerySection
        items={data.gallery}
        instagramUrl={data.settings.instagramUrl}
      />
    </>
  );
}
