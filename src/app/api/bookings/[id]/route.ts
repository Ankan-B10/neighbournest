import { NextRequest, NextResponse } from "next/server";
import { getAllBookings } from "@/lib/bookingService";

export async function GET(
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

    return NextResponse.json({ success: true, data: booking });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch booking." } },
      { status: 500 }
    );
  }
}
