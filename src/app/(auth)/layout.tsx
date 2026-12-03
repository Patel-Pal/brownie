import type { ReactNode } from "react";
import Image from "next/image";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-[#FBF6EF] lg:grid-cols-12">
      {/* Left Form Panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
        {children}
      </div>

      {/* Right Brand Editorial Panel */}
      <div className="relative hidden overflow-hidden bg-[#24140D] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=1400&q=85"
          alt="Brownie Buddies artisan kitchen"
          fill
          sizes="50vw"
          className="object-cover opacity-40"
        />
        <div className="relative z-10">
          <span className="inline-flex rounded-full border border-[#D4A373]/40 bg-[#24140D]/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#E8C59E]">
            Operations Hub
          </span>
        </div>

        <div className="relative z-10 max-w-lg text-[#FBF6EF]">
          <h2 className="font-display text-5xl font-bold leading-tight">
            Crafted in the kitchen. Synchronized in real time.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#E4D4C3]">
            Unified role-based platform powering Waiter ordering and billing,
            the Chef Kitchen Display (KDS), recipe-driven raw ingredient
            inventory, and live business analytics.
          </p>
        </div>
      </div>
    </div>
  );
}
