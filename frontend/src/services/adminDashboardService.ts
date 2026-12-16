
import api from "./api";

export interface DashboardClient {
   _id: string;
   firstName?: string;
   lastName?: string;
   companyName?: string;
   email?: string;
   status?: string;
   createdAt?: string;
}

export interface DashboardProject {
   _id: string;
   name: string;
   status: string;
   progress?: number;
   budget?: number;
   currency?: string;
   client?: DashboardClient | string | null;
   createdAt?: string;
   deadline?: string;
}

export interface DashboardInvoice {
   _id: string;
   invoiceNumber?: string;
   status: string;
   total?: number;
   totalAmount?: number;
   amount?: number;
   amountPaid?: number;
   balanceDue?: number;
   currency?: string;
   createdAt?: string;
}

export interface DashboardPayment {
   _id: string;
   status: string;
   amount?: number;
   currency?: string;
   createdAt?: string;
   paidAt?: string | null;
}

type ListKey = "clients" | "projects" | "invoices" | "payments";

interface ApiResponse {
   success?: boolean;
   message?: string;
   data?: unknown;
   [key: string]: unknown;
}

function getErrorMessage(error: unknown): string {
   if (error instanceof Error) {
      return error.message;
   }

   if (typeof error === "string") {
      return error;
   }

   if (error && typeof error === "object") {
      const item = error as Record<string, unknown>;

      if (typeof item.message === "string") return item.message;
      if (typeof item.error === "string") return item.error;
   }

   return "Unknown API error";
}

function extractList<T>(response: unknown, key: ListKey): T[] {
   if (!response || typeof response !== "object") {
      throw new Error(`${key}: Invalid API response.`);
   }

   const root = response as ApiResponse;

   if (root.success === false) {
      throw new Error(root.message || `${key} API returned an error.`);
   }

   const data = root.data;

   // Format 1: { success: true, data: { clients: [] } }
   if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      Array.isArray((data as Record<string, unknown>)[key])
   ) {
      return (data as Record<string, unknown>)[key] as T[];
   }

   // Format 2: { success: true, data: [] }
   if (Array.isArray(data)) {
      return data as T[];
   }

   // Format 3: { clients: [] }
   if (Array.isArray(root[key])) {
      return root[key] as T[];
   }

   // Format 4: { data: { data: { clients: [] } } }
   if (data && typeof data === "object" && !Array.isArray(data)) {
      const nested = (data as Record<string, unknown>).data;

      if (
         nested &&
         typeof nested === "object" &&
         !Array.isArray(nested) &&
         Array.isArray((nested as Record<string, unknown>)[key])
      ) {
         return (nested as Record<string, unknown>)[key] as T[];
      }
   }

   throw new Error(
      `${key}: Expected an array in the API response. Check backend response structure.`
   );
}

async function getList<T>(
   endpoint: string,
   key: ListKey
): Promise<T[]> {
   try {
      const response = await api.get<unknown>(endpoint);
      return extractList<T>(response, key);
   } catch (error) {
      const message = getErrorMessage(error);

      console.error(`[Dashboard API] ${key}:`, {
         endpoint,
         error: message,
      });

      throw new Error(`${key}: ${message}`);
   }
}

export const adminDashboardService = {
   getClients() {
      return getList<DashboardClient>(
         "/admin/clients?page=1&limit=100",
         "clients"
      );
   },

   getProjects() {
      return getList<DashboardProject>(
         "/admin/projects?page=1&limit=100",
         "projects"
      );
   },

   getInvoices() {
      return getList<DashboardInvoice>(
         "/admin/invoices?page=1&limit=100",
         "invoices"
      );
   },


   getPayments() {
      return getList<DashboardPayment>(
         "/payments/admin?page=1&limit=100",
         "payments"
      );
   },

};
