import { db, isFirebaseConfigured } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  onSnapshot,
  Unsubscribe,
  DocumentData
} from "firebase/firestore";
import {
  Booking,
  BookingHold,
  BookingStatus,
  PriceSnapshot,
  CancellationPolicy,
  BookingAddon,
  ServiceType,
  HostPayout,
  Refund,
  AuditLog
} from "@/types";
import { calculateAuthoritativeQuote, DEFAULT_CANCELLATION_POLICIES } from "./priceEngine";
import {
  checkInventoryAvailability,
  AvailabilityContext,
  isHoldActive
} from "./availabilityEngine";
import { getListingById } from "./listingsService";
import { paymentService } from "./paymentService";

const LOCAL_BOOKINGS_KEY = "neighbournest_bookings_data";
const LOCAL_HOLDS_KEY = "neighbournest_holds_data";
const LOCAL_BLOCKED_DATES_KEY = "neighbournest_blocked_dates";
const LOCAL_PAYOUTS_KEY = "neighbournest_payouts_data";
const LOCAL_REFUNDS_KEY = "neighbournest_refunds_data";

export const HOLD_DURATION_MINUTES = 10;

// Universal in-memory fallback for SSR and test environments
const inMemoryStore = new Map<string, any[]>();

export function deepSanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  if (Array.isArray(obj)) {
    return obj.map(deepSanitizeForFirestore).filter((v) => v !== undefined);
  }
  if (typeof obj === "object" && !(obj instanceof Date)) {
    const clean: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        clean[key] = deepSanitizeForFirestore(value);
      }
    }
    return clean;
  }
  return obj;
}

export const sanitizeForFirestore = deepSanitizeForFirestore;

/**
 * Generate human-readable booking reference: NN-2026-XXXXXX
 */
export function generateBookingNumber(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let random = "";
  for (let i = 0; i < 6; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `NN-2026-${random}`;
}

// Local storage helper functions with SSR / Node fallback
function getLocalItems<T>(key: string, defaultVal: T[] = []): T[] {
  if (typeof window === "undefined") {
    return (inMemoryStore.get(key) as T[]) || defaultVal;
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return (inMemoryStore.get(key) as T[]) || defaultVal;
    }
    return JSON.parse(raw);
  } catch {
    return (inMemoryStore.get(key) as T[]) || defaultVal;
  }
}

function saveLocalItems<T>(key: string, items: T[]): void {
  inMemoryStore.set(key, items);
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event("neighbournest_bookings_updated"));
  } catch (e) {
    console.warn(`Local storage write failed for ${key}:`, e);
  }
}

export async function getAllBookings(): Promise<Booking[]> {
  const localList = getLocalItems<Booking>(LOCAL_BOOKINGS_KEY);

  // 1. In Browser: fetch from API endpoint (/api/bookings) to avoid Brave Shields blocking direct Firestore WebChannel
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const serverItems: Booking[] = json.data;
          const serverIds = new Set(serverItems.map((s) => s.id));
          const merged = [...serverItems];
          for (const loc of localList) {
            if (!serverIds.has(loc.id)) {
              merged.push(loc);
            }
          }
          merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          saveLocalItems(LOCAL_BOOKINGS_KEY, merged);
          return merged;
        }
      }
    } catch (e) {
      console.warn("API /api/bookings fetch failed, using local storage:", e);
    }
    return localList;
  }

  // 2. On Server: query Firestore directly
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, "bookings"));
      const firestoreItems = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));
      
      // Resilient Merge: Combine Firestore items with any in-memory local items
      const firestoreIds = new Set(firestoreItems.map((i) => i.id));
      const merged = [...firestoreItems];
      for (const loc of localList) {
        if (!firestoreIds.has(loc.id)) {
          merged.push(loc);
          // Auto-heal local item to Firestore
          setDoc(doc(db, "bookings", loc.id), deepSanitizeForFirestore(loc)).catch(() => {});
        }
      }

      merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      saveLocalItems(LOCAL_BOOKINGS_KEY, merged);
      return merged;
    } catch (err) {
      console.warn("Firestore getAllBookings error, using local:", err);
      return localList;
    }
  }
  return localList;
}

