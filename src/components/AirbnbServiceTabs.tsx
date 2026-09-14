"use client";

import React from "react";
import { Search } from "lucide-react";

export type ServiceType = "All" | "Homes" | "Experiences" | "Services";

interface AirbnbServiceTabsProps {
  activeTab: ServiceType;
  onTabChange: (tab: ServiceType) => void;
  onSearchClick: () => void;
  destinationText?: string;
  datesText?: string;
  guestsText?: string;
  className?: string;
}

/* -------------------------------------------------------------
   3D-styled SVG Icons precisely matching Image 1:
   1. Globe with brass stand ("All")
   2. Modern architectural cabin with red door & green tree ("Homes")
   3. Hot air balloon with red/orange/yellow stripes & basket ("Experiences")
   4. Polished chrome concierge desk bell ("Services")
-------------------------------------------------------------- */

export function Globe3DIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-xs`}
    >
      <defs>
        {/* Globe spherical gradient */}
        <radialGradient id="globeSph" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#fff8e7" />
          <stop offset="45%" stopColor="#e2c99a" />
          <stop offset="85%" stopColor="#c5a065" />
          <stop offset="100%" stopColor="#9a7238" />
        </radialGradient>
        {/* Brass stand gradient */}
        <linearGradient id="brassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="40%" stopColor="#ca8a04" />
          <stop offset="80%" stopColor="#854d0e" />
          <stop offset="100%" stopColor="#582f07" />
        </linearGradient>
      </defs>

      {/* Brass circular base */}
      <ellipse cx="18" cy="33" rx="7" ry="2" fill="url(#brassGrad)" />
      <path d="M17 29.5 L19 29.5 L19 33 L17 33 Z" fill="url(#brassGrad)" />
      {/* Turned neck of stand */}
      <ellipse cx="18" cy="29.5" rx="3.5" ry="1.2" fill="url(#brassGrad)" />
      
      {/* Brass curved arc supporting globe */}
      <path
        d="M9 13.5 C8 24 16 28 20 28.5"
        stroke="url(#brassGrad)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Axis top & bottom pins */}
      <line x1="21.5" y1="5.5" x2="23.5" y2="7.5" stroke="url(#brassGrad)" strokeWidth="2" strokeLinecap="round" />
      <line x1="12.5" y1="21.5" x2="14.5" y2="23.5" stroke="url(#brassGrad)" strokeWidth="2" strokeLinecap="round" />

      {/* The Globe Sphere */}
      <circle cx="18" cy="14.5" r="9.5" fill="url(#globeSph)" />

      {/* Continents & Lat/Long lines */}
      <path
        d="M13.5 10 C15 9, 16 11, 18 10.5 C20 10, 22 8.5, 23 11 C24 13, 21 14, 21.5 16 C22 18, 19.5 19, 18 18 C16.5 17, 14 18, 14 15.5 C14 13, 12 11, 13.5 10 Z"
        fill="#8fa372"
        opacity="0.85"
      />
      <path
        d="M11 16 C12 17, 14 19, 15 22 C13 21.5, 11 19, 11 16 Z"
        fill="#b48858"
        opacity="0.8"
      />
      {/* Latitude ring lines */}
      <path
        d="M9 14.5 Q18 18.5 27 14.5"
        stroke="#ffffff"
        strokeWidth="0.75"
        strokeDasharray="1.5 1.5"
        opacity="0.5"
      />
      <path
        d="M11 10.5 Q18 14 25 10.5"
        stroke="#ffffff"
        strokeWidth="0.6"
        strokeDasharray="1 1"
        opacity="0.4"
      />
      {/* Specular highlight on globe */}
      <ellipse cx="14.5" cy="10" rx="3.5" ry="2" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}

export function Homes3DIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-xs`}
    >
      <defs>
        <linearGradient id="roofGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4b5563" />
          <stop offset="100%" stopColor="#1f2937" />
        </linearGradient>
        <linearGradient id="wallGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e5e7eb" />
          <stop offset="100%" stopColor="#f9fafb" />
        </linearGradient>
        <radialGradient id="treeGrad" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="40%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </radialGradient>
      </defs>

      {/* Ground subtle shadow */}
      <ellipse cx="18" cy="32" rx="14" ry="1.5" fill="#e5e7eb" />

      {/* House Main Body */}
      <path d="M7 16 L21 11 L21 29 L7 29 Z" fill="url(#wallGrad)" />
      
      {/* Modern Slanted Roof */}
      <path
        d="M5 16 L20 10 L23 10.5 L6.5 17.2 Z"
        fill="url(#roofGrad)"
      />
      <path
        d="M20 10 L23 10.5 L23 13 L20 12.5 Z"
        fill="#111827"
      />

      {/* Left Wall shadow/depth */}
      <path d="M7 16 L7 29 L6 28 L6 16.5 Z" fill="#9ca3af" />

      {/* Red Front Door */}
      <rect x="9.5" y="19.5" width="4.5" height="9.5" rx="0.5" fill="#ef4444" />
      {/* Gold doorknob */}
      <circle cx="13" cy="24.5" r="0.6" fill="#fef08a" />

      {/* Second-floor modern window */}
      <rect x="15.5" y="14" width="3.5" height="4" rx="0.5" fill="#60a5fa" opacity="0.85" />
      <line x1="17.2" y1="14" x2="17.2" y2="18" stroke="#ffffff" strokeWidth="0.5" />

      {/* Fluffy Green Tree on the right */}
      {/* Tree trunk */}
      <rect x="25.5" y="22" width="2" height="7" rx="0.5" fill="#78350f" />
      {/* Tree canopy circles */}
      <circle cx="26.5" cy="14" r="5.5" fill="url(#treeGrad)" />
      <circle cx="24" cy="18" r="4" fill="url(#treeGrad)" />
      <circle cx="29" cy="18" r="4" fill="url(#treeGrad)" />
      <circle cx="26.5" cy="19.5" r="4.5" fill="url(#treeGrad)" />
    </svg>
  );
}

