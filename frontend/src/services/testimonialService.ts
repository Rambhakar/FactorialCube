
const API_BASE_URL =
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export type TestimonialStatus = "draft" | "published" | "archived";

export interface Testimonial {
   _id: string;
   clientName: string;
   clientRole?: string;
   companyName?: string;
   clientImage?: string;
   rating: number;
   review: string;
   project?: string | null;
   projectName?: string;
   companyLogo?: string;
   isVerified: boolean;
   isFeatured: boolean;
   status: TestimonialStatus;
   displayOrder: number;
   testimonialDate?: string | null;
   createdAt: string;
   updatedAt: string;
}

export type TestimonialPayload = {
   clientName: string;
   clientRole?: string;
   companyName?: string;
   clientImage?: string;
   rating: number;
   review: string;
   project?: string | null;
   projectName?: string;
   companyLogo?: string;
   isVerified?: boolean;
   isFeatured?: boolean;
   status?: TestimonialStatus;
   displayOrder?: number;
   testimonialDate?: string | null;
};

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data: T;
}

interface Pagination {
   total: number;
   page: number;
   limit: number;
   totalPages: number;
}

interface AdminTestimonialsResponse {
   success: boolean;
   data: Testimonial[];
   pagination: Pagination;
}

interface TestimonialQuery {
   page?: number;
   limit?: number;
   status?: TestimonialStatus;
   featured?: boolean;
}

async function apiRequest<T>(
   endpoint: string,
   options: RequestInit = {}
): Promise<T> {
   const token = localStorage.getItem("fc_access_token");

   const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
         ...(options.body ? { "Content-Type": "application/json" } : {}),
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
         ...options.headers,
      },
   });

   const result = await response.json().catch(() => null);

   if (!response.ok || result?.success === false) {
      throw new Error(
         result?.message || `Request failed with status ${response.status}`
      );
   }

   return result as T;
}

function buildQuery(params?: TestimonialQuery): string {
   if (!params) return "";

   const query = new URLSearchParams();

   if (params.page !== undefined) {
      query.set("page", String(params.page));
   }

   if (params.limit !== undefined) {
      query.set("limit", String(params.limit));
   }

   if (params.status) {
      query.set("status", params.status);
   }

   if (params.featured !== undefined) {
      query.set("featured", String(params.featured));
   }

   const queryString = query.toString();
   return queryString ? `?${queryString}` : "";
}

export const testimonialService = {
   // ADMIN: Get all testimonials
   getAll: (params?: TestimonialQuery) =>
      apiRequest<AdminTestimonialsResponse>(
         `/testimonials/admin${buildQuery(params)}`
      ),

   // ADMIN: Get single testimonial
   getById: (id: string) =>
      apiRequest<ApiResponse<Testimonial>>(
         `/testimonials/admin/${id}`
      ),

   // ADMIN: Create testimonial
   create: (payload: TestimonialPayload) =>
      apiRequest<ApiResponse<Testimonial>>(
         "/testimonials/admin",
         {
            method: "POST",
            body: JSON.stringify(payload),
         }
      ),

   // ADMIN: Update testimonial
   update: (id: string, payload: Partial<TestimonialPayload>) =>
      apiRequest<ApiResponse<Testimonial>>(
         `/testimonials/admin/${id}`,
         {
            method: "PATCH",
            body: JSON.stringify(payload),
         }
      ),

   // ADMIN: Delete testimonial
   delete: (id: string) =>
      apiRequest<ApiResponse<null>>(
         `/testimonials/admin/${id}`,
         {
            method: "DELETE",
         }
      ),

   // PUBLIC: Get published testimonials
   getPublic: (featuredOnly = false) =>
      apiRequest<ApiResponse<Testimonial[]>>(
         `/testimonials${featuredOnly ? "?featured=true" : ""}`
      ),
};

export default testimonialService;
