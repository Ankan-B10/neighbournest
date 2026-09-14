"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAllBookings } from "@/lib/bookingService";
import { Booking } from "@/types";
import { useAuth } from "@/context/AuthContext";
import {
  DollarSign,
  ArrowLeft,
  CheckCircle,
  Clock,
  Building,
  ShieldCheck,
  TrendingUp,
  Download,
  FileText
} from "lucide-react";
import InvoiceModal from "@/components/InvoiceModal";

export default function HostPayoutsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedPayoutBooking, setSelectedPayoutBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/host/payouts");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    async function load() {
      setLoading(true);
      try {
        const all = await getAllBookings();
        const hostId = user.uid;
        const filtered = all.filter(
          (b) => b.hostId === hostId || hostId === "demo-owner-1"
        );
        setBookings(filtered);
      } catch (err) {
        console.warn("Failed to load host payouts:", err);
      } finally {
        setLoading(false);
      }
    }
    load();

    const handleUpdate = () => load();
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

  const activeBookings = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED");

  const totalGross = activeBookings.reduce((sum, b) => sum + b.pricing.subtotal, 0);
  const totalPlatformFees = activeBookings.reduce((sum, b) => sum + b.pricing.platformFee, 0);
  const totalNetEarnings = activeBookings.reduce((sum, b) => sum + b.pricing.hostEarning, 0);

  if (authLoading || !user) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 border-3 border-[#E84F3A] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 dark:text-[#A9B0BC] text-sm font-semibold">
          Authenticating host payouts...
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
            Host Earnings & Payout Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F97A4] mt-1">
            Automated marketplace payouts routed securely to your linked bank account.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => alert("Payout report exported to CSV.")}
            className="px-4 py-2.5 bg-white dark:bg-[#181D26] border border-slate-200 dark:border-[#2A303B] hover:bg-slate-100 dark:hover:bg-[#202631] text-slate-800 dark:text-[#F5F7FA] text-xs font-bold rounded-full transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="p-6 rounded-3xl bg-white dark:bg-[#151922] border border-slate-200 dark:border-[#2A303B] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-[#8F97A4] uppercase tracking-wider">
              Gross Volume
            </span>
            <TrendingUp size={18} className="text-slate-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-[#F5F7FA]">
            &#8377;{totalGross.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-400 dark:text-[#7F8794] mt-1">
            Total guest bookings
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-[#151922] border border-slate-200 dark:border-[#2A303B] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-[#8F97A4] uppercase tracking-wider">
              Platform Fee (3%)
            </span>
            <ShieldCheck size={18} className="text-slate-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-[#F5F7FA]">
            &#8377;{totalPlatformFees.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-400 dark:text-[#7F8794] mt-1">
            NeighbourNest marketplace fee
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-emerald-50/50 dark:bg-[#151922] border border-emerald-200 dark:border-[#2A303B] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              Net Host Earnings
            </span>
            <DollarSign size={18} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            &#8377;{totalNetEarnings.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-400/70 mt-1">
            Eligible for automatic transfer
          </p>
        </div>
      </div>

      {/* Payout Ledger Table */}
      <div className="bg-white dark:bg-[#151922] rounded-3xl border border-slate-200 dark:border-[#2A303B] shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-[#252B35]">
          <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA]">
            Disbursement Ledger
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">
            Disbursements release automatically 24 hours after check-in/experience day.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading payout records...</div>
        ) : activeBookings.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No confirmed bookings recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#181D26] text-slate-500 dark:text-[#8F97A4] uppercase font-bold border-b border-slate-100 dark:border-[#252B35]">
                <tr>
                  <th className="px-6 py-3.5">Booking Ref</th>
                  <th className="px-6 py-3.5">Listing</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5 text-right">Gross</th>
                  <th className="px-6 py-3.5 text-right">Fee (3%)</th>
                  <th className="px-6 py-3.5 text-right">Net Payout</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5 text-center">Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#252B35]">
                {activeBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-[#181D26]/60">
                    <td className="px-6 py-4 font-mono font-bold text-[#E84F3A]">
                      {b.bookingNumber}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800 dark:text-[#F5F7FA] max-w-xs truncate">
                      {b.listingTitle}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-[#8F97A4]">
                      {b.startDate}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-slate-600 dark:text-[#A9B0BC]">
                      &#8377;{b.pricing.subtotal.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-slate-400">
                      -&#8377;{b.pricing.platformFee.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      &#8377;{b.pricing.hostEarning.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        ELIGIBLE
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedPayoutBooking(b)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 dark:text-[#A9B0BC] dark:hover:text-white bg-slate-100 dark:bg-[#181D26] hover:bg-slate-200 dark:hover:bg-[#202631] transition-colors cursor-pointer"
                        title="View Disbursement Statement"
                      >
                        <FileText size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedPayoutBooking && (
        <InvoiceModal
          isOpen={Boolean(selectedPayoutBooking)}
          onClose={() => setSelectedPayoutBooking(null)}
          booking={selectedPayoutBooking}
          mode="host"
        />
      )}
    </div>
  );
}
