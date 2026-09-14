"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Booking } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { getAllBookings, cancelBooking } from "@/lib/bookingService";
import {
  Calendar,
  Users,
  CheckCircle,
  XCircle,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  FileText,
  MessageSquare
} from "lucide-react";
import InvoiceModal from "@/components/InvoiceModal";

export default function HostBookingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [selectedInvoiceBooking, setSelectedInvoiceBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/host/bookings");
    }
  }, [user, authLoading, router]);

  const loadHostBookings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const all = await getAllBookings();
      const hostId = user.uid;
      const filtered = all.filter(
        (b) => b.hostId === hostId || hostId === "demo-owner-1"
      );
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setBookings(filtered);
    } catch (e) {
      console.warn("Failed to load host bookings:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostBookings();
    const handleUpdate = () => loadHostBookings();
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
  }, [user]);

  const filteredList =
    activeFilter === "ALL"
      ? bookings
      : bookings.filter((b) => b.status === activeFilter);

  const handleHostCancel = async (booking: Booking) => {
    if (!confirm(`Are you sure you want to cancel booking ${booking.bookingNumber}? The guest will receive a 100% full refund.`)) return;

    try {
      await cancelBooking({
        bookingId: booking.id,
        cancelledBy: "host",
        reason: "Host requested cancellation",
        actorId: user?.uid || "host"
      });
      await loadHostBookings();
    } catch (e: any) {
      alert("Host cancellation error: " + e.message);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 border-3 border-[#E84F3A] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 dark:text-[#A9B0BC] text-sm font-semibold">
          Authenticating host portal...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-8 sm:py-12">
      {/* Header & Subnav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold text-[#E84F3A] uppercase tracking-wider">
            Host Management
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-[#F5F7FA]">
            Reservations & Guests
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F97A4] mt-1">
            Review guest check-ins, approve requests, and manage earnings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/host/calendar"
            className="px-4 py-2.5 bg-white dark:bg-[#181D26] border border-slate-200 dark:border-[#2A303B] hover:bg-slate-100 dark:hover:bg-[#202631] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-full transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Calendar size={15} className="text-[#E84F3A]" />
            <span>Calendar</span>
          </Link>
          <Link
            href="/host/payouts"
            className="px-4 py-2.5 bg-white dark:bg-[#181D26] border border-slate-200 dark:border-[#2A303B] hover:bg-slate-100 dark:hover:bg-[#202631] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-full transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <DollarSign size={15} className="text-emerald-500" />
            <span>Payouts</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#252B35] pb-2 mb-8 overflow-x-auto no-scrollbar">
        {["ALL", "CONFIRMED", "COMPLETED", "CANCELLED"].map((filterKey) => (
          <button
            key={filterKey}
            onClick={() => setActiveFilter(filterKey)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeFilter === filterKey
                ? "bg-slate-900 text-white dark:bg-[#F5F7FA] dark:text-[#0F1115]"
                : "text-slate-500 dark:text-[#7F8794] hover:bg-slate-100 dark:hover:bg-[#181D26]"
            }`}
          >
            {filterKey === "ALL" ? `All Reservations (${bookings.length})` : filterKey}
          </button>
        ))}
      </div>

      {/* Booking List Table / Cards */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 bg-slate-100 dark:bg-[#181D26] rounded-2xl" />
          ))}
        </div>
      ) : filteredList.length === 0 ? (
        <div className="p-12 text-center bg-slate-50 dark:bg-[#151922] border border-slate-200 dark:border-[#252B35] rounded-3xl max-w-xl mx-auto space-y-3">
          <Calendar size={32} className="mx-auto text-slate-400" />
          <h3 className="font-bold text-slate-800 dark:text-[#F5F7FA] text-lg">
            No reservations found
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
            When guests reserve your stays or experiences, they will show up here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredList.map((b) => (
            <div
              key={b.id}
              className="p-5 rounded-3xl bg-white dark:bg-[#151922] border border-slate-200 dark:border-[#2A303B] shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              {/* Left Column: Listing & Guest info */}
              <div className="flex items-start gap-4">
                <img
                  src={b.listingImageUrl || "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=300"}
                  alt={b.listingTitle}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#E84F3A]">
                      {b.bookingNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : b.status === "CANCELLED"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                          : "bg-slate-100 text-slate-700 dark:bg-[#202631] dark:text-[#A9B0BC]"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 dark:text-[#F5F7FA] text-sm sm:text-base line-clamp-1">
                    {b.listingTitle}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-[#A9B0BC]">
                    Guest: <strong>{b.guestName}</strong> ({b.guestEmail || b.guestPhone || "No email"})
                  </p>

                  <p className="text-xs text-slate-500 dark:text-[#8F97A4] flex items-center gap-2">
                    <span>
                      {b.serviceType === "Homes"
                        ? `📅 ${b.startDate} to ${b.endDate} (${b.nights} nights)`
                        : `📅 ${b.startDate} at ${b.startTime || "Slot"}`}
                    </span>
                    <span>• {b.guestCount} {b.serviceType === "Homes" ? "Guests" : "Participants"}</span>
                  </p>
                </div>
              </div>

              {/* Right Column: Earnings & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-[#252B35]">
                <div className="text-left sm:text-right">
                  <span className="text-[11px] text-slate-400 dark:text-[#7F8794]">Your Net Payout</span>
                  <p className="font-mono font-black text-lg text-emerald-600 dark:text-emerald-400">
                    &#8377;{b.pricing.hostEarning.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Gross: &#8377;{b.pricing.subtotal.toLocaleString("en-IN")} (3% platform fee)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedInvoiceBooking(b)}
                    className="p-2.5 text-slate-600 hover:text-slate-900 dark:text-[#A9B0BC] dark:hover:text-white bg-slate-100 dark:bg-[#181D26] rounded-xl hover:bg-slate-200 dark:hover:bg-[#202631] transition-colors cursor-pointer"
                    title="View Invoice"
                  >
                    <FileText size={16} />
                  </button>

                  {b.status === "CONFIRMED" && (
                    <button
                      onClick={() => handleHostCancel(b)}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel & Refund
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedInvoiceBooking && (
        <InvoiceModal
          isOpen={Boolean(selectedInvoiceBooking)}
          onClose={() => setSelectedInvoiceBooking(null)}
          booking={selectedInvoiceBooking}
          mode="host"
        />
      )}
    </div>
  );
}
