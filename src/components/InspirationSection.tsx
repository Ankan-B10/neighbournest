"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

export default function InspirationSection() {
  const [activeTab, setActiveTab] = useState("Popular");
  const router = useRouter();

  const items = INSPIRATION_TABS[activeTab] || INSPIRATION_TABS["Popular"];

  const handleSelectCity = (city: string) => {
    router.push(`/listings?destination=${encodeURIComponent(city)}`);
  };

  return (
    <section className="bg-[#033231] dark:bg-[#022625] text-white pt-14 pb-12 -mx-4 px-4 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 xl:-mx-16 xl:px-16 2xl:-mx-20 2xl:px-20">
      <div className="w-full max-w-[1920px] mx-auto">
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

        {/* Destination Links Grid with Larger Words */}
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
    </section>
  );
}
