
import api from "./api";

export type ServiceBillingCycle =
   | "one_time"
   | "monthly"
   | "quarterly"
   | "yearly";

export type ServiceStatus =
   | "active"
   | "inactive"
   | "archived";

export interface ServiceItem {
   _id: string;
   name: string;
   slug: string;
   category: string;
   description: string;
   price: number;
   currency: string;
   billingCycle: ServiceBillingCycle;
   features: string[];
   status: ServiceStatus;
   isFeatured: boolean;
   displayOrder: number;
   createdAt: string;
   updatedAt: string;
}

export interface ServicePayload {
   name: string;
   slug?: string;
   category: string;
   description: string;
   price: number;
   currency?: string;
   billingCycle?: ServiceBillingCycle;
   features?: string[];
   status?: ServiceStatus;
   isFeatured?: boolean;
   displayOrder?: number;
}

interface ServiceListResponse {
   success: boolean;
   data: {
      services: ServiceItem[];
      pagination: {
         total: number;
         page: number;
         limit: number;
         totalPages: number;
      };
   };
}

interface SingleServiceResponse {
   success: boolean;
   message?: string;
   data: ServiceItem;
}

interface DeleteServiceResponse {
   success: boolean;
   message: string;
}

const BASE_URL = "/admin/services";

export const serviceService = {
   getAll(params?: {
      search?: string;
      category?: string;
      status?: string;
      page?: number;
      limit?: number;
   }) {
      const query = new URLSearchParams();

      Object.entries(params || {}).forEach(([key, value]) => {
         if (value !== undefined && value !== "") {
            query.set(key, String(value));
         }
      });

      const endpoint = query.toString()
         ? `${BASE_URL}?${query.toString()}`
         : BASE_URL;

      return api.get<ServiceListResponse>(endpoint);
   },

   getById(id: string) {
      return api.get<SingleServiceResponse>(
         `${BASE_URL}/${id}`
      );
   },

   create(payload: ServicePayload) {
      return api.post<SingleServiceResponse>(
         BASE_URL,
         payload
      );
   },

   update(id: string, payload: Partial<ServicePayload>) {
      return api.patch<SingleServiceResponse>(
         `${BASE_URL}/${id}`,
         payload
      );
   },

   updateStatus(id: string, status: ServiceStatus) {
      return api.patch<SingleServiceResponse>(
         `${BASE_URL}/${id}/status`,
         { status }
      );
   },

   delete(id: string) {
      return api.delete<DeleteServiceResponse>(
         `${BASE_URL}/${id}`
      );
   },

   getPublic() {
      return api.get<ServiceListResponse>(
         "/services",
         false
      );
   },

   getPublicBySlug(slug: string) {
      return api.get<SingleServiceResponse>(
         `/services/slug/${encodeURIComponent(slug)}`,
         false
      );
   },
};

export default serviceService;
