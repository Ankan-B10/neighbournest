import {
  DayAvailability,
  TimeSlot,
  ServiceType,
  BookingHold,
  Booking
} from "@/types";

export const DEFAULT_EXPERIENCE_SLOTS = [
  { id: "slot-0900", startTime: "09:00", endTime: "11:00", label: "09:00 AM – 11:00 AM", capacity: 8 },
  { id: "slot-1130", startTime: "11:30", endTime: "13:30", label: "11:30 AM – 01:30 PM", capacity: 8 },
  { id: "slot-1500", startTime: "15:00", endTime: "17:00", label: "03:00 PM – 05:00 PM", capacity: 8 },
  { id: "slot-1730", startTime: "17:30", endTime: "19:30", label: "05:30 PM – 07:30 PM", capacity: 6 }
];

export const DEFAULT_SERVICE_SLOTS = [
  { id: "slot-1000", startTime: "10:00", endTime: "12:00", label: "10:00 AM – 12:00 PM", capacity: 2 },
  { id: "slot-1300", startTime: "13:00", endTime: "15:00", label: "01:00 PM – 03:00 PM", capacity: 2 },
  { id: "slot-1530", startTime: "15:30", endTime: "17:30", label: "03:30 PM – 05:30 PM", capacity: 2 },
  { id: "slot-1730", startTime: "17:30", endTime: "19:30", label: "05:30 PM – 07:30 PM", capacity: 2 },
  { id: "slot-1930", startTime: "19:30", endTime: "21:30", label: "07:30 PM – 09:30 PM", capacity: 2 }
];

export interface AvailabilityContext {
  listingId: string;
  serviceType: ServiceType;
  maxGuestCapacity: number;
  confirmedBookings: Booking[];
  activeHolds: BookingHold[];
  hostBlockedDates: string[]; // ['2026-09-20', '2026-09-21']
}

/**
 * Checks if a hold is still active and unexpired.
 */
export function isHoldActive(hold: BookingHold): boolean {
  if (hold.status !== "ACTIVE") return false;
  const now = new Date().getTime();
  const expiresAt = new Date(hold.expiresAt).getTime();
  return expiresAt > now;
}

/**
 * Helper to test if two date ranges overlap
 */
export function isDateRangeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const aStart = new Date(startA).getTime();
  const aEnd = new Date(endA).getTime();
  const bStart = new Date(startB).getTime();
  const bEnd = new Date(endB).getTime();
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Returns availability details for a given date.
 */
export function getAvailabilityForDate(
  dateStr: string,
  context: AvailabilityContext
): DayAvailability {
  const { listingId, serviceType, maxGuestCapacity, confirmedBookings, activeHolds, hostBlockedDates } = context;

  const isBlocked = hostBlockedDates.includes(dateStr);
  if (isBlocked) {
    return {
      date: dateStr,
      isAvailable: false,
      isBlockedByHost: true,
      remainingCapacity: 0,
      slots: []
    };
  }

  // 1. Homes / Stays
  if (serviceType === "Homes") {
    // Check if date falls within any confirmed booking
    const hasBooking = confirmedBookings.some((b) => {
      if (b.status === "CANCELLED" || b.status === "DECLINED") return false;
      const bStart = b.startDate;
      const bEnd = b.endDate || b.startDate;
      return dateStr >= bStart && dateStr < bEnd;
    });

    // Check if date falls within any active 10-min hold
    const hasHold = activeHolds.some((h) => {
      if (!isHoldActive(h)) return false;
      const hStart = h.startDate;
      const hEnd = h.endDate || h.startDate;
      return dateStr >= hStart && dateStr < hEnd;
    });

    const isAvailable = !hasBooking && !hasHold;
    return {
      date: dateStr,
      isAvailable,
      isBlockedByHost: false,
      remainingCapacity: isAvailable ? maxGuestCapacity : 0
    };
  }

  // 2. Experiences / Services
  const baseSlots = serviceType === "Experiences" ? DEFAULT_EXPERIENCE_SLOTS : DEFAULT_SERVICE_SLOTS;

  const slots: TimeSlot[] = baseSlots.map((baseSlot) => {
    // Sum booked capacity for this slot
    const bookedCount = confirmedBookings.reduce((sum, b) => {
      if (b.status === "CANCELLED" || b.status === "DECLINED") return sum;
      if (b.startDate === dateStr && (b.startTime === baseSlot.startTime || !b.startTime)) {
        return sum + (b.participantCount || b.guestCount || 1);
      }
      return sum;
    }, 0);

    // Sum held capacity for this slot
    const heldCount = activeHolds.reduce((sum, h) => {
      if (!isHoldActive(h)) return sum;
      if (h.startDate === dateStr && (h.startTime === baseSlot.startTime || h.slotId === baseSlot.id)) {
        return sum + (h.quantity || 1);
      }
      return sum;
    }, 0);

    const availableCapacity = Math.max(0, baseSlot.capacity - bookedCount - heldCount);
    const isSlotAvailable = availableCapacity > 0;

    return {
      id: baseSlot.id,
      startTime: baseSlot.startTime,
      endTime: baseSlot.endTime,
      label: baseSlot.label,
      totalCapacity: baseSlot.capacity,
      availableCapacity,
      isAvailable: isSlotAvailable
    };
  });

  const hasAnyAvailableSlot = slots.some((s) => s.isAvailable);

  return {
    date: dateStr,
    isAvailable: hasAnyAnySlot(slots),
    isBlockedByHost: false,
    slots,
    remainingCapacity: slots.reduce((acc, s) => acc + s.availableCapacity, 0)
  };
}

