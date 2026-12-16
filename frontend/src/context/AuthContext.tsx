
import {
   createContext,
   useCallback,
   useContext,
   useEffect,
   useRef,
   useState,
   type ReactNode,
} from "react";

import api, { tokenStorage } from "../services/api";

export interface AuthUser {
   id: string;
   firstName: string;
   lastName: string;
   displayName?: string;
   email: string;
   role: "admin" | "client";
   status: string;
}

interface LoginResponse {
   success: boolean;
   message?: string;
   data?: {
      accessToken: string;
      user: AuthUser;
   };
}

interface AuthContextType {
   user: AuthUser | null;
   loading: boolean;
   isAuthenticated: boolean;
   login: (
      email: string,
      password: string,
      expectedRole: "admin" | "client"
   ) => Promise<AuthUser>;
   refreshAuth: () => Promise<AuthUser | null>;
   logout: () => Promise<void>;
}

const ADMIN_EMAIL = "factorialcube@gmail.com";
const LOGOUT_FLAG = "fc_explicit_logout";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function validateUser(
   user: AuthUser | null | undefined
): user is AuthUser {
   if (!user || !user.email || !user.role) {
      return false;
   }

   const role = String(user.role).toLowerCase();
   const email = user.email.trim().toLowerCase();

   if (user.status !== "active") return false;

   if (role !== "admin" && role !== "client") return false;

   if (role === "admin" && email !== ADMIN_EMAIL) return false;

   if (email === ADMIN_EMAIL && role !== "admin") return false;

   return true;
}

export function AuthProvider({ children }: { children: ReactNode }) {
   const [user, setUser] = useState<AuthUser | null>(null);
   const [loading, setLoading] = useState(true);

   const authRequestId = useRef(0);

   // LOGIN
   const login = useCallback(
      async (
         email: string,
         password: string,
         expectedRole: "admin" | "client"
      ): Promise<AuthUser> => {
         const requestId = ++authRequestId.current;
         const normalizedEmail = email.trim().toLowerCase();

         if (!normalizedEmail || !password) {
            throw new Error("Please enter your email and password.");
         }

         if (
            expectedRole === "admin" &&
            normalizedEmail !== ADMIN_EMAIL
         ) {
            throw new Error("Invalid admin email or password.");
         }

         // Block session restoration while changing accounts.
         localStorage.setItem(LOGOUT_FLAG, "true");
         tokenStorage.remove();
         setUser(null);
         setLoading(true);

         try {
            // Clear the previous HTTP-only refresh cookie on the server.
            try {
               await api.post("/auth/logout", undefined, false);
            } catch {
               // Continue to login. The server may already have cleared it.
            }

            if (requestId !== authRequestId.current) {
               throw new Error("Login was interrupted. Please try again.");
            }

            tokenStorage.remove();

            const response = await api.post<LoginResponse>(
               "/auth/login",
               {
                  email: normalizedEmail,
                  password,
               },
               false
            );

            if (requestId !== authRequestId.current) {
               throw new Error("Login was interrupted. Please try again.");
            }

            const accessToken = response.data?.accessToken;
            const loggedInUser = response.data?.user;

            if (!response.success || !accessToken || !loggedInUser) {
               throw new Error(response.message || "Login failed.");
            }

            if (!validateUser(loggedInUser)) {
               throw new Error("This account is inactive or unauthorized.");
            }

            const actualRole = String(loggedInUser.role).toLowerCase();

            if (actualRole !== expectedRole) {
               throw new Error(
                  expectedRole === "client"
                     ? "This account is not registered as a client."
                     : "This account does not have admin access."
               );
            }

            if (
               expectedRole === "admin" &&
               loggedInUser.email.trim().toLowerCase() !== ADMIN_EMAIL
            ) {
               throw new Error("Invalid admin email or password.");
            }

            if (requestId !== authRequestId.current) {
               throw new Error("Login was interrupted. Please try again.");
            }

            tokenStorage.set(accessToken);
            localStorage.removeItem(LOGOUT_FLAG);
            setUser(loggedInUser);

            return loggedInUser;
         } catch (error) {
            if (requestId === authRequestId.current) {
               localStorage.setItem(LOGOUT_FLAG, "true");
               tokenStorage.remove();
               setUser(null);
            }

            throw error;
         } finally {
            if (requestId === authRequestId.current) {
               setLoading(false);
            }
         }
      },
      []
   );

   // RESTORE SESSION
   const refreshAuth = useCallback(async (): Promise<AuthUser | null> => {
      const requestId = ++authRequestId.current;

      try {
         if (localStorage.getItem(LOGOUT_FLAG) === "true") {
            tokenStorage.remove();
            setUser(null);
            return null;
         }

         let token = tokenStorage.get();

         if (!token) {
            const refreshResponse = await api.post<{
               success: boolean;
               data?: { accessToken: string };
            }>("/auth/refresh", undefined, false);

            if (requestId !== authRequestId.current) return null;

            if (localStorage.getItem(LOGOUT_FLAG) === "true") {
               tokenStorage.remove();
               setUser(null);
               return null;
            }

            token = refreshResponse.data?.accessToken ?? null;

            if (token) {
               tokenStorage.set(token);
            }
         }

         if (!token) {
            if (requestId === authRequestId.current) {
               setUser(null);
            }
            return null;
         }

         const response = await api.get<{
            success: boolean;
            data?: { user: AuthUser };
         }>("/auth/me");

         if (requestId !== authRequestId.current) return null;

         if (localStorage.getItem(LOGOUT_FLAG) === "true") {
            tokenStorage.remove();
            setUser(null);
            return null;
         }

         const currentUser = response.data?.user ?? null;

         if (!response.success || !validateUser(currentUser)) {
            tokenStorage.remove();
            setUser(null);
            return null;
         }

         setUser(currentUser);
         return currentUser;
      } catch {
         if (requestId === authRequestId.current) {
            tokenStorage.remove();
            setUser(null);
         }

         return null;
      } finally {
         if (requestId === authRequestId.current) {
            setLoading(false);
         }
      }
   }, []);

   // LOGOUT
   const logout = useCallback(async (): Promise<void> => {
      const requestId = ++authRequestId.current;

      localStorage.setItem(LOGOUT_FLAG, "true");
      tokenStorage.remove();
      setUser(null);
      setLoading(false);

      try {
         await api.post("/auth/logout", undefined, false);
      } catch (error) {
         console.error("Logout request failed:", error);
      } finally {
         // Do not let an old logout clear a newer login.
         if (requestId === authRequestId.current) {
            tokenStorage.remove();
            setUser(null);
         }
      }
   }, []);

   useEffect(() => {
      void refreshAuth();
   }, [refreshAuth]);

   return (
      <AuthContext.Provider
         value={{
            user,
            loading,
            isAuthenticated: Boolean(user),
            login,
            refreshAuth,
            logout,
         }}
      >
         {children}
      </AuthContext.Provider>
   );
}

export function useAuth() {
   const context = useContext(AuthContext);

   if (!context) {
      throw new Error("useAuth must be used inside AuthProvider");
   }

   return context;
}
