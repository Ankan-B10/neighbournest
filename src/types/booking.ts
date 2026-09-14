export type ServiceType = "Homes" | "Experiences" | "Services";

export type BookingStatus =
  | "DRAFT"
  | "PENDING_PAYMENT"
  | "PAYMENT_PROCESSING"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCEL_REQUESTED"
  | "CANCELLED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "NO_SHOW"
  | "EXPIRED"
  | "DISPUTED";

export type PaymentStatus =
  | "UNPAID"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED"
  | "DISPUTED";

export type CancellationPolicyType = "FLEXIBLE" | "MODERATE" | "STRICT" | "CUSTOM";

export interface CancellationPolicy {
  type: CancellationPolicyType;
  title: string;
  description: string;
  freeCancellationHours: number; // e.g. 48 hours
  refundPercentageBeforeDeadline: number; // e.g. 100%
  refundPercentageAfterDeadline: number; // e.g. 0% or 50%
}

export interface BookingPriceItem {
  id: string;
  type: "base" | "addon" | "service_fee" | "platform_fee" | "tax" | "discount";
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface PriceSnapshot {
  basePrice: number;
  unitDescription: string;
  unitsCount: number; // nights or guests
  subtotal: number;
  addonsTotal: number;
  discountAmount: number;
  couponCode?: string;
  serviceFee: number; // guest fee
  platformFee: number; // marketplace fee
  taxAmount: number; // GST
  taxRatePercent: number;
  totalAmount: number;
  hostEarning: number; // gross - platform fee
  currency: string;
  items: BookingPriceItem[];
}

export interface BookingAddon {
  id: string;
  name: string;
  description?: string;
  price: number;
  selected?: boolean;
  quantity?: number;
}

export interface BookingHold {
  id: string;
  listingId: string;
  serviceType: ServiceType;
  guestId: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (for stays)
  startTime?: string; // e.g. "17:30"
  endTime?: string; // e.g. "19:30"
  slotId?: string;
  quantity: number; // guests or participants
  status: "ACTIVE" | "EXPIRED" | "RELEASED" | "CONVERTED";
  expiresAt: string; // ISO string (10 mins from creation)
  createdAt: string;
}

export interface BookingGuestDetails {
  fullName: string;
  email: string;
  phone: string;
  specialRequests?: string;
}

export interface BookingCancellationDetails {
  cancelledBy: "guest" | "host" | "admin";
  reason: string;
  cancelledAt: string;
  refundAmount: number;
  nonRefundableAmount: number;
  platformFeeRetained: number;
  hostPayoutAdjusted: number;
}

export interface Booking {
  id: string;
  bookingNumber: string; // e.g. NN-2026-8F42K9
  listingId: string;
  listingTitle: string;
  listingImageUrl: string;
  listingLocation: string;
  listingCountry: string;
  serviceType: ServiceType;
  category?: string;

  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;

  hostId: string;
  hostName: string;
  hostEmail?: string;

  status: BookingStatus;
  paymentStatus: PaymentStatus;

  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (for stays)
  startTime?: string; // e.g. "17:30" (for exp/service)
  endTime?: string; // e.g. "19:30"
  timezone: string;

  guestCount: number;
  participantCount?: number;
  nights?: number;
  durationHours?: number;

  selectedAddons?: BookingAddon[];
  pricing: PriceSnapshot;
  cancellationPolicy: CancellationPolicy;
  specialRequests?: string;

  holdId?: string;
  paymentIntentId?: string;
  paymentMethod?: "UPI" | "CARD" | "NET_BANKING" | "WALLET";
  paymentReference?: string;

  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  completedAt?: string;
  cancellationDetails?: BookingCancellationDetails;
  reviewId?: string;
}

export interface TimeSlot {
  id: string;
  startTime: string; // "17:30"
  endTime: string; // "19:30"
  label: string; // "05:30 PM – 07:30 PM"
  totalCapacity: number;
  availableCapacity: number;
  isAvailable: boolean;
}

export interface DayAvailability {
  date: string; // YYYY-MM-DD
  isAvailable: boolean;
  isBlockedByHost: boolean;
  minStayNights?: number;
  maxStayNights?: number;
  slots?: TimeSlot[];
  remainingCapacity?: number;
}

export interface Coupon {
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number; // e.g. 10 (%) or 100 (₹)
  minimumAmount: number;
  maximumDiscount?: number;
  startsAt: string;
  expiresAt: string;
  usageLimit: number;
  usageCount: number;
  perUserLimit: number;
  applicableListingIds?: string[];
  applicableCategories?: string[];
  applicableServiceTypes?: ServiceType[];
  active: boolean;
  description: string;
}

export interface CouponRedemption {
  id: string;
  couponCode: string;
  bookingId: string;
  guestId: string;
  discountAmount: number;
  redeemedAt: string;
}

export interface PaymentIntent {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  clientSecret: string;
  status: "REQUIRES_PAYMENT_METHOD" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
  createdAt: string;
}

export interface PaymentEvent {
  id: string;
  provider: string;
  providerEventId: string; // Unique constraint to prevent duplicate processing
  eventType: string;
  payload: any;
  processed: boolean;
  processedAt: string;
  createdAt: string;
}

export interface Refund {
  id: string;
  bookingId: string;
  paymentReference?: string;
  amount: number;
  currency: string;
  reason: string;
  status: "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED";
  providerRefundId?: string;
  createdAt: string;
  completedAt?: string;
}

export interface HostPayout {
  id: string;
  hostId: string;
  bookingId: string;
  bookingNumber: string;
  listingTitle: string;
  grossAmount: number;
  platformFee: number;
  adjustment: number;
  netAmount: number;
  currency: string;
  status: "PENDING" | "ELIGIBLE" | "PROCESSING" | "PAID" | "ON_HOLD";
  eligibleAt: string;
  paidAt?: string;
  providerPayoutId?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorRole: "guest" | "host" | "admin" | "system";
  action: string;
  entityType: "booking" | "payment" | "refund" | "payout" | "hold" | "availability";
  entityId: string;
  metadata?: Record<string, any>;
  createdAt: string;
}
