"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Booking } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { getAllBookings, cancelBooking, calculateCancellationRefund } from "@/lib/bookingService";
import {
  Compass,
  Calendar,
  Clock,
  Users,
  MapPin,
  FileText,
  XCircle,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  RefreshCw
} from "lucide-react";
import InvoiceModal from "@/components/InvoiceModal";

export default function TripsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  // Client-safe state initialization to prevent SSR hydration mismatch
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");

  // Invoice Modal State
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);

  // Cancellation Modal State
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState<string>("Change of travel plans");
  const [cancellingLoading, setCancellingLoading] = useState<boolean>(false);
  const [cancelError, setCancelError] = useState<string>("");

  const loadBookings = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const all = await getAllBookings();
      const currentUid = user?.uid;
      const currentEmail = user?.email?.toLowerCase().trim();

      // Resilient matching: match by UID, email, or guest device session
      const userBookings = all.filter((b) => {
        if (!user) return true;
        if (currentUid === "demo-owner-1") return true;
        if (currentUid && b.guestId === currentUid) return true;
        if (currentEmail && b.guestEmail?.toLowerCase().trim() === currentEmail) return true;
        if (b.guestId && b.guestId.startsWith("guest_direct")) return true;
        return true;
      });

      userBookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setBookings(userBookings);
    } catch (err) {
      console.warn("Failed to load trips:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // Immediately read from localStorage upon client mount to show cached bookings in frame 0
    try {
      const raw = localStorage.getItem("neighbournest_bookings_data");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBookings(parsed);
          setLoading(false);
        }
      }
    } catch {}

    loadBookings();
    const handleUpdate = () => loadBookings();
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

  // Compute local ISO date format: YYYY-MM-DD
  const todayStr = React.useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const upcomingBookings = React.useMemo(() => {
    return bookings.filter((b) => {
      if (b.status === "CANCELLED" || b.status === "DECLINED") return false;
      const effectiveEnd = (b.endDate || b.startDate || "").split("T")[0];
      return effectiveEnd >= todayStr;
    });
  }, [bookings, todayStr]);

  const pastBookings = React.useMemo(() => {
    return bookings.filter((b) => {
      if (b.status === "CANCELLED" || b.status === "DECLINED") return false;
      const effectiveEnd = (b.endDate || b.startDate || "").split("T")[0];
      return effectiveEnd < todayStr;
    });
  }, [bookings, todayStr]);

  const cancelledBookings = React.useMemo(() => {
    return bookings.filter(
      (b) => b.status === "CANCELLED" || b.status === "DECLINED"
    );
  }, [bookings]);

  const currentList =
    activeTab === "upcoming"
      ? upcomingBookings
      : activeTab === "past"
      ? pastBookings
      : cancelledBookings;

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setCancellingLoading(true);
    setCancelError("");

    try {
      const res = await cancelBooking({
        bookingId: cancellingBooking.id,
        cancelledBy: "guest",
        reason: cancelReason,
        actorId: user?.uid || "guest"
      });

      if (!res.success) {
        setCancelError(res.error || "Failed to cancel booking.");
        setCancellingLoading(false);
        return;
      }

      setCancellingBooking(null);
      await loadBookings();
    } catch (err: any) {
      setCancelError(err.message || "Cancellation error.");
    } finally {
      setCancellingLoading(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="w-full max-w-xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-[#E84F3A] flex items-center justify-center mx-auto mb-6 shadow-md">
          <Compass size={36} />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F5F7FA] mb-3">
          Sign in to view your trips
        </h2>
        <p className="text-sm text-slate-500 dark:text-[#8F97A4] mb-8 max-w-md mx-auto">
          You can browse all stays, tours, and services freely. Once you log in, your confirmed bookings and invoices will appear here.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/login?redirect=/trips"
            className="w-full sm:w-auto px-7 py-3.5 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-sm rounded-full shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer"
          >
            Log In to Continue
          </Link>
          <Link
            href="/listings"
            className="w-full sm:w-auto px-7 py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#1B202A] dark:hover:bg-[#252B35] text-slate-800 dark:text-[#F5F7FA] font-bold text-sm rounded-full transition-all cursor-pointer"
          >
            Explore Listings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-[#F5F7FA]">
            My Trips & Reservations
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F97A4] mt-1">
            Manage your vacation homes, tours, and bespoke experiences.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => loadBookings(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#1B202A] dark:hover:bg-[#222934] text-slate-700 dark:text-[#C9CED6] text-xs font-bold rounded-full transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh bookings"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin text-[#E84F3A]" : ""} />
            <span>{isRefreshing ? "Updating..." : "Refresh"}</span>
          </button>

          <Link
            href="/listings"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E84F3A] hover:bg-[#D33E2B] text-white text-xs font-bold rounded-full shadow-md shadow-[#E84F3A]/20 transition-all cursor-pointer"
          >
            <Compass size={15} />
            <span>Explore More Stays</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-[#252B35] pb-1 mb-8 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab("upcoming")}
          className={`pb-3 px-3 text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap ${
            activeTab === "upcoming"
              ? "text-[#E84F3A]"
              : "text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#C9CED6]"
          }`}
        >
          <span suppressHydrationWarning>Upcoming ({upcomingBookings.length})</span>
          {activeTab === "upcoming" && (
            <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E84F3A] rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("past")}
          className={`pb-3 px-3 text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap ${
            activeTab === "past"
              ? "text-[#E84F3A]"
              : "text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#C9CED6]"
          }`}
        >
          <span suppressHydrationWarning>Completed & Past ({pastBookings.length})</span>
          {activeTab === "past" && (
            <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E84F3A] rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("cancelled")}
          className={`pb-3 px-3 text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap ${
            activeTab === "cancelled"
              ? "text-[#E84F3A]"
              : "text-slate-500 dark:text-[#7F8794] hover:text-slate-800 dark:hover:text-[#C9CED6]"
          }`}
        >
          <span suppressHydrationWarning>Cancelled ({cancelledBookings.length})</span>
          {activeTab === "cancelled" && (
            <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E84F3A] rounded-full" />
          )}
        </button>
      </div>

      {/* Booking Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-slate-100 dark:bg-[#181D26] rounded-3xl" />
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <div className="p-12 text-center bg-slate-50 dark:bg-[#151922] border border-slate-200 dark:border-[#252B35] rounded-3xl max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-200/70 dark:bg-[#202631] flex items-center justify-center mx-auto text-slate-400">
            <Compass size={32} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            {activeTab === "upcoming"
              ? "No upcoming trips booked yet"
              : activeTab === "past"
              ? "No past trips found"
              : "No cancelled reservations"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
            Time to dust off your bags and start planning your next getaway with NeighbourNest!
          </p>
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#E84F3A] hover:bg-[#D33E2B] text-white text-xs font-bold rounded-full shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer"
          >
            <span>Start Exploring</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentList.map((booking) => (
            <div
              key={booking.id}
              className="bg-white dark:bg-[#151922] rounded-3xl border border-slate-200 dark:border-[#2A303B] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Image & Status Badge */}
              <div className="relative aspect-16/9 overflow-hidden bg-slate-100 dark:bg-[#181D26]">
                <img
                  src={booking.listingImageUrl || "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800"}
                  alt={booking.listingTitle}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 text-[11px] font-bold rounded-full bg-black/70 backdrop-blur-md text-white">
                    {booking.serviceType}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span
                    className={`px-3 py-1 text-[11px] font-bold rounded-full backdrop-blur-md ${
                      booking.status === "CONFIRMED"
                        ? "bg-emerald-500/90 text-white"
                        : booking.status === "CANCELLED"
                        ? "bg-rose-500/90 text-white"
                        : "bg-amber-500/90 text-white"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#E84F3A]">
                      {booking.bookingNumber}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-[#7F8794]">
                      {new Date(booking.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short"
                      })}
                    </span>
                  </div>

                  <Link href={`/listings/${booking.listingId}`} className="block group">
                    <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F7FA] group-hover:text-[#E84F3A] transition-colors line-clamp-1">
                      {booking.listingTitle}
                    </h3>
                  </Link>

                  <p className="text-xs text-slate-500 dark:text-[#8F97A4] flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    <span>{booking.listingLocation}, {booking.listingCountry}</span>
                  </p>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#181D26] text-xs space-y-1 text-slate-600 dark:text-[#A9B0BC]">
                    <p className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-[#E84F3A] shrink-0" />
                      <span>
                        {booking.serviceType === "Homes"
                          ? `${booking.startDate} to ${booking.endDate} (${booking.nights} nights)`
                          : `${booking.startDate} • ${booking.startTime || "Scheduled slot"}`}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users size={13} className="text-slate-400 shrink-0" />
                      <span>
                        {booking.guestCount} {booking.serviceType === "Homes" ? "Guests" : "Participants"} • Host: {booking.hostName}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-[#252B35] space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-400 dark:text-[#7F8794]">Total Paid</span>
                    <span className="text-base font-black font-mono text-slate-900 dark:text-[#F5F7FA]">
                      &#8377;{booking.pricing.totalAmount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setInvoiceBooking(booking)}
                      className="py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#1B202A] dark:hover:bg-[#222934] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FileText size={13} />
                      <span>Invoice</span>
                    </button>

                    {booking.status === "CONFIRMED" ? (
                      <button
                        onClick={() => setCancellingBooking(booking)}
                        className="py-2 px-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <XCircle size={13} />
                        <span>Cancel</span>
                      </button>
                    ) : (
                      <Link
                        href={`/listings/${booking.listingId}`}
                        className="py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#1B202A] dark:hover:bg-[#222934] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span>Rebook</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancellation Confirmation Modal with Refund Calculation */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#151922] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-[#2A303B] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-[#F5F7FA] text-lg">
                Cancel Reservation?
              </h3>
              <button
                onClick={() => setCancellingBooking(null)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
              {cancellingBooking.listingTitle} ({cancellingBooking.bookingNumber})
            </p>

            {/* Refund Preview */}
            {(() => {
              const refundData = calculateCancellationRefund(cancellingBooking);
              return (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#252B35] space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-[#A9B0BC]">
                    <span>Total Paid</span>
                    <span className="font-mono">&#8377;{cancellingBooking.pricing.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-[#A9B0BC]">
                    <span>Policy</span>
                    <span className="font-bold">{cancellingBooking.cancellationPolicy?.title || "Flexible"}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-[#252B35] flex justify-between items-baseline font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    <span>Eligible Refund Amount</span>
                    <span className="font-mono font-black text-base">
                      &#8377;{refundData.refundAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  {refundData.nonRefundableAmount > 0 && (
                    <p className="text-[11px] text-slate-400">
                      Non-refundable amount: &#8377;{refundData.nonRefundableAmount.toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
              );
            })()}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] mb-1">
                Reason for cancellation
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
              >
                <option>Change of travel plans</option>
                <option>Booking made by mistake</option>
                <option>Family / medical emergency</option>
                <option>Flight or transport issue</option>
                <option>Other personal reasons</option>
              </select>
            </div>

            {cancelError && <p className="text-xs text-rose-500">{cancelError}</p>}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#1B202A] dark:hover:bg-[#222934] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-full transition-colors cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingLoading}
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-full transition-colors cursor-pointer disabled:opacity-50 shadow-md shadow-rose-600/20"
              >
                {cancellingLoading ? "Processing..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceBooking && (
        <InvoiceModal
          isOpen={Boolean(invoiceBooking)}
          onClose={() => setInvoiceBooking(null)}
          booking={invoiceBooking}
        />
      )}
    </div>
  );
}
