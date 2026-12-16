
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface ProtectedRouteProps {
   allowedRoles: string[];
}

const ADMIN_EMAIL = "factorialcube@gmail.com";

export default function ProtectedRoute({
   allowedRoles,
}: ProtectedRouteProps) {
   const { user, loading } = useAuth();
   const location = useLocation();

   if (loading) {
      return (
         <div className="flex min-h-screen items-center justify-center bg-[#17120f]">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#75563d] border-t-[#d5a36c]" />
         </div>
      );
   }

   if (!user) {
      const loginPath = allowedRoles.includes("admin")
         ? "/admin-login"
         : "/client-login";

      return (
         <Navigate
            to={loginPath}
            replace
            state={{ from: location.pathname }}
         />
      );
   }

   const role = String(user.role).toLowerCase();
   const email = user.email.trim().toLowerCase();

   if (user.status !== "active") {
      return <Navigate to="/" replace />;
   }

   if (role === "admin" && email !== ADMIN_EMAIL) {
      return <Navigate to="/admin-login" replace />;
   }

   if (email === ADMIN_EMAIL && role !== "admin") {
      return <Navigate to="/client-login" replace />;
   }

   if (!allowedRoles.includes(role)) {
      return (
         <Navigate
            to={role === "admin" ? "/admin/dashboard" : "/client/dashboard"}
            replace
         />
      );
   }

   return <Outlet />;
}
