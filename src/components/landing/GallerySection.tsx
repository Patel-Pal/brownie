"use client";

import { useState } from "react";
import Image from "next/image";
import { Dialog, DialogContent, IconButton } from "@mui/material";
import { motion } from "framer-motion";
import { Instagram, X, ZoomIn } from "lucide-react";
import type { GalleryItemDTO } from "@/types";

interface GallerySectionProps {
  items: GalleryItemDTO[];
  instagramUrl: string;
}

export function GallerySection({ items, instagramUrl }: GallerySectionProps) {
  const [activePhoto, setActivePhoto] = useState<GalleryItemDTO | null>(null);

  return (
    <section id="gallery" className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B86B35]">
              Gallery
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold text-[#24140D] sm:text-5xl">
              Fresh From Our Oven &amp; Counter
            </h2>
            <p className="mt-3 text-base text-[#6E5547]">
              A closer look at our glossy crinkle bakes, warm ganache pours, and
              ribbon-tied celebration boxes.
            </p>
          </div>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#DFCBB6] bg-[#FBF6EF] px-5 py-2.5 text-sm font-semibold text-[#3B2117] transition-colors hover:border-[#B86B35] hover:bg-[#F2E6D8]"
          >
            <Instagram className="h-4 w-4 text-[#B86B35]" />
            Follow @brownie_buddies_
          </a>
        </div>

        {/* Modern Masonry Grid */}
        <div className="masonry-grid mt-12">
          {items.map((item, idx) => {
            const aspectClass =
              item.aspect === "tall"
                ? "aspect-[3/4]"
                : item.aspect === "wide"
                  ? "aspect-[4/3]"
                  : "aspect-square";

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActivePhoto(item)}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25) }}
                className="masonry-item group relative block w-full cursor-pointer overflow-hidden rounded-2xl bg-[#EFE3D5] text-left shadow-sm focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
              >
                <div className={`relative w-full ${aspectClass}`}>
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#24140D]/80 via-[#24140D]/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />
                  <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF6EF]/90 text-[#24140D] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-5 text-[#FBF6EF]">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8C59E]">
                      {item.category}
                    </span>
                    <h3 className="mt-1 font-display text-xl font-bold leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#E4D4C3]">{item.caption}</p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Lightbox Dialog */}
      <Dialog
        open={Boolean(activePhoto)}
        onClose={() => setActivePhoto(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            overflow: "hidden",
            backgroundColor: "#24140D",
            color: "#FBF6EF",
          },
        }}
      >
        {activePhoto && (
          <DialogContent sx={{ p: 0 }}>
            <div className="relative aspect-[16/10] w-full bg-black">
              <Image
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                fill
                sizes="100vw"
                className="object-cover"
              />
              <IconButton
                aria-label="Close photo preview"
                onClick={() => setActivePhoto(null)}
                sx={{
                  position: "absolute",
                  top: 12,
                  right: 12,
                  backgroundColor: "rgba(36,20,13,0.75)",
                  color: "#FBF6EF",
                  "&:hover": { backgroundColor: "#24140D" },
                }}
              >
                <X className="h-5 w-5" />
              </IconButton>
            </div>
            <div className="p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4A373]">
                {activePhoto.category}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold">
                {activePhoto.title}
              </h3>
              <p className="mt-1 text-sm text-[#D6C4B2]">
                {activePhoto.caption}
              </p>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
