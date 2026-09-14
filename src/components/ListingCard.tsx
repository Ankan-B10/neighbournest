"use client";

import { useState, MouseEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Listing } from "@/types";
import { Star, Heart, ChevronLeft, ChevronRight } from "lucide-react";

interface ListingCardProps {
  listing: Listing;
  includeTaxes?: boolean;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
}

export default function ListingCard({
  listing,
  includeTaxes = false,
  isWishlisted = false,
  onToggleWishlist
}: ListingCardProps) {
  const images = Array.isArray(listing.images) && listing.images.length > 0
    ? listing.images
    : [listing.imageUrl];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [localWishlisted, setLocalWishlisted] = useState(isWishlisted);

  const avgRating =
    listing.reviews && listing.reviews.length > 0
      ? (
          listing.reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) /
          listing.reviews.length
        ).toFixed(2)
      : "4.92";

  const handlePrevImage = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleWishlistClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nextState = !localWishlisted;
    setLocalWishlisted(nextState);
    if (onToggleWishlist) {
      onToggleWishlist(listing.id);
    } else {
      try {
        const raw = localStorage.getItem("neighbournest_wishlist") || "[]";
        let list: string[] = JSON.parse(raw);
        if (nextState) {
          if (!list.includes(listing.id)) list.push(listing.id);
        } else {
          list = list.filter((id) => id !== listing.id);
        }
        localStorage.setItem("neighbournest_wishlist", JSON.stringify(list));
      } catch {}
    }
  };

  const basePrice = Number(listing.price || 0);
  const displayedPrice = includeTaxes ? Math.round(basePrice * 1.18) : basePrice;

  const searchParams = useSearchParams();
  const currentQuery = searchParams ? searchParams.toString() : "";
  const cardHref = currentQuery
    ? `/listings/${listing.id}?${currentQuery}`
    : `/listings/${listing.id}`;

  const handleCardClick = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("neighbournest_return_url", window.location.pathname + window.location.search);
      sessionStorage.setItem("neighbournest_scroll_pos", window.scrollY.toString());
    }
  };

  return (
    <Link
      href={cardHref}
      onClick={handleCardClick}
      className="group flex flex-col cursor-pointer"
    >
      {/* Card Image Carousel */}
      <div className="relative w-full aspect-square sm:aspect-4/3 rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#151922] shadow-2xs group-hover:shadow-lg dark:group-hover:shadow-black/50 transition-shadow duration-300">
        <img
          src={images[currentIndex] || listing.imageUrl}
          alt={listing.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80";
          }}
        />

        {/* Top Badges: Guest Favourite / Rare Find / Category */}
        {listing.badge ? (
          <span
            className={`absolute top-3 left-3 backdrop-blur-md text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs tracking-tight transition-colors ${
              listing.badge === "Guest favourite"
                ? "bg-white/95 text-slate-800 dark:bg-[#202631]/95 dark:text-[#F5F7FA] dark:border dark:border-[#2A303B]"
                : listing.badge === "Rare find"
                ? "bg-white/95 text-rose-600 dark:bg-[#252C36]/95 dark:text-rose-400 dark:border dark:border-rose-900/40"
                : listing.badge === "Top rated"
                ? "bg-white/95 text-emerald-700 dark:bg-[#1C2C24]/95 dark:text-emerald-300 dark:border dark:border-emerald-800/40"
                : "bg-white/95 text-slate-800 dark:bg-[#252C36]/95 dark:text-[#DDE2E8] dark:border dark:border-[#2A303B]"
            }`}
          >
            {listing.badge}
          </span>
        ) : listing.category ? (
          <span className="absolute top-3 left-3 bg-white/90 dark:bg-[#202631]/90 backdrop-blur-md text-slate-800 dark:text-[#DDE2E8] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-2xs dark:border dark:border-[#2A303B]/60">
            {listing.category}
          </span>
        ) : null}

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          className="absolute top-3 right-3 p-1.5 rounded-full hover:scale-115 active:scale-90 transition-transform z-10 cursor-pointer"
          title={localWishlisted ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart
            size={22}
            className={`transition-colors drop-shadow-md ${
              localWishlisted
                ? "fill-[#E84F3A] text-[#E84F3A]"
                : "fill-black/35 text-white stroke-[2] dark:fill-black/50 dark:text-[#E2E8F0]"
            }`}
          />
        </button>

        {/* Image Slider Nav Buttons (Visible on hover if > 1 image) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 dark:bg-[#151922]/90 hover:bg-white dark:hover:bg-[#202631] text-slate-800 dark:text-[#F5F7FA] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:scale-105 transition-all duration-200 cursor-pointer z-10"
              aria-label="Previous image"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 dark:bg-[#151922]/90 hover:bg-white dark:hover:bg-[#202631] text-slate-800 dark:text-[#F5F7FA] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:scale-105 transition-all duration-200 cursor-pointer z-10"
              aria-label="Next image"
            >
              <ChevronRight size={16} />
            </button>

            {/* Pagination Dots */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 z-10 pointer-events-none">
              {images.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === currentIndex
                      ? "w-4 bg-white shadow-sm"
                      : "w-1.5 bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Content (Exact Airbnb Line Hierarchy) */}
      <div className="pt-3 pb-1 flex flex-col text-sm">
        {/* Line 1: Title & Rating */}
        <div className="flex items-start justify-between gap-1.5">
          <h3 className="font-semibold text-slate-900 dark:text-[#F5F7FA] truncate leading-snug">
            {listing.location}, {listing.country}
          </h3>
          <span className="flex items-center gap-1 text-slate-900 dark:text-[#D5DAE1] font-semibold text-xs shrink-0">
            <Star size={12} className="fill-slate-900 dark:fill-[#F5F7FA] text-slate-900 dark:text-[#F5F7FA]" />
            <span>{avgRating}</span>
          </span>
        </div>

        {/* Line 2: Title or distance based on type */}
        <p className="text-slate-900 dark:text-[#A9B0BC] font-medium text-xs truncate mt-0.5">
          {listing.serviceType !== "Homes" ? listing.title : listing.distance || listing.title}
        </p>

        {/* Line 3: Subtitle / Dates / Duration */}
        <p className="text-slate-500 dark:text-[#858D99] text-xs mt-0.5 truncate">
          {listing.serviceType !== "Homes" ? listing.distance || listing.datesAvailable : listing.datesAvailable || "Available all year"}
        </p>

        {/* Line 4: Pricing */}
        <div className="mt-1.5 flex items-baseline gap-1">
          <span className="font-bold text-slate-900 dark:text-[#F5F7FA] text-[15px]">
            ₹{displayedPrice.toLocaleString("en-IN")}
          </span>
          <span className="text-slate-600 dark:text-[#8F97A4] text-xs font-normal">
            {listing.serviceType === "Experiences" ? "/ person" : listing.serviceType === "Services" ? "/ service" : "night"}
          </span>
          {includeTaxes && (
            <span className="text-[11px] text-slate-400 dark:text-[#7F8794] font-normal ml-1">
              total before taxes
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
