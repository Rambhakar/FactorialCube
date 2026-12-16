
import api, { tokenStorage } from "./api";

export interface AuthUser {
   id: string;
   firstName: string;
   lastName: string;
   email: string;
   role: "admin" | "client";
   status: string;
}

interface LoginResponse {
   success: boolean;
   message: string;
   data: {
      accessToken: string;
      user: AuthUser;
   };
}

async function login(
   email: string,
   password: string,
   expectedRole: "admin" | "client"
): Promise<AuthUser> {
   const response = await api.post<LoginResponse>(
      "/auth/login",
      {
         email: email.trim().toLowerCase(),
         password,
      },
      false
   );

   if (!response.success || !response.data?.accessToken) {
      throw new Error(response.message || "Login failed.");
   }

   const user = response.data.user;

   if (user.role !== expectedRole) {
      // Wrong-role login: revoke the refresh cookie on the backend.
      try {
         await api.post("/auth/logout", undefined, false);
      } catch {
         // Continue with local cleanup even if logout request fails.
      }

      tokenStorage.remove();

      throw new Error(
         expectedRole === "admin"
            ? "This account does not have admin access."
            : "This account does not have client access."
      );
   }

   if (user.status !== "active") {
      try {
         await api.post("/auth/logout", undefined, false);
      } catch {
         // Continue with local cleanup.
      }

      tokenStorage.remove();
      throw new Error("Your account is not active. Please contact support.");
   }

   tokenStorage.set(response.data.accessToken);

   return user;
}

export const authService = {
   adminLogin(email: string, password: string) {
      return login(email, password, "admin");
   },

   clientLogin(email: string, password: string) {
      return login(email, password, "client");
   },

   async logout(): Promise<void> {
      try {
         await api.post("/auth/logout", undefined, false);
      } finally {
         tokenStorage.remove();
      }
   },

   getToken() {
      return tokenStorage.get();
   },
};
