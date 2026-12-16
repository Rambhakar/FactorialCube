
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
   UserRound,
   Mail,
   Lock,
   ArrowRight,
   Eye,
   EyeOff,
   Loader2,
   AlertCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

export default function ClientLogin() {
   const navigate = useNavigate();
   const { login, user, loading: authLoading } = useAuth();

   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [showPassword, setShowPassword] = useState(false);
   const [submitting, setSubmitting] = useState(false);
   const [error, setError] = useState("");

   // Only an already authenticated CLIENT goes to the client portal.
   // An existing admin session must not redirect this page to admin.
   useEffect(() => {
      if (authLoading || !user) return;

      if (user.role === "client") {
         navigate("/client/dashboard", { replace: true });
      }
   }, [user, authLoading, navigate]);

   async function handleSubmit(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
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
            "client"
         );

         if (loggedInUser.role !== "client") {
            throw new Error("This account does not have client access.");
         }

         navigate("/client/dashboard", { replace: true });
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to sign in. Please try again."
         );
      } finally {
         setSubmitting(false);
      }
   }

   return (
      <section className="flex min-h-screen items-center justify-center bg-[#17120f] px-5 py-28">
         <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md rounded-3xl border border-[#75563d]/50 bg-gradient-to-br from-[#302219] to-[#211914] p-8 shadow-2xl md:p-10"
         >
            <motion.div
               initial={{ scale: 0.8, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               transition={{ delay: 0.15 }}
               className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-300"
            >
               <UserRound size={34} />
            </motion.div>

            <div className="text-center">
               <p className="text-xs tracking-[0.3em] text-[#d5a36c]">
                  CLIENT PORTAL
               </p>

               <h1 className="mt-3 text-3xl font-black text-[#f5ebdd]">
                  Client Sign In
               </h1>

               <p className="mt-3 text-sm text-[#b9a797]">
                  Access your projects and business updates.
               </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-9 space-y-6">
               {error && (
                  <motion.div
                     initial={{ opacity: 0, y: -8 }}
                     animate={{ opacity: 1, y: 0 }}
                     role="alert"
                     className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
                  >
                     <AlertCircle size={18} className="mt-0.5 shrink-0" />
                     <span>{error}</span>
                  </motion.div>
               )}

               <div>
                  <label
                     htmlFor="client-email"
                     className="mb-2 block text-sm text-[#d9cabb]"
                  >
                     Email Address
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#75563d]/60 bg-[#17120f] px-4 transition focus-within:border-[#d5a36c]">
                     <Mail size={18} className="shrink-0 text-[#d5a36c]" />

                     <input
                        id="client-email"
                        type="email"
                        autoComplete="username"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        disabled={submitting || authLoading}
                        className="w-full bg-transparent py-4 text-[#f5ebdd] outline-none placeholder:text-[#806e5e] disabled:opacity-60"
                     />
                  </div>
               </div>

               <div>
                  <label
                     htmlFor="client-password"
                     className="mb-2 block text-sm text-[#d9cabb]"
                  >
                     Password
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#75563d]/60 bg-[#17120f] px-4 transition focus-within:border-[#d5a36c]">
                     <Lock size={18} className="shrink-0 text-[#d5a36c]" />

                     <input
                        id="client-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        disabled={submitting || authLoading}
                        className="w-full bg-transparent py-4 text-[#f5ebdd] outline-none placeholder:text-[#806e5e] disabled:opacity-60"
                     />

                     <button
                        type="button"
                        onClick={() => setShowPassword((previous) => !previous)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="shrink-0 text-[#b9a797] transition hover:text-[#d5a36c]"
                     >
                        {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                     </button>
                  </div>
               </div>

               <div className="text-right">
                  <Link
                     to="/forgot-password"
                     className="text-sm text-[#d5a36c] transition hover:text-[#f0c28e]"
                  >
                     Forgot password?
                  </Link>
               </div>

               <button
                  type="submit"
                  disabled={submitting || authLoading}
                  className="flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] py-4 font-bold text-[#17120f] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
               >
                  {submitting ? (
                     <>
                        <Loader2 size={19} className="animate-spin" />
                        Signing In...
                     </>
                  ) : (
                     <>
                        Sign In <ArrowRight size={18} />
                     </>
                  )}
               </button>
            </form>

            <Link
               to="/"
               className="mt-8 block text-center text-sm text-[#b9a797] transition hover:text-[#e5bd88]"
            >
               Back to Website
            </Link>

            <div className="mt-7 border-t border-[#75563d]/30 pt-5 text-center">
               <p className="text-xs text-[#8f7b69]">
                  Secure Client Portal · Powered by FactorialCube
               </p>
            </div>
         </motion.div>
      </section>
   );
}