export function Experiences3DIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-xs`}
    >
      <defs>
        <radialGradient id="balloonLight" cx="30%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
        </radialGradient>
      </defs>

      {/* Hot Air Balloon Canopy */}
      {/* Striped vertical lobes */}
      {/* Center red lobe */}
      <path
        d="M18 4 C13 4 11 11 13.5 20 L16 25 L20 25 L22.5 20 C25 11 23 4 18 4 Z"
        fill="#ef4444"
      />
      {/* Left orange lobe */}
      <path
        d="M18 4 C14.5 4 12 9 13.8 19 L16 25 L18 25 L18 4 Z"
        fill="#f97316"
      />
      {/* Center yellow band */}
      <path
        d="M17 4 C15.5 4 15 10 16.5 22 L17.5 25 L18.5 25 L19.5 22 C21 10 20.5 4 19 4 Z"
        fill="#facc15"
      />
      {/* Right deep red lobe */}
      <path
        d="M18 4 C21.5 4 24 9 22.2 19 L20 25 L18 25 L18 4 Z"
        fill="#dc2626"
      />

      {/* Balloon 3D overlay shadow */}
      <path
        d="M18 4 C13 4 11 11 13.5 20 L16 25 L20 25 L22.5 20 C25 11 23 4 18 4 Z"
        fill="url(#balloonLight)"
      />

      {/* Collar ring */}
      <rect x="15.5" y="24.5" width="5" height="1.2" rx="0.6" fill="#475569" />

      {/* Rigging cables */}
      <line x1="16.5" y1="25.5" x2="16.5" y2="28" stroke="#64748b" strokeWidth="0.8" />
      <line x1="19.5" y1="25.5" x2="19.5" y2="28" stroke="#64748b" strokeWidth="0.8" />
      <line x1="17.5" y1="25.5" x2="17.2" y2="28" stroke="#64748b" strokeWidth="0.5" />
      <line x1="18.5" y1="25.5" x2="18.8" y2="28" stroke="#64748b" strokeWidth="0.5" />

      {/* Woven Brown Basket */}
      <rect x="15" y="28" width="6" height="4.5" rx="1" fill="#854d0e" />
      <line x1="15" y1="30" x2="21" y2="30" stroke="#a16207" strokeWidth="0.6" />
      <line x1="17" y1="28" x2="17" y2="32.5" stroke="#713f12" strokeWidth="0.5" />
      <line x1="19" y1="28" x2="19" y2="32.5" stroke="#713f12" strokeWidth="0.5" />
    </svg>
  );
}

export function Services3DIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-xs`}
    >
      <defs>
        <linearGradient id="metalPlate" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="bellDome" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="30%" stopColor="#cbd5e1" />
          <stop offset="70%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      {/* Shadow underneath */}
      <ellipse cx="18" cy="31.5" rx="13" ry="2" fill="#cbd5e1" opacity="0.6" />

      {/* Concierge Bell Base Plate */}
      <ellipse cx="18" cy="29" rx="12" ry="3" fill="url(#metalPlate)" />
      <ellipse cx="18" cy="28" rx="11" ry="2.3" fill="#64748b" />
      <ellipse cx="18" cy="27.5" rx="10.2" ry="2" fill="#94a3b8" />

      {/* Bell Dome */}
      <path
        d="M8.5 26.5 C8.5 17 13 14 18 14 C23 14 27.5 17 27.5 26.5 C25 27.5 11 27.5 8.5 26.5 Z"
        fill="url(#bellDome)"
      />

      {/* Specular curved reflection on bell dome */}
      <path
        d="M11 24 C11.5 18 14 15.5 17 15"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Top Push Plunger Stem & Button */}
      <rect x="17" y="10" width="2" height="4.5" rx="0.5" fill="#cbd5e1" />
      {/* Plunger button knob */}
      <ellipse cx="18" cy="9.5" rx="3.5" ry="1.8" fill="#e2e8f0" />
      <ellipse cx="18" cy="9" rx="2.8" ry="1.2" fill="#ffffff" />
    </svg>
  );
}

