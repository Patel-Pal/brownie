"use client";

import { AboutSection } from "@/components/landing/AboutSection";
import { BestSellersSection } from "@/components/landing/BestSellersSection";
import { ContactSection } from "@/components/landing/ContactSection";
import { GallerySection } from "@/components/landing/GallerySection";
import { HeroSection } from "@/components/landing/HeroSection";
import { MenuSection } from "@/components/landing/MenuSection";
import { ReviewsSection } from "@/components/landing/ReviewsSection";
import { ProductDetailDialog } from "@/components/menu/ProductDetailDialog";
import type { LandingPayload } from "@/services/landing.service";

interface LandingClientWrapperProps {
  data: LandingPayload;
}

export function LandingClientWrapper({ data }: LandingClientWrapperProps) {
  return (
    <>
      <HeroSection
        settings={data.settings}
        averageRating={data.averageRating}
        totalReviews={data.totalReviews}
      />
      <AboutSection />
      <MenuSection
        categories={data.categories}
        products={data.products}
        currencySymbol={data.settings.currencySymbol}
      />
      <BestSellersSection
        bestSellers={data.bestSellers}
        currencySymbol={data.settings.currencySymbol}
      />
      <GallerySection
        items={data.gallery}
        instagramUrl={data.settings.instagramUrl}
      />
      <ReviewsSection
        reviews={data.reviews}
        averageRating={data.averageRating}
        totalReviews={data.totalReviews}
      />
      <ContactSection settings={data.settings} />
      <ProductDetailDialog
        whatsappNumber={data.settings.whatsappNumber}
        currencySymbol={data.settings.currencySymbol}
      />
    </>
  );
}
