import {
  PriceSnapshot,
  BookingPriceItem,
  Coupon,
  CancellationPolicy,
  BookingAddon,
  ServiceType
} from "@/types";

export const BUILT_IN_COUPONS: Record<string, Coupon> = {
  WELCOME100: {
    code: "WELCOME100",
    type: "FIXED",
    value: 100,
    minimumAmount: 500,
    startsAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2027-12-31T23:59:59.000Z",
    usageLimit: 10000,
    usageCount: 142,
    perUserLimit: 1,
    active: true,
    description: "₹100 flat off on your first reservation"
  },
  FIRSTBOOKING: {
    code: "FIRSTBOOKING",
    type: "PERCENTAGE",
    value: 10,
    minimumAmount: 1500,
    maximumDiscount: 1000,
    startsAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2027-12-31T23:59:59.000Z",
    usageLimit: 5000,
    usageCount: 89,
    perUserLimit: 1,
    active: true,
    description: "10% off up to ₹1,000 on your booking"
  },
  SUMMER2026: {
    code: "SUMMER2026",
    type: "PERCENTAGE",
    value: 15,
    minimumAmount: 3000,
    maximumDiscount: 2500,
    startsAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2027-12-31T23:59:59.000Z",
    usageLimit: 3000,
    usageCount: 64,
    perUserLimit: 1,
    active: true,
    description: "15% off up to ₹2,500 on vacations and retreats"
  },
  NEIGHBOUR20: {
    code: "NEIGHBOUR20",
    type: "PERCENTAGE",
    value: 20,
    minimumAmount: 2000,
    maximumDiscount: 1500,
    startsAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2027-12-31T23:59:59.000Z",
    usageLimit: 2000,
    usageCount: 31,
    perUserLimit: 1,
    active: true,
    description: "20% off special community discount"
  }
};

export const DEFAULT_CANCELLATION_POLICIES: Record<string, CancellationPolicy> = {
  FLEXIBLE: {
    type: "FLEXIBLE",
    title: "Flexible Cancellation",
    description: "Full refund up to 48 hours before check-in/start time. Non-refundable after that.",
    freeCancellationHours: 48,
    refundPercentageBeforeDeadline: 100,
    refundPercentageAfterDeadline: 0
  },
  MODERATE: {
    type: "MODERATE",
    title: "Moderate Cancellation",
    description: "Full refund up to 5 days before check-in. 50% refund up to 48 hours before check-in.",
    freeCancellationHours: 120, // 5 days
    refundPercentageBeforeDeadline: 100,
    refundPercentageAfterDeadline: 50
  },
  STRICT: {
    type: "STRICT",
    title: "Strict Cancellation",
    description: "50% refund up to 7 days before check-in. Non-refundable within 7 days.",
    freeCancellationHours: 168, // 7 days
    refundPercentageBeforeDeadline: 50,
    refundPercentageAfterDeadline: 0
  }
};

export interface QuoteInput {
  listingPrice: number;
  serviceType: ServiceType;
  category?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  guestCount: number;
  selectedAddons?: BookingAddon[];
  couponCode?: string;
}

