import Link from "next/link";
import { Instagram, MapPin, Phone, Mail, Clock } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { BusinessSettingsDTO } from "@/types";

interface PublicFooterProps {
  settings: BusinessSettingsDTO;
}

export function PublicFooter({ settings }: PublicFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#24140D] text-[#E9DCCE]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo variant="light" />
            <p className="text-sm leading-relaxed text-[#CBB8A6]">
              {settings.tagline} Small-batch handcrafted brownies made with pure
              Belgian couverture, cultured butter, and genuine care.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#5A301F] bg-[#3B2117] px-4 py-2 text-xs font-semibold text-[#FBF6EF] transition-colors hover:border-[#D4A373] hover:bg-[#4B291C]"
              >
                <Instagram className="h-3.5 w-3.5 text-[#D4A373]" />
                @brownie_buddies_
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FBF6EF]">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#CBB8A6]">
              <li>
                <Link href="/" className="transition-colors hover:text-[#D4A373]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/menu" className="transition-colors hover:text-[#D4A373]">
                  Our Menu
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-[#D4A373]">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="transition-colors hover:text-[#D4A373]">
                  Customer Reviews
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-[#D4A373]">
                  Visit &amp; Contact
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-[#D4A373]">
                  Team Operations Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FBF6EF]">
              Visit Our Bakery
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#CBB8A6]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A373]" />
                <span>
                  {settings.address}, {settings.city}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D4A373]" />
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                  className="hover:text-[#FBF6EF]"
                >
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#D4A373]" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#FBF6EF]">
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Timings */}
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FBF6EF]">
              Bakery Hours
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[#CBB8A6]">
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A373]" />
                <div>
                  <p className="font-medium text-[#FBF6EF]">Mon – Thu</p>
                  <p>11:00 AM – 10:30 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A373]" />
                <div>
                  <p className="font-medium text-[#FBF6EF]">Fri – Sun</p>
                  <p>10:30 AM – 11:30 PM</p>
                </div>
              </li>
            </ul>
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-xs font-semibold uppercase tracking-wider text-[#D4A373] underline underline-offset-4 hover:text-[#FBF6EF]"
            >
              Get Directions →
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[#3B2117] pt-8 text-xs text-[#A38A78] sm:flex-row">
          <p>
            © {year} {settings.storeName}. Crafted with love &amp; dark chocolate.
            All rights reserved.
          </p>
          <p>100% Small-Batch Fresh Bakes · Dine-In &amp; Gifting</p>
        </div>
      </div>
    </footer>
  );
}
