import api from "./api";

export type PackageBillingCycle =
   | "one_time"
   | "monthly"
   | "quarterly"
   | "yearly";

export type PackageStatus = "active" | "inactive" | "archived";

export interface PackageItem {
   _id: string;
   name: string;
   slug: string;
   description: string;
   category: string;
   price: number;
   currency: string;
   billingCycle: PackageBillingCycle;
   features: string[];
   setupFee: number;
   discount: number;
   isPopular: boolean;
   isFeatured: boolean;
   status: PackageStatus;
   displayOrder: number;
   deliveryDays?: number | null;
   revisions?: number | null;
   createdAt: string;
   updatedAt: string;
}

export interface PackagePayload {
   name: string;
   slug: string;
   description: string;
   category: string;
   price: number;
   currency: string;
   billingCycle: PackageBillingCycle;
   features: string[];
   setupFee: number;
   discount: number;
   isPopular: boolean;
   isFeatured: boolean;
   status: PackageStatus;
   displayOrder: number;
   deliveryDays?: number;
   revisions?: number;
}

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data?: T;
}

interface PackageListData {
   packages: PackageItem[];
   pagination?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
   };
}

const BASE = "/admin/packages";

function assertSuccess<T>(response: ApiResponse<T>): T {
   if (!response.success || response.data === undefined) {
      throw new Error(response.message || "Something went wrong.");
   }

   return response.data;
}

export const adminPackagesService = {
   async getAll(params?: {
      page?: number;
      limit?: number;
      status?: PackageStatus;
      category?: string;
   }) {
      const query = new URLSearchParams();

      query.set("page", String(params?.page ?? 1));
      query.set("limit", String(params?.limit ?? 100));

      if (params?.status) query.set("status", params.status);
      if (params?.category) query.set("category", params.category);

      const response = await api.get<ApiResponse<PackageListData>>(
         `${BASE}?${query.toString()}`
      );

      return assertSuccess(response);
   },

   async getById(packageId: string) {
      const response = await api.get<
         ApiResponse<{ package: PackageItem }>
      >(`${BASE}/${packageId}`);

      return assertSuccess(response).package;
   },

   async create(payload: PackagePayload) {
      const response = await api.post<
         ApiResponse<{ package: PackageItem }>
      >(BASE, payload);

      return assertSuccess(response).package;
   },

   async update(packageId: string, payload: Partial<PackagePayload>) {
      const response = await api.patch<
         ApiResponse<{ package: PackageItem }>
      >(`${BASE}/${packageId}`, payload);

      return assertSuccess(response).package;
   },

   async delete(packageId: string) {
      const response = await api.delete<ApiResponse<unknown>>(
         `${BASE}/${packageId}`
      );

      if (!response.success) {
         throw new Error(response.message || "Unable to delete package.");
      }

      return response;
   },
};