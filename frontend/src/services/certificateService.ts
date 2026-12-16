const API_BASE_URL =
   import.meta.env.VITE_API_URL ||
   "http://localhost:5000/api/v1";

export type CertificateStatus =
   | "draft"
   | "published"
   | "archived";

export interface Certificate {
   _id: string;
   title: string;
   slug: string;
   issuingOrganization: string;

   certificateNumber?: string;
   description?: string;

   category: string;

   imageUrl: string;
   credentialUrl?: string;

   issueDate: string;
   expiryDate?: string | null;

   isVerified: boolean;
   isFeatured: boolean;

   status: CertificateStatus;
   displayOrder: number;

   skills: string[];

   createdAt: string;
   updatedAt: string;
}

export type CertificatePayload = Omit<
   Certificate,
   "_id" | "createdAt" | "updatedAt"
>;

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data: T;
   errors?: Record<string, string[]>;
}

interface CertificateListData {
   certificates: Certificate[];
   pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
   };
}

function getToken(): string {
   return localStorage.getItem("fc_access_token") || "";
}

async function apiRequest<T>(
   endpoint: string,
   options: RequestInit = {}
): Promise<ApiResponse<T>> {
   const token = getToken();

   const response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
         ...options,
         headers: {
            "Content-Type": "application/json",
            ...(token
               ? { Authorization: `Bearer ${token}` }
               : {}),
            ...options.headers,
         },
      }
   );

   const result = await response.json().catch(() => null);

   if (!response.ok) {
      throw new Error(
         result?.message ||
         "Something went wrong. Please try again."
      );
   }

   return result as ApiResponse<T>;
}

// ==========================================
// ADMIN APIs
// ==========================================

export const certificateService = {
   // Get all certificates
   async getAll(params?: {
      page?: number;
      limit?: number;
      status?: CertificateStatus;
      category?: string;
   }) {
      const query = new URLSearchParams();

      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.status) query.set("status", params.status);
      if (params?.category) query.set("category", params.category);

      const suffix = query.toString()
         ? `?${query.toString()}`
         : "";

      return apiRequest<CertificateListData>(
         `/admin/certificates${suffix}`
      );
   },

   // Get single certificate
   async getById(id: string) {
      return apiRequest<{ certificate: Certificate }>(
         `/admin/certificates/${id}`
      );
   },

   // Create certificate
   async create(payload: CertificatePayload) {
      return apiRequest<{ certificate: Certificate }>(
         "/admin/certificates",
         {
            method: "POST",
            body: JSON.stringify(payload),
         }
      );
   },

   // Update certificate
   async update(
      id: string,
      payload: Partial<CertificatePayload>
   ) {
      return apiRequest<{ certificate: Certificate }>(
         `/admin/certificates/${id}`,
         {
            method: "PATCH",
            body: JSON.stringify(payload),
         }
      );
   },

   // Update status
   async updateStatus(
      id: string,
      status: CertificateStatus
   ) {
      return apiRequest<{ certificate: Certificate }>(
         `/admin/certificates/${id}/status`,
         {
            method: "PATCH",
            body: JSON.stringify({ status }),
         }
      );
   },

   // Delete certificate
   async delete(id: string) {
      return apiRequest<null>(
         `/admin/certificates/${id}`,
         {
            method: "DELETE",
         }
      );
   },

   // ==========================================
   // PUBLIC APIs
   // ==========================================

   async getPublic(params?: {
      page?: number;
      limit?: number;
      category?: string;
   }) {
      const query = new URLSearchParams();

      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.category) query.set("category", params.category);

      const suffix = query.toString()
         ? `?${query.toString()}`
         : "";

      return apiRequest<CertificateListData>(
         `/certificates${suffix}`
      );
   },

   async getPublicBySlug(slug: string) {
      return apiRequest<{ certificate: Certificate }>(
         `/certificates/slug/${encodeURIComponent(slug)}`
      );
   },
};