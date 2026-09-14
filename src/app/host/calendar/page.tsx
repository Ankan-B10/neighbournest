"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getListings } from "@/lib/listingsService";
import { getAllBookings, getBlockedDates, toggleHostDateBlock } from "@/lib/bookingService";
import { Listing, Booking } from "@/types";
import { useAuth } from "@/context/AuthContext";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft
} from "lucide-react";

export default function HostCalendarPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [selectedListingId, setSelectedListingId] = useState<string>("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Month navigation
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(8); // September (0-indexed: 8)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/host/calendar");
      return;
    }

    async function init() {
      setLoading(true);
      try {
        const allListings = await getListings();
        setListings(allListings);
        if (allListings.length > 0) {
          // Select srv-5 or first listing
          const match = allListings.find((l) => l.id === "srv-5") || allListings[0];
          setSelectedListingId(match.id);
        }
      } catch (err) {
        console.warn("Failed to load listings:", err);
      } finally {
        setLoading(false);
      }
    }
    if (user) {
      init();
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!selectedListingId) return;
    async function loadData() {
      const allBks = await getAllBookings();
      const listingBks = allBks.filter(
        (b) => b.listingId === selectedListingId && b.status !== "CANCELLED"
      );
      setBookings(listingBks);
      const blk = await getBlockedDates(selectedListingId);
      setBlockedDates(blk);
    }
    loadData();

    const handleUpdate = () => loadData();
    window.addEventListener("neighbournest_bookings_updated", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    document.addEventListener("visibilitychange", handleUpdate);
    return () => {
      window.removeEventListener("neighbournest_bookings_updated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
      document.removeEventListener("visibilitychange", handleUpdate);
    };
  }, [selectedListingId]);

  const activeListing = listings.find((l) => l.id === selectedListingId);

  // Month days calculation
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((prev) => prev - 1);
    } else {
      setCurrentMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((prev) => prev + 1);
    } else {
      setCurrentMonth((prev) => prev + 1);
    }
  };

  const handleToggleBlock = async (dateStr: string) => {
    if (!selectedListingId) return;
    // Don't allow blocking if already booked
    const isBooked = bookings.some((b) => {
      if (b.serviceType === "Homes") {
        return dateStr >= b.startDate && dateStr < (b.endDate || b.startDate);
      }
      return b.startDate === dateStr;
    });

    if (isBooked) {
      alert("This date has a confirmed guest reservation and cannot be blocked.");
      return;
    }

    const updated = await toggleHostDateBlock(selectedListingId, dateStr);
    setBlockedDates([...updated]);
  };

  if (authLoading || !user) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 border-3 border-[#E84F3A] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 dark:text-[#A9B0BC] text-sm font-semibold">
          Authenticating host calendar...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/host/bookings"
              className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-[#7F8794] dark:hover:text-white flex items-center gap-1"
            >
              <ArrowLeft size={14} />
              <span>Back to Reservations</span>
            </Link>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-[#F5F7FA]">
            Host Availability Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F97A4] mt-1">
            Click any open date to block or unblock your property from receiving bookings.
          </p>
        </div>

        {/* Listing Selector Dropdown */}
        <div className="w-full sm:w-80">
          <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
            Select Listing
          </label>
          <select
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
          >
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                [{l.serviceType || "Homes"}] {l.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Calendar Card */}
      <div className="bg-white dark:bg-[#151922] rounded-3xl border border-slate-200 dark:border-[#2A303B] shadow-sm p-6 sm:p-8">
        {/* Month Bar */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-100 dark:border-[#252B35]">
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#F5F7FA]">
            {monthNames[currentMonth]} {currentYear}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-full border border-slate-200 dark:border-[#2B323D] hover:bg-slate-100 dark:hover:bg-[#181D26] text-slate-700 dark:text-[#C9CED6] cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-full border border-slate-200 dark:border-[#2B323D] hover:bg-slate-100 dark:hover:bg-[#181D26] text-slate-700 dark:text-[#C9CED6] cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 py-4 text-xs font-semibold text-slate-600 dark:text-[#A9B0BC] border-b border-slate-100 dark:border-[#252B35] overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span>Available (Open for booking)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500" />
            <span>Booked (Guest reservation)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-800 dark:bg-slate-500" />
            <span>Blocked by Host</span>
          </div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2 pt-6">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((dayName) => (
            <div
              key={dayName}
              className="text-center text-xs font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider py-1 select-none"
            >
              {dayName}
            </div>
          ))}

          {/* Empty cells before month start */}
          {Array.from({ length: firstDayIndex }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-2xl bg-transparent" />
          ))}

          {/* Days of Month */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${currentYear}-${(currentMonth + 1).toString().padStart(2, "0")}-${dayNum.toString().padStart(2, "0")}`;

            // Check if date has booking
            const matchingBookings = bookings.filter((b) => {
              if (b.serviceType === "Homes") {
                return dateStr >= b.startDate && dateStr < (b.endDate || b.startDate);
              }
              return b.startDate === dateStr;
            });
            const isBooked = matchingBookings.length > 0;
            const isBlocked = blockedDates.includes(dateStr);

            return (
              <button
                key={dateStr}
                onClick={() => handleToggleBlock(dateStr)}
                className={`h-20 sm:h-24 p-2 sm:p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer group ${
                  isBooked
                    ? "border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200"
                    : isBlocked
                    ? "border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#1C222C] text-slate-500 dark:text-slate-400"
                    : "border-slate-200 dark:border-[#252B35] hover:border-[#E84F3A] bg-white dark:bg-[#181D26] text-slate-800 dark:text-[#F5F7FA]"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs sm:text-sm">{dayNum}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isBooked
                        ? "bg-rose-500"
                        : isBlocked
                        ? "bg-slate-700 dark:bg-slate-400"
                        : "bg-emerald-500"
                    }`}
                  />
                </div>

                <div className="text-[10px] sm:text-[11px] font-medium truncate w-full">
                  {isBooked ? (
                    <span className="text-rose-600 dark:text-rose-400 font-bold block truncate">
                      {matchingBookings[0].guestName}
                    </span>
                  ) : isBlocked ? (
                    <span className="text-slate-400">Blocked</span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      Click to block
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
