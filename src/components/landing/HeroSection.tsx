"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@mui/material";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Award, Flame, Sparkles, Star } from "lucide-react";
import type { BusinessSettingsDTO } from "@/types";

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  settings: BusinessSettingsDTO;
  averageRating: number;
  totalReviews: number;
}

export function HeroSection({
  settings,
  averageRating,
  totalReviews,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const floatOneRef = useRef<HTMLDivElement | null>(null);
  const floatTwoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      if (imageWrapRef.current) {
        gsap.fromTo(
          imageWrapRef.current,
          { scale: 1.07 },
          {
            scale: 1,
            duration: 1.3,
            ease: "power3.out",
          }
        );

        gsap.to(imageWrapRef.current, {
          yPercent: -6,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      if (floatOneRef.current) {
        gsap.to(floatOneRef.current, {
          y: -12,
          rotation: 4,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (floatTwoRef.current) {
        gsap.to(floatTwoRef.current, {
          y: 10,
          rotation: -3,
          duration: 4.1,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden bg-[#FBF6EF] pb-16 pt-10 sm:pb-24 sm:pt-14 lg:min-h-[88vh] lg:flex lg:items-center"
    >
      {/* Subtle architectural warm accent band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 hidden h-full w-[42%] bg-[#F2E6D8] lg:block"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Editorial Copy */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#DFCBB6] bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B86B35]" />
              Small-Batch Belgian Chocolate Bakery
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="mt-6 font-display text-5xl font-bold leading-[1.03] tracking-tight text-[#24140D] sm:text-6xl lg:text-7xl"
            >
              {settings.heroHeading}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.22 }}
              className="mt-5 max-w-xl text-lg leading-relaxed text-[#5E4639] sm:text-xl"
            >
              {settings.heroSubheading} Hand-folded with 55% &amp; 70% Belgian
              couverture, European cultured butter, and baked fresh every single
              morning for that signature glossy crinkle top.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center"
            >
              <Button
                component={Link}
                href="#our-menu"
                variant="contained"
                color="primary"
                size="large"
                endIcon={<ArrowRight className="h-4 w-4" />}
              >
                Explore Our Menu
              </Button>
              <Button
                component={Link}
                href="#contact"
                variant="outlined"
                color="primary"
                size="large"
                sx={{
                  borderColor: "#CBB49B",
                  backgroundColor: "rgba(255,255,255,0.8)",
                  "&:hover": {
                    borderColor: "#3B2117",
                    backgroundColor: "#F2E6D8",
                  },
                }}
              >
                Contact Us
              </Button>
            </motion.div>

            {/* Craft Proof Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.45 }}
              className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E6D5C3] pt-7"
            >
              <div>
                <div className="flex items-center gap-1.5 text-[#24140D]">
                  <Star className="h-4 w-4 fill-[#B86B35] text-[#B86B35]" />
                  <span className="font-display text-2xl font-bold">
                    {averageRating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#6E5547]">
                  {totalReviews}+ verified reviews
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[#24140D]">
                  <Flame className="h-4 w-4 text-[#B86B35]" />
                  <span className="font-display text-2xl font-bold">100%</span>
                </div>
                <p className="mt-0.5 text-xs text-[#6E5547]">
                  Baked fresh daily
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[#24140D]">
                  <Award className="h-4 w-4 text-[#B86B35]" />
                  <span className="font-display text-2xl font-bold">55–70%</span>
                </div>
                <p className="mt-0.5 text-xs text-[#6E5547]">
                  Belgian couverture
                </p>
              </div>
            </motion.div>
          </div>

          {/* Hero Editorial Photography + Floating Chocolate Elements */}
          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Decorative floating dark chocolate square top-left */}
              <div
                ref={floatOneRef}
                aria-hidden="true"
                className="absolute -left-5 -top-5 z-20 hidden h-16 w-16 items-center justify-center rounded-2xl border border-[#D4A373]/40 bg-[#2C1810] shadow-xl sm:flex"
              >
                <div className="grid grid-cols-2 gap-1.5 p-2.5">
                  <span className="h-3.5 w-3.5 rounded-[3px] bg-[#5A301F]" />
                  <span className="h-3.5 w-3.5 rounded-[3px] bg-[#492517]" />
                  <span className="h-3.5 w-3.5 rounded-[3px] bg-[#492517]" />
                  <span className="h-3.5 w-3.5 rounded-[3px] bg-[#6A3925]" />
                </div>
              </div>

              {/* Main Framed Hero Image */}
              <div className="overflow-hidden rounded-[28px] border-4 border-white bg-[#2C1810] shadow-[0_28px_70px_rgba(36,20,13,0.2)]">
                <div
                  ref={imageWrapRef}
                  className="relative aspect-[4/5] w-full sm:aspect-[5/5]"
                >
                  <Image
                    src="https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1200&q=90"
                    alt="Freshly baked Belgian chocolate fudge brownies stacked with glossy crinkle tops"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#24140D]/80 via-[#24140D]/25 to-transparent p-6 text-[#FBF6EF]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E8C59E]">
                      Out of the oven
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold">
                      Signature Crinkle-Top Belgian Fudge
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating Editorial Tasting Note Card */}
              <div
                ref={floatTwoRef}
                className="absolute -bottom-6 -right-2 z-20 max-w-[230px] rounded-2xl border border-[#E6D5C3] bg-white p-4 shadow-[0_18px_40px_rgba(36,20,13,0.12)] sm:-right-6"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B86B35]">
                  House Promise
                </p>
                <p className="mt-1 font-display text-lg font-bold leading-snug text-[#24140D]">
                  Zero preservatives. 100% Eggless options.
                </p>
                <p className="mt-1 text-xs text-[#6E5547]">
                  Warm-served dine-in &amp; ribbon-tied gifting boxes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
