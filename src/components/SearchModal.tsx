"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  X,
  MapPin,
  Calendar,
  Users,
  Plus,
  Minus,
  Palmtree,
  Mountain,
  Building2,
  Castle,
  Waves
} from "lucide-react";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_DESTINATIONS = [
  { name: "Goa", label: "Beach & Nightlife", icon: Palmtree },
  { name: "Manali", label: "Snow & Mountains", icon: Mountain },
  { name: "Jaipur", label: "Royal Heritage", icon: Castle },
  { name: "Srinagar", label: "Dal Lake Houseboats", icon: Waves },
  { name: "Mumbai", label: "Urban City Lofts", icon: Building2 },
  { name: "Alleppey", label: "Kerala Backwaters", icon: Waves },
  { name: "Darjeeling", label: "Tea Gardens", icon: Mountain },
  { name: "Bali", label: "Tropical Cliff Villas", icon: Palmtree },
];

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [destination, setDestination] = useState(searchParams.get("destination") || "");
  const [dateOption, setDateOption] = useState("Anytime");
  const [adults, setAdults] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);

  if (!isOpen) return null;

  const totalGuests = adults + childrenCount;

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (destination.trim()) params.set("destination", destination.trim());
    if (totalGuests > 1) params.set("guests", String(totalGuests));
    if (dateOption && dateOption !== "Anytime") params.set("dates", dateOption);

    const qs = params.toString();
    router.push(`/listings${qs ? `?${qs}` : ""}`);
    onClose();
  };

  const handleClearAll = () => {
    setDestination("");
    setDateOption("Anytime");
    setAdults(1);
    setChildrenCount(0);
    router.push("/listings");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white dark:bg-[#151922] w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 dark:border-[#2A303B] overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-[#252B35]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/40 text-[#ff385c] flex items-center justify-center">
              <Search size={16} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F7FA]">Find your next stay</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 dark:text-[#7F8794] hover:text-slate-700 dark:hover:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-[#202631] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* 1. Destination Input & Chips */}
          <div>
            <label className="block text-xs font-bold text-slate-900 dark:text-[#F5F7FA] uppercase tracking-wider mb-2">
              Where to?
            </label>
            <div className="flex items-center bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#2B323D] rounded-2xl px-4 py-3 focus-within:bg-white dark:focus-within:bg-[#181D26] focus-within:border-[#ff385c] dark:focus-within:border-[#ff385c] focus-within:ring-3 focus-within:ring-[#ff385c]/15 transition-all">
              <MapPin size={18} className="text-[#ff385c] shrink-0 mr-3" />
              <input
                type="text"
                className="w-full bg-transparent border-none text-sm text-slate-800 dark:text-[#F5F7FA] placeholder-slate-400 dark:placeholder-[#7F8794] outline-hidden font-medium"
                placeholder="Search destinations (e.g. Goa, Manali, Jaipur, Bali)..."
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                autoFocus
              />
            </div>

            {/* Popular City Quick Chips */}
            <div className="mt-3">
              <p className="text-xs text-slate-400 dark:text-[#7F8794] mb-2 font-medium">Popular destinations:</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {POPULAR_DESTINATIONS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = destination.toLowerCase() === item.name.toLowerCase();
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setDestination(item.name)}
                      className={`flex items-center gap-2 p-2 rounded-xl text-left border text-xs transition-all cursor-pointer ${
                        isSelected
                          ? "bg-rose-50 dark:bg-rose-950/40 border-[#ff385c] text-rose-700 dark:text-rose-300 font-bold"
                          : "bg-white dark:bg-[#1B202A] border-slate-200 dark:border-[#2A303B] text-slate-700 dark:text-[#C9CED6] hover:border-slate-300 dark:hover:border-[#38414D] hover:bg-slate-50 dark:hover:bg-[#222934]"
                      }`}
                    >
                      <Icon size={14} className="text-[#ff385c] shrink-0" />
                      <div className="truncate">
                        <p className="font-semibold text-slate-900 dark:text-[#F5F7FA]">{item.name}</p>
                        <p className="text-[10px] text-slate-400 dark:text-[#7F8794] truncate">{item.label}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. When / Dates */}
          <div className="pt-2 border-t border-slate-100 dark:border-[#252B35]">
            <label className="block text-xs font-bold text-slate-900 dark:text-[#F5F7FA] uppercase tracking-wider mb-2">
              When
            </label>
            <div className="flex flex-wrap gap-2">
              {["Anytime", "This weekend", "Next week", "Next month"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDateOption(opt)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    dateOption === opt
                      ? "bg-slate-900 dark:bg-[#F5F7FA] text-white dark:text-[#0F1115] border-slate-900 dark:border-[#F5F7FA] shadow-xs"
                      : "bg-white dark:bg-[#181D26] text-slate-700 dark:text-[#C9CED6] border-slate-200 dark:border-[#2A3036] hover:border-slate-300 dark:hover:border-[#38414D] hover:bg-slate-50 dark:hover:bg-[#202631]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Who / Guests */}
          <div className="pt-2 border-t border-slate-100 dark:border-[#252B35]">
            <label className="block text-xs font-bold text-slate-900 dark:text-[#F5F7FA] uppercase tracking-wider mb-3">
              Who&apos;s coming?
            </label>

            <div className="space-y-3">
              {/* Adults Counter */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">Adults</p>
                  <p className="text-xs text-slate-400 dark:text-[#7F8794]">Ages 13 or above</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={adults <= 1}
                    onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2A303B] flex items-center justify-center text-slate-600 dark:text-[#C9CED6] hover:border-slate-400 dark:hover:border-[#5E6570] hover:bg-slate-100 dark:hover:bg-[#202631] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-5 text-center font-bold text-sm text-slate-900 dark:text-[#F5F7FA]">
                    {adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdults((prev) => prev + 1)}
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2A303B] flex items-center justify-center text-slate-600 dark:text-[#C9CED6] hover:border-slate-400 dark:hover:border-[#5E6570] hover:bg-slate-100 dark:hover:bg-[#202631] transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Children Counter */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">Children</p>
                  <p className="text-xs text-slate-400 dark:text-[#7F8794]">Ages 2–12</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={childrenCount <= 0}
                    onClick={() => setChildrenCount((prev) => Math.max(0, prev - 1))}
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2A303B] flex items-center justify-center text-slate-600 dark:text-[#C9CED6] hover:border-slate-400 dark:hover:border-[#5E6570] hover:bg-slate-100 dark:hover:bg-[#202631] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-5 text-center font-bold text-sm text-slate-900 dark:text-[#F5F7FA]">
                    {childrenCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChildrenCount((prev) => prev + 1)}
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2A303B] flex items-center justify-center text-slate-600 dark:text-[#C9CED6] hover:border-slate-400 dark:hover:border-[#5E6570] hover:bg-slate-100 dark:hover:bg-[#202631] transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-[#181D26] border-t border-slate-100 dark:border-[#252B35]">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-bold text-slate-600 dark:text-[#A9B0BC] hover:text-slate-900 dark:hover:text-[#F5F7FA] underline cursor-pointer"
          >
            Clear all
          </button>

          <button
            type="button"
            onClick={handleSearch}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold bg-[#E84F3A] hover:bg-[#D33E2B] text-white shadow-md shadow-[#E84F3A]/25 hover:shadow-lg transition-all cursor-pointer"
          >
            <Search size={16} />
            <span>Search Stays</span>
          </button>
        </div>
      </div>
    </div>
  );
}
