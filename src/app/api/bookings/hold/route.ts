import { NextRequest, NextResponse } from "next/server";
import { createBookingHold } from "@/lib/bookingService";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      listingId,
      guestId,
      startDate,
      endDate,
      startTime,
      endTime,
      slotId,
      quantity = 1
    } = body;

    if (!listingId || !startDate || !guestId) {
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

    const result = await createBookingHold({
      listingId,
      guestId,
      startDate,
      endDate,
      startTime,
      endTime,
      slotId,
      quantity: Number(quantity) || 1
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "LISTING_UNAVAILABLE",
            message: result.error || "The selected inventory is no longer available."
          }
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, data: result.hold });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: err.message || "Failed to create hold." }
      },
      { status: 500 }
    );
  }
}