function hasAnyAnySlot(slots: TimeSlot[]): boolean {
  return slots.some((s) => s.isAvailable);
}

/**
 * Checks whether a specific requested inventory selection is fully available.
 */
export function checkInventoryAvailability(
  selection: {
    startDate: string;
    endDate?: string;
    startTime?: string;
    guestCount: number;
  },
  context: AvailabilityContext
): { available: boolean; reason?: string } {
  const { startDate, endDate, startTime, guestCount } = selection;
  const { serviceType, maxGuestCapacity, confirmedBookings, activeHolds, hostBlockedDates } = context;

  // 1. Host block check
  if (hostBlockedDates.includes(startDate)) {
    return { available: false, reason: "The selected date is blocked by the host." };
  }

  // 2. Homes / Stays check
  if (serviceType === "Homes") {
    const end = endDate || startDate;
    if (guestCount > maxGuestCapacity) {
      return {
        available: false,
        reason: `Maximum property capacity is ${maxGuestCapacity} guests.`
      };
    }

    // Overlap with confirmed bookings
    const overlapBooking = confirmedBookings.find((b) => {
      if (b.status === "CANCELLED" || b.status === "DECLINED") return false;
      const bEnd = b.endDate || b.startDate;
      return isDateRangeOverlap(startDate, end, b.startDate, bEnd);
    });

    if (overlapBooking) {
      return { available: false, reason: "The property is already booked for these dates." };
    }

    // Overlap with active holds
    const overlapHold = activeHolds.find((h) => {
      if (!isHoldActive(h)) return false;
      const hEnd = h.endDate || h.startDate;
      return isDateRangeOverlap(startDate, end, h.startDate, hEnd);
    });

    if (overlapHold) {
      return { available: false, reason: "These dates are currently held for another guest completing checkout." };
    }

    return { available: true };
  }

  // 3. Experiences & Services check
  const dayAvail = getAvailabilityForDate(startDate, context);
  if (!dayAvail.isAvailable || !dayAvail.slots) {
    return { available: false, reason: "No available time slots on this date." };
  }

  if (startTime) {
    const matchingSlot = dayAvail.slots.find((s) => s.startTime === startTime || s.id === startTime);
    if (!matchingSlot) {
      return { available: false, reason: `Requested time slot '${startTime}' not found.` };
    }
    if (matchingSlot.availableCapacity < guestCount) {
      return {
        available: false,
        reason: `Only ${matchingSlot.availableCapacity} spots remaining for ${matchingSlot.label}.`
      };
    }
    return { available: true };
  }

  // If no startTime specified, verify if daily total capacity is sufficient
  if (dayAvail.remainingCapacity && dayAvail.remainingCapacity >= guestCount) {
    return { available: true };
  }
  return { available: false, reason: "No time slot with sufficient capacity available." };
}
