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

    const invoiceData = {
      invoiceNumber: `INV-${booking.bookingNumber}`,
      issuedDate: booking.confirmedAt || booking.createdAt,
      gstin: "27AABCN8492K1ZP",
      companyName: "NeighbourNest Hospitality Private Limited",
      companyAddress: "Level 8, Horizon Tech Park, Juhu Tara Road, Mumbai 400049, India",
      bookingDetails: {
        bookingNumber: booking.bookingNumber,
        serviceType: booking.serviceType,
        listingTitle: booking.listingTitle,
        location: `${booking.listingLocation}, ${booking.listingCountry}`,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        hostName: booking.hostName,
        dates: booking.serviceType === "Homes" 
          ? `${booking.startDate} to ${booking.endDate || booking.startDate} (${booking.nights || 1} nights)`
          : `${booking.startDate} at ${booking.startTime || "Scheduled time"}`,
        guestCount: booking.guestCount
      },
      payment: {
        method: booking.paymentMethod || "UPI",
        reference: booking.paymentReference,
        status: booking.paymentStatus,
        currency: booking.pricing.currency
      },
      pricing: booking.pricing
    };

    return NextResponse.json({ success: true, data: invoiceData });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to generate invoice." } },
      { status: 500 }
    );
  }
}
