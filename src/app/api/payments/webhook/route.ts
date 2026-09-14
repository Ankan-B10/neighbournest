import { NextRequest, NextResponse } from "next/server";
import { paymentService } from "@/lib/paymentService";
import { getAllBookings } from "@/lib/bookingService";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { doc, updateDoc, setDoc } from "firebase/firestore";

const processedWebhookEvents = new Set<string>();

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature") || "";

    // 1. Verify signature
    const isValid = paymentService.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_SIGNATURE", message: "Webhook signature verification failed." } },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    const eventId = event.id || event.provider_event_id;

    // 2. Idempotency check
    if (eventId && processedWebhookEvents.has(eventId)) {
      return NextResponse.json({ success: true, message: "Event already processed.", idempotent: true });
    }

    if (eventId) {
      processedWebhookEvents.add(eventId);
    }

    // 3. Handle event types
    if (event.type === "payment_intent.succeeded" || event.event === "payment.captured") {
      const bookingId = event.data?.object?.bookingId || event.payload?.payment?.entity?.notes?.bookingId;
      if (bookingId) {
        const bookings = await getAllBookings();
        const booking = bookings.find((b) => b.id === bookingId);
        if (booking && booking.status !== "CONFIRMED") {
          booking.status = "CONFIRMED";
          booking.paymentStatus = "PAID";
          booking.confirmedAt = new Date().toISOString();

          if (isFirebaseConfigured && db) {
            try {
              await updateDoc(doc(db, "bookings", booking.id), {
                status: "CONFIRMED",
                paymentStatus: "PAID",
                confirmedAt: booking.confirmedAt
              });
            } catch {}
          }
        }
      }
    }

    return NextResponse.json({ success: true, received: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "WEBHOOK_ERROR", message: err.message || "Webhook handling error." } },
      { status: 500 }
    );
  }
}
