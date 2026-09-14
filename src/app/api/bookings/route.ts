import { NextRequest, NextResponse } from "next/server";
import { createBooking, getAllBookings } from "@/lib/bookingService";

export async function POST(request: NextRequest) {
  try {
    const idempotencyKey = request.headers.get("Idempotency-Key");
    const body = await request.json();

    const {
      listingId,
      guestId,
      guestName,
      guestEmail,
      guestPhone,
      startDate,
      endDate,
      startTime,
      endTime,
      guestCount = 1,
      selectedAddons,
      couponCode,
      specialRequests,
      holdId,
      paymentMethod,
      paymentReference
    } = body;

    if (!listingId || !guestId || !startDate) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "listingId, guestId, and startDate are required."
          }
        },
        { status: 400 }
      );
    }

    // Check idempotency if key provided
    if (idempotencyKey) {
      const allBookings = await getAllBookings();
      const existing = allBookings.find(
        (b) => b.holdId === idempotencyKey || (b as any).idempotencyKey === idempotencyKey
      );
      if (existing) {
        return NextResponse.json({ success: true, data: existing, idempotent: true });
      }
    }

    const result = await createBooking({
      listingId,
      guestId,
      guestName,
      guestEmail,
      guestPhone,
      startDate,
      endDate,
      startTime,
      endTime,
      guestCount: Number(guestCount) || 1,
      selectedAddons,
      couponCode,
      specialRequests,
      holdId,
      paymentMethod,
      paymentReference
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "BOOKING_FAILED", message: result.error || "Failed to create booking." }
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data: result.booking }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: err.message || "Failed to create booking." }
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const guestId = searchParams.get("guestId");
    const hostId = searchParams.get("hostId");

    const allBookings = await getAllBookings();
    let filtered = allBookings;

    if (guestId) {
      filtered = filtered.filter((b) => b.guestId === guestId);
    } else if (hostId) {
      filtered = filtered.filter((b) => b.hostId === hostId);
    }

    // Sort descending by creation date
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ success: true, data: filtered });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch bookings." }
      },
      { status: 500 }
    );
  }
}