/* -------------------------------------------------------------
   Airbnb Top Service Switcher & Wide Search Bar Capsule
-------------------------------------------------------------- */

export default function AirbnbServiceTabs({
  activeTab,
  onTabChange,
  onSearchClick,
  destinationText = "Search destinations",
  datesText = "Add dates",
  guestsText = "Add guests",
  className = ""
}: AirbnbServiceTabsProps) {
  const tabs: { key: ServiceType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: "All", label: "All", icon: Globe3DIcon },
    { key: "Homes", label: "Homes", icon: Homes3DIcon },
    { key: "Experiences", label: "Experiences", icon: Experiences3DIcon },
    { key: "Services", label: "Services", icon: Services3DIcon }
  ];

  return (
    <div className={`w-full flex flex-col items-center pt-2 pb-5 ${className}`}>
      {/* 1. TOP SERVICE TABS (Globe / House / Hot Air Balloon / Concierge Bell) */}
      <div className="flex items-center justify-center gap-6 sm:gap-10 md:gap-14 mb-4 select-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className="relative flex items-center gap-2.5 pb-2 group cursor-pointer transition-all focus:outline-none"
              id={`service-tab-${tab.key.toLowerCase()}`}
            >
              <div className="transition-transform duration-200 group-hover:scale-110">
                <Icon className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span
                className={`text-sm sm:text-[15px] transition-colors ${
                  isActive
                    ? "font-bold text-[#E84F3A]"
                    : "font-medium text-slate-500 dark:text-[#7F8794] group-hover:text-slate-900 dark:group-hover:text-[#F5F7FA]"
                }`}
              >
                {tab.label}
              </span>

              {/* Underline indicator underneath active tab */}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E84F3A] rounded-full animate-in fade-in zoom-in-90 duration-150" />
              )}
            </button>
          );
        })}
      </div>

      {/* 2. SIGNATURE EXPANDED SEARCH CAPSULE (Where • When • Who • [🔍]) */}
      <div
        onClick={onSearchClick}
        className="w-full max-w-[850px] flex items-center gap-2 sm:gap-3 cursor-pointer group"
        role="search"
        aria-label="Search destinations, dates and guests"
      >
        {/* Where Section */}
        <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0">
          <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">Where</p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
            {destinationText}
          </p>
        </div>

        {/* When Section */}
        <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0 hidden xs:block">
          <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">When</p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
            {datesText}
          </p>
        </div>

        {/* Who Section */}
        <div className="flex-1 bg-white dark:bg-[#181D26] border border-slate-300 dark:border-slate-700/90 hover:border-[#E84F3A] dark:hover:border-[#E84F3A] rounded-2xl sm:rounded-full py-2.5 px-4 sm:px-5 shadow-xs hover:shadow-md transition-[border-color,box-shadow] duration-150 text-left min-w-0">
          <p className="text-[11px] font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">Who</p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9AA2B1] truncate font-normal">
            {guestsText}
          </p>
        </div>

        {/* Search Action Button (Signature logo reddish circle) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSearchClick();
            }}
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#E84F3A] hover:bg-[#D33E2B] text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
            aria-label="Search"
          >
            <Search size={18} strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}
