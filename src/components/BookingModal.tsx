"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Listing,
  Booking,
  BookingHold,
  PriceSnapshot,
  BookingAddon,
  TimeSlot,
  DayAvailability
} from "@/types";
import { useAuth } from "@/context/AuthContext";
import {
  calculateAuthoritativeQuote,
  BUILT_IN_COUPONS
} from "@/lib/priceEngine";
import {
  createBookingHold,
  createBooking,
  HOLD_DURATION_MINUTES
} from "@/lib/bookingService";
import {
  X,
  Calendar,
  Clock,
  Users,
  Tag,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Smartphone,
  Building,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  FileText,
  MessageSquare,
  Compass,
  Check
} from "lucide-react";
import InvoiceModal from "./InvoiceModal";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing;
}

export default function BookingModal({ isOpen, onClose, listing }: BookingModalProps) {
  const router = useRouter();
  const { user } = useAuth();

  // Wizard Steps: 1: Selection -> 2: Guest Details -> 3: Payment -> 4: Confirmed
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const tomorrowStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }, []);

  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(tomorrowStr);
  const [selectedSlot, setSelectedSlot] = useState<string>("17:30");
  const [guestCount, setGuestCount] = useState<number>(2);
  const [couponInput, setCouponInput] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string>("");

  // Guest details
  const [guestName, setGuestName] = useState<string>("");
  const [guestEmail, setGuestEmail] = useState<string>("");
  const [guestPhone, setGuestPhone] = useState<string>("");
  const [specialRequests, setSpecialRequests] = useState<string>("");

  // Pre-fill user data when user changes
  useEffect(() => {
    if (user) {
      if (!guestName && user.displayName) setGuestName(user.displayName);
      if (!guestEmail && user.email) setGuestEmail(user.email);
    }
  }, [user]);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "NET_BANKING">("UPI");
  const [upiId, setUpiId] = useState<string>("ankan@okhdfcbank");
  const [cardNumber, setCardNumber] = useState<string>("4532 •••• •••• 8921");
  const [bankName, setBankName] = useState<string>("HDFC Bank");

  // Add-ons for Services / Experiences
  const defaultAddons = useMemo<BookingAddon[]>(() => {
    if (listing.serviceType === "Services") {
      return [
        { id: "addon-drone", name: "Drone 4K Aerial Coverage", price: 1500, selected: false },
        { id: "addon-express", name: "24-Hour Express Color Grading & Delivery", price: 800, selected: false },
        { id: "addon-time", name: "Extra 30-Minute Shoot Extension", price: 1200, selected: false }
      ];
    }
    if (listing.serviceType === "Experiences") {
      return [
        { id: "addon-photo", name: "GoPro 4K Underwater Photo/Video Package", price: 900, selected: false },
        { id: "addon-transport", name: "Hotel Pick-up & Drop-off (AC Cab)", price: 1200, selected: false }
      ];
    }
    return [
      { id: "addon-breakfast", name: "Gourmet Organic Farm Breakfast", price: 650, selected: false },
      { id: "addon-airport", name: "Airport Private Transfer", price: 1800, selected: false }
    ];
  }, [listing.serviceType]);

  const [addons, setAddons] = useState<BookingAddon[]>(defaultAddons);

  // Available slots for the day
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);

  // Active 10-Minute Hold State
  const [activeHold, setActiveHold] = useState<BookingHold | null>(null);
  const [holdTimeRemaining, setHoldTimeRemaining] = useState<number>(HOLD_DURATION_MINUTES * 60);

  // Confirmed Booking Result
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState<boolean>(false);

  // Processing & Errors
  const [processing, setProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Fetch live availability slots when date changes
  useEffect(() => {
    if (!isOpen || !listing.id) return;
    setLoadingSlots(true);
    fetch(`/api/listings/${listing.id}/availability?date=${startDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.slots) {
          setAvailableSlots(data.data.slots);
          const firstAvailable = data.data.slots.find((s: TimeSlot) => s.isAvailable);
          if (firstAvailable) {
            setSelectedSlot(firstAvailable.startTime);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSlots(false));
  }, [isOpen, listing.id, startDate]);

  // Live Price Calculation
  const quote: PriceSnapshot = useMemo(() => {
    return calculateAuthoritativeQuote({
      listingPrice: listing.price,
      serviceType: listing.serviceType || "Homes",
      category: listing.category,
      startDate,
      endDate: listing.serviceType === "Homes" ? endDate : undefined,
      guestCount,
      selectedAddons: addons.filter((a) => a.selected),
      couponCode: appliedCoupon || undefined
    });
  }, [listing, startDate, endDate, guestCount, addons, appliedCoupon]);

  // Hold Countdown Timer
  useEffect(() => {
    if (!activeHold) return;
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const expires = new Date(activeHold.expiresAt).getTime();
      const remainingSecs = Math.max(0, Math.floor((expires - now) / 1000));
      setHoldTimeRemaining(remainingSecs);

      if (remainingSecs <= 0) {
        clearInterval(interval);
        setErrorMsg("Your 10-minute reservation hold has expired. Please select a time slot again.");
        setActiveHold(null);
        setStep(1);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeHold]);

  if (!isOpen) return null;

  const toggleAddon = (id: string) => {
    setAddons((prev) =>
      prev.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a))
    );
  };

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) return;
    const match = BUILT_IN_COUPONS[code];
    if (!match || !match.active) {
      setCouponError("Invalid coupon code. Try FIRSTBOOKING or WELCOME100.");
      return;
    }
    if (quote.subtotal < match.minimumAmount) {
      setCouponError(`Minimum booking amount for ${code} is ₹${match.minimumAmount.toLocaleString("en-IN")}.`);
      return;
    }
    setAppliedCoupon(code);
    setCouponError("");
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  // Step 1 -> Step 2
  const handleProceedToDetails = () => {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing.id}?reserve=true`)}`);
      return;
    }
    if (listing.serviceType === "Homes" && startDate >= endDate) {
      setErrorMsg("Check-out date must be after check-in date.");
      return;
    }
    setErrorMsg("");
    setStep(2);
  };

  // Step 2 -> Step 3 (Lock temporary 10-minute hold!)
  const handleCreateHoldAndProceedToPayment = async () => {
    if (!guestName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!guestEmail.trim()) {
      setErrorMsg("Please enter your email address.");
      return;
    }
    if (!guestPhone.trim()) {
      setErrorMsg("Please enter your phone number.");
      return;
    }

    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing.id}?reserve=true`)}`);
      return;
    }

    setProcessing(true);
    setErrorMsg("");

    try {
      const activeGuestId = user.uid;
      const holdRes = await createBookingHold({
        listingId: listing.id,
        guestId: activeGuestId,
        startDate,
        endDate: listing.serviceType === "Homes" ? endDate : undefined,
        startTime: listing.serviceType !== "Homes" ? selectedSlot : undefined,
        quantity: guestCount
      });

      if (!holdRes.success || !holdRes.hold) {
        setErrorMsg(holdRes.error || "This time slot or date was just booked by another guest. Please choose another.");
        setProcessing(false);
        setStep(1);
        return;
      }

      setActiveHold(holdRes.hold);
      setHoldTimeRemaining(HOLD_DURATION_MINUTES * 60);
      setStep(3);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create reservation hold.");
    } finally {
      setProcessing(false);
    }
  };

  // Step 3 -> Step 4 (Confirm Payment Server-side)
  const handleConfirmPaymentAndBook = async () => {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing.id}?reserve=true`)}`);
      return;
    }

    setProcessing(true);
    setErrorMsg("");

    try {
      const activeGuestId = user.uid;
      const simPaymentRef = `PAY_${paymentMethod}_${Date.now()}`;

      const res = await createBooking({
        listingId: listing.id,
        guestId: activeGuestId,
        guestName,
        guestEmail,
        guestPhone,
        startDate,
        endDate: listing.serviceType === "Homes" ? endDate : undefined,
        startTime: listing.serviceType !== "Homes" ? selectedSlot : undefined,
        guestCount,
        selectedAddons: addons.filter((a) => a.selected),
        couponCode: appliedCoupon || undefined,
        specialRequests,
        holdId: activeHold?.id,
        paymentMethod,
        paymentReference: simPaymentRef
      });

      if (!res.success || !res.booking) {
        setErrorMsg(res.error || "Booking failed. Please try again.");
        setProcessing(false);
        return;
      }

      setConfirmedBooking(res.booking);
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err.message || "Payment confirmation error.");
    } finally {
      setProcessing(false);
    }
  };

  const formatHoldTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
        <div
          className="relative w-full max-w-xl bg-white dark:bg-[#151922] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-[#2A303B] overflow-hidden max-h-[92vh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-[#252B35] bg-slate-50/70 dark:bg-[#181D26]/70 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#E84F3A] uppercase tracking-wider">
                {step === 1 && "Step 1 of 3 • Select Details"}
                {step === 2 && "Step 2 of 3 • Guest Information"}
                {step === 3 && "Step 3 of 3 • Confirm & Pay"}
                {step === 4 && "Reservation Confirmed"}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-[#F5F7FA] rounded-full hover:bg-slate-200/60 dark:hover:bg-[#202631] transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Hold Countdown Banner (Step 3) */}
          {step === 3 && activeHold && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/50 px-6 py-2.5 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
              <div className="flex items-center gap-2">
                <Clock size={16} className="animate-pulse text-amber-600 dark:text-amber-400" />
                <span>Temporary reservation held for you</span>
              </div>
              <span className="font-mono font-black text-sm bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 rounded-md">
                {formatHoldTimer(holdTimeRemaining)}
              </span>
            </div>
          )}

          {/* Scrollable Content */}
          <div className="overflow-y-auto flex-1 p-6 space-y-6">
            {errorMsg && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle size={17} className="shrink-0 text-rose-600 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Listing Summary Snippet */}
            <div className="flex gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#181D26] border border-slate-200/80 dark:border-[#252B35]">
              <img
                src={listing.imageUrl || (listing.images && listing.images[0]) || "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=300"}
                alt={listing.title}
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-bold text-[#E84F3A] uppercase tracking-wider">
                  {listing.serviceType || "Homes"}
                </span>
                <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-[#F5F7FA] line-clamp-1">
                  {listing.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4] line-clamp-1 mt-0.5">
                  {listing.location}, {listing.country}
                </p>
                <p className="text-xs font-bold text-slate-800 dark:text-[#D5DAE1] mt-1">
                  &#8377;{Number(listing.price).toLocaleString("en-IN")}{" "}
                  <span className="font-normal text-slate-500 dark:text-[#8F97A4]">
                    / {listing.serviceType === "Experiences" ? "person" : listing.serviceType === "Services" ? "service" : "night"}
                  </span>
                </p>
              </div>
            </div>

            {!user && (
              <div className="mb-5 p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Please log in to complete your reservation.</span>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing.id}?reserve=true`)}`)}
                  className="px-3.5 py-1.5 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold rounded-xl cursor-pointer transition-colors whitespace-nowrap"
                >
                  Log In
                </button>
              </div>
            )}

            {/* STEP 1: Date, Time, Guests, Add-ons */}
            {step === 1 && (
              <div className="space-y-5">
                {/* 1. Date Selection */}
                {listing.serviceType === "Homes" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
                        Check-in
                      </label>
                      <input
                        type="date"
                        min={todayStr}
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
                        Check-out
                      </label>
                      <input
                        type="date"
                        min={startDate}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
                      Select Date
                    </label>
                    <input
                      type="date"
                      min={todayStr}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    />
                  </div>
                )}

                {/* 2. Time Slot Selection for Experiences & Services */}
                {listing.serviceType !== "Homes" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                      Select Time Slot
                    </label>
                    {loadingSlots ? (
                      <div className="h-14 flex items-center justify-center text-xs text-slate-400">
                        Checking slot availability...
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        {availableSlots.map((slot) => {
                          const isSelected = selectedSlot === slot.startTime;
                          return (
                            <button
                              type="button"
                              key={slot.id}
                              disabled={!slot.isAvailable}
                              onClick={() => setSelectedSlot(slot.startTime)}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#E84F3A] bg-[#E84F3A]/10 text-[#E84F3A] font-bold shadow-xs"
                                  : slot.isAvailable
                                  ? "border-slate-200 dark:border-[#2B323D] hover:border-slate-300 dark:hover:border-[#3B4452] bg-white dark:bg-[#181D26] text-slate-800 dark:text-[#C9CED6]"
                                  : "opacity-40 border-slate-100 dark:border-[#202631] cursor-not-allowed bg-slate-50 dark:bg-[#151922] text-slate-400"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold">{slot.startTime}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#252C37] text-slate-600 dark:text-[#8F97A4]">
                                  {slot.isAvailable ? `${slot.availableCapacity} spots left` : "Booked"}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-[#8F97A4] mt-0.5">
                                {slot.label}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Guests / Participants Counter */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
                    {listing.serviceType === "Homes" ? "Number of Guests" : "Participants / People"}
                  </label>
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26]">
                    <div className="text-xs text-slate-600 dark:text-[#A9B0BC]">
                      Capacity: up to {listing.guestCount || 4}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setGuestCount((prev) => Math.max(1, prev - 1))}
                        disabled={guestCount <= 1}
                        className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2B323D] flex items-center justify-center font-bold text-slate-700 dark:text-[#C9CED6] hover:bg-slate-100 dark:hover:bg-[#202631] disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm text-slate-900 dark:text-[#F5F7FA] w-4 text-center">
                        {guestCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setGuestCount((prev) => Math.min(listing.guestCount || 8, prev + 1))}
                        disabled={guestCount >= (listing.guestCount || 8)}
                        className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#2B323D] flex items-center justify-center font-bold text-slate-700 dark:text-[#C9CED6] hover:bg-slate-100 dark:hover:bg-[#202631] disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Optional Service Add-ons */}
                {addons.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                      Recommended Experience Add-ons
                    </label>
                    <div className="space-y-2">
                      {addons.map((addon) => (
                        <div
                          key={addon.id}
                          onClick={() => toggleAddon(addon.id)}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            addon.selected
                              ? "border-[#E84F3A] bg-[#E84F3A]/5 dark:bg-[#E84F3A]/10"
                              : "border-slate-200 dark:border-[#2B323D] hover:bg-slate-50 dark:hover:bg-[#181D26]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-4 h-4 rounded-sm border flex items-center justify-center ${
                                addon.selected
                                  ? "bg-[#E84F3A] border-[#E84F3A] text-white"
                                  : "border-slate-300 dark:border-slate-600"
                              }`}
                            >
                              {addon.selected && <Check size={12} />}
                            </div>
                            <span className="text-xs font-medium text-slate-800 dark:text-[#F5F7FA]">
                              {addon.name}
                            </span>
                          </div>
                          <span className="text-xs font-bold font-mono text-slate-900 dark:text-[#C9CED6]">
                            +&#8377;{addon.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. Coupon Section */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#181D26] border border-slate-200/80 dark:border-[#252B35]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Tag size={15} className="text-[#E84F3A]" />
                    <span className="text-xs font-bold text-slate-800 dark:text-[#F5F7FA]">
                      Have a Promo / Coupon Code?
                    </span>
                  </div>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 px-3 py-2 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      <span>
                        Applied: <strong className="font-mono">{appliedCoupon}</strong> (-&#8377;{quote.discountAmount.toLocaleString("en-IN")})
                      </span>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-xs font-bold underline hover:text-emerald-900 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. FIRSTBOOKING or WELCOME100"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#151922] text-slate-900 dark:text-[#F5F7FA] text-xs font-mono uppercase focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        className="px-4 py-2 bg-slate-900 dark:bg-[#F5F7FA] text-white dark:text-[#0F1115] text-xs font-bold rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {couponError && <p className="text-[11px] text-rose-500 mt-1">{couponError}</p>}
                </div>

                {/* 6. Price Breakdown Summary Card */}
                <div className="border border-slate-200 dark:border-[#252B35] rounded-2xl p-4 bg-slate-50/50 dark:bg-[#181D26]/50 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-[#A9B0BC]">
                    <span>{quote.unitDescription}</span>
                    <span className="font-mono">&#8377;{quote.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {quote.addonsTotal > 0 && (
                    <div className="flex justify-between text-slate-600 dark:text-[#A9B0BC]">
                      <span>Experience Add-ons</span>
                      <span className="font-mono">+&#8377;{quote.addonsTotal.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {quote.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Discount ({quote.couponCode})</span>
                      <span className="font-mono">-&#8377;{quote.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                    <span>Service Fee (5%)</span>
                    <span className="font-mono">&#8377;{quote.serviceFee.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                    <span>Taxes & GST ({quote.taxRatePercent}%)</span>
                    <span className="font-mono">&#8377;{quote.taxAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-[#252B35] flex justify-between items-baseline text-base font-black text-slate-900 dark:text-[#F5F7FA]">
                    <span>Total</span>
                    <span className="text-[#E84F3A] font-mono">&#8377;{quote.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Guest Details & Special Requests */}
            {step === 2 && (
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                  Primary Guest Contact Information
                </h4>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@domain.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                    Special Requests or Dietary / Arrival Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Let your host know about arrival time, equipment requests, or preferences..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#252B35] text-xs text-slate-500 dark:text-[#8F97A4] space-y-1">
                  <div className="font-bold text-slate-700 dark:text-[#C9CED6] flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-emerald-500" />
                    <span>Instant Booking Guarantee</span>
                  </div>
                  <p>
                    Proceeding will temporarily hold this inventory for <strong>10 minutes</strong> while you complete payment.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: Payment Method & Hold Confirmation */}
            {step === 3 && (
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                  Select Payment Method
                </h4>

                <div className="space-y-2.5">
                  {/* UPI */}
                  <label
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      paymentMethod === "UPI"
                        ? "border-[#E84F3A] bg-[#E84F3A]/5 dark:bg-[#E84F3A]/10"
                        : "border-slate-200 dark:border-[#2B323D] hover:bg-slate-50 dark:hover:bg-[#181D26]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "UPI"}
                        onChange={() => setPaymentMethod("UPI")}
                        className="text-[#E84F3A] focus:ring-[#E84F3A]"
                      />
                      <Smartphone size={18} className="text-[#E84F3A]" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA]">
                          UPI (Google Pay, PhonePe, Paytm)
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#8F97A4]">Instant verified transfer</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#C9CED6]">
                      0% fee
                    </span>
                  </label>

                  {/* Cards */}
                  <label
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      paymentMethod === "CARD"
                        ? "border-[#E84F3A] bg-[#E84F3A]/5 dark:bg-[#E84F3A]/10"
                        : "border-slate-200 dark:border-[#2B323D] hover:bg-slate-50 dark:hover:bg-[#181D26]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "CARD"}
                        onChange={() => setPaymentMethod("CARD")}
                        className="text-[#E84F3A] focus:ring-[#E84F3A]"
                      />
                      <CreditCard size={18} className="text-indigo-500" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA]">
                          Credit / Debit Card
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#8F97A4]">Visa, Mastercard, RuPay</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#C9CED6]">
                      Secure
                    </span>
                  </label>

                  {/* Net Banking */}
                  <label
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      paymentMethod === "NET_BANKING"
                        ? "border-[#E84F3A] bg-[#E84F3A]/5 dark:bg-[#E84F3A]/10"
                        : "border-slate-200 dark:border-[#2B323D] hover:bg-slate-50 dark:hover:bg-[#181D26]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "NET_BANKING"}
                        onChange={() => setPaymentMethod("NET_BANKING")}
                        className="text-[#E84F3A] focus:ring-[#E84F3A]"
                      />
                      <Building size={18} className="text-amber-500" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA]">Net Banking</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#8F97A4]">All Indian Major Banks</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#C9CED6]">
                      Instant
                    </span>
                  </label>
                </div>

                {/* Simulated payment detail inputs */}
                {paymentMethod === "UPI" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                      UPI ID
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    />
                  </div>
                )}
                {paymentMethod === "CARD" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    />
                  </div>
                )}
                {paymentMethod === "NET_BANKING" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1">
                      Select Bank
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#181D26] text-slate-900 dark:text-[#F5F7FA] text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#E84F3A]/40"
                    >
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>State Bank of India</option>
                      <option>Axis Bank</option>
                      <option>Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {/* Final Total Review */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#252B35] flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-[#8F97A4]">Total Amount to Pay</p>
                    <p className="text-xs text-slate-400 dark:text-[#7F8794]">Includes all taxes & GST</p>
                  </div>
                  <span className="text-xl font-black text-[#E84F3A] font-mono">
                    &#8377;{quote.totalAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            )}

            {/* STEP 4: Success / Confirmation Screen */}
            {step === 4 && confirmedBooking && (
              <div className="py-6 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center animate-in zoom-in-50 duration-300">
                  <CheckCircle size={36} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-[#F5F7FA]">
                    Booking Confirmed!
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-1">
                    Your reservation has been secured and the host notified.
                  </p>
                </div>

                {/* Confirmation Box */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#252B35] text-left space-y-3">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-[#252B35]">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider">
                        Booking ID
                      </span>
                      <p className="font-mono font-black text-base text-[#E84F3A]">
                        {confirmedBooking.bookingNumber}
                      </p>
                    </div>
                    <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      CONFIRMED
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5">
                    <p className="font-bold text-slate-900 dark:text-[#F5F7FA] text-sm">
                      {confirmedBooking.listingTitle}
                    </p>
                    <p className="text-slate-500 dark:text-[#8F97A4]">
                      {confirmedBooking.serviceType === "Homes"
                        ? `📅 ${confirmedBooking.startDate} to ${confirmedBooking.endDate} (${confirmedBooking.nights} nights)`
                        : `📅 ${confirmedBooking.startDate} at ${confirmedBooking.startTime || "Scheduled slot"}`}
                    </p>
                    <p className="text-slate-500 dark:text-[#8F97A4]">
                      👥 {confirmedBooking.guestCount} {confirmedBooking.serviceType === "Homes" ? "Guests" : "Participants"} • Host: {confirmedBooking.hostName}
                    </p>
                    <p className="text-slate-500 dark:text-[#8F97A4]">
                      💳 Paid: &#8377;{confirmedBooking.pricing.totalAmount.toLocaleString("en-IN")} via {confirmedBooking.paymentMethod}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        window.dispatchEvent(new Event("neighbournest_bookings_updated"));
                      }
                      onClose();
                      router.push("/trips");
                    }}
                    className="flex-1 py-3 px-4 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-xs rounded-full shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Compass size={16} />
                    <span>View in My Trips</span>
                  </button>
                  <button
                    onClick={() => setShowInvoiceModal(true)}
                    className="flex-1 py-3 px-4 bg-white dark:bg-[#1B202A] border border-slate-200 dark:border-[#2A303B] hover:bg-slate-100 dark:hover:bg-[#222934] text-slate-800 dark:text-[#F5F7FA] font-bold text-xs rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <FileText size={16} />
                    <span>Download Invoice</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Footer (Steps 1, 2, 3) */}
          {step < 4 && (
            <div className="p-4 sm:p-6 border-t border-slate-100 dark:border-[#252B35] bg-white dark:bg-[#151922] flex items-center justify-between gap-3 shrink-0">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((prev) => (prev - 1) as any)}
                  className="px-4 py-3 rounded-full border border-slate-200 dark:border-[#2A303B] text-xs font-bold text-slate-700 dark:text-[#C9CED6] hover:bg-slate-100 dark:hover:bg-[#1B202A] transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              ) : (
                <div className="text-xs text-slate-500 dark:text-[#8F97A4]">
                  <p className="font-bold text-slate-900 dark:text-[#F5F7FA] text-base">
                    &#8377;{quote.totalAmount.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px]">Total (incl. taxes)</p>
                </div>
              )}

              {step === 1 && (
                <button
                  type="button"
                  onClick={handleProceedToDetails}
                  className="py-3 px-7 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-sm rounded-full shadow-lg shadow-[#E84F3A]/25 hover:shadow-[#E84F3A]/35 transition-all cursor-pointer flex items-center gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight size={16} />
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleCreateHoldAndProceedToPayment}
                  className="py-3 px-7 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-sm rounded-full shadow-lg shadow-[#E84F3A]/25 hover:shadow-[#E84F3A]/35 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {processing ? "Reserving Slot..." : "Continue to Payment"}
                  <ArrowRight size={16} />
                </button>
              )}

              {step === 3 && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleConfirmPaymentAndBook}
                  className="py-3 px-8 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-sm rounded-full shadow-lg shadow-[#E84F3A]/25 hover:shadow-[#E84F3A]/35 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {processing ? "Processing Payment..." : `Confirm & Pay ₹${quote.totalAmount.toLocaleString("en-IN")}`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Embedded Invoice Modal for instant receipt download */}
      {confirmedBooking && (
        <InvoiceModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          booking={confirmedBooking}
        />
      )}
    </>
  );
}
