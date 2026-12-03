"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, HeartHandshake, Leaf, UtensilsCrossed } from "lucide-react";

const PILLARS = [
  {
    icon: Leaf,
    title: "Single-Origin Ingredients",
    description:
      "Real 55% & 70% Belgian couverture, farm-churned cultured butter, roasted Kashmiri walnuts, and pure Madagascar vanilla — never compound chocolate.",
  },
  {
    icon: UtensilsCrossed,
    title: "Handmade in Small Batches",
    description:
      "Every tray is whisked by hand to achieve that signature paper-thin glossy crust over a dense, velvet-smooth fudge center.",
  },
  {
    icon: HeartHandshake,
    title: "Baked Fresh Every Morning",
    description:
      "We bake strictly to daily demand — serving warm skillet sundaes in-store and ribbon-tied Buddy Boxes for gifting across the city.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-12">
          {/* Editorial Layered Photography */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="relative lg:col-span-6"
          >
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-7 overflow-hidden rounded-3xl bg-[#F2E6D8] shadow-lg">
                <div className="relative aspect-[3/4]">
                  <Image
                    src="https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=900&q=85"
                    alt="Warm chocolate ganache poured over artisanal brownies"
                    fill
                    sizes="(max-width: 1024px) 60vw, 30vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="col-span-5 flex flex-col justify-between gap-4 pt-8">
                <div className="overflow-hidden rounded-3xl bg-[#F2E6D8] shadow-md">
                  <div className="relative aspect-square">
                    <Image
                      src="https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=800&q=85"
                      alt="Caramelized Lotus Biscoff brownie square"
                      fill
                      sizes="(max-width: 1024px) 40vw, 20vw"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div className="rounded-3xl border border-[#EAD8C5] bg-[#FBF6EF] p-5">
                  <p className="font-display text-3xl font-bold text-[#3B2117]">
                    24+
                  </p>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#6E5547]">
                    Artisanal flavors &amp; seasonal dessert creations perfected
                    in our kitchen.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Brand Story Copy */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B86B35]">
              Our Story
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-[#24140D] sm:text-5xl">
              Born from an obsession with the perfect fudgy square.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#5E4639]">
              Brownie Buddies began with a single copper pan, a notebook full of
              cocoa ratios, and one conviction: a truly unforgettable brownie
              needs nothing artificial — only exceptional chocolate, honest
              butter, and patient craftsmanship.
            </p>

            <div className="mt-8 space-y-5">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 rounded-2xl border border-[#F0E4D7] bg-[#FBF6EF]/70 p-4"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#3B2117] text-[#E8C59E]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#24140D]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#6E5547]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-7">
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3B2117] underline decoration-[#B86B35] decoration-2 underline-offset-4 transition-colors hover:text-[#B86B35]"
              >
                Read the full Brownie Buddies story
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
