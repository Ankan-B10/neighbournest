import { NextRequest, NextResponse } from "next/server";
import { getListingById } from "@/lib/listingsService";
import { getAllBookings, getAllHolds, getBlockedDates } from "@/lib/bookingService";
import { getAvailabilityForDate, AvailabilityContext } from "@/lib/availabilityEngine";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const listing = await getListingById(id);
    if (!listing) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Listing not found." } },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const dateQuery = searchParams.get("date");
    const allBookings = await getAllBookings();
    const allHolds = await getAllHolds();
    const blockedDates = await getBlockedDates(id);

    const context: AvailabilityContext = {
      listingId: id,
      serviceType: listing.serviceType || "Homes",
      maxGuestCapacity: listing.guestCount || 4,
      confirmedBookings: allBookings.filter((b) => b.listingId === id),
      activeHolds: allHolds.filter((h) => h.listingId === id),
      hostBlockedDates: blockedDates
    };

    if (dateQuery) {
      const dayAvail = getAvailabilityForDate(dateQuery, context);
      return NextResponse.json({ success: true, data: dayAvail });
    }

    // Return next 14 days availability calendar
    const today = new Date();
    const days = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      days.push(getAvailabilityForDate(dateStr, context));
    }

    return NextResponse.json({
      success: true,
      data: {
        listingId: id,
        serviceType: listing.serviceType || "Homes",
        blockedDates,
        days
      }
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch availability." } },
      { status: 500 }
    );
  }
}
