
import { env } from "../config/env.js";

// ==========================================
// TYPES
// ==========================================

export interface PhonePeOrderInput {
   merchantOrderId: string;
   amount: number;
   redirectUrl: string;
   expireAfter?: number;
   metaInfo?: Record<string, string>;
}

export interface PhonePeOrderResponse {
   orderId: string;
   state: string;
   expireAt: number;
   redirectUrl: string;
}

export interface PhonePePaymentDetail {
   paymentMode?: string;
   transactionId?: string;
   timestamp?: number;
   amount?: number;
   state?: string;
   rail?: {
      type?: string;
      utr?: string;
      upiTransactionId?: string;
      vpa?: string;
   };
}

export interface PhonePeOrderStatus {
   orderId: string;
   merchantOrderId?: string;
   state: "COMPLETED" | "FAILED" | "PENDING" | string;
   amount: number;
   expireAt?: number;
   paymentDetails?: PhonePePaymentDetail[];
}

interface PhonePeTokenResponse {
   access_token: string;
   token_type: string;
   expires_at: number;
}

interface PhonePeErrorResponse {
   code?: string;
   message?: string;
}

export class PhonePeServiceError extends Error {
   constructor(
      message: string,
      public readonly statusCode = 502
   ) {
      super(message);
      this.name = "PhonePeServiceError";
   }
}

// ==========================================
// ENVIRONMENT
// ==========================================

const isProduction = env.PHONEPE_ENV === "production";

const BASE_URL = isProduction
   ? "https://api.phonepe.com/apis/pg"
   : "https://api-preprod.phonepe.com/apis/pg-sandbox";

const TOKEN_URL = isProduction
   ? "https://api.phonepe.com/apis/identity-manager/v1/oauth/token"
   : "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token";

// ==========================================
// TOKEN CACHE
// ==========================================

let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let tokenPromise: Promise<string> | null = null;

function getCredentials() {
   const clientId = env.PHONEPE_CLIENT_ID;
   const clientSecret = env.PHONEPE_CLIENT_SECRET;
   const clientVersion = env.PHONEPE_CLIENT_VERSION;

   if (!clientId || !clientSecret || !clientVersion) {
      throw new PhonePeServiceError(
         "PhonePe credentials are not configured.",
         503
      );
   }

   return {
      clientId,
      clientSecret,
      clientVersion,
   };
}

// ==========================================
// API ERROR
// ==========================================

async function readError(
   response: globalThis.Response
): Promise<string> {
   const data = await response
      .json()
      .catch(() => null) as PhonePeErrorResponse | null;

   return (
      data?.message ||
      data?.code ||
      `PhonePe request failed (${response.status}).`
   );
}

// ==========================================
// GET ACCESS TOKEN
// ==========================================

export async function getPhonePeAccessToken(): Promise<string> {
   if (
      cachedToken &&
      tokenExpiresAt > Date.now() + 60000
   ) {
      return cachedToken;
   }

   if (tokenPromise) {
      return tokenPromise;
   }

   tokenPromise = (async () => {
      const {
         clientId,
         clientSecret,
         clientVersion,
      } = getCredentials();

      const body = new URLSearchParams();

      body.set("client_id", clientId);
      body.set("client_version", String(clientVersion));
      body.set("client_secret", clientSecret);
      body.set("grant_type", "client_credentials");

      let response: globalThis.Response;

      try {
         response = await fetch(TOKEN_URL, {
            method: "POST",
            headers: {
               "Content-Type": "application/x-www-form-urlencoded",
            },
            body: body.toString(),
            signal: AbortSignal.timeout(15000),
         });
      } catch {
         throw new PhonePeServiceError(
            "Unable to connect to PhonePe authentication service."
         );
      }

      if (!response.ok) {
         throw new PhonePeServiceError(
            await readError(response),
            response.status >= 400 && response.status < 500
               ? response.status
               : 502
         );
      }

      const data = await response.json() as PhonePeTokenResponse;

      if (
         !data.access_token ||
         !Number.isFinite(data.expires_at)
      ) {
         throw new PhonePeServiceError(
            "Invalid PhonePe authentication response."
         );
      }

      cachedToken = data.access_token;
      tokenExpiresAt = data.expires_at * 1000;

      return cachedToken;
   })();

   try {
      return await tokenPromise;
   } finally {
      tokenPromise = null;
   }
}

