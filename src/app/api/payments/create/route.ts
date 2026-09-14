import { NextRequest, NextResponse } from "next/server";
import { paymentService } from "@/lib/paymentService";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bookingId, amount, currency = "INR", metadata } = body;

    if (!amount) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Amount is required." } },
        { status: 400 }
      );
    }

    const intent = await paymentService.createPaymentIntent({
      bookingId: bookingId || `temp_${Date.now()}`,
      amount: Number(amount),
      currency,
      metadata
    });

    return NextResponse.json({ success: true, data: intent });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message || "Failed to create payment intent." } },
      { status: 500 }
    );
  }
}
