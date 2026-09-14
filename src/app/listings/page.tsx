"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { subscribeToListings, getLocalListings } from "@/lib/listingsService";
import { initialListings } from "@/lib/initialData";
import { Listing } from "@/types";
import ListingCard from "@/components/ListingCard";
import SectionCarousel from "@/components/SectionCarousel";
import SearchModal from "@/components/SearchModal";
import { ServiceType } from "@/components/AirbnbServiceTabs";
import {
  Sparkles,
  Palmtree,
  Mountain,
  Building2,
  Castle,
  Waves,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Layers,
  Heart,
  X,
  Compass,
  UtensilsCrossed,
  Sun,
  Camera,
  Car,
  TreePine,
  Flame
} from "lucide-react";

// Categories tailored to each service type (All Combined, Homestays & Views, Experiences, Services)
const ALL_CATEGORIES = [
  { name: "All", label: "All Stays & Tours", icon: Sparkles },
  { name: "Beach", label: "Beach view", icon: Palmtree },
  { name: "Waterfront", label: "Lake view", icon: Waves },
  { name: "Mountain", label: "Mountain", icon: Mountain },
  { name: "Heritage", label: "Heritage Palaces", icon: Castle },
  { name: "Water Sports", label: "Water & Ocean", icon: Waves },
  { name: "Culinary & Food", label: "Food & Tastings", icon: UtensilsCrossed },
  { name: "Private Chefs", label: "Private Chefs", icon: UtensilsCrossed },
  { name: "Spa & Wellness", label: "Wellness & Spa", icon: Sun },
];

const HOMES_CATEGORIES = [
  { name: "All", label: "All Homestays", icon: Sparkles },
  { name: "Beach", label: "Beach view", icon: Palmtree },
  { name: "Waterfront", label: "Lake view", icon: Waves },
  { name: "Homestay", label: "Cozy Homestays", icon: TreePine },
  { name: "Mountain", label: "Mountain Homestays", icon: Mountain },
  { name: "Heritage", label: "Heritage Havelis", icon: Castle },
  { name: "Trending", label: "Trending", icon: Flame },
];

const EXPERIENCES_CATEGORIES = [
  { name: "All", label: "All Experiences", icon: Sparkles },
  { name: "Trending", label: "Top Rated", icon: Flame },
  { name: "Water Sports", label: "Water & Ocean", icon: Waves },
  { name: "Art & Pottery", label: "Art & Workshops", icon: Compass },
  { name: "Culinary & Food", label: "Food & Tastings", icon: UtensilsCrossed },
  { name: "Wellness & Yoga", label: "Wellness & Yoga", icon: Sun },
];

const SERVICES_CATEGORIES = [
  { name: "All", label: "All Services", icon: Sparkles },
  { name: "Trending", label: "Top Rated", icon: Flame },
  { name: "Private Chefs", label: "Private Chefs", icon: UtensilsCrossed },
  { name: "Photography", label: "Photography", icon: Camera },
  { name: "Chauffeur & Luxury Cars", label: "Luxury Chauffeur", icon: Car },
  { name: "Spa & Wellness", label: "In-Villa Spa", icon: Sparkles },
];

function ListingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>(initialListings);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("default");
  const [includeTaxes, setIncludeTaxes] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"sections" | "grid">("sections");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [showOnlyWishlist, setShowOnlyWishlist] = useState<boolean>(false);
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);

  // Active Service Tab derived directly from Header URL state (All, Homes, Experiences, Services)
  const activeServiceTab = (searchParams.get("service") as ServiceType) || "All";

  // Search parameters from URL
  const destinationQuery = searchParams.get("destination") || "";
  const datesQuery = searchParams.get("dates") || "";
  const guestsQuery = searchParams.get("guests") || "";

  // Load wishlist from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("neighbournest_wishlist");
      if (raw) setWishlistIds(JSON.parse(raw));
    } catch {}
  }, []);

  // Track active listings URL and restore scroll position when returning
  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("neighbournest_return_url", window.location.pathname + window.location.search);

      const savedScroll = sessionStorage.getItem("neighbournest_scroll_pos");
      if (savedScroll) {
        const scrollY = parseInt(savedScroll, 10);
        if (!isNaN(scrollY) && scrollY > 0) {
          setTimeout(() => {
            window.scrollTo({ top: scrollY, behavior: "instant" });
            sessionStorage.removeItem("neighbournest_scroll_pos");
          }, 30);
        }
      }
    }
  }, [searchParams]);

  // Reset active category when service tab switches
  useEffect(() => {
    setActiveCategory("All");
  }, [activeServiceTab]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const toggleWishlist = (id: string) => {
    setWishlistIds((prev) => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
      } else {
        next = [...prev, id];
      }
      try {
        localStorage.setItem("neighbournest_wishlist", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Real-time Firestore live subscription
  useEffect(() => {
    const unsubscribe = subscribeToListings((data) => {
      setListings(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Determine which categories array to show for the sub-bar
  const currentCategories = useMemo(() => {
    if (activeServiceTab === "Experiences") return EXPERIENCES_CATEGORIES;
    if (activeServiceTab === "Services") return SERVICES_CATEGORIES;
    if (activeServiceTab === "Homes") return HOMES_CATEGORIES;
    return ALL_CATEGORIES;
  }, [activeServiceTab]);

  // Filter and sort listings
  const filteredListings = useMemo(() => {
    let list = listings.filter((item) => {
      // 1. Service Type filter (All, Homes, Experiences, Services)
      if (activeServiceTab === "Homes") {
        if (item.serviceType !== "Homes") return false;
      } else if (activeServiceTab === "Experiences") {
        if (item.serviceType !== "Experiences") return false;
      } else if (activeServiceTab === "Services") {
        if (item.serviceType !== "Services") return false;
      }

      // 2. Wishlist filter
      if (showOnlyWishlist && !wishlistSet.has(item.id)) return false;

      // 3. Category filter (Mountain, Beach view, Lake view, Water Sports, Private Chefs, etc.)
      if (activeCategory !== "All") {
        const cat = (item.category || "").toLowerCase();
        const target = activeCategory.toLowerCase();
        if (target === "beach") {
          if (!cat.includes("beach")) return false;
        } else if (target === "mountain") {
          if (!cat.includes("mountain")) return false;
        } else if (target === "waterfront" || target === "lake") {
          if (!cat.includes("waterfront") && !cat.includes("lake")) return false;
        } else if (target === "heritage") {
          if (!cat.includes("heritage")) return false;
        } else if (target === "homestay" || target === "homestays") {
          const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
          if (!text.includes("homestay") && !text.includes("cottage") && !text.includes("cabin") && !text.includes("bungalow")) {
            return false;
          }
        } else if (target === "city") {
          if (!cat.includes("city")) return false;
        } else if (target === "trending") {
          if (item.badge !== "Guest favourite" && item.badge !== "Top rated" && item.badge !== "Rare find") return false;
        } else if (target === "countryside") {
          if (!cat.includes("mountain") && !cat.includes("waterfront") && !cat.includes("country")) return false;
        } else if (target === "water sports") {
          if (!cat.includes("water") && !cat.includes("surf") && !cat.includes("ocean")) return false;
        } else if (target === "art & pottery") {
          if (!cat.includes("art") && !cat.includes("pottery") && !cat.includes("craft") && !cat.includes("workshop")) return false;
        } else if (target === "culinary & food") {
          if (!cat.includes("culinary") && !cat.includes("food") && !cat.includes("tasting") && !cat.includes("cooking")) return false;
        } else if (target === "wellness & yoga") {
          if (!cat.includes("wellness") && !cat.includes("yoga") && !cat.includes("meditation")) return false;
        } else if (target === "private chefs") {
          if (!cat.includes("chef") && !cat.includes("dining") && !cat.includes("culinary")) return false;
        } else if (target === "photography") {
          if (!cat.includes("photo") && !cat.includes("video") && !cat.includes("camera")) return false;
        } else if (target === "chauffeur & luxury cars") {
          if (!cat.includes("chauffeur") && !cat.includes("car") && !cat.includes("transport") && !cat.includes("yacht") && !cat.includes("safari")) return false;
        } else if (target === "spa & wellness") {
          if (!cat.includes("spa") && !cat.includes("wellness") && !cat.includes("massage") && !cat.includes("sound")) return false;
        } else if (cat !== target && !cat.includes(target)) {
          return false;
        }
      }

      // 4. Destination / Search query filter
      if (destinationQuery.trim()) {
        const q = destinationQuery.toLowerCase().trim();
        const matchesTitle = item.title?.toLowerCase().includes(q);
        const matchesLocation = item.location?.toLowerCase().includes(q);
        const matchesCountry = item.country?.toLowerCase().includes(q);
        const matchesCategory = item.category?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesLocation && !matchesCountry && !matchesCategory && !matchesDesc) {
          return false;
        }
      }

      // 5. Guest count filter
      if (guestsQuery) {
        const requiredGuests = parseInt(guestsQuery, 10);
        if (item.guestCount && item.guestCount < requiredGuests) {
          return false;
        }
      }

      return true;
    });

    // Sorting
    if (sortBy === "price-low") {
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "price-high") {
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === "rating") {
      list.sort((a, b) => {
        const avgA =
          a.reviews && a.reviews.length > 0
            ? a.reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / a.reviews.length
            : 0;
        const avgB =
          b.reviews && b.reviews.length > 0
            ? b.reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / b.reviews.length
            : 0;
        return avgB - avgA;
      });
    }

    return list;
  }, [
    listings,
    activeServiceTab,
    activeCategory,
    destinationQuery,
    guestsQuery,
    sortBy,
    showOnlyWishlist,
    wishlistSet
  ]);

  // Homes groupings
  const topRatedHomes = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && (l.badge === "Top rated" || l.badge === "Guest favourite")),
    [listings]
  );
  const beachStays = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && l.category?.toLowerCase() === "beach"),
    [listings]
  );
  const mountainStays = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && l.category?.toLowerCase() === "mountain"),
    [listings]
  );
  const heritageStays = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && l.category?.toLowerCase() === "heritage"),
    [listings]
  );
  const waterfrontStays = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && l.category?.toLowerCase() === "waterfront"),
    [listings]
  );
  const cityStays = useMemo(
    () => listings.filter((l) => (l.serviceType === "Homes" || !l.serviceType) && l.category?.toLowerCase() === "city"),
    [listings]
  );

  // Experiences groupings (Category-wise + Top rated)
  const topRatedExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences" && (l.badge === "Top rated" || l.badge === "Guest favourite")),
    [listings]
  );
  const waterExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences" && (l.category?.toLowerCase().includes("water") || l.category?.toLowerCase().includes("ocean"))),
    [listings]
  );
  const artExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences" && (l.category?.toLowerCase().includes("art") || l.category?.toLowerCase().includes("pottery"))),
    [listings]
  );
  const culinaryExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences" && (l.category?.toLowerCase().includes("culinary") || l.category?.toLowerCase().includes("food"))),
    [listings]
  );
  const wellnessExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences" && (l.category?.toLowerCase().includes("wellness") || l.category?.toLowerCase().includes("yoga"))),
    [listings]
  );

  // Services groupings (Category-wise + Top rated)
  const topRatedServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services" && (l.badge === "Top rated" || l.badge === "Guest favourite")),
    [listings]
  );
  const chefServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services" && (l.category?.toLowerCase().includes("chef") || l.category?.toLowerCase().includes("culinary"))),
    [listings]
  );
  const photoServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services" && (l.category?.toLowerCase().includes("photo") || l.category?.toLowerCase().includes("camera"))),
    [listings]
  );
  const transportServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services" && (l.category?.toLowerCase().includes("chauffeur") || l.category?.toLowerCase().includes("car") || l.category?.toLowerCase().includes("yacht"))),
    [listings]
  );
  const wellnessServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services" && (l.category?.toLowerCase().includes("spa") || l.category?.toLowerCase().includes("wellness"))),
    [listings]
  );

  // Curated Combined collections for "All" tab
  const topRatedAll = useMemo(
    () => listings.filter((l) => l.badge === "Top rated"),
    [listings]
  );
  const curatedExperiences = useMemo(
    () => listings.filter((l) => l.serviceType === "Experiences"),
    [listings]
  );
  const curatedServices = useMemo(
    () => listings.filter((l) => l.serviceType === "Services"),
    [listings]
  );

  const hasActiveFilter = Boolean(
    destinationQuery || guestsQuery || activeCategory !== "All" || showOnlyWishlist
  );

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pb-12">
      {/* -------------------------------------------------------------
          HERO SEARCH CAPSULE (Same seamless background, no section lines)
      -------------------------------------------------------------- */}
      <div className="bg-white dark:bg-[#0F1115] pt-4 pb-4 flex justify-center">
        <div
          onClick={() => setSearchModalOpen(true)}
          className="w-full max-w-[850px] flex items-center gap-2 sm:gap-3 cursor-pointer group"
          role="search"
          aria-label="Search destinations, dates and guests"
        >
          {/* Where Section - Distinct Defined Border */}
          <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0">
            <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">Where</p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
              {destinationQuery || "Search destinations"}
            </p>
          </div>

          {/* When Section - Distinct Defined Border */}
          <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0 hidden sm:block">
            <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">When</p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
              {datesQuery || "Add dates"}
            </p>
          </div>

          {/* Who Section - Distinct Defined Border */}
          <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0">
            <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">Who</p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
              {guestsQuery ? `${guestsQuery} guests` : "Add guests"}
            </p>
          </div>

          {/* Coral Search Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchModalOpen(true);
              }}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#E84F3A] hover:bg-[#D33E2B] text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
              aria-label="Search"
            >
              <Search size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------
          SUB-BAR: Categories & Controls Bar (Seamless background, no section divider line)
          Shows Mountain, Beach view, Lake view, etc. beside Wishlist
      -------------------------------------------------------------- */}
      <div className="bg-white dark:bg-[#0F1115] pt-1 pb-3 -mx-4 px-4 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 xl:-mx-16 xl:px-16 2xl:-mx-20 2xl:px-20">
        <div className="w-full max-w-[1920px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Left: Categories (Mountain, Beach view, Lake view, etc. directly beside Wishlist) */}
          <div className="flex items-center gap-7 sm:gap-8 overflow-x-auto no-scrollbar py-1">
            {currentCategories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.name);
                    setShowOnlyWishlist(false);
                  }}
                  className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-[border-color] cursor-pointer whitespace-nowrap group shrink-0 ${
                    isActive
                      ? "border-[#E84F3A] text-[#E84F3A] font-bold"
                      : "border-transparent text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#F5F7FA] hover:border-slate-300 dark:hover:border-[#2A303B]"
                  }`}
                  id={`cat-filter-${cat.name.toLowerCase()}`}
                >
                  <Icon
                    size={22}
                    className={`transition-transform group-hover:scale-110 ${
                      isActive ? "text-[#E84F3A]" : "text-slate-500 dark:text-[#7F8794] group-hover:text-slate-800 dark:group-hover:text-[#F5F7FA]"
                    }`}
                  />
                  <span className="text-[12px]">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Tools: Wishlist, Tax Toggle, View Switcher & Sort */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-end md:self-center">
            {/* Wishlist quick filter */}
            <button
              type="button"
              onClick={() => setShowOnlyWishlist(!showOnlyWishlist)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                showOnlyWishlist
                  ? "bg-[#E84F3A]/10 dark:bg-[#E84F3A]/20 border-[#E84F3A] text-[#E84F3A]"
                  : "bg-white dark:bg-[#181D26] border-slate-200 dark:border-[#2A3036] text-slate-700 dark:text-[#C9CED6] hover:border-slate-300 dark:hover:border-[#38414D] dark:hover:bg-[#222934] shadow-2xs"
              }`}
              title="View your saved places"
            >
              <Heart
                size={14}
                className={showOnlyWishlist ? "fill-[#E84F3A] text-[#E84F3A]" : "text-slate-600 dark:text-[#A9B0BC]"}
              />
              <span>Wishlist ({wishlistIds.length})</span>
            </button>

            {/* GST Tax Switcher */}
            <div
              onClick={() => setIncludeTaxes(!includeTaxes)}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer transition-all ${
                includeTaxes
                  ? "bg-[#E84F3A]/10 dark:bg-[#E84F3A]/20 border-[#E84F3A]/40 text-[#E84F3A]"
                  : "bg-white dark:bg-[#181D26] border-slate-200 dark:border-[#2A3036] text-slate-700 dark:text-[#C9CED6] hover:border-slate-300 dark:hover:border-[#38414D] dark:hover:bg-[#222934] shadow-2xs"
              }`}
            >
              <span className="hidden sm:inline">Display total before taxes</span>
              <span className="sm:hidden">Taxes</span>
              <div
                className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                  includeTaxes ? "bg-[#E84F3A]" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white dark:bg-[#F5F7FA] transition-transform ${
                    includeTaxes ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </div>
            </div>

            {/* View Mode Toggle: Curated Sections vs Full Grid */}
            {!hasActiveFilter && (
              <div className="hidden sm:flex items-center border border-slate-200 dark:border-[#2A3036] rounded-full p-0.5 bg-slate-100 dark:bg-[#181D26] shadow-2xs">
                <button
                  type="button"
                  onClick={() => setViewMode("sections")}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    viewMode === "sections"
                      ? "bg-white dark:bg-[#2A313C] text-slate-900 dark:text-[#F5F7FA] shadow-2xs"
                      : "text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#F5F7FA]"
                  }`}
                  title="Curated destination rows"
                >
                  <Layers size={13} />
                  <span>Sections</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-[#2A313C] text-slate-900 dark:text-[#F5F7FA] shadow-2xs"
                      : "text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#F5F7FA]"
                  }`}
                  title="Explore all in grid"
                >
                  <LayoutGrid size={13} />
                  <span>Grid</span>
                </button>
              </div>
            )}

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-[#181D26] border border-slate-200 dark:border-[#2A3036] rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-[#C9CED6] shadow-2xs">
              <SlidersHorizontal size={12} className="text-slate-400 dark:text-[#7F8794]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none outline-hidden cursor-pointer text-xs text-slate-700 dark:text-[#C9CED6] [&>option]:bg-white [&>option]:dark:bg-[#181D26] [&>option]:text-slate-800 [&>option]:dark:text-[#F5F7FA]"
              >
                <option value="default">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips Banner */}
        {hasActiveFilter && (
          <div className="flex items-center gap-2 pt-3 text-xs flex-wrap">
            <span className="text-slate-400 dark:text-[#7F8794] font-medium">Active filters:</span>
            {destinationQuery && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#1B202A] text-slate-800 dark:text-[#F5F7FA] border border-transparent dark:border-[#2A303B] font-semibold">
                Destination: {destinationQuery}
                <button
                  onClick={() => router.push("/listings")}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer ml-1"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            {activeCategory !== "All" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#1B202A] text-slate-800 dark:text-[#F5F7FA] border border-transparent dark:border-[#2A303B] font-semibold">
                Category: {activeCategory}
                <button
                  onClick={() => setActiveCategory("All")}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer ml-1"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            {showOnlyWishlist && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-transparent dark:border-rose-900/50 font-semibold">
                Wishlist only
                <button
                  onClick={() => setShowOnlyWishlist(false)}
                  className="hover:text-rose-900 dark:hover:text-rose-200 cursor-pointer ml-1"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setActiveCategory("All");
                setShowOnlyWishlist(false);
                router.push("/listings");
              }}
              className="text-xs text-[#E84F3A] font-bold hover:underline ml-2 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      {/* -------------------------------------------------------------
          MAIN CONTENT VIEW (Full Stretch: 1-6 Responsive Columns)
      -------------------------------------------------------------- */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 pt-8">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
            <div
              key={n}
              className="bg-slate-100 dark:bg-[#151922] rounded-2xl aspect-4/3 animate-pulse border border-transparent dark:border-[#2A303B]"
            />
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        /* Empty State */
        <div className="text-center py-20 bg-white dark:bg-[#151922] rounded-3xl mt-8 border border-slate-200 dark:border-[#2A303B] max-w-lg mx-auto shadow-xs">
          <Search size={44} className="text-slate-300 dark:text-[#5E6570] mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA]">
            No matching {activeServiceTab.toLowerCase()} found
          </h3>
          <p className="text-slate-500 dark:text-[#7F8794] text-xs mt-1 mb-5">
            Try adjusting your search criteria or resetting filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("All");
              setShowOnlyWishlist(false);
              router.push("/listings");
            }}
            className="px-6 py-2.5 rounded-full text-xs font-bold bg-slate-900 dark:bg-[#F5F7FA] text-white dark:text-[#0F1115] hover:bg-slate-800 dark:hover:bg-white transition-all cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : hasActiveFilter || viewMode === "grid" ? (
        /* Standard Responsive Airbnb Full-Stretch Grid View */
        <div className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-xs text-slate-500 dark:text-[#8F97A4] font-semibold">
              Showing {filteredListings.length}{" "}
              {activeServiceTab === "Experiences"
                ? "experiences"
                : activeServiceTab === "Services"
                ? "services"
                : "places"}{" "}
              available
            </div>
            {activeServiceTab !== "All" && (
              <span className="text-xs font-bold text-slate-800 dark:text-[#F5F7FA] bg-slate-100 dark:bg-[#1B202A] border border-transparent dark:border-[#2A303B] px-3 py-1 rounded-full">
                {activeServiceTab}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-8">
            {filteredListings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                includeTaxes={includeTaxes}
                isWishlisted={wishlistSet.has(item.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </div>
      ) : activeServiceTab === "Homes" ? (
        /* HOMES ONLY CURATED SECTIONS: Top Rated, Beach View, Lake View, Mountains & Havelis */
        <div className="pt-2">
          {/* Section 1: Top Rated Homestays */}
          {topRatedHomes.length > 0 && (
            <SectionCarousel
              title="Top Rated Homestays & Guest Favourites"
              subtitle="Awarded guest favourites with 4.9+ star ratings"
              listings={topRatedHomes}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Trending")}
            />
          )}

          {/* Section 2: Beach View & Coastal Homestays */}
          {beachStays.length > 0 && (
            <SectionCarousel
              title="Beach View & Coastal Homestays"
              subtitle="Top rated beachside villas & sea-facing cottages"
              listings={beachStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Beach")}
            />
          )}

          {/* Section 3: Lake View & Serene Backwater Homestays */}
          {waterfrontStays.length > 0 && (
            <SectionCarousel
              title="Lake View & Serene Backwater Homestays"
              subtitle="Tranquil lakeside villas, heritage houseboats & waterfront retreats"
              listings={waterfrontStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Waterfront")}
            />
          )}

          {/* Section 4: Mountain & Valley Pine Homestays */}
          {mountainStays.length > 0 && (
            <SectionCarousel
              title="Cozy Mountain & Valley Homestays"
              subtitle="Alpine chalets, cedar pine cabins & tea planter bungalows"
              listings={mountainStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Mountain")}
            />
          )}

          {/* Section 5: Royal Heritage Haveli Homestays */}
          {heritageStays.length > 0 && (
            <SectionCarousel
              title="Royal Heritage Haveli & Palace Homestays"
              subtitle="Authentic historic architecture & royal hospitality"
              listings={heritageStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Heritage")}
            />
          )}

          {/* Section 6: Explore all verified homestays */}
          <section className="mt-12 pt-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
                  Explore all verified homestays & retreats
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">
                  Cozy homestays, breathtaking beachside cottages, and serene lake view villas
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-[#A9B0BC] font-semibold bg-slate-100 dark:bg-[#1B202A] border border-transparent dark:border-[#2A303B] px-3 py-1 rounded-full">
                {listings.filter((l) => (l.serviceType || "Homes") === "Homes").length} homestays
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-8">
              {listings
                .filter((l) => (l.serviceType || "Homes") === "Homes")
                .map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    includeTaxes={includeTaxes}
                    isWishlisted={wishlistSet.has(item.id)}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
            </div>
          </section>
        </div>
      ) : activeServiceTab === "Experiences" ? (
        /* EXPERIENCES ONLY CURATED SECTIONS: Top Rated, Water Sports, Arts & Crafts, Food & Wine, Wellness */
        <div className="pt-2">
          {/* Section 1: Top Rated & Guest Favourite Experiences */}
          {topRatedExperiences.length > 0 && (
            <SectionCarousel
              title="Top Rated Experiences & Masterclasses"
              subtitle="Awarded guest favourites with 5-star ratings & expert guides"
              listings={topRatedExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Trending")}
            />
          )}

          {/* Section 2: Water & Ocean Adventures */}
          {waterExperiences.length > 0 && (
            <SectionCarousel
              title="Water & Ocean Adventures"
              subtitle="Scuba diving, mangrove kayaking, river rafting & clifftop surf"
              listings={waterExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Water Sports")}
            />
          )}

          {/* Section 3: Heritage Arts, Pottery & Crafts */}
          {artExperiences.length > 0 && (
            <SectionCarousel
              title="Heritage Arts, Pottery & Craft Workshops"
              subtitle="Blue pottery wheel, Bagru block printing & Kashmir pashmina weaving"
              listings={artExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Art & Pottery")}
            />
          )}

          {/* Section 4: Culinary Safaris & Cooking Masterclasses */}
          {culinaryExperiences.length > 0 && (
            <SectionCarousel
              title="Culinary Safaris & Cooking Masterclasses"
              subtitle="Secret street food trails, Goan seafood feasts & Balinese spice garden"
              listings={culinaryExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Culinary & Food")}
            />
          )}

          {/* Section 5: Wellness, Sunrise Yoga & Nature Treks */}
          {wellnessExperiences.length > 0 && (
            <SectionCarousel
              title="Wellness, Sunrise Yoga & Nature Treks"
              subtitle="Himalayan sunrise meditation, misty tea plantation walks & desert safaris"
              listings={wellnessExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Wellness & Yoga")}
            />
          )}

          {/* Section 6: Explore all verified experiences */}
          <section className="mt-12 pt-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
                  Explore all verified experiences & activities
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">
                  Hand-crafted tours, outdoor adventures, and cultural masterclasses with verified experts
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-[#A9B0BC] font-semibold bg-slate-100 dark:bg-[#1B202A] border border-transparent dark:border-[#2A303B] px-3 py-1 rounded-full">
                {listings.filter((l) => l.serviceType === "Experiences").length} experiences
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-8">
              {listings
                .filter((l) => l.serviceType === "Experiences")
                .map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    includeTaxes={includeTaxes}
                    isWishlisted={wishlistSet.has(item.id)}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
            </div>
          </section>
        </div>
      ) : activeServiceTab === "Services" ? (
        /* SERVICES ONLY CURATED SECTIONS: Top Rated, Private Chefs, Photography, Luxury Chauffeurs, In-Villa Spa */
        <div className="pt-2">
          {/* Section 1: Top Rated In-Stay Concierge & Guest Services */}
          {topRatedServices.length > 0 && (
            <SectionCarousel
              title="Top Rated Luxury Concierge & Guest Services"
              subtitle="Highly requested gourmet chefs, luxury drivers & private shoots"
              listings={topRatedServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Trending")}
            />
          )}

          {/* Section 2: Private In-Villa Chefs & Gourmet Dining */}
          {chefServices.length > 0 && (
            <SectionCarousel
              title="Private In-Villa Chefs & Gourmet Dining"
              subtitle="Personalized seafood spreads, royal thali banquets & artisanal villa brunches"
              listings={chefServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Private Chefs")}
            />
          )}

          {/* Section 3: Vacation, Drone & Editorial Photography */}
          {photoServices.length > 0 && (
            <SectionCarousel
              title="Vacation, Drone & Editorial Photography"
              subtitle="Golden hour portraits, cinematic mountain drone films & sunset beach shoots"
              listings={photoServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Photography")}
            />
          )}

          {/* Section 4: Luxury Chauffeurs, 4x4 Defenders & Private Yachts */}
          {transportServices.length > 0 && (
            <SectionCarousel
              title="Luxury Chauffeurs, 4x4 Cruisers & Private Yachts"
              subtitle="Executive Mercedes Maybach, high-altitude 4x4 & champagne yacht charters"
              listings={transportServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Chauffeur & Luxury Cars")}
            />
          )}

          {/* Section 5: In-Villa Ayurvedic Spa & Sound Healing */}
          {wellnessServices.length > 0 && (
            <SectionCarousel
              title="In-Villa Ayurvedic Spa & Sound Healing"
              subtitle="Traditional Kerala panchakarma, deep tissue massages & Tibetan singing bowl therapy"
              listings={wellnessServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Spa & Wellness")}
            />
          )}

          {/* Section 6: Explore all verified in-stay services */}
          <section className="mt-12 pt-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
                  Explore all verified in-stay services
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">
                  Elite private chefs, experienced photographers, and personalized luxury wellness
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-[#A9B0BC] font-semibold bg-slate-100 dark:bg-[#1B202A] border border-transparent dark:border-[#2A303B] px-3 py-1 rounded-full">
                {listings.filter((l) => l.serviceType === "Services").length} services
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-8">
              {listings
                .filter((l) => l.serviceType === "Services")
                .map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    includeTaxes={includeTaxes}
                    isWishlisted={wishlistSet.has(item.id)}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
            </div>
          </section>
        </div>
      ) : (
        /* ALL COMBINED CURATED SECTIONS: Top Rated, Stays, Experiences & Services All Combined! */
        <div className="pt-2">
          {/* Section 1: Top Rated across Stays, Experiences & Services */}
          {topRatedAll.length > 0 && (
            <SectionCarousel
              title="Top Rated Stays, Experiences & Services"
              subtitle="The highest rated vacation stays, local tours & luxury services"
              listings={topRatedAll}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Trending")}
            />
          )}

          {/* Section 2: Popular homestays & beach retreats */}
          {beachStays.length > 0 && (
            <SectionCarousel
              title="Popular homestays & beach retreats"
              subtitle="Top rated beachside villas & coastal cottages"
              listings={beachStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Beach")}
            />
          )}

          {/* Section 3: Top rated local experiences & activities */}
          {curatedExperiences.length > 0 && (
            <SectionCarousel
              title="Top rated local experiences & activities"
              subtitle="Unforgettable tours, diving & artisan workshops with local experts"
              listings={curatedExperiences}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => router.push("/listings?service=Experiences")}
            />
          )}

          {/* Section 4: Luxury in-stay concierge & guest services */}
          {curatedServices.length > 0 && (
            <SectionCarousel
              title="Luxury in-stay concierge & guest services"
              subtitle="Private gourmet chefs, portrait shoots & in-villa wellness"
              listings={curatedServices}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => router.push("/listings?service=Services")}
            />
          )}

          {/* Section 5: Mountain stays in Himachal & Himalayas */}
          {mountainStays.length > 0 && (
            <SectionCarousel
              title="Available in Himachal & Mountain hill stations"
              subtitle="Alpine chalets, cedar pine cabins & tea planter bungalows"
              listings={mountainStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Mountain")}
            />
          )}

          {/* Section 6: Serene Waterfront & Lake Stays */}
          {waterfrontStays.length > 0 && (
            <SectionCarousel
              title="Serene backwaters & lake stays"
              subtitle="Tranquil houseboats & palm villas"
              listings={waterfrontStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Waterfront")}
            />
          )}

          {/* Section 7: Royal Heritage Havelis & Palaces */}
          {heritageStays.length > 0 && (
            <SectionCarousel
              title="Stay in Royal Heritage Havelis & Palaces"
              subtitle="Authentic historic architecture & royal hospitality"
              listings={heritageStays}
              includeTaxes={includeTaxes}
              wishlistSet={wishlistSet}
              onToggleWishlist={toggleWishlist}
              onSeeAll={() => setActiveCategory("Heritage")}
            />
          )}

          {/* Section 8: Explore all verified listings grid (All Combined!) */}
          <section className="mt-12 pt-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
                  Explore all verified places & activities
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">
                  Hand-picked homes, unique experiences, and dedicated local services
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-[#A9B0BC] font-semibold bg-slate-100 dark:bg-[#1B202A] border border-transparent dark:border-[#2A303B] px-3 py-1 rounded-full">
                {listings.length} verified listings
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-8">
              {listings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  includeTaxes={includeTaxes}
                  isWishlisted={wishlistSet.has(item.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Search Popover / Modal */}
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-4/3 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <ListingsContent />
    </Suspense>
  );
}
