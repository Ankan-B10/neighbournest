import { NextRequest, NextResponse } from "next/server";
import { getListingById } from "@/lib/listingsService";
import { getAllBookings, getBlockedDates, toggleHostDateBlock } from "@/lib/bookingService";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const listingId = searchParams.get("listingId");

    if (!listingId) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "listingId is required." } },
        { status: 400 }
      );
    }

    const listing = await getListingById(listingId);
    if (!listing) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Listing not found." } },
        { status: 404 }
      );
    }

    const allBookings = await getAllBookings();
    const listingBookings = allBookings.filter((b) => b.listingId === listingId && b.status !== "CANCELLED");
    const blockedDates = await getBlockedDates(listingId);

    return NextResponse.json({
      success: true,
      data: {
        listingId,
        listingTitle: listing.title,
        serviceType: listing.serviceType || "Homes",
        blockedDates,
        bookings: listingBookings.map((b) => ({
          id: b.id,
          bookingNumber: b.bookingNumber,
          guestName: b.guestName,
          startDate: b.startDate,
          endDate: b.endDate,
          startTime: b.startTime,
          status: b.status,
          guestCount: b.guestCount
        }))
      }
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch calendar." } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { listingId, date } = body;

    if (!listingId || !date) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "listingId and date are required." } },
        { status: 400 }
      );
    }

    const updatedBlockedDates = await toggleHostDateBlock(listingId, date);
    return NextResponse.json({ success: true, data: { blockedDates: updatedBlockedDates } });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to update calendar." } },
      { status: 500 }
    );
  }
}
