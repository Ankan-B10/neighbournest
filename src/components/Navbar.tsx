"use client";

import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSearchParams, useRouter } from "next/navigation";
import SearchModal from "./SearchModal";
import {
  Globe3DIcon,
  Homes3DIcon,
  Experiences3DIcon,
  Services3DIcon,
  ServiceType
} from "./AirbnbServiceTabs";
import {
  Search,
  PlusCircle,
  User,
  LogOut,
  LogIn,
  Compass,
  Menu,
  Globe,
  Sun,
  Moon,
  Calendar,
  DollarSign,
  CalendarCheck
} from "lucide-react";

function NavbarContent() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const activeServiceTab = (searchParams.get("service") as ServiceType) || "All";

  const tabs: { key: ServiceType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: "All", label: "All", icon: Globe3DIcon },
    { key: "Homes", label: "Homes", icon: Homes3DIcon },
    { key: "Experiences", label: "Experiences", icon: Experiences3DIcon },
    { key: "Services", label: "Services", icon: Services3DIcon }
  ];

  const handleServiceTabChange = (service: ServiceType) => {
    const params = new URLSearchParams(searchParams.toString());
    if (service === "All") {
      params.delete("service");
    } else {
      params.set("service", service);
    }
    const qs = params.toString();
    router.push(`/listings${qs ? `?${qs}` : ""}`);
  };

  const [isScrolled, setIsScrolled] = useState(false);

  // Dynamic scroll detection to keep header seamless at top and clean when scrolled
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 15);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 ${
          isScrolled
            ? "border-b-0 shadow-xs bg-white/95 dark:bg-[#0F1115]/95 backdrop-blur-md"
            : "border-b-0 shadow-none bg-white dark:bg-[#0F1115]"
        }`}
      >
        {/* Full Stretch Container (Matching Airbnb Widescreen Layout) */}
        <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 h-20 flex items-center justify-between gap-4">
            
            {/* 1. Left: Official Brand Logo (Light / Dark Mode variants) */}
            <Link
              href="/listings"
              className="flex items-center gap-2.5 shrink-0 group transition-transform hover:opacity-95"
              title="NeighbourNest"
            >
              <img
                src="/logo-horizontal.png"
                alt="NeighbourNest"
                className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-[1.02] duration-200 dark:hidden"
              />
              <img
                src="/logo-horizontal-dark.png"
                alt="NeighbourNest"
                className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-[1.02] duration-200 hidden dark:block"
              />
            </Link>

            {/* 2. Center: Service Switcher Tabs (All, Homes, Experiences, Services) with 3D Icons */}
            <div className="hidden md:flex items-center justify-center gap-6 lg:gap-10 select-none">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeServiceTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleServiceTabChange(tab.key)}
                    className="relative flex items-center gap-2 pb-2 group cursor-pointer focus:outline-none"
                    id={`nav-service-${tab.key.toLowerCase()}`}
                  >
                    <div className="transition-transform duration-200 group-hover:scale-110">
                      <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <span
                      className={`text-sm sm:text-[14.5px] ${
                        isActive
                          ? "font-bold text-[#E84F3A]"
                          : "font-medium text-slate-500 dark:text-[#7F8794] group-hover:text-slate-900 dark:group-hover:text-[#F5F7FA]"
                      }`}
                    >
                      {tab.label}
                    </span>

                    {/* Active tab underline */}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E84F3A] rounded-full animate-in fade-in zoom-in-90 duration-150" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3. Right: Host, Theme Switcher, Currency/Globe & User Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <Link
                href={user ? "/listings/new" : "/login?redirect=/listings/new"}
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-[#C9CED6] hover:bg-slate-100 dark:hover:bg-[#1B202A] rounded-full cursor-pointer"
              >
                <span>Become a Host</span>
              </Link>

              {/* Theme Toggle Pill Button */}
              <button
                type="button"
                suppressHydrationWarning
                onClick={toggleTheme}
                className="p-2 sm:px-3 sm:py-1.5 flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-[#2A303B] bg-slate-50 dark:bg-[#181D26] hover:bg-slate-100 dark:hover:bg-[#222934] text-slate-700 dark:text-[#C9CED6] cursor-pointer shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-[#ff385c]/40 select-none active:scale-95 transition-transform duration-100"
                title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                id="theme-toggle-btn"
                draggable={false}
              >
                <div className="relative w-4 h-4 flex items-center justify-center pointer-events-none">
                  <Sun
                    size={15}
                    className={`transition-all duration-150 transform text-amber-500 ${
                      theme === "dark"
                        ? "-rotate-90 scale-0 opacity-0"
                        : "rotate-0 scale-100 opacity-100"
                    }`}
                  />
                  <Moon
                    size={14}
                    className={`absolute transition-all duration-150 transform text-indigo-400 ${
                      theme === "dark"
                        ? "rotate-0 scale-100 opacity-100"
                        : "-rotate-90 scale-0 opacity-0"
                    }`}
                  />
                </div>
                <span suppressHydrationWarning className="hidden sm:inline text-xs font-semibold select-none">
                  {theme === "dark" ? "Dark" : "Light"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => alert("Currency: ₹ INR • Region: India")}
                className="p-2.5 text-slate-700 dark:text-[#A9B0BC] hover:bg-slate-100 dark:hover:bg-[#1B202A] rounded-full cursor-pointer hidden sm:flex items-center justify-center"
                title="Change Language & Currency"
              >
                <Globe size={17} />
              </button>

              {/* User Menu Dropdown Pill */}
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2.5 p-1.5 pl-3 border border-slate-200 dark:border-[#2A303B] hover:border-slate-300 dark:hover:border-[#3B4452] hover:shadow-md rounded-full bg-white dark:bg-[#151922] transition-[border-color,box-shadow] duration-150 cursor-pointer"
                  id="user-menu-btn"
                  aria-label="User navigation menu"
                >
                  <Menu size={16} className="text-slate-600 dark:text-[#A9B0BC]" />
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#f05a38] to-[#0e382c] text-white flex items-center justify-center font-bold text-xs shadow-2xs overflow-hidden">
                    {user ? (
                      user.photoURL ? (
                        <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        user.displayName ? user.displayName[0].toUpperCase() : "U"
                      )
                    ) : (
                      <User size={15} />
                    )}
                  </div>
                </button>

                {dropdownOpen && (
                  <div
                    className="absolute right-0 top-[calc(100%+10px)] bg-white dark:bg-[#1B202A] rounded-2xl shadow-xl border border-slate-100 dark:border-[#2A303B] min-w-[220px] overflow-hidden z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150"
                    onClick={() => setDropdownOpen(false)}
                  >
                    {user ? (
                      <>
                        <div className="px-4 py-3 border-b border-slate-100 dark:border-[#252B35]">
                          <p className="text-[11px] text-slate-400 dark:text-[#7F8794] font-medium">Signed in as</p>
                          <p className="font-semibold text-sm text-slate-800 dark:text-[#F5F7FA] truncate">
                            {user.displayName || user.email}
                          </p>
                        </div>
                        <Link
                          href="/trips"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#E84F3A] hover:bg-slate-50 dark:hover:bg-[#202631] transition-colors"
                        >
                          <CalendarCheck size={16} />
                          <span>My Trips</span>
                        </Link>
                        <Link
                          href="/listings/new"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <PlusCircle size={16} />
                          <span>Host a stay</span>
                        </Link>
                        <Link
                          href="/host/bookings"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <Calendar size={16} />
                          <span>Host Bookings</span>
                        </Link>
                        <Link
                          href="/host/calendar"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <Calendar size={16} />
                          <span>Host Calendar</span>
                        </Link>
                        <Link
                          href="/host/payouts"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <DollarSign size={16} />
                          <span>Host Payouts</span>
                        </Link>
                        <Link
                          href="/listings"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <Compass size={16} />
                          <span>Explore stays</span>
                        </Link>
                        <button
                          onClick={logout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left transition-colors cursor-pointer border-t border-slate-100 dark:border-[#252B35] mt-1"
                        >
                          <LogOut size={16} />
                          <span>Log Out</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/login"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#202631] transition-colors"
                        >
                          <LogIn size={16} />
                          <span>Log In</span>
                        </Link>
                        <Link
                          href="/signup"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#C9CED6] hover:bg-slate-50 dark:hover:bg-[#202631] dark:hover:text-[#F5F7FA] transition-colors"
                        >
                          <User size={16} />
                          <span>Sign Up</span>
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Service Switcher Row */}
          <div className="flex md:hidden items-center justify-center gap-4 pt-3 overflow-x-auto no-scrollbar pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeServiceTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleServiceTabChange(tab.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-slate-900 text-white dark:bg-[#F5F7FA] dark:text-[#0F1115]"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#181D26] dark:text-[#A9B0BC] dark:hover:bg-[#222934] dark:hover:text-[#F5F7FA]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
      </header>

      {/* Deep Search Popover Modal */}
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-20 bg-white dark:bg-[#0F1115]" />}>
      <NavbarContent />
    </Suspense>
  );
}
