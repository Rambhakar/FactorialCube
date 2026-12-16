import { api } from "./api";

// ==========================================
// TYPES
// ==========================================

export type InvoiceStatus =
   | "draft"
   | "sent"
   | "partially_paid"
   | "paid"
   | "overdue"
   | "cancelled";

export interface InvoiceItem {
   description: string;
   quantity: number;
   unitPrice: number;
   taxRate: number;
   amount?: number;
}

export interface InvoiceClient {
   _id: string;
   firstName: string;
   lastName: string;
   email: string;
   companyName?: string;
}

export interface InvoiceProject {
   _id: string;
   name: string;
   status?: string;
}

export interface Invoice {
   _id: string;
   invoiceNumber: string;
   client: InvoiceClient | string;
   project?: InvoiceProject | string | null;
   createdBy?: {
      _id: string;
      firstName: string;
      lastName: string;
      email: string;
   } | string;

   items: InvoiceItem[];

   subtotal: number;
   discount: number;
   taxAmount: number;
   total: number;

   amountPaid: number;
   balanceDue: number;

   currency: string;
   status: InvoiceStatus;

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

export interface InvoicePayload {
   clientId: string;
   projectId?: string;
   items: InvoiceItem[];
   discount?: number;
   currency?: string;
   gstEnabled?: boolean;
   gstin?: string;
   placeOfSupply?: string;
   issueDate?: string;
   dueDate: string;
   notes?: string;
   terms?: string;
}

export interface InvoiceUpdatePayload {
   items?: InvoiceItem[];
   discount?: number;
   dueDate?: string;
   notes?: string;
   terms?: string;
   gstEnabled?: boolean;
   gstin?: string | null;
   placeOfSupply?: string | null;
}

interface InvoiceListResponse {
   success: boolean;
   message?: string;
   data: {
      invoices: Invoice[];
      pagination: {
         total: number;
         page: number;
         limit: number;
         totalPages: number;
      };
   };
}

interface SingleInvoiceResponse {
   success: boolean;
   message?: string;
   data: {
      invoice: Invoice;
   };
}

interface CreateInvoiceResponse {
   success: boolean;
   message?: string;
   data: {
      invoice: Invoice;
   };
}

// ==========================================
// SERVICE
// ==========================================

export const adminInvoicesService = {
   async getInvoices(params?: {
      page?: number;
      limit?: number;
      status?: InvoiceStatus;
      clientId?: string;
   }) {
      const query = new URLSearchParams();

      query.set("page", String(params?.page ?? 1));
      query.set("limit", String(params?.limit ?? 100));

      if (params?.status) {
         query.set("status", params.status);
      }

      if (params?.clientId) {
         query.set("clientId", params.clientId);
      }

      const response = await api.get<InvoiceListResponse>(
         `/admin/invoices?${query.toString()}`
      );

      return response.data;
   },

   async getInvoiceById(invoiceId: string) {
      const response = await api.get<SingleInvoiceResponse>(
         `/admin/invoices/${invoiceId}`
      );

      return response.data.invoice;
   },

   async createInvoice(payload: InvoicePayload) {
      const response = await api.post<CreateInvoiceResponse>(
         "/admin/invoices",
         payload
      );

      return response.data.invoice;
   },

   async updateInvoice(
      invoiceId: string,
      payload: InvoiceUpdatePayload
   ) {
      const response = await api.patch<SingleInvoiceResponse>(
         `/admin/invoices/${invoiceId}`,
         payload
      );

      return response.data.invoice;
   },

   async updateStatus(
      invoiceId: string,
      status: "sent" | "cancelled"
   ) {
      const response = await api.patch<SingleInvoiceResponse>(
         `/admin/invoices/${invoiceId}/status`,
         { status }
      );

      return response.data.invoice;
   },
};

export default adminInvoicesService;