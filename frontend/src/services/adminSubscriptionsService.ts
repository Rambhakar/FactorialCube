
import api from "./api";

// ==========================================
// ENDPOINTS
// ==========================================

const SUBSCRIPTIONS_ENDPOINT = "/subscriptions/admin";
const CLIENTS_ENDPOINT = "/admin/clients";
const PACKAGES_ENDPOINT = "/admin/packages";

// ==========================================
// TYPES
// ==========================================

export type BillingCycle = "monthly" | "quarterly" | "yearly";

export type SubscriptionStatus =
   | "trial"
   | "active"
   | "past_due"
   | "paused"
   | "cancelled"
   | "expired";

export interface SubscriptionClient {
   _id: string;
   firstName?: string;
   lastName?: string;
   companyName?: string;
   email?: string;
   status?: string;
   role?: string;
}

export interface SubscriptionPlan {
   _id: string;
   name?: string;
   packageName?: string;
   title?: string;
   description?: string;
   amount?: number;
   price?: number;
   monthlyPrice?: number;
   quarterlyPrice?: number;
   yearlyPrice?: number;
   currency?: string;
   isActive?: boolean;
   status?: string;
}

export interface AdminSubscription {
   _id: string;
   subscriptionNumber: string;
   client: SubscriptionClient | string;
   plan: SubscriptionPlan | string;
   planName: string;
   description?: string;
   billingCycle: BillingCycle;
   amount: number;
   currency?: string;
   status: SubscriptionStatus;
   startDate: string;
   currentPeriodStart: string;
   currentPeriodEnd: string;
   nextBillingDate?: string | null;
   trialStartDate?: string | null;
   trialEndDate?: string | null;
   autoRenew: boolean;
   cancelledAt?: string | null;
   cancellationReason?: string;
   paymentMethod?: string | null;
   notes?: string;
   createdAt: string;
   updatedAt: string;
}

export interface SubscriptionCreatePayload {
   clientId: string;
   planId: string;
   planName: string;
   description?: string;
   billingCycle: BillingCycle;
   amount: number;
   startDate: string;
   currentPeriodStart: string;
   currentPeriodEnd: string;
   autoRenew: boolean;
   notes?: string;
}

export interface SubscriptionUpdatePayload {
   planName?: string;
   description?: string;
   billingCycle?: BillingCycle;
   amount?: number;
   autoRenew?: boolean;
   notes?: string;
}

export interface SubscriptionStatusPayload {
   status: Exclude<SubscriptionStatus, "trial">;
   cancellationReason?: string;
}

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data?: T;
}

interface ListData<T> {
   subscriptions?: T[];
   clients?: T[];
   packages?: T[];
   plans?: T[];
   pagination?: {
      total?: number;
      page?: number;
      limit?: number;
      totalPages?: number;
   };
}

// ==========================================
// HELPERS
// ==========================================

function checkSuccess<T>(response: ApiResponse<T>): T {
   if (!response.success) {
      throw new Error(response.message || "Request failed.");
   }

   if (!response.data) {
      throw new Error(response.message || "Invalid API response.");
   }

   return response.data;
}

// ==========================================
// SERVICE
// ==========================================

export const adminSubscriptionsService = {
   async getSubscriptions(): Promise<AdminSubscription[]> {
      const response = await api.get<ApiResponse<ListData<AdminSubscription>>>(
         `${SUBSCRIPTIONS_ENDPOINT}?page=1&limit=100`
      );

      const data = checkSuccess(response);

      if (!Array.isArray(data.subscriptions)) {
         throw new Error("Subscriptions list missing in API response.");
      }

      return data.subscriptions;
   },

   async getSubscription(id: string): Promise<AdminSubscription> {
      const response = await api.get<
         ApiResponse<{ subscription?: AdminSubscription }>
      >(`${SUBSCRIPTIONS_ENDPOINT}/${id}`);

      const data = checkSuccess(response);

      if (!data.subscription) {
         throw new Error("Subscription not found.");
      }

      return data.subscription;
   },

   async createSubscription(
      payload: SubscriptionCreatePayload
   ): Promise<AdminSubscription | undefined> {
      const response = await api.post<
         ApiResponse<{ subscription?: AdminSubscription }>
      >(SUBSCRIPTIONS_ENDPOINT, payload);

      const data = checkSuccess(response);
      return data.subscription;
   },

   async updateSubscription(
      id: string,
      payload: SubscriptionUpdatePayload
   ): Promise<AdminSubscription | undefined> {
      const response = await api.patch<
         ApiResponse<{ subscription?: AdminSubscription }>
      >(`${SUBSCRIPTIONS_ENDPOINT}/${id}`, payload);

      const data = checkSuccess(response);
      return data.subscription;
   },

   async updateStatus(
      id: string,
      payload: SubscriptionStatusPayload
   ): Promise<AdminSubscription | undefined> {
      const response = await api.patch<
         ApiResponse<{ subscription?: AdminSubscription }>
      >(`${SUBSCRIPTIONS_ENDPOINT}/${id}/status`, payload);

      const data = checkSuccess(response);
      return data.subscription;
   },

   async getClients(): Promise<SubscriptionClient[]> {
      const response = await api.get<ApiResponse<ListData<SubscriptionClient>>>(
         `${CLIENTS_ENDPOINT}?page=1&limit=100`
      );

      const data = checkSuccess(response);

      if (!Array.isArray(data.clients)) {
         throw new Error("Clients list missing in API response.");
      }

      return data.clients;
   },

   async getPackages(): Promise<SubscriptionPlan[]> {
      const response = await api.get<ApiResponse<ListData<SubscriptionPlan>>>(
         `${PACKAGES_ENDPOINT}?page=1&limit=100`
      );

      const data = checkSuccess(response);
      const packages = data.packages || data.plans;

      if (!Array.isArray(packages)) {
         throw new Error("Packages list missing in API response.");
      }

      return packages;
   },
};
