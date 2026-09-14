"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Globe } from "lucide-react";

interface DestinationItem {
  city: string;
  type: string;
}

const INSPIRATION_TABS: Record<string, DestinationItem[]> = {
  Popular: [
    { city: "Goa", type: "Beachfront villas" },
    { city: "Manali", type: "Alpine pine cabins" },
    { city: "Jaipur", type: "Royal heritage havelis" },
    { city: "Srinagar", type: "Dal Lake houseboats" },
    { city: "Mumbai", type: "Downtown city lofts" },
    { city: "Alleppey", type: "Backwater palm villas" },
    { city: "Udaipur", type: "Lake Pichola suites" },
    { city: "Munnar", type: "Tea garden chalets" },
    { city: "Darjeeling", type: "Colonial bungalows" },
    { city: "Varanasi", type: "Ghat heritage suites" },
    { city: "Rishikesh", type: "Forest yoga sanctuaries" },
    { city: "Bali", type: "Cliffside infinity villas" },
    { city: "Kyoto", type: "Zen garden machiyas" },
    { city: "Zermatt", type: "Glacier alpine chalets" },
  ],
  "Arts & culture": [
    { city: "Jaipur", type: "Fresco courtyards" },
    { city: "Udaipur", type: "Palace architecture" },
    { city: "Kyoto", type: "Historic tea ceremony" },
    { city: "Varanasi", type: "Ancient spiritual ghats" },
    { city: "Darjeeling", type: "Planter heritage homes" },
    { city: "Mumbai", type: "Art deco apartments" },
  ],
  Outdoors: [
    { city: "Manali", type: "Himalayan trekking stays" },
    { city: "Rishikesh", type: "River rafting lodges" },
    { city: "Alleppey", type: "Kayaking backwater homes" },
    { city: "Zermatt", type: "Matterhorn glacier chalets" },
    { city: "Munnar", type: "Spice plantation estates" },
    { city: "Goa", type: "Scuba diving villas" },
  ],
  Mountains: [
    { city: "Manali", type: "Pine wood cabins" },
    { city: "Munnar", type: "Cloud peak chalets" },
    { city: "Darjeeling", type: "Kanchenjunga view homes" },
    { city: "Rishikesh", type: "Foothill sanctuaries" },
    { city: "Zermatt", type: "Swiss ski-in ski-out" },
    { city: "Shimla", type: "Colonial ridge homes" },
  ],
  Beach: [
    { city: "Goa", type: "Anjuna beachfront villas" },
    { city: "Bali", type: "Uluwatu ocean suites" },
    { city: "Alleppey", type: "Marari beach homestays" },
    { city: "Puri", type: "Golden beach retreats" },
  ],
  "Unique stays": [
    { city: "Srinagar", type: "Cedar wood houseboats" },
    { city: "Kyoto", type: "Traditional machiyas" },
    { city: "Bali", type: "Cliffside infinity pools" },
    { city: "Zermatt", type: "Glacier view retreats" },
    { city: "Jaipur", type: "Private royal havelis" },
  ]
};

