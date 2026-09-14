import { NextRequest, NextResponse } from "next/server";
import { getAllBookings } from "@/lib/bookingService";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hostId = searchParams.get("hostId");

    const allBookings = await getAllBookings();
    let hostBookings = allBookings;

    if (hostId) {
      hostBookings = allBookings.filter((b) => b.hostId === hostId || b.hostId === "demo-owner-1");
    }

    hostBookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ success: true, data: hostBookings });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch host bookings." } },
      { status: 500 }
    );
  }
}