export function calculateNights(startDate: string, endDate?: string): number {
  if (!endDate) return 1;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

/**
 * Authoritative Server-side Price Engine
 * Never trust pricing from the frontend. Backend takes listing base price,
 * duration/units, addons, validates coupon, calculates GST & platform fees.
 */
export function calculateAuthoritativeQuote(input: QuoteInput): PriceSnapshot {
  const {
    listingPrice,
    serviceType,
    category,
    startDate,
    endDate,
    guestCount,
    selectedAddons = [],
    couponCode
  } = input;

  const validPrice = Math.max(0, Number(listingPrice) || 0);
  const validGuestCount = Math.max(1, Number(guestCount) || 1);

  let unitsCount = 1;
  let unitDescription = "";
  let baseSubtotal = 0;

  if (serviceType === "Homes") {
    unitsCount = calculateNights(startDate, endDate);
    unitDescription = `₹${validPrice.toLocaleString("en-IN")} × ${unitsCount} ${unitsCount === 1 ? "night" : "nights"}`;
    baseSubtotal = validPrice * unitsCount;
  } else if (serviceType === "Experiences") {
    unitsCount = validGuestCount;
    unitDescription = `₹${validPrice.toLocaleString("en-IN")} × ${unitsCount} ${unitsCount === 1 ? "person" : "people"}`;
    baseSubtotal = validPrice * unitsCount;
  } else {
    // Services: Can be per service or per person depending on category
    const isPerPersonService = category?.toLowerCase() === "chef";
    if (isPerPersonService) {
      unitsCount = validGuestCount;
      unitDescription = `₹${validPrice.toLocaleString("en-IN")} × ${unitsCount} ${unitsCount === 1 ? "person" : "people"}`;
      baseSubtotal = validPrice * unitsCount;
    } else {
      unitsCount = 1;
      unitDescription = `₹${validPrice.toLocaleString("en-IN")} base service rate`;
      baseSubtotal = validPrice;
    }
  }

  // Calculate Add-ons
  const items: BookingPriceItem[] = [
    {
      id: "item-base",
      type: "base",
      description: unitDescription,
      quantity: unitsCount,
      unitPrice: validPrice,
      totalPrice: baseSubtotal
    }
  ];

  let addonsTotal = 0;
  for (const addon of selectedAddons) {
    if (addon.selected !== false && addon.price > 0) {
      const addonQty = addon.quantity || 1;
      const addonTotal = addon.price * addonQty;
      addonsTotal += addonTotal;
      items.push({
        id: `addon-${addon.id}`,
        type: "addon",
        description: addon.name,
        quantity: addonQty,
        unitPrice: addon.price,
        totalPrice: addonTotal
      });
    }
  }

  const grossSubtotal = baseSubtotal + addonsTotal;

  // Coupon evaluation
  let discountAmount = 0;
  let validatedCouponCode: string | undefined = undefined;

  if (couponCode && couponCode.trim()) {
    const cleanCode = couponCode.trim().toUpperCase();
    const coupon = BUILT_IN_COUPONS[cleanCode];

    if (coupon && coupon.active) {
      if (grossSubtotal >= coupon.minimumAmount) {
        if (coupon.type === "FIXED") {
          discountAmount = Math.min(grossSubtotal, coupon.value);
        } else if (coupon.type === "PERCENTAGE") {
          let calculatedDiscount = Math.round((grossSubtotal * coupon.value) / 100);
          if (coupon.maximumDiscount) {
            calculatedDiscount = Math.min(calculatedDiscount, coupon.maximumDiscount);
          }
          discountAmount = calculatedDiscount;
        }
        validatedCouponCode = cleanCode;
        items.push({
          id: `discount-${cleanCode}`,
          type: "discount",
          description: `Coupon: ${cleanCode} (${coupon.description})`,
          quantity: 1,
          unitPrice: -discountAmount,
          totalPrice: -discountAmount
        });
      }
    }
  }

  const netSubtotal = Math.max(0, grossSubtotal - discountAmount);

  // Service fee: 5% (Guest service & support)
  const serviceFee = Math.round(netSubtotal * 0.05);
  items.push({
    id: "item-service-fee",
    type: "service_fee",
    description: "NeighbourNest Guest Service Fee (5%)",
    quantity: 1,
    unitPrice: serviceFee,
    totalPrice: serviceFee
  });

  // Platform fee: 3% (Marketplace operational fee)
  const platformFee = Math.round(netSubtotal * 0.03);

  // Indian Hospitality GST: 12% for Stays, 18% for Experiences & Services
  const taxRatePercent = serviceType === "Homes" ? 12 : 18;
  const taxableAmount = netSubtotal + serviceFee;
  const taxAmount = Math.round((taxableAmount * taxRatePercent) / 100);

  items.push({
    id: "item-tax",
    type: "tax",
    description: `GST (${taxRatePercent}% standard rate)`,
    quantity: 1,
    unitPrice: taxAmount,
    totalPrice: taxAmount
  });

  const totalAmount = netSubtotal + serviceFee + taxAmount;
  // Host Earning: Gross Subtotal minus Host commission (3%)
  const hostEarning = Math.max(0, grossSubtotal - platformFee);

  return {
    basePrice: validPrice,
    unitDescription,
    unitsCount,
    subtotal: grossSubtotal,
    addonsTotal,
    discountAmount,
    couponCode: validatedCouponCode,
    serviceFee,
    platformFee,
    taxAmount,
    taxRatePercent,
    totalAmount,
    hostEarning,
    currency: "INR",
    items
  };
}
