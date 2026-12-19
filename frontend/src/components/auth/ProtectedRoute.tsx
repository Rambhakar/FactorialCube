
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface ProtectedRouteProps {
   allowedRoles: string[];
}

const ADMIN_EMAIL = "factorialcube@gmail.com";

const ADMIN_LOGIN_PATH = "/fc-control-login";
const ADMIN_DASHBOARD_PATH = "/fc-control/dashboard";
const CLIENT_LOGIN_PATH = "/client-login";
const CLIENT_DASHBOARD_PATH = "/client/dashboard";

export default function ProtectedRoute({
   allowedRoles,
}: ProtectedRouteProps) {
   const { user, loading } = useAuth();
   const location = useLocation();

   // Normalize allowed roles
   const normalizedAllowedRoles = allowedRoles.map((role) =>
      role.toLowerCase()
   );

   const requiresAdmin = normalizedAllowedRoles.includes("admin");
   const requiresClient = normalizedAllowedRoles.includes("client");

   // =========================================
   // AUTHENTICATION LOADING
   // =========================================

   if (loading) {
      return (
         <div className="flex min-h-screen items-center justify-center bg-[#17120f]">
            <div className="flex flex-col items-center gap-4">
               <div className="h-11 w-11 animate-spin rounded-full border-4 border-[#75563d] border-t-[#e5bd88]" />

               <p className="text-xs font-medium tracking-[0.18em] text-[#d5a36c]">
                  VERIFYING ACCESS
               </p>
            </div>
         </div>
      );
   }

   // =========================================
   // USER NOT LOGGED IN
   // =========================================

   if (!user) {
      const loginPath = requiresAdmin
         ? ADMIN_LOGIN_PATH
         : CLIENT_LOGIN_PATH;

      return (
         <Navigate
            to={loginPath}
            replace
            state={{
               from: location.pathname + location.search,
            }}
         />
      );
   }

   // =========================================
   // USER INFORMATION
   // =========================================

   const role = String(user.role || "").trim().toLowerCase();
   const email = String(user.email || "").trim().toLowerCase();

   // =========================================
   // ACCOUNT STATUS CHECK
   // =========================================

   if (user.status !== "active") {
      return <Navigate to="/" replace />;
   }

   // =========================================
   // ADMIN EMAIL VALIDATION
   // =========================================

   if (role === "admin" && email !== ADMIN_EMAIL) {
      return <Navigate to={ADMIN_LOGIN_PATH} replace />;
   }

   // =========================================
   // ADMIN EMAIL CANNOT USE CLIENT PORTAL
   // =========================================

   if (email === ADMIN_EMAIL && role !== "admin") {
      return <Navigate to={ADMIN_LOGIN_PATH} replace />;
   }

   // =========================================
   // ROLE PERMISSION CHECK
   // =========================================

   if (!normalizedAllowedRoles.includes(role)) {
      if (role === "admin") {
         return (
            <Navigate
               to={ADMIN_DASHBOARD_PATH}
               replace
            />
         );
      }

      if (role === "client") {
         return (
            <Navigate
               to={CLIENT_DASHBOARD_PATH}
               replace
            />
         );
      }

      return <Navigate to="/" replace />;
   }

   // =========================================
   // AUTHORIZED USER
   // =========================================

   return <Outlet />;
}
