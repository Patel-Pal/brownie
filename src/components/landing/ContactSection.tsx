import { Button } from "@mui/material";
import {
  Clock,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import type { BusinessSettingsDTO } from "@/types";

interface ContactSectionProps {
  settings: BusinessSettingsDTO;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    "Hi Brownie Buddies! I would like to place an enquiry."
  )}`;

  return (
    <section id="contact" className="bg-[#FBF6EF] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Store Info */}
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B86B35]">
              Visit &amp; Connect
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold text-[#24140D] sm:text-5xl">
              Stop By For Warm Brownies
            </h2>
            <p className="mt-3 max-w-xl text-base text-[#6E5547]">
              Dine in for sizzling skillet sundaes, pick up a fresh box for
              friends, or message us directly for custom gifting orders.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
                <MapPin className="h-5 w-5 text-[#B86B35]" />
                <h3 className="mt-3 font-display text-xl font-bold text-[#24140D]">
                  Bakery Address
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6E5547]">
                  {settings.address}
                  <br />
                  {settings.city}
                </p>
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B2117] underline decoration-[#B86B35] underline-offset-4 hover:text-[#B86B35]"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Open in Google Maps
                </a>
              </div>

              <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
                <Phone className="h-5 w-5 text-[#B86B35]" />
                <h3 className="mt-3 font-display text-xl font-bold text-[#24140D]">
                  Call or Write
                </h3>
                <p className="mt-1.5 text-sm text-[#6E5547]">
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                    className="font-semibold text-[#24140D] hover:text-[#B86B35]"
                  >
                    {settings.phone}
                  </a>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6E5547]">
                  <Mail className="h-3.5 w-3.5 text-[#B86B35]" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-[#24140D]"
                  >
                    {settings.email}
                  </a>
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                component="a"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="contained"
                size="large"
                startIcon={<MessageCircle className="h-4 w-4" />}
                sx={{
                  backgroundColor: "#257A4B",
                  "&:hover": { backgroundColor: "#1D613B" },
                }}
              >
                Chat on WhatsApp
              </Button>
              <Button
                component="a"
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                color="primary"
                size="large"
                startIcon={<Instagram className="h-4 w-4" />}
              >
                Instagram @brownie_buddies_
              </Button>
              <Button
                component="a"
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                color="secondary"
                size="large"
                startIcon={<Navigation className="h-4 w-4" />}
              >
                Directions
              </Button>
            </div>
          </div>

          {/* Business Timings Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#DFCBB6] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B2117] text-[#E8C59E]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#24140D]">
                    Business Timings
                  </h3>
                  <p className="text-xs text-[#6E5547]">
                    Fresh batches exit the oven throughout the day
                  </p>
                </div>
              </div>

              <dl className="mt-6 divide-y divide-[#F0E4D7] text-sm">
                {settings.openingHours.map((slot) => (
                  <div
                    key={slot.day}
                    className="flex items-center justify-between py-3"
                  >
                    <dt className="font-medium text-[#2B1A12]">{slot.day}</dt>
                    <dd
                      className={
                        slot.isClosed
                          ? "font-semibold text-[#B5382A]"
                          : "font-semibold text-[#5A301F]"
                      }
                    >
                      {slot.isClosed ? "Closed" : `${slot.open} – ${slot.close}`}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