export async function getAllHolds(): Promise<BookingHold[]> {
  const localList = getLocalItems<BookingHold>(LOCAL_HOLDS_KEY);
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, "booking_holds"));
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as BookingHold));
      const ids = new Set(items.map((i) => i.id));
      const merged = [...items];
      for (const loc of localList) {
        if (!ids.has(loc.id)) merged.push(loc);
      }
      saveLocalItems(LOCAL_HOLDS_KEY, merged);
      return merged;
    } catch (err) {
      console.warn("Firestore getAllHolds error, using local:", err);
    }
  }
  return localList;
}

export async function getBlockedDates(listingId: string): Promise<string[]> {
  const allBlocked = getLocalItems<{ listingId: string; dates: string[] }>(LOCAL_BLOCKED_DATES_KEY);
  const found = allBlocked.find((b) => b.listingId === listingId);
  return found ? found.dates : [];
}

/**
 * Creates a 10-Minute Temporary Inventory Hold
 * Protects against race conditions & double-booking.
 */
export async function createBookingHold(params: {
  listingId: string;
  guestId: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  slotId?: string;
  quantity: number;
}): Promise<{ success: boolean; hold?: BookingHold; error?: string }> {
  // If in browser: call server API route (/api/bookings/hold)
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/bookings/hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (data.success && data.data) {
        const createdHold: BookingHold = data.data;
        const currentHolds = getLocalItems<BookingHold>(LOCAL_HOLDS_KEY);
        saveLocalItems(LOCAL_HOLDS_KEY, [createdHold, ...currentHolds.filter((h) => h.id !== createdHold.id)]);
        return { success: true, hold: createdHold };
      } else if (data.error?.message) {
        return { success: false, error: data.error.message };
      }
    } catch (e) {
      console.warn("Hold API fetch error, using local fallback:", e);
    }
  }

  const listing = await getListingById(params.listingId);
  if (!listing) {
    return { success: false, error: "Listing not found." };
  }

  const allBookings = await getAllBookings();
  const allHolds = await getAllHolds();
  const hostBlocked = await getBlockedDates(params.listingId);

  const context: AvailabilityContext = {
    listingId: params.listingId,
    serviceType: listing.serviceType || "Homes",
    maxGuestCapacity: listing.guestCount || 4,
    confirmedBookings: allBookings.filter((b) => b.listingId === params.listingId),
    activeHolds: allHolds.filter((h) => h.listingId === params.listingId),
    hostBlockedDates: hostBlocked
  };

  // Re-verify availability
  const check = checkInventoryAvailability(
    {
      startDate: params.startDate,
      endDate: params.endDate,
      startTime: params.startTime,
      guestCount: params.quantity
    },
    context
  );

  if (!check.available) {
    return {
      success: false,
      error: check.reason || "The selected inventory is no longer available."
    };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOLD_DURATION_MINUTES * 60 * 1000).toISOString();
  const holdId = `hold_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const newHold: BookingHold = {
    id: holdId,
    listingId: params.listingId,
    serviceType: listing.serviceType || "Homes",
    guestId: params.guestId,
    startDate: params.startDate,
    endDate: params.endDate,
    startTime: params.startTime,
    endTime: params.endTime,
    slotId: params.slotId,
    quantity: params.quantity,
    status: "ACTIVE",
    expiresAt,
    createdAt: now.toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, "booking_holds", holdId), deepSanitizeForFirestore(newHold));
    } catch (e) {
      console.warn("Firestore hold create error, saving local:", e);
    }
  }

  const currentHolds = getLocalItems<BookingHold>(LOCAL_HOLDS_KEY);
  saveLocalItems(LOCAL_HOLDS_KEY, [newHold, ...currentHolds]);

  return { success: true, hold: newHold };
}

/**
 * Creates Confirmed Booking from Hold or Direct Request
 * Authoritatively calculates price snapshot, locks inventory, records host payout.
 */
export async function createBooking(params: {
  listingId: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  guestCount: number;
  selectedAddons?: BookingAddon[];
  couponCode?: string;
  specialRequests?: string;
  holdId?: string;
  paymentMethod?: "UPI" | "CARD" | "NET_BANKING" | "WALLET";
  paymentReference?: string;
}): Promise<{ success: boolean; booking?: Booking; error?: string }> {
  // If in browser: call server API route (/api/bookings) which executes in Node.js,
  // immune to client-side adblockers and shields, and saves cleanly to Firestore.
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (data.success && data.data) {
        const serverBooking: Booking = data.data;
        const currentBookings = getLocalItems<Booking>(LOCAL_BOOKINGS_KEY);
        const filtered = currentBookings.filter((b) => b.id !== serverBooking.id);
        saveLocalItems(LOCAL_BOOKINGS_KEY, [serverBooking, ...filtered]);
        return { success: true, booking: serverBooking };
      } else if (data.error?.message) {
        return { success: false, error: data.error.message };
      }
    } catch (apiErr) {
      console.warn("Client booking POST failed, falling back to local creation:", apiErr);
    }
  }

  const listing = await getListingById(params.listingId);
  if (!listing) {
    return { success: false, error: "Listing not found." };
  }

  // 1. Authoritative price calculation
  const pricing: PriceSnapshot = calculateAuthoritativeQuote({
    listingPrice: listing.price,
    serviceType: listing.serviceType || "Homes",
    category: listing.category,
    startDate: params.startDate,
    endDate: params.endDate,
    guestCount: params.guestCount,
    selectedAddons: params.selectedAddons,
    couponCode: params.couponCode
  });

  // 2. Cancellation policy
  let cancellationPolicy = DEFAULT_CANCELLATION_POLICIES.FLEXIBLE;
  if (listing.badge?.toLowerCase().includes("rare") || listing.price > 10000) {
    cancellationPolicy = DEFAULT_CANCELLATION_POLICIES.MODERATE;
  }

  // 3. Verify Payment
  const paymentVerification = await paymentService.verifyPayment({
    paymentIntentId: `pi_${Date.now()}`,
    paymentReference: params.paymentReference || `PAY_${Date.now()}`
  });

  if (!paymentVerification.success) {
    return { success: false, error: paymentVerification.error || "Payment verification failed." };
  }

  const bookingId = `bk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const bookingNumber = generateBookingNumber();
  const nowStr = new Date().toISOString();

  const newBooking: Booking = {
    id: bookingId,
    bookingNumber,
    listingId: listing.id,
    listingTitle: listing.title,
    listingImageUrl: listing.imageUrl || (listing.images && listing.images[0]) || "",
    listingLocation: listing.location,
    listingCountry: listing.country,
    serviceType: listing.serviceType || "Homes",
    category: listing.category,

    guestId: params.guestId,
    guestName: params.guestName || "Guest Traveler",
    guestEmail: params.guestEmail || "",
    guestPhone: params.guestPhone || "",

    hostId: listing.ownerId || "demo-owner-1",
    hostName: listing.ownerName || "NeighbourNest Host",
    hostEmail: listing.ownerEmail || "",

    status: "CONFIRMED",
    paymentStatus: "PAID",

    startDate: params.startDate,
    endDate: params.endDate,
    startTime: params.startTime,
    endTime: params.endTime,
    timezone: "Asia/Kolkata",

    guestCount: params.guestCount,
    participantCount: params.guestCount,
    nights: listing.serviceType === "Homes" ? pricing.unitsCount : undefined,

    selectedAddons: params.selectedAddons,
    pricing,
    cancellationPolicy,
    specialRequests: params.specialRequests,

    holdId: params.holdId,
    paymentMethod: params.paymentMethod || "UPI",
    paymentReference: params.paymentReference || `PAY_SIM_${Date.now()}`,

    createdAt: nowStr,
    updatedAt: nowStr,
    confirmedAt: nowStr
  };

  // Convert Hold if one existed
  if (params.holdId) {
    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, "booking_holds", params.holdId), { status: "CONVERTED" });
      } catch {}
    }
    const currentHolds = getLocalItems<BookingHold>(LOCAL_HOLDS_KEY);
    saveLocalItems(
      LOCAL_HOLDS_KEY,
      currentHolds.map((h) => (h.id === params.holdId ? { ...h, status: "CONVERTED" as const } : h))
    );
  }

  // Save Booking in Firestore & local storage
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, "bookings", bookingId), deepSanitizeForFirestore(newBooking));
    } catch (e) {
      console.warn("Firestore booking create error, saving local:", e);
    }
  }

  const allBookings = getLocalItems<Booking>(LOCAL_BOOKINGS_KEY);
  saveLocalItems(LOCAL_BOOKINGS_KEY, [newBooking, ...allBookings]);

  // Create Host Payout record
  const payout: HostPayout = {
    id: `pay_${Date.now()}`,
    hostId: newBooking.hostId,
    bookingId: newBooking.id,
    bookingNumber: newBooking.bookingNumber,
    listingTitle: newBooking.listingTitle,
    grossAmount: pricing.subtotal,
    platformFee: pricing.platformFee,
    adjustment: 0,
    netAmount: pricing.hostEarning,
    currency: "INR",
    status: "PENDING",
    eligibleAt: new Date(new Date(newBooking.startDate).getTime() + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: nowStr
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, "payouts", payout.id), deepSanitizeForFirestore(payout));
    } catch {}
  }
  const allPayouts = getLocalItems<HostPayout>(LOCAL_PAYOUTS_KEY);
  saveLocalItems(LOCAL_PAYOUTS_KEY, [payout, ...allPayouts]);

  // Record Audit Log
  const audit: AuditLog = {
    id: `audit_${Date.now()}`,
    actorId: params.guestId,
    actorRole: "guest",
    action: "BOOKING_CONFIRMED",
    entityType: "booking",
    entityId: newBooking.id,
    metadata: {
      bookingNumber: newBooking.bookingNumber,
      totalAmount: pricing.totalAmount,
      serviceType: newBooking.serviceType
    },
    createdAt: nowStr
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, "audit_logs", audit.id), deepSanitizeForFirestore(audit));
    } catch {}
  }

  return { success: true, booking: newBooking };
}

