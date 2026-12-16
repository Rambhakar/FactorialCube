
import { api } from "./api";

// ==========================================
// API RESPONSE TYPES
// ==========================================

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data: T;
}

export interface Pagination {
   total: number;
   page: number;
   limit: number;
   totalPages: number;
}

// ==========================================
// POPULATED DOCUMENT TYPES
// ==========================================

export interface ClientInvoiceReference {
   _id?: string;
   invoiceNumber?: string;
   total?: number;
   amountPaid?: number;
   balanceDue?: number;
   status?: string;
}

export interface ClientProjectReference {
   _id?: string;
   name?: string;
   status?: string;
}

// ==========================================
// CLIENT INVOICE TYPE
// ==========================================

export interface ClientInvoice {
   _id: string;
   invoiceNumber: string;
   client: string;
   project?: ClientProjectReference | string | null;
   items: {
      description: string;
      quantity: number;
      unitPrice: number;
      taxRate: number;
      amount: number;
   }[];
   subtotal: number;
   discount: number;
   taxAmount: number;
   total: number;
   amountPaid: number;
   balanceDue: number;
   currency: string;
   status:
   | "draft"
   | "sent"
   | "partially_paid"
   | "paid"
   | "overdue"
   | "cancelled";
   gstEnabled: boolean;
   gstin?: string;
   placeOfSupply?: string;
   issueDate: string;
   dueDate: string;
   notes?: string;
   terms?: string;
   paidAt?: string | null;
   createdAt: string;
   updatedAt: string;
}

// ==========================================
// CLIENT PAYMENT TYPE
// ==========================================

export interface ClientPayment {
   _id: string;
   paymentNumber: string;
   client: string;
   invoice: ClientInvoiceReference | string | null;
   project?: ClientProjectReference | string | null;
   amount: number;
   currency: string;
   method: "razorpay" | "cash" | "bank_transfer";
   status:
   | "pending"
   | "processing"
   | "completed"
   | "failed"
   | "refunded";
   razorpayOrderId?: string;
   razorpayPaymentId?: string;
   transactionReference?: string;
   receiptNumber?: string;
   paidAt?: string | null;
   verifiedAt?: string | null;
   failureReason?: string;
   refundAmount?: number;
   refundedAt?: string | null;
   notes?: string;
   createdAt: string;
   updatedAt: string;
}

// ==========================================
// RESPONSE DATA TYPES
// ==========================================

interface InvoiceListData {
   invoices: ClientInvoice[];
   pagination: Pagination;
}

interface InvoiceDetailData {
   invoice: ClientInvoice;
}

interface PaymentListData {
   payments: ClientPayment[];
   pagination: Pagination;
}

interface PaymentDetailData {
   payment: ClientPayment;
}

// ==========================================
// RESPONSE VALIDATION
// ==========================================

function ensureSuccess<T>(response: ApiResponse<T>): T {
   if (!response?.success || !response.data) {
      throw new Error(
         response?.message || "Unable to retrieve billing information."
      );
   }

   return response.data;
}

// ==========================================
// CLIENT INVOICES API
// ==========================================

export async function getMyInvoices(
   page = 1,
   limit = 100
): Promise<ClientInvoice[]> {
   const response = await api.get<ApiResponse<InvoiceListData>>(
      `/client/invoices?page=${page}&limit=${limit}`
   );

   const data = ensureSuccess(response);

   return Array.isArray(data.invoices) ? data.invoices : [];
}

export async function getMyInvoiceById(
   invoiceId: string
): Promise<ClientInvoice> {
   if (!invoiceId) {
      throw new Error("Invoice ID is required.");
   }

   const response = await api.get<ApiResponse<InvoiceDetailData>>(
      `/client/invoices/${encodeURIComponent(invoiceId)}`
   );

   const data = ensureSuccess(response);

   if (!data.invoice) {
      throw new Error("Invoice details not found.");
   }

   return data.invoice;
}

// ==========================================
// CLIENT PAYMENTS API
// ==========================================

export async function getMyPayments(
   page = 1,
   limit = 100
): Promise<ClientPayment[]> {
   const response = await api.get<ApiResponse<PaymentListData>>(
      `/payments/client?page=${page}&limit=${limit}`
   );

   const data = ensureSuccess(response);

   return Array.isArray(data.payments) ? data.payments : [];
}

export async function getMyPaymentById(
   paymentId: string
): Promise<ClientPayment> {
   if (!paymentId) {
      throw new Error("Payment ID is required.");
   }

   const response = await api.get<ApiResponse<PaymentDetailData>>(
      `/payments/client/${encodeURIComponent(paymentId)}`
   );

   const data = ensureSuccess(response);

   if (!data.payment) {
      throw new Error("Payment details not found.");
   }

   return data.payment;
}
