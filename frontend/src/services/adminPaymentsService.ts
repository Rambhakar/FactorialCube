
import { api } from "./api";

// ==========================================
// TYPES
// ==========================================

export type PaymentMethod = "razorpay" | "cash" | "bank_transfer";

export type PaymentStatus =
   | "pending"
   | "processing"
   | "completed"
   | "failed"
   | "refunded";

export interface PaymentClient {
   _id: string;
   firstName: string;
   lastName: string;
   email?: string;
   companyName?: string;
}

export interface PaymentInvoice {
   _id: string;
   invoiceNumber: string;
   total: number;
   balanceDue?: number;
   amountPaid?: number;
   status?: string;
}

export interface PaymentProject {
   _id: string;
   name: string;
}

export interface AdminPayment {
   _id: string;
   paymentNumber: string;
   client: PaymentClient | string;
   invoice: PaymentInvoice | string;
   project?: PaymentProject | string | null;
   amount: number;
   currency: string;
   method: PaymentMethod;
   status: PaymentStatus;
   transactionReference?: string;
   receiptNumber?: string;
   paidAt?: string | null;
   verifiedAt?: string | null;
   verifiedBy?: {
      _id: string;
      firstName: string;
      lastName: string;
   } | null;
   failureReason?: string;
   refundAmount?: number;
   refundedAt?: string | null;
   notes?: string;
   createdAt: string;
   updatedAt: string;
}

export interface PaymentPagination {
   total: number;
   page: number;
   limit: number;
   totalPages: number;
}

interface PaymentsListResponse {
   success: boolean;
   message?: string;
   data: {
      payments: AdminPayment[];
      pagination: PaymentPagination;
   };
}

interface PaymentResponse {
   success: boolean;
   message?: string;
   data: {
      payment: AdminPayment;
   };
}

export interface OfflinePaymentPayload {
   invoiceId: string;
   amount: number;
   method: "cash" | "bank_transfer";
   transactionReference?: string;
   notes?: string;
}

export interface VerifyPaymentResponse {
   success: boolean;
   message?: string;
   data: {
      payment: AdminPayment;
   };
}

// ==========================================
// SERVICE
// ==========================================

export const adminPaymentsService = {

   // --------------------------------------
   // GET ALL ADMIN PAYMENTS
   // --------------------------------------

   async getPayments(params?: {
      page?: number;
      limit?: number;
      status?: PaymentStatus;
      method?: PaymentMethod;
      clientId?: string;
   }) {
      const query = new URLSearchParams();

      query.set("page", String(params?.page ?? 1));
      query.set("limit", String(params?.limit ?? 100));

      if (params?.status) {
         query.set("status", params.status);
      }

      if (params?.method) {
         query.set("method", params.method);
      }

      if (params?.clientId) {
         query.set("clientId", params.clientId);
      }

      const response = await api.get<PaymentsListResponse>(
         `/payments/admin?${query.toString()}`
      );

      return response.data;
   },

   // --------------------------------------
   // GET PAYMENT DETAILS
   // --------------------------------------

   async getPaymentById(paymentId: string) {
      const response = await api.get<PaymentResponse>(
         `/payments/admin/${encodeURIComponent(paymentId)}`
      );

      return response.data.payment;
   },

   // --------------------------------------
   // RECORD OFFLINE PAYMENT
   // --------------------------------------

   async recordOfflinePayment(payload: OfflinePaymentPayload) {
      const response = await api.post<PaymentResponse>(
         "/payments/admin/offline",
         payload
      );

      return response.data.payment;
   },

   // --------------------------------------
   // VERIFY OFFLINE PAYMENT
   // --------------------------------------

   async verifyOfflinePayment(paymentId: string) {
      if (!paymentId?.trim()) {
         throw new Error("Payment ID is required.");
      }

      const response = await api.post<VerifyPaymentResponse>(
         `/payments/admin/${encodeURIComponent(paymentId)}/verify`
      );

      return response.data.payment;
   },
};

export default adminPaymentsService;
