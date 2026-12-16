
import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "../config/env.js";

// ==========================================
// TYPES
// ==========================================

export interface RazorpayOrderInput {
   amount: number; // Amount in paise
   currency?: string;
   receipt: string;
   notes?: Record<string, string>;
}

export interface RazorpayOrder {
   id: string;
   entity: string;
   amount: number;
   amount_paid: number;
   amount_due: number;
   currency: string;
   receipt: string;
   status: string;
   created_at: number;
}

export interface RazorpayPayment {
   id: string;
   entity: string;
   amount: number;
   currency: string;
   status: string;
   order_id: string | null;
   invoice_id?: string | null;
   captured: boolean;
   created_at: number;
   method?: string;
}

interface RazorpayErrorResponse {
   error?: {
      code?: string;
      description?: string;
      reason?: string;
   };
}

export class RazorpayServiceError extends Error {
   constructor(
      message: string,
      public readonly statusCode = 502
   ) {
      super(message);
      this.name = "RazorpayServiceError";
   }
}

// ==========================================
// CONFIGURATION
// ==========================================

const RAZORPAY_API_URL = "https://api.razorpay.com/v1";

function getCredentials() {
   const keyId = env.RAZORPAY_KEY_ID;
   const keySecret = env.RAZORPAY_KEY_SECRET;

   if (!keyId || !keySecret) {
      throw new RazorpayServiceError(
         "Razorpay credentials are not configured.",
         503
      );
   }

   return { keyId, keySecret };
}

function getWebhookSecret(): string {
   const secret = env.RAZORPAY_WEBHOOK_SECRET;

   if (!secret) {
      throw new RazorpayServiceError(
         "Razorpay webhook secret is not configured.",
         503
      );
   }

   return secret;
}

// ==========================================
// API REQUEST HELPER
// ==========================================

async function razorpayRequest<T>(
   endpoint: string,
   options: {
      method?: "GET" | "POST";
      body?: Record<string, unknown>;
   } = {}
): Promise<T> {
   const { keyId, keySecret } = getCredentials();

   const authorization = Buffer.from(
      `${keyId}:${keySecret}`
   ).toString("base64");

   let response: globalThis.Response;

   try {
      response = await fetch(
         `${RAZORPAY_API_URL}${endpoint}`,
         {
            method: options.method ?? "GET",
            headers: {
               Authorization: `Basic ${authorization}`,
               "Content-Type": "application/json",
               Accept: "application/json",
            },
            ...(options.body
               ? { body: JSON.stringify(options.body) }
               : {}),
            signal: AbortSignal.timeout(15000),
         }
      );
   } catch {
      throw new RazorpayServiceError(
         "Unable to connect to Razorpay. Please try again."
      );
   }

   const data: unknown = await response.json().catch(() => null);

   if (!response.ok) {
      const errorData = data as RazorpayErrorResponse | null;

      throw new RazorpayServiceError(
         errorData?.error?.description ||
         "Razorpay API request failed.",
         response.status >= 400 && response.status < 500
            ? response.status
            : 502
      );
   }

   return data as T;
}

// ==========================================
// CREATE RAZORPAY ORDER
// ==========================================

export async function createRazorpayOrder(
   input: RazorpayOrderInput
): Promise<RazorpayOrder> {
   if (
      !Number.isSafeInteger(input.amount) ||
      input.amount <= 0 ||
      input.amount > 10000000000
   ) {
      throw new RazorpayServiceError(
         "Invalid Razorpay order amount.",
         400
      );
   }

   const receipt = input.receipt.trim();

   if (!receipt || receipt.length > 40) {
      throw new RazorpayServiceError(
         "Receipt must contain between 1 and 40 characters.",
         400
      );
   }

   const currency = (input.currency ?? "INR").toUpperCase();

   if (!/^[A-Z]{3}$/.test(currency)) {
      throw new RazorpayServiceError(
         "Invalid payment currency.",
         400
      );
   }

   return razorpayRequest<RazorpayOrder>(
      "/orders",
      {
         method: "POST",
         body: {
            amount: input.amount,
            currency,
            receipt,
            notes: input.notes ?? {},
         },
      }
   );
}

// ==========================================
// VERIFY CHECKOUT PAYMENT SIGNATURE
// ==========================================

export function verifyRazorpayPaymentSignature(
   orderId: string,
   paymentId: string,
   signature: string
): boolean {
   if (
      !orderId ||
      !paymentId ||
      !/^[a-f0-9]{64}$/i.test(signature)
   ) {
      return false;
   }

   try {
      const { keySecret } = getCredentials();

      const expected = createHmac("sha256", keySecret)
         .update(`${orderId}|${paymentId}`)
         .digest();

      const received = Buffer.from(signature, "hex");

      return (
         received.length === expected.length &&
         timingSafeEqual(expected, received)
      );
   } catch {
      return false;
   }
}

// ==========================================
// VERIFY WEBHOOK SIGNATURE
// ==========================================

// IMPORTANT:
// Pass the original raw HTTP request body.
// Do not pass JSON.stringify(req.body).

export function verifyRazorpayWebhookSignature(
   rawBody: Buffer | string,
   signature: string
): boolean {
   if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
      return false;
   }

   try {
      const webhookSecret = getWebhookSecret();

      const expected = createHmac(
         "sha256",
         webhookSecret
      )
         .update(rawBody)
         .digest();

      const received = Buffer.from(signature, "hex");

      return (
         received.length === expected.length &&
         timingSafeEqual(expected, received)
      );
   } catch {
      return false;
   }
}

// ==========================================
// FETCH RAZORPAY ORDER
// ==========================================

export async function fetchRazorpayOrder(
   orderId: string
): Promise<RazorpayOrder> {
   if (!/^order_[a-zA-Z0-9]+$/.test(orderId)) {
      throw new RazorpayServiceError(
         "Invalid Razorpay order ID.",
         400
      );
   }

   return razorpayRequest<RazorpayOrder>(
      `/orders/${encodeURIComponent(orderId)}`
   );
}

// ==========================================
// FETCH RAZORPAY PAYMENT
// ==========================================

export async function fetchRazorpayPayment(
   paymentId: string
): Promise<RazorpayPayment> {
   if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId)) {
      throw new RazorpayServiceError(
         "Invalid Razorpay payment ID.",
         400
      );
   }

   return razorpayRequest<RazorpayPayment>(
      `/payments/${encodeURIComponent(paymentId)}`
   );
}




