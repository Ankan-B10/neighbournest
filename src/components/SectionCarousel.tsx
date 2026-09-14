"use client";

import { useRef, useState, useEffect } from "react";
import { Listing } from "@/types";
import ListingCard from "./ListingCard";
import { ChevronRight, ChevronLeft } from "lucide-react";

interface SectionCarouselProps {
  title: string;
  subtitle?: string;
  listings: Listing[];
  includeTaxes?: boolean;
  wishlistSet?: Set<string>;
  onToggleWishlist?: (id: string) => void;
  onSeeAll?: () => void;
}

export default function SectionCarousel({
  title,
  subtitle,
  listings,
  includeTaxes = false,
  wishlistSet = new Set(),
  onToggleWishlist,
  onSeeAll
}: SectionCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScrollability = () => {
    if (!containerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScrollability();
    window.addEventListener("resize", checkScrollability);
    return () => window.removeEventListener("resize", checkScrollability);
  }, [listings]);

  const scroll = (direction: "left" | "right") => {
    if (!containerRef.current) return;
    const amount = containerRef.current.clientWidth * 0.75;
    containerRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth"
    });
    setTimeout(checkScrollability, 350);
  };

  if (!listings || listings.length === 0) return null;

  return (
    <section className="relative my-8 sm:my-10 group/carousel">
      {/* Section Header with Chevron */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onSeeAll}
          className="group/title flex items-center gap-1.5 text-left cursor-pointer hover:opacity-90"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
            {title}
          </h2>
          <ChevronRight
            size={22}
            className="text-slate-800 dark:text-[#A9B0BC] transition-transform group-hover/title:translate-x-1"
          />
        </button>

        {subtitle && (
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-[#8F97A4] font-medium">
            {subtitle}
          </span>
        )}
      </div>

      {/* Relative Carousel Container with Arrows */}
      <div className="relative">
        {/* Left Arrow Button */}
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className="absolute -left-3.5 top-1/3 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white dark:bg-[#202631] border border-slate-200 dark:border-[#2A303B] shadow-md dark:shadow-black/40 flex items-center justify-center text-slate-800 dark:text-[#F5F7FA] hover:scale-108 hover:bg-slate-50 dark:hover:bg-[#2A313C] transition-all z-20 cursor-pointer"
            aria-label="Scroll left"
          >
            <ChevronLeft size={18} />
          </button>
        )}

        {/* Right Arrow Button */}
        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className="absolute -right-3.5 top-1/3 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white dark:bg-[#202631] border border-slate-200 dark:border-[#2A303B] shadow-md dark:shadow-black/40 flex items-center justify-center text-slate-800 dark:text-[#F5F7FA] hover:scale-108 hover:bg-slate-50 dark:hover:bg-[#2A313C] transition-all z-20 cursor-pointer"
            aria-label="Scroll right"
          >
            <ChevronRight size={18} />
          </button>
        )}

        {/* Horizontal Scrollable Row */}
        <div
          ref={containerRef}
          onScroll={checkScrollability}
          className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar scroll-smooth pb-2 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {listings.map((item) => (
            <div
              key={item.id}
              className="w-[260px] sm:w-[280px] md:w-[290px] shrink-0"
            >
              <ListingCard
                listing={item}
                includeTaxes={includeTaxes}
                isWishlisted={wishlistSet.has(item.id)}
                onToggleWishlist={onToggleWishlist}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
