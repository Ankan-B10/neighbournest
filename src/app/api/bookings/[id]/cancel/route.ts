import { NextRequest, NextResponse } from "next/server";
import { getAllBookings, cancelBooking, calculateCancellationRefund } from "@/lib/bookingService";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const allBookings = await getAllBookings();
    const booking = allBookings.find((b) => b.id === id || b.bookingNumber === id);

    if (!booking) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Booking not found." } },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const isPreview = searchParams.get("preview") === "true";

    // Preview calculation without modifying state
    if (isPreview) {
      const calculation = calculateCancellationRefund(booking);
      return NextResponse.json({ success: true, data: calculation });
    }

    const body = await request.json().catch(() => ({}));
    const { reason = "Guest requested cancellation", cancelledBy = "guest", actorId = booking.guestId } = body;

    const result = await cancelBooking({
      bookingId: booking.id,
      cancelledBy: cancelledBy as "guest" | "host" | "admin",
      reason,
      actorId
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: { code: "CANCELLATION_FAILED", message: result.error || "Failed to cancel." } },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data: result.booking, refund: result.refund });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to cancel booking." } },
      { status: 500 }
    );
  }
}