export default function Footer() {
  const [activeTab, setActiveTab] = useState("Popular");
  const router = useRouter();
  const pathname = usePathname();

  // Show the Inspiration section on main exploration pages (e.g. /listings or home /)
  const showInspiration = !pathname || pathname === "/" || pathname === "/listings" || pathname.startsWith("/listings");
  const items = INSPIRATION_TABS[activeTab] || INSPIRATION_TABS["Popular"];

  const handleSelectCity = (city: string) => {
    router.push(`/listings?destination=${encodeURIComponent(city)}`);
  };

  return (
    <footer className="w-full bg-[#033231] dark:bg-[#022625] text-white mt-auto text-xs relative">
      {/* Signature Brand Top Border (Fully Reddish in White Mode, Green-Red Gradient in Dark Mode) */}
      <div 
        className="w-full h-[3.5px] bg-[#E84F3A] dark:bg-gradient-to-r dark:from-[#008A70] dark:via-[#10B981] dark:via-[#FB7185] dark:to-[#E84F3A] shadow-xs" 
        aria-hidden="true"
      />

      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-12 pb-10">
        
        {/* 1. Inspiration for future getaways (Enhanced with larger, bolder typography & modern layout) */}
        {showInspiration && (
          <div className="pb-14">
            <div className="mb-7">
              <h3 className="text-2xl sm:text-3xl md:text-[32px] font-extrabold text-white tracking-tight">
                Inspiration for future getaways
              </h3>
              <p className="text-emerald-100/75 text-sm sm:text-base font-normal mt-1.5">
                Popular destinations and handpicked stays curated for your next adventure
              </p>
            </div>

            {/* Tab Headers with Larger, Bolder Typography */}
            <div className="flex items-center gap-7 sm:gap-10 border-b border-white/20 overflow-x-auto no-scrollbar">
              {Object.keys(INSPIRATION_TABS).map((tab) => {
                const isActive = tab === activeTab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`pb-4 whitespace-nowrap transition-all border-b-[2.5px] cursor-pointer text-sm sm:text-[16px] ${
                      isActive
                        ? "border-white text-white font-bold"
                        : "border-transparent text-white/70 hover:text-white font-medium"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Destination Links Grid with Significantly Larger Words & Interactive Polish */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-y-7 gap-x-6 pt-8">
              {items.map((item, idx) => (
                <button
                  key={`${item.city}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCity(item.city)}
                  className="text-left group cursor-pointer p-2.5 -m-2.5 rounded-xl hover:bg-white/5 transition-all duration-200"
                >
                  <p className="font-bold text-white text-base sm:text-[17px] group-hover:underline group-hover:text-emerald-200 transition-colors truncate">
                    {item.city}
                  </p>
                  <p className="text-emerald-100/85 text-xs sm:text-[13.5px] font-normal truncate mt-1">
                    {item.type}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Elegant divider between Inspiration and 3-column links */}
        {showInspiration && <div className="border-t border-white/15 pb-10" />}

        {/* 2. Multi-Column Links Section with Brand Watermark Background (like Quiterz) */}
        <div className="relative overflow-hidden pb-10 border-b border-white/15">
          {/* Giant Brand Name Watermark in Background */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden"
            aria-hidden="true"
          >
            <span className="w-full text-center text-[9.8vw] sm:text-[10.1vw] md:text-[10.3vw] lg:text-[10.45vw] font-black tracking-tight text-white/[0.035] uppercase whitespace-nowrap leading-none select-none">
              NEIGHBOURNEST
            </span>
          </div>

          {/* 4-Column Links Section with Brand Logo on Left */}
          <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-10 lg:gap-12 py-2">
            {/* Col 1: Brand Logo Box (Transparent Background, No White Container) */}
            <div className="flex flex-col items-start justify-start pt-1">
              <Link href="/listings" className="inline-block hover:opacity-90 transition-opacity">
                <img
                  src="/logo-horizontal-dark.png"
                  alt="NeighbourNest"
                  className="h-10 sm:h-11 w-auto object-contain"
                />
              </Link>
              <p className="mt-3 text-emerald-100/75 text-xs sm:text-[13px] leading-relaxed max-w-[230px]">
                Discover handpicked stays, unique local getaways, and curated travel experiences.
              </p>
            </div>

            {/* Col 2: Support */}
            <div className="flex flex-col items-start sm:items-center">
              <div className="w-full sm:w-fit text-left">
                <h4 className="font-extrabold text-white text-base tracking-tight mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E84F3A]" />
                  Support
                </h4>
                <ul className="space-y-3">
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Help Centre
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      AirCover Protection
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Disability support
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Cancellation options
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Report neighbourhood concern
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Col 2: Hosting */}
            <div className="flex flex-col items-start sm:items-center">
              <div className="w-full sm:w-fit text-left">
                <h4 className="font-extrabold text-white text-base tracking-tight mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E84F3A]" />
                  Hosting
                </h4>
                <ul className="space-y-3">
                  <li>
                    <Link href="/listings/new" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Host your home
                    </Link>
                  </li>
                  <li>
                    <Link href="/listings/new" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      AirCover for Hosts
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Hosting resources
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Community forum
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Hosting responsibly
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Col 3: NeighbourNest */}
            <div className="flex flex-col items-start sm:items-center">
              <div className="w-full sm:w-fit text-left">
                <h4 className="font-extrabold text-white text-base tracking-tight mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E84F3A]" />
                  NeighbourNest
                </h4>
                <ul className="space-y-3">
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      About us
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Newsroom
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      New features
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Careers
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="text-emerald-100/80 hover:text-white hover:translate-x-1 inline-flex items-center text-sm transition-all duration-200">
                      Emergency stays
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
      </div>

        {/* 3. Bottom Legal & Country Row */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left: Copyright & Legal Links */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-3 gap-y-1.5 text-white/90">
            <span className="font-medium">© {new Date().getFullYear()} NeighbourNest Inc.</span>
            <span className="text-white/40">·</span>
            <Link href="/terms" className="text-white/80 hover:text-white hover:underline">
              Privacy
            </Link>
            <span className="text-white/40">·</span>
            <Link href="/terms" className="text-white/80 hover:text-white hover:underline">
              Terms
            </Link>
            <span className="text-white/40">·</span>
            <Link href="/terms" className="text-white/80 hover:text-white hover:underline">
              Sitemap
            </Link>
            <span className="text-white/40">·</span>
            <Link href="/terms" className="text-white/80 hover:text-white hover:underline">
              Company details
            </Link>
          </div>

          {/* Right: Currency, Language & Socials */}
          <div className="flex items-center gap-4 text-white font-semibold">
            <button
              type="button"
              onClick={() => alert("Language: English (IN)")}
              className="flex items-center gap-1.5 hover:underline cursor-pointer text-white/90 hover:text-white"
            >
              <Globe size={14} />
              <span>English (IN)</span>
            </button>
            <button
              type="button"
              onClick={() => alert("Currency: ₹ INR")}
              className="hover:underline cursor-pointer text-white/90 hover:text-white"
            >
              ₹ INR
            </button>
            <div className="flex items-center gap-3.5 text-white/80 ml-2">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors" aria-label="Instagram">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors" aria-label="X Twitter">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors" aria-label="Facebook">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
