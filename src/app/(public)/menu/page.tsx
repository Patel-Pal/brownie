import type { Metadata } from "next";
import { MenuSection } from "@/components/landing/MenuSection";
import { ProductDetailDialog } from "@/components/menu/ProductDetailDialog";
import { getLandingData } from "@/services/landing.service";

export const metadata: Metadata = {
  title: "Our Menu",
  description:
    "Explore handcrafted Classic, Chocolate, and Premium Brownies, Celebration Combos, Warm Desserts, and Velvet Beverages.",
};

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const data = await getLandingData();

  return (
    <>
      <section className="border-b border-[#E6D5C3] bg-[#24140D] py-16 text-[#FBF6EF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A373]">
            Artisan Menu
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-6xl">
            Freshly Baked Every Morning
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#CBB8A6]">
            Browse all {data.products.length} creations across{" "}
            {data.categories.length} handcrafted categories. Click any item to
            inspect portion variations and dietary details.
          </p>
        </div>
      </section>
      <MenuSection
        categories={data.categories}
        products={data.products}
        currencySymbol={data.settings.currencySymbol}
        showFullCatalog
      />
      <ProductDetailDialog
        whatsappNumber={data.settings.whatsappNumber}
        currencySymbol={data.settings.currencySymbol}
      />
    </>
  );
}