// ==========================================
// AUTHENTICATED REQUEST
// ==========================================

async function phonePeRequest<T>(
   endpoint: string,
   options: {
      method?: "GET" | "POST";
      body?: Record<string, unknown>;
   } = {}
): Promise<T> {
   const token = await getPhonePeAccessToken();

   let response: globalThis.Response;

   try {
      response = await fetch(`${BASE_URL}${endpoint}`, {
         method: options.method ?? "GET",
         headers: {
            Authorization: `O-Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
         },
         ...(options.body
            ? { body: JSON.stringify(options.body) }
            : {}),
         signal: AbortSignal.timeout(15000),
      });
   } catch {
      throw new PhonePeServiceError(
         "Unable to connect to PhonePe payment service."
      );
   }

   if (!response.ok) {
      throw new PhonePeServiceError(
         await readError(response),
         response.status >= 400 && response.status < 500
            ? response.status
            : 502
      );
   }

   return await response.json() as T;
}

// ==========================================
// CREATE PAYMENT
// ==========================================

export async function createPhonePePayment(
   input: PhonePeOrderInput
): Promise<PhonePeOrderResponse> {
   const merchantOrderId = input.merchantOrderId.trim();

   if (!/^[A-Za-z0-9_-]{1,63}$/.test(merchantOrderId)) {
      throw new PhonePeServiceError(
         "Invalid PhonePe merchant order ID.",
         400
      );
   }

   if (
      !Number.isSafeInteger(input.amount) ||
      input.amount < 100 ||
      input.amount > 10000000000
   ) {
      throw new PhonePeServiceError(
         "Invalid PhonePe payment amount.",
         400
      );
   }

   let redirectUrl: URL;

   try {
      redirectUrl = new URL(input.redirectUrl);
   } catch {
      throw new PhonePeServiceError(
         "Invalid payment redirect URL.",
         400
      );
   }

   if (!["http:", "https:"].includes(redirectUrl.protocol)) {
      throw new PhonePeServiceError(
         "Invalid redirect URL protocol.",
         400
      );
   }

   const expireAfter = input.expireAfter ?? 1200;

   if (
      !Number.isInteger(expireAfter) ||
      expireAfter < 300 ||
      expireAfter > 3600
   ) {
      throw new PhonePeServiceError(
         "Payment expiry must be between 300 and 3600 seconds.",
         400
      );
   }

   return phonePeRequest<PhonePeOrderResponse>(
      "/checkout/v2/pay",
      {
         method: "POST",
         body: {
            merchantOrderId,
            amount: input.amount,
            expireAfter,
            paymentFlow: {
               type: "PG_CHECKOUT",
               merchantUrls: {
                  redirectUrl: redirectUrl.toString(),
               },
            },
            ...(input.metaInfo
               ? { metaInfo: input.metaInfo }
               : {}),
         },
      }
   );
}

// ==========================================
// CHECK ORDER STATUS
// ==========================================

export async function getPhonePeOrderStatus(
   merchantOrderId: string,
   details = true
): Promise<PhonePeOrderStatus> {
   if (!/^[A-Za-z0-9_-]{1,63}$/.test(merchantOrderId)) {
      throw new PhonePeServiceError(
         "Invalid PhonePe merchant order ID.",
         400
      );
   }

   const query = new URLSearchParams();
   query.set("details", String(details));

   return phonePeRequest<PhonePeOrderStatus>(
      `/checkout/v2/order/${encodeURIComponent(merchantOrderId)}/status?${query.toString()}`
   );
}

// ==========================================
// RESET TOKEN CACHE
// ==========================================

export function resetPhonePeTokenCache(): void {
   cachedToken = null;
   tokenExpiresAt = 0;
   tokenPromise = null;
}
