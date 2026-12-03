import type { Metadata } from "next";
import { ReviewsSection } from "@/components/landing/ReviewsSection";
import { getLandingData } from "@/services/landing.service";

export const metadata: Metadata = {
  title: "Customer Reviews",
  description:
    "Read verified customer stories and share your own Brownie Buddies experience.",
};

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const data = await getLandingData();

  return (
    <>
      <section className="border-b border-[#E6D5C3] bg-[#24140D] py-16 text-[#FBF6EF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A373]">
            Community Voices
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-6xl">
            Loved By Chocolate Enthusiasts
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#CBB8A6]">
            Every review is verified and moderated by our team to keep feedback
            authentic and helpful.
          </p>
        </div>
      </section>
      <ReviewsSection
        reviews={data.reviews}
        averageRating={data.averageRating}
        totalReviews={data.totalReviews}
      />
    </>
  );
}
