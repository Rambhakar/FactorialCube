const API_BASE_URL = (
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

// ==========================================
// API TYPES
// ==========================================

type ApiOptions = {
   method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
   body?: unknown;
   headers?: Record<string, string>;
   auth?: boolean;
};

export interface ApiResponse<T = unknown> {
   success?: boolean;
   message?: string;
   data?: T;
   [key: string]: unknown;
}

type RefreshResponse = {
   success: boolean;
   message?: string;
   data?: {
      accessToken: string;
   };
};

// ==========================================
// TOKEN MANAGEMENT
// ==========================================

const TOKEN_KEY = "fc_access_token";

export const tokenStorage = {
   get(): string | null {
      if (typeof window === "undefined") return null;
      return localStorage.getItem(TOKEN_KEY);
   },

   set(token: string): void {
      if (typeof window === "undefined") return;
      localStorage.setItem(TOKEN_KEY, token);
   },

   remove(): void {
      if (typeof window === "undefined") return;
      localStorage.removeItem(TOKEN_KEY);
   },
};

// ==========================================
// API ERROR
// ==========================================

export class ApiError extends Error {
   status: number;
   details: unknown;

   constructor(message: string, status: number, details?: unknown) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.details = details;
   }
}

// ==========================================
// REFRESH TOKEN HANDLING
// ==========================================

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
   if (refreshPromise) {
      return refreshPromise;
   }

   refreshPromise = (async () => {
      try {
         const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: "POST",
            headers: {
               Accept: "application/json",
            },
            credentials: "include",
         });

         if (!response.ok) {
            tokenStorage.remove();
            return null;
         }

         const result = (await response.json()) as RefreshResponse;
         const newToken = result.data?.accessToken;

         if (!result.success || !newToken) {
            tokenStorage.remove();
            return null;
         }

         tokenStorage.set(newToken);
         return newToken;
      } catch {
         tokenStorage.remove();
         return null;
      } finally {
         refreshPromise = null;
      }
   })();

   return refreshPromise;
}

// ==========================================
// RESPONSE PARSER
// ==========================================

async function parseResponse(response: Response): Promise<unknown> {
   const contentType = response.headers.get("content-type");

   if (contentType?.includes("application/json")) {
      return response.json();
   }

   return response.text();
}

function getErrorMessage(result: unknown, status: number): string {
   if (
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
   ) {
      return result.message;
   }

   return `Request failed with status ${status}`;
}

// ==========================================
// MAIN API REQUEST
// ==========================================

export async function apiRequest<T = unknown>(
   endpoint: string,
   options: ApiOptions = {},
   isRetry = false
): Promise<T> {
   const {
      method = "GET",
      body,
      headers = {},
      auth = true,
   } = options;

   const cleanEndpoint = endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`;

   const requestHeaders: Record<string, string> = {
      Accept: "application/json",
      ...headers,
   };

   if (body !== undefined && !(body instanceof FormData)) {
      requestHeaders["Content-Type"] = "application/json";
   }

   if (body instanceof FormData) {
      delete requestHeaders["Content-Type"];
   }

   if (auth) {
      const token = tokenStorage.get();

      if (token) {
         requestHeaders.Authorization = `Bearer ${token}`;
      }
   }

   let response: Response;

   try {
      response = await fetch(`${API_BASE_URL}${cleanEndpoint}`, {
         method,
         headers: requestHeaders,
         credentials: "include",
         body:
            body === undefined
               ? undefined
               : body instanceof FormData
                  ? body
                  : JSON.stringify(body),
      });
   } catch {
      throw new ApiError(
         `Server se connection nahi ho paya. Backend check karein. API: ${API_BASE_URL}`,
         0
      );
   }

   const isAuthEndpoint =
      cleanEndpoint === "/auth/login" ||
      cleanEndpoint === "/auth/register" ||
      cleanEndpoint === "/auth/refresh" ||
      cleanEndpoint === "/auth/google/admin";

   if (
      response.status === 401 &&
      auth &&
      !isRetry &&
      !isAuthEndpoint
   ) {
      const newToken = await refreshAccessToken();

      if (newToken) {
         return apiRequest<T>(endpoint, options, true);
      }

      tokenStorage.remove();
   }

   const result = await parseResponse(response);

   if (!response.ok) {
      throw new ApiError(
         getErrorMessage(result, response.status),
         response.status,
         result
      );
   }

   return result as T;
}

// ==========================================
// API METHODS
// ==========================================

export const api = {
   get<T = unknown>(endpoint: string, auth = true) {
      return apiRequest<T>(endpoint, {
         method: "GET",
         auth,
      });
   },

   post<T = unknown>(
      endpoint: string,
      body?: unknown,
      auth = true
   ) {
      return apiRequest<T>(endpoint, {
         method: "POST",
         body,
         auth,
      });
   },

   put<T = unknown>(
      endpoint: string,
      body?: unknown,
      auth = true
   ) {
      return apiRequest<T>(endpoint, {
         method: "PUT",
         body,
         auth,
      });
   },

   patch<T = unknown>(
      endpoint: string,
      body?: unknown,
      auth = true
   ) {
      return apiRequest<T>(endpoint, {
         method: "PATCH",
         body,
         auth,
      });
   },

   delete<T = unknown>(endpoint: string, auth = true) {
      return apiRequest<T>(endpoint, {
         method: "DELETE",
         auth,
      });
   },
};

// ==========================================
// EXPORT CONFIG
// ==========================================

export { API_BASE_URL };

export default api;