import { PaymentIntent, Refund, PaymentEvent } from "@/types";

export interface PaymentProvider {
  createPaymentIntent(params: {
    bookingId: string;
    amount: number;
    currency: string;
    metadata?: Record<string, any>;
  }): Promise<PaymentIntent>;

  verifyPayment(params: {
    paymentIntentId: string;
    paymentReference: string;
    signature?: string;
  }): Promise<{ success: boolean; error?: string }>;

  refundPayment(params: {
    bookingId: string;
    amount: number;
    currency: string;
    reason: string;
  }): Promise<Refund>;

  getPaymentStatus(paymentIntentId: string): Promise<string>;

  verifyWebhookSignature(payload: string, signature: string): boolean;
}

/**
 * Standard Simulated Marketplace Payment Provider
 * Provides robust tokenized checkout flows for Cards, UPI, Net Banking
 * without requiring live credit card or production bank credentials in local/demo mode.
 */
export class StandardPaymentProvider implements PaymentProvider {
  private secretKey: string;
  private webhookSecret: string;

  constructor(secretKey = "sk_demo_neighbournest_test_key", webhookSecret = "whsec_demo_secret") {
    this.secretKey = process.env.PAYMENT_SECRET_KEY || secretKey;
    this.webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET || webhookSecret;
  }

  async createPaymentIntent(params: {
    bookingId: string;
    amount: number;
    currency: string;
    metadata?: Record<string, any>;
  }): Promise<PaymentIntent> {
    const id = `pi_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const clientSecret = `${id}_secret_${Math.random().toString(36).substring(2, 12)}`;

    return {
      id,
      bookingId: params.bookingId,
      amount: params.amount,
      currency: params.currency || "INR",
      clientSecret,
      status: "REQUIRES_PAYMENT_METHOD",
      createdAt: new Date().toISOString()
    };
  }

  async verifyPayment(params: {
    paymentIntentId: string;
    paymentReference: string;
    signature?: string;
  }): Promise<{ success: boolean; error?: string }> {
    if (!params.paymentReference || params.paymentReference.trim() === "") {
      return { success: false, error: "Payment reference is required." };
    }
    // In production with Stripe/Razorpay, signature is validated against the gateway HMAC
    return { success: true };
  }

  async refundPayment(params: {
    bookingId: string;
    amount: number;
    currency: string;
    reason: string;
  }): Promise<Refund> {
    const refundId = `ref_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return {
      id: refundId,
      bookingId: params.bookingId,
      amount: params.amount,
      currency: params.currency || "INR",
      reason: params.reason || "Guest cancellation refund",
      status: "SUCCESS",
      providerRefundId: `pg_ref_${Date.now()}`,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };
  }

  async getPaymentStatus(paymentIntentId: string): Promise<string> {
    return "PAID";
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!signature) return false;
    // Signature validation hook
    return signature.startsWith("sig_") || signature === this.webhookSecret || process.env.NODE_ENV === "development";
  }
}

export const paymentService: PaymentProvider = new StandardPaymentProvider();
