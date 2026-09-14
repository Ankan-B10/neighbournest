import { NextRequest, NextResponse } from "next/server";
import { getListingById } from "@/lib/listingsService";
import { calculateAuthoritativeQuote } from "@/lib/priceEngine";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { listingId, startDate, endDate, guestCount, selectedAddons, couponCode } = body;

    if (!listingId || !startDate) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "listingId and startDate are required." } },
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

    const quote = calculateAuthoritativeQuote({
      listingPrice: listing.price,
      serviceType: listing.serviceType || "Homes",
      category: listing.category,
      startDate,
      endDate,
      guestCount: Number(guestCount) || 1,
      selectedAddons: selectedAddons || [],
      couponCode
    });

    return NextResponse.json({ success: true, data: quote });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to calculate quote." } },
      { status: 500 }
    );
  }
}
