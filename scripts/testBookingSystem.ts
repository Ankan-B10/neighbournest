/**
 * Automated Booking System Concurrency, Availability, Price & Cancellation Tests
 */
import { calculateAuthoritativeQuote, BUILT_IN_COUPONS } from "../src/lib/priceEngine";
import {
  checkInventoryAvailability,
  getAvailabilityForDate,
  AvailabilityContext,
  isHoldActive
} from "../src/lib/availabilityEngine";
import {
  createBookingHold,
  createBooking,
  cancelBooking,
  calculateCancellationRefund
} from "../src/lib/bookingService";
import { Booking, BookingHold, ServiceType } from "../src/types";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASS: ${message}`);
  }
}

async function runTests() {
  console.log("\n============================================================");
  console.log("TEST 1: Authoritative Server Price Engine & Coupon Tests");
  console.log("============================================================");

  // 1.1 Home / Stay: 3 nights @ ₹2,500 = ₹7,500
  const stayQuote = calculateAuthoritativeQuote({
    listingPrice: 2500,
    serviceType: "Homes",
    startDate: "2026-10-01",
    endDate: "2026-10-04", // 3 nights
    guestCount: 2
  });
  assert(stayQuote.unitsCount === 3, "Stay calculated exactly 3 nights");
  assert(stayQuote.subtotal === 7500, `Stay base subtotal is ₹7,500 (got ${stayQuote.subtotal})`);
  assert(stayQuote.serviceFee === Math.round(7500 * 0.05), "Guest service fee is 5%");
  assert(stayQuote.taxRatePercent === 12, "Hospitality GST for stays is 12%");

  // 1.2 Experience: 2 participants @ ₹5,200 with coupon FIRSTBOOKING (10% off, max ₹1,000)
  const expQuoteWithCoupon = calculateAuthoritativeQuote({
    listingPrice: 5200,
    serviceType: "Services",
    startDate: "2026-09-25",
    guestCount: 2,
    selectedAddons: [
      { id: "drone", name: "Drone 4K Footage", price: 1500, selected: true }
    ],
    couponCode: "FIRSTBOOKING"
  });

  // Base = ₹5,200, Addon = ₹1,500, Gross = ₹6,700
  assert(expQuoteWithCoupon.subtotal === 6700, "Gross subtotal includes addon ₹1,500");
  assert(expQuoteWithCoupon.discountAmount === 670, "10% coupon FIRSTBOOKING deducted ₹670");
  assert(expQuoteWithCoupon.couponCode === "FIRSTBOOKING", "Coupon code verified as FIRSTBOOKING");

  console.log("\n============================================================");
  console.log("TEST 2: Availability Engine & Slot Capacity Deduction");
  console.log("============================================================");

  const mockContext: AvailabilityContext = {
    listingId: "srv-5",
    serviceType: "Services",
    maxGuestCapacity: 4,
    confirmedBookings: [],
    activeHolds: [],
    hostBlockedDates: ["2026-09-30"]
  };

  // Check open date
  const openDateAvail = getAvailabilityForDate("2026-09-25", mockContext);
  assert(openDateAvail.isAvailable === true, "Date 2026-09-25 is available");
  assert(openDateAvail.slots && openDateAvail.slots.length > 0, "Daily time slots are generated");

  // Check host-blocked date
  const blockedDateAvail = getAvailabilityForDate("2026-09-30", mockContext);
  assert(blockedDateAvail.isAvailable === false, "Host-blocked date 2026-09-30 is unavailable");
  assert(blockedDateAvail.isBlockedByHost === true, "Host blocked flag is true");

  console.log("\n============================================================");
  console.log("TEST 3: Concurrent Booking & Double-Booking Collision Check");
  console.log("============================================================");

  // User A and User B concurrently attempt to book the final available slot
  const testListingId = "srv-5";
  const randomDay = Math.floor(Math.random() * 15 + 10);
  const testDate = `2026-11-${randomDay}`;
  const testSlot = "17:30";

  // Simulate User A creating a hold
  const holdA = await createBookingHold({
    listingId: testListingId,
    guestId: "user_alpha",
    startDate: testDate,
    startTime: testSlot,
    quantity: 2
  });
  assert(holdA.success === true, "User A successfully secured a 10-minute hold");

  // Simulate User B attempting to grab the exact same slot concurrently
  // If User A reserved the 2 spots, User B requesting 2 more on a 2-capacity slot must fail!
  const holdB = await createBookingHold({
    listingId: testListingId,
    guestId: "user_beta",
    startDate: testDate,
    startTime: testSlot,
    quantity: 2
  });
  assert(
    holdB.success === false,
    "User B concurrent attempt was rejected (Double-booking prevented!)"
  );

  console.log("\n============================================================");
  console.log("TEST 4: 10-Minute Hold Expiry Logic");
  console.log("============================================================");

  const activeHoldSample: BookingHold = {
    id: "hold_active_test",
    listingId: "stay-1",
    serviceType: "Homes",
    guestId: "user_1",
    startDate: "2026-10-10",
    quantity: 2,
    status: "ACTIVE",
    expiresAt: new Date(Date.now() + 500000).toISOString(), // 8 mins remaining
    createdAt: new Date().toISOString()
  };
  assert(isHoldActive(activeHoldSample) === true, "Hold with future expiresAt is active");

  const expiredHoldSample: BookingHold = {
    ...activeHoldSample,
    expiresAt: new Date(Date.now() - 5000).toISOString() // expired 5 seconds ago
  };
  assert(isHoldActive(expiredHoldSample) === false, "Hold with past expiresAt is recognized as expired");

  console.log("\n============================================================");
  console.log("TEST 5: Cancellation Policy & Tiered Refund Calculations");
  console.log("============================================================");

  const sampleBooking: Booking = {
    id: "bk_test_1",
    bookingNumber: "NN-2026-TEST01",
    listingId: "srv-5",
    listingTitle: "Beachfront Sunset Photoshoot",
    listingImageUrl: "",
    listingLocation: "Goa",
    listingCountry: "India",
    serviceType: "Services",
    guestId: "guest_test",
    guestName: "Indranil M.",
    guestEmail: "guest@example.com",
    guestPhone: "+919876543210",
    hostId: "demo-owner-1",
    hostName: "Goa Shutter Collective",
    status: "CONFIRMED",
    paymentStatus: "PAID",
    startDate: "2026-12-25", // Far in future (>48h)
    timezone: "Asia/Kolkata",
    guestCount: 2,
    pricing: {
      basePrice: 5200,
      unitDescription: "₹5,200 base rate",
      unitsCount: 1,
      subtotal: 5200,
      addonsTotal: 0,
      discountAmount: 0,
      serviceFee: 260,
      platformFee: 156,
      taxAmount: 983,
      taxRatePercent: 18,
      totalAmount: 6443,
      hostEarning: 5044,
      currency: "INR",
      items: []
    },
    cancellationPolicy: {
      type: "FLEXIBLE",
      title: "Flexible Cancellation",
      description: "Full refund up to 48 hours before start date.",
      freeCancellationHours: 48,
      refundPercentageBeforeDeadline: 100,
      refundPercentageAfterDeadline: 0
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const refundPreview = calculateCancellationRefund(sampleBooking);
  assert(refundPreview.isEligibleForFullRefund === true, "Future booking >48h is eligible for 100% refund");
  assert(refundPreview.refundAmount === (5200 + 983), "Refund includes subtotal + taxes");

  console.log("\n🎉 ALL AUTOMATED TESTS COMPLETED SUCCESSFULLY!");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