/**
 * Calculates refund preview according to the booking's cancellation policy.
 */
export function calculateCancellationRefund(booking: Booking): {
  refundAmount: number;
  nonRefundableAmount: number;
  platformFeeRetained: number;
  hostPayoutAdjusted: number;
  isEligibleForFullRefund: boolean;
} {
  const policy = booking.cancellationPolicy || DEFAULT_CANCELLATION_POLICIES.FLEXIBLE;
  const startDateTime = new Date(`${booking.startDate}T${booking.startTime || "14:00:00"}`).getTime();
  const now = new Date().getTime();
  const hoursUntilStart = (startDateTime - now) / (1000 * 60 * 60);

  const totalPaid = booking.pricing.totalAmount;
  const platformFee = booking.pricing.platformFee;
  const refundableBase = booking.pricing.subtotal + booking.pricing.taxAmount;

  let refundPercent = 0;
  if (hoursUntilStart >= policy.freeCancellationHours) {
    refundPercent = policy.refundPercentageBeforeDeadline;
  } else {
    refundPercent = policy.refundPercentageAfterDeadline;
  }

  const refundAmount = Math.round((refundableBase * refundPercent) / 100);
  const nonRefundableAmount = Math.max(0, totalPaid - refundAmount);
  const isEligibleForFullRefund = refundPercent === 100;

  return {
    refundAmount,
    nonRefundableAmount,
    platformFeeRetained: platformFee,
    hostPayoutAdjusted: Math.round((booking.pricing.hostEarning * (100 - refundPercent)) / 100),
    isEligibleForFullRefund
  };
}

