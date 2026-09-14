import { NextRequest, NextResponse } from "next/server";
import { getAllBookings } from "@/lib/bookingService";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hostId = searchParams.get("hostId");

    const allBookings = await getAllBookings();
    const hostBookings = hostId
      ? allBookings.filter((b) => b.hostId === hostId || b.hostId === "demo-owner-1")
      : allBookings;

    const payouts = hostBookings
      .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
      .map((b) => ({
        id: `pay_${b.id}`,
        bookingId: b.id,
        bookingNumber: b.bookingNumber,
        listingTitle: b.listingTitle,
        grossAmount: b.pricing.subtotal,
        platformFee: b.pricing.platformFee,
        netAmount: b.pricing.hostEarning,
        currency: b.pricing.currency,
        status: b.status === "COMPLETED" ? "PAID" : "ELIGIBLE",
        eligibleAt: b.startDate,
        createdAt: b.createdAt
      }));

    const totalGross = payouts.reduce((sum, p) => sum + p.grossAmount, 0);
    const totalPlatformFee = payouts.reduce((sum, p) => sum + p.platformFee, 0);
    const totalNet = payouts.reduce((sum, p) => sum + p.netAmount, 0);

    return NextResponse.json({
      success: true,
      data: {
        payouts,
        summary: {
          totalGross,
          totalPlatformFee,
          totalNet,
          currency: "INR"
        }
      }
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch payouts." } },
      { status: 500 }
    );
  }
}
