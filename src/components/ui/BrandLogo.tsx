import Link from "next/link";

interface BrandLogoProps {
  variant?: "dark" | "light";
  href?: string;
  compact?: boolean;
}

export function BrandLogo({
  variant = "dark",
  href = "/",
  compact = false,
}: BrandLogoProps) {
  const titleColor = variant === "light" ? "text-[#FBF6EF]" : "text-[#24140D]";
  const subtitleColor = variant === "light" ? "text-[#D4A373]" : "text-[#8F4E22]";

  const content = (
    <span className="inline-flex items-center gap-3 group select-none">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#2C1810] shadow-sm ring-1 ring-[#D4A373]/40 transition-transform duration-300 group-hover:scale-105">
        <svg
          width="24"
          height="24"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="4" y="5" width="24" height="22" rx="5" fill="#5A301F" />
          <path
            d="M4 11C8 8.5 11.5 13 16 10.5C20.5 8 24 12.5 28 10V15.5C24 18 20.5 13.8 16 16.2C11.5 18.6 8 14 4 16.5V11Z"
            fill="#D4A373"
          />
          <circle cx="11" cy="21" r="1.5" fill="#FBF6EF" />
          <circle cx="16" cy="21" r="1.5" fill="#FBF6EF" />
          <circle cx="21" cy="21" r="1.5" fill="#FBF6EF" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${titleColor}`}
          >
            Brownie Buddies
          </span>
          <span
            className={`text-[10px] uppercase tracking-[0.24em] font-semibold mt-0.5 ${subtitleColor}`}
          >
            Artisan Bakery
          </span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} aria-label="Brownie Buddies Home">
      {content}
    </Link>
  );
}