/**
 * Cancels a booking (by guest or host) with tiered refund execution.
 */
export async function cancelBooking(params: {
  bookingId: string;
  cancelledBy: "guest" | "host" | "admin";
  reason: string;
  actorId: string;
}): Promise<{ success: boolean; booking?: Booking; refund?: Refund; error?: string }> {
  // If in browser: call server API route (/api/bookings/[id]/cancel)
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(params.bookingId)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: params.reason,
          cancelledBy: params.cancelledBy,
          actorId: params.actorId
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const updatedBooking: Booking = data.data;
        const all = getLocalItems<Booking>(LOCAL_BOOKINGS_KEY);
        const updated = all.map((b) => (b.id === updatedBooking.id ? updatedBooking : b));
        saveLocalItems(LOCAL_BOOKINGS_KEY, updated);
        if (data.refund) {
          const currentRefunds = getLocalItems<Refund>(LOCAL_REFUNDS_KEY);
          saveLocalItems(LOCAL_REFUNDS_KEY, [data.refund, ...currentRefunds.filter((r) => r.id !== data.refund.id)]);
        }
        return { success: true, booking: updatedBooking, refund: data.refund };
      } else if (data.error?.message) {
        return { success: false, error: data.error.message };
      }
    } catch (e) {
      console.warn("Cancel API fetch error, using local fallback:", e);
    }
  }

  const allBookings = await getAllBookings();
  const booking = allBookings.find((b) => b.id === params.bookingId || b.bookingNumber === params.bookingId);

  if (!booking) {
    return { success: false, error: "Booking not found." };
  }

  if (booking.status === "CANCELLED") {
    return { success: false, error: "Booking is already cancelled." };
  }

  // If cancelled by Host, guest receives 100% full refund
  let refundCalculation = calculateCancellationRefund(booking);
  if (params.cancelledBy === "host") {
    refundCalculation = {
      refundAmount: booking.pricing.totalAmount,
      nonRefundableAmount: 0,
      platformFeeRetained: 0,
      hostPayoutAdjusted: 0,
      isEligibleForFullRefund: true
    };
  }

  // Execute refund via Payment Service
  const refund = await paymentService.refundPayment({
    bookingId: booking.id,
    amount: refundCalculation.refundAmount,
    currency: booking.pricing.currency,
    reason: params.reason
  });

  const nowStr = new Date().toISOString();
  const updatedBooking: Booking = {
    ...booking,
    status: "CANCELLED",
    paymentStatus: refundCalculation.refundAmount > 0 ? "REFUNDED" : "PAID",
    cancelledAt: nowStr,
    updatedAt: nowStr,
    cancellationDetails: {
      cancelledBy: params.cancelledBy,
      reason: params.reason,
      cancelledAt: nowStr,
      refundAmount: refundCalculation.refundAmount,
      nonRefundableAmount: refundCalculation.nonRefundableAmount,
      platformFeeRetained: refundCalculation.platformFeeRetained,
      hostPayoutAdjusted: refundCalculation.hostPayoutAdjusted
    }
  };

  // Update in Firestore
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, "bookings", booking.id), deepSanitizeForFirestore(updatedBooking) as any);
      await setDoc(doc(db, "refunds", refund.id), deepSanitizeForFirestore(refund));
    } catch (e) {
      console.warn("Firestore cancel error:", e);
    }
  }

  // Update in local cache
  const updatedList = allBookings.map((b) => (b.id === booking.id ? updatedBooking : b));
  saveLocalItems(LOCAL_BOOKINGS_KEY, updatedList);

  const currentRefunds = getLocalItems<Refund>(LOCAL_REFUNDS_KEY);
  saveLocalItems(LOCAL_REFUNDS_KEY, [refund, ...currentRefunds]);

  return { success: true, booking: updatedBooking, refund };
}

