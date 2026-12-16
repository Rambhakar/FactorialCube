
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
   Eye,
   EyeOff,
   LockKeyhole,
   Mail,
   ShieldCheck,
   Loader2,
   AlertCircle,
   ArrowRight,
   Coffee,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function AdminLogin() {
   const navigate = useNavigate();
   const { user, loading: authLoading, login } = useAuth();

   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [showPassword, setShowPassword] = useState(false);
   const [submitting, setSubmitting] = useState(false);
   const [error, setError] = useState("");

   useEffect(() => {
      if (authLoading || !user) return;

      if (
         user.role === "admin" &&
         user.email.toLowerCase() === "factorialcube@gmail.com"
      ) {
         navigate("/admin/dashboard", { replace: true });
      } else if (user.role === "client") {
         navigate("/client/dashboard", { replace: true });
      }
   }, [user, authLoading, navigate]);

   const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError("");

      const normalizedEmail = email.trim().toLowerCase();

      if (!normalizedEmail || !password) {
         setError("Please enter your email and password.");
         return;
      }

      setSubmitting(true);

      try {
         const loggedInUser = await login(
            normalizedEmail,
            password,
            "admin"
         );

         if (
            loggedInUser.role !== "admin" ||
            loggedInUser.email.toLowerCase() !==
            "factorialcube@gmail.com"
         ) {
            setError("You are not authorized to access the admin panel.");
            return;
         }

         navigate("/admin/dashboard", { replace: true });
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Invalid email or password. Please try again."
         );
      } finally {
         setSubmitting(false);
      }
   };

   if (authLoading) {
      return (
         <div className="min-h-screen flex items-center justify-center bg-[#100d0b] text-amber-100">
            <Loader2 className="w-8 h-8 animate-spin" />
         </div>
      );
   }

   return (
      <main className="relative min-h-screen overflow-hidden bg-[#100d0b] text-white flex items-center justify-center px-4 py-12">
         <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-amber-700/10 blur-[110px]" />
            <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-orange-900/20 blur-[110px]" />
            <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
         </div>

         <motion.section
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 w-full max-w-md"
         >
            <div className="text-center mb-8">
               <div className="mx-auto mb-5 w-16 h-16 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-center shadow-lg shadow-amber-950/30">
                  <Coffee className="w-8 h-8 text-amber-400" />
               </div>

               <p className="text-xs tracking-[0.35em] uppercase text-amber-500 font-semibold mb-3">
                  FactorialCube
               </p>

               <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Admin Portal
               </h1>

               <p className="mt-3 text-sm text-stone-400">
                  Sign in to manage your workspace securely.
               </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#1b1714]/95 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-black/40">
               <div className="flex items-center gap-3 mb-7">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                     <ShieldCheck className="w-5 h-5 text-amber-400" />
                  </div>

                  <div>
                     <h2 className="font-semibold text-lg">Administrator Login</h2>
                     <p className="text-xs text-stone-500">
                        Authorized access only
                     </p>
                  </div>
               </div>

               {error && (
                  <div
                     role="alert"
                     className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
                  >
                     <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                     <span>{error}</span>
                  </div>
               )}

               <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                     <label
                        htmlFor="admin-email"
                        className="block text-sm font-medium text-stone-300 mb-2"
                     >
                        Admin Email
                     </label>

                     <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />

                        <input
                           id="admin-email"
                           type="email"
                           autoComplete="username"
                           value={email}
                           onChange={(event) => setEmail(event.target.value)}
                           placeholder="Enter admin email"
                           required
                           className="w-full rounded-xl border border-white/10 bg-[#100d0b] py-3.5 pl-12 pr-4 text-white placeholder:text-stone-600 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/10"
                        />
                     </div>
                  </div>

                  <div>
                     <label
                        htmlFor="admin-password"
                        className="block text-sm font-medium text-stone-300 mb-2"
                     >
                        Password
                     </label>

                     <div className="relative">
                        <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />

                        <input
                           id="admin-password"
                           type={showPassword ? "text" : "password"}
                           autoComplete="current-password"
                           value={password}
                           onChange={(event) => setPassword(event.target.value)}
                           placeholder="Enter your password"
                           required
                           className="w-full rounded-xl border border-white/10 bg-[#100d0b] py-3.5 pl-12 pr-12 text-white placeholder:text-stone-600 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/10"
                        />

                        <button
                           type="button"
                           onClick={() => setShowPassword((value) => !value)}
                           aria-label={
                              showPassword ? "Hide password" : "Show password"
                           }
                           className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-500 hover:text-amber-400 transition"
                        >
                           {showPassword ? (
                              <EyeOff className="w-5 h-5" />
                           ) : (
                              <Eye className="w-5 h-5" />
                           )}
                        </button>
                     </div>
                  </div>

                  <button
                     type="submit"
                     disabled={submitting}
                     className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-700 py-3.5 font-semibold text-white shadow-lg shadow-orange-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                     {submitting ? (
                        <>
                           <Loader2 className="w-5 h-5 animate-spin" />
                           Signing in...
                        </>
                     ) : (
                        <>
                           Secure Login
                           <ArrowRight className="w-5 h-5" />
                        </>
                     )}
                  </button>
               </form>

               <div className="mt-7 border-t border-white/10 pt-5 text-center">
                  <p className="text-xs text-stone-500">
                     <ShieldCheck className="inline w-4 h-4 mr-1 text-amber-500" />
                     Protected administrator access
                  </p>
               </div>
            </div>

            <div className="mt-6 text-center">
               <Link
                  to="/"
                  className="text-sm text-stone-500 hover:text-amber-400 transition"
               >
                  Back to website
               </Link>
            </div>
         </motion.section>
      </main>
   );
}
