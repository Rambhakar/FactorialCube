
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
   Sparkles,
   Fingerprint,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const ADMIN_EMAIL = "factorialcube@gmail.com";
const ADMIN_DASHBOARD_PATH = "/fc-control/dashboard";
const CLIENT_DASHBOARD_PATH = "/client/dashboard";

export default function AdminLogin() {
   const navigate = useNavigate();
   const { user, loading: authLoading, login } = useAuth();

   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [showPassword, setShowPassword] = useState(false);
   const [submitting, setSubmitting] = useState(false);
   const [error, setError] = useState("");

   // Redirect existing authenticated users
   useEffect(() => {
      if (authLoading || !user) return;

      if (
         user.role === "admin" &&
         user.email.toLowerCase() === ADMIN_EMAIL
      ) {
         navigate(ADMIN_DASHBOARD_PATH, { replace: true });
      } else if (user.role === "client") {
         navigate(CLIENT_DASHBOARD_PATH, { replace: true });
      }
   }, [user, authLoading, navigate]);

   // ADMIN LOGIN
   const handleSubmit = async (
      event: FormEvent<HTMLFormElement>
   ) => {
      event.preventDefault();
      setError("");

      const normalizedEmail = email.trim().toLowerCase();

      if (!normalizedEmail || !password) {
         setError("Please enter your email and password.");
         return;
      }

      if (normalizedEmail !== ADMIN_EMAIL) {
         setError("This email is not authorized for administrator access.");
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
            loggedInUser.email.toLowerCase() !== ADMIN_EMAIL
         ) {
            setError(
               "You are not authorized to access the admin panel."
            );
            return;
         }

         navigate(ADMIN_DASHBOARD_PATH, { replace: true });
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

   // AUTH LOADING
   if (authLoading) {
      return (
         <div className="flex min-h-screen items-center justify-center bg-[#17120f]">
            <div className="flex flex-col items-center gap-4">
               <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d5a36c]/30 bg-[#38251b]">
                  <Loader2 className="h-7 w-7 animate-spin text-[#e5bd88]" />
               </div>

               <p className="text-xs font-medium tracking-widest text-[#c8b8a8]">
                  VERIFYING SESSION
               </p>
            </div>
         </div>
      );
   }

   return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#17120f] px-4 py-10 text-[#f5ebdd] sm:px-6">

         {/* =====================================
          BACKGROUND EFFECTS
      ===================================== */}

         <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
               animate={{
                  x: [0, 25, 0],
                  y: [0, -20, 0],
                  scale: [1, 1.12, 1],
               }}
               transition={{
                  duration: 12,
                  repeat: Infinity,
                  ease: "easeInOut",
               }}
               className="absolute -left-40 -top-40 h-[430px] w-[430px] rounded-full bg-[#a35f32]/15 blur-[120px]"
            />

            <motion.div
               animate={{
                  x: [0, -25, 0],
                  y: [0, 20, 0],
               }}
               transition={{
                  duration: 14,
                  repeat: Infinity,
                  ease: "easeInOut",
               }}
               className="absolute -bottom-40 -right-40 h-[430px] w-[430px] rounded-full bg-[#d5a36c]/10 blur-[120px]"
            />

            <div
               className="absolute inset-0 opacity-[0.045]"
               style={{
                  backgroundImage:
                     "linear-gradient(#e5bd88 1px, transparent 1px), linear-gradient(90deg, #e5bd88 1px, transparent 1px)",
                  backgroundSize: "55px 55px",
                  maskImage: "linear-gradient(to bottom, black, transparent)",
                  WebkitMaskImage:
                     "linear-gradient(to bottom, black, transparent)",
               }}
            />

            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d5a36c]/50 to-transparent" />
         </div>

         {/* =====================================
          LOGIN CONTENT
      ===================================== */}

         <motion.section
            initial={{ opacity: 0, y: 25, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="relative z-10 w-full max-w-[440px]"
         >

            {/* BRAND HEADER */}
            <div className="mb-7 text-center">

               <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="mx-auto mb-5 flex h-[66px] w-[66px] items-center justify-center rounded-2xl border border-[#d5a36c]/40 bg-gradient-to-br from-[#49352c] to-[#251a13] shadow-xl shadow-black/20"
               >
                  <Coffee
                     size={31}
                     strokeWidth={1.6}
                     className="text-[#e5bd88]"
                  />
               </motion.div>

               <div className="mb-3 flex items-center justify-center gap-2">
                  <Sparkles size={13} className="text-[#d5a36c]" />

                  <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#e5bd88]">
                     FACTORIALCUBE
                  </p>

                  <Sparkles size={13} className="text-[#d5a36c]" />
               </div>

               <h1 className="text-3xl font-black tracking-tight text-[#fffaf3] sm:text-[2.1rem]">
                  Welcome Back
               </h1>

               <p className="mt-2 text-sm text-[#b9a797]">
                  Sign in to manage your workspace.
               </p>
            </div>

            {/* LOGIN CARD */}
            <div className="overflow-hidden rounded-3xl border border-[#75563d]/50 bg-gradient-to-b from-[#302219] to-[#211914] shadow-2xl shadow-black/30">

               {/* CARD TOP ACCENT */}
               <div className="h-1 bg-gradient-to-r from-[#76513a] via-[#e5bd88] to-[#76513a]" />

               <div className="p-6 sm:p-8">

                  {/* CARD TITLE */}
                  <div className="mb-7 flex items-center gap-3">
                     <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d5a36c]/20 bg-[#d5a36c]/10 text-[#e5bd88]">
                        <ShieldCheck size={22} />
                     </div>

                     <div>
                        <h2 className="text-lg font-bold text-[#fffaf3]">
                           Administrator Login
                        </h2>

                        <p className="mt-0.5 text-xs text-[#a99582]">
                           Authorized access only
                        </p>
                     </div>

                     <div className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg bg-[#d5a36c]/10 text-[#e5bd88]">
                        <Fingerprint size={18} />
                     </div>
                  </div>

                  {/* ERROR MESSAGE */}
                  {error && (
                     <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        role="alert"
                        className="mb-5 flex items-start gap-3 rounded-xl border border-red-400/25 bg-red-500/10 p-3.5 text-sm text-red-200"
                     >
                        <AlertCircle
                           size={19}
                           className="mt-0.5 shrink-0 text-red-300"
                        />

                        <span>{error}</span>
                     </motion.div>
                  )}

                  {/* LOGIN FORM */}
                  <form onSubmit={handleSubmit} className="space-y-5">

                     {/* EMAIL */}
                     <div>
                        <label
                           htmlFor="admin-email"
                           className="mb-2 block text-sm font-semibold text-[#eadbca]"
                        >
                           Administrator Email
                        </label>

                        <div className="group relative">
                           <Mail
                              size={19}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99582] transition-colors group-focus-within:text-[#e5bd88]"
                           />

                           <input
                              id="admin-email"
                              type="email"
                              autoComplete="username"
                              autoFocus
                              value={email}
                              onChange={(event) => {
                                 setEmail(event.target.value);
                                 if (error) setError("");
                              }}
                              placeholder="Enter admin email"
                              required
                              disabled={submitting}
                              className="w-full rounded-xl border border-[#75563d]/55 bg-[#17120f] py-3.5 pl-12 pr-4 text-sm text-[#fffaf3] outline-none transition placeholder:text-[#79695e] hover:border-[#a87953] focus:border-[#e5bd88] focus:ring-2 focus:ring-[#d5a36c]/10 disabled:cursor-not-allowed disabled:opacity-60"
                           />
                        </div>
                     </div>

                     {/* PASSWORD */}
                     <div>
                        <label
                           htmlFor="admin-password"
                           className="mb-2 block text-sm font-semibold text-[#eadbca]"
                        >
                           Password
                        </label>

                        <div className="group relative">
                           <LockKeyhole
                              size={19}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99582] transition-colors group-focus-within:text-[#e5bd88]"
                           />

                           <input
                              id="admin-password"
                              type={showPassword ? "text" : "password"}
                              autoComplete="current-password"
                              value={password}
                              onChange={(event) => {
                                 setPassword(event.target.value);
                                 if (error) setError("");
                              }}
                              placeholder="Enter your password"
                              required
                              disabled={submitting}
                              className="w-full rounded-xl border border-[#75563d]/55 bg-[#17120f] py-3.5 pl-12 pr-12 text-sm text-[#fffaf3] outline-none transition placeholder:text-[#79695e] hover:border-[#a87953] focus:border-[#e5bd88] focus:ring-2 focus:ring-[#d5a36c]/10 disabled:cursor-not-allowed disabled:opacity-60"
                           />

                           <button
                              type="button"
                              onClick={() => setShowPassword((value) => !value)}
                              aria-label={
                                 showPassword ? "Hide password" : "Show password"
                              }
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#a99582] transition hover:text-[#e5bd88]"
                           >
                              {showPassword ? (
                                 <EyeOff size={19} />
                              ) : (
                                 <Eye size={19} />
                              )}
                           </button>
                        </div>
                     </div>

                     {/* LOGIN BUTTON */}
                     <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={!submitting ? { y: -2 } : undefined}
                        whileTap={!submitting ? { scale: 0.98 } : undefined}
                        className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#e5bd88] py-3.5 text-sm font-bold text-[#241810] shadow-lg shadow-black/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                     >
                        {submitting ? (
                           <>
                              <Loader2 size={19} className="animate-spin" />
                              Signing in...
                           </>
                        ) : (
                           <>
                              Secure Login

                              <ArrowRight
                                 size={18}
                                 className="transition-transform group-hover:translate-x-1"
                              />
                           </>
                        )}
                     </motion.button>

                  </form>

                  {/* SECURITY FOOTER */}
                  <div className="mt-7 flex items-center justify-center gap-2 border-t border-[#75563d]/40 pt-5 text-center">
                     <ShieldCheck size={15} className="text-[#d5a36c]" />

                     <p className="text-xs text-[#a99582]">
                        Protected administrator access
                     </p>
                  </div>

               </div>
            </div>

            {/* BACK TO WEBSITE */}
            <div className="mt-6 text-center">
               <Link
                  to="/"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#b9a797] transition hover:text-[#e5bd88]"
               >
                  <ArrowRight size={15} className="rotate-180" />
                  Back to website
               </Link>
            </div>

            {/* BOTTOM BRAND */}
            <p className="mt-5 text-center text-[10px] tracking-[0.15em] text-[#79695e]">
               © {new Date().getFullYear()} FACTORIALCUBE. ALL RIGHTS RESERVED.
            </p>

         </motion.section>
      </main>
   );
}