/**
 * Host Calendar: Block or unblock dates
 */
export async function toggleHostDateBlock(listingId: string, date: string): Promise<string[]> {
  const allBlocked = getLocalItems<{ listingId: string; dates: string[] }>(LOCAL_BLOCKED_DATES_KEY);
  let listingEntry = allBlocked.find((b) => b.listingId === listingId);

  if (!listingEntry) {
    listingEntry = { listingId, dates: [date] };
    allBlocked.push(listingEntry);
  } else {
    if (listingEntry.dates.includes(date)) {
      listingEntry.dates = listingEntry.dates.filter((d) => d !== date);
    } else {
      listingEntry.dates.push(date);
    }
  }

  saveLocalItems(LOCAL_BLOCKED_DATES_KEY, allBlocked);
  return listingEntry.dates;
}

/**
 * Real-time listener for user bookings (as guest or host)
 */
export function subscribeToUserBookings(
  userId: string,
  callback: (bookings: Booking[]) => void
): Unsubscribe {
  // Emit local cache immediately
  const localList = getLocalItems<Booking>(LOCAL_BOOKINGS_KEY);
  const filtered = localList.filter((b) => b.guestId === userId || b.hostId === userId);
  callback(filtered);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  try {
    const q = query(
      collection(db, "bookings"),
      where("guestId", "==", userId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));
        // Merge with local to ensure freshly created ones show up instantly
        const itemIds = new Set(items.map((i) => i.id));
        const merged = [...items];
        for (const loc of filtered) {
          if (!itemIds.has(loc.id)) {
            merged.push(loc);
          }
        }
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        callback(merged);
      },
      (err) => {
        console.warn("Firestore subscribeToUserBookings error:", err);
      }
    );

    return unsubscribe;
  } catch {
    return () => {};
  }
}
