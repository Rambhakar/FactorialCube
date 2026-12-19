
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
   LayoutDashboard,
   Users,
   FolderKanban,
   ReceiptText,
   CreditCard,
   RefreshCw,
   BriefcaseBusiness,
   Package,
   Image,
   Award,
   MessageSquareQuote,
   Headset,
   Settings,
   LogOut,
   X,
   Loader2,
   ChevronRight,
   ShieldCheck,
   Mail,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

// ==========================================
// ADMIN ROUTES
// ==========================================

const ADMIN_LOGIN_PATH = "/fc-control-login";
const ADMIN_BASE_PATH = "/fc-control";

// ==========================================
// ADMIN NAVIGATION
// ==========================================

const navigation = [
   {
      title: "OVERVIEW",
      items: [
         {
            name: "Dashboard",
            path: `${ADMIN_BASE_PATH}/dashboard`,
            icon: LayoutDashboard,
            color: "text-[#e5bd88]",
            bg: "bg-[#d5a36c]/10",
         },
      ],
   },
   {
      title: "MANAGEMENT",
      items: [
         {
            name: "Clients",
            path: `${ADMIN_BASE_PATH}/clients`,
            icon: Users,
            color: "text-emerald-400",
            bg: "bg-emerald-400/10",
         },
         {
            name: "Projects",
            path: `${ADMIN_BASE_PATH}/projects`,
            icon: FolderKanban,
            color: "text-violet-300",
            bg: "bg-violet-400/10",
         },
         {
            name: "Invoices",
            path: `${ADMIN_BASE_PATH}/invoices`,
            icon: ReceiptText,
            color: "text-amber-300",
            bg: "bg-amber-400/10",
         },
         {
            name: "Payments",
            path: `${ADMIN_BASE_PATH}/payments`,
            icon: CreditCard,
            color: "text-emerald-400",
            bg: "bg-emerald-400/10",
         },
         {
            name: "Subscriptions",
            path: `${ADMIN_BASE_PATH}/subscriptions`,
            icon: RefreshCw,
            color: "text-cyan-300",
            bg: "bg-cyan-400/10",
         },
      ],
   },
   {
      title: "WEBSITE CONTENT",
      items: [
         {
            name: "Services",
            path: `${ADMIN_BASE_PATH}/services`,
            icon: BriefcaseBusiness,
            color: "text-orange-300",
            bg: "bg-orange-400/10",
         },
         {
            name: "Packages",
            path: `${ADMIN_BASE_PATH}/packages`,
            icon: Package,
            color: "text-pink-300",
            bg: "bg-pink-400/10",
         },
         {
            name: "Portfolio",
            path: `${ADMIN_BASE_PATH}/portfolio`,
            icon: Image,
            color: "text-indigo-300",
            bg: "bg-indigo-400/10",
         },
         {
            name: "Certificates",
            path: `${ADMIN_BASE_PATH}/certificates`,
            icon: Award,
            color: "text-yellow-300",
            bg: "bg-yellow-400/10",
         },
         {
            name: "Testimonials",
            path: `${ADMIN_BASE_PATH}/testimonials`,
            icon: MessageSquareQuote,
            color: "text-rose-300",
            bg: "bg-rose-400/10",
         },
      ],
   },
   {
      title: "LEADS & ENQUIRIES",
      items: [
         {
            name: "Contact Enquiries",
            path: `${ADMIN_BASE_PATH}/contact-enquiries`,
            icon: Mail,
            color: "text-amber-300",
            bg: "bg-amber-400/10",
         },
      ],
   },
   {
      title: "SYSTEM",
      items: [
         {
            name: "Support",
            path: `${ADMIN_BASE_PATH}/support`,
            icon: Headset,
            color: "text-teal-300",
            bg: "bg-teal-400/10",
         },
         {
            name: "Settings",
            path: `${ADMIN_BASE_PATH}/settings`,
            icon: Settings,
            color: "text-slate-300",
            bg: "bg-slate-400/10",
         },
      ],
   },
];

// ==========================================
// TYPES
// ==========================================

type Props = {
   open: boolean;
   onClose: () => void;
};

// ==========================================
// ADMIN SIDEBAR
// ==========================================

export default function AdminSidebar({
   open,
   onClose,
}: Props) {
   const navigate = useNavigate();

   const { logout } = useAuth();

   const [loggingOut, setLoggingOut] = useState(false);
   const [logoutError, setLogoutError] = useState("");

   // ==========================================
   // LOGOUT
   // ==========================================

   const handleLogout = async () => {
      if (loggingOut) return;

      setLoggingOut(true);
      setLogoutError("");

      try {
         await logout();

         onClose();

         navigate(ADMIN_LOGIN_PATH, {
            replace: true,
         });
      } catch (error) {
         setLogoutError(
            error instanceof Error
               ? error.message
               : "Unable to logout. Please try again."
         );
      } finally {
         setLoggingOut(false);
      }
   };

   // ==========================================
   // UI
   // ==========================================

   return (
      <>
         {/* MOBILE OVERLAY */}
         {open && (
            <button
               type="button"
               aria-label="Close sidebar"
               onClick={onClose}
               className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            />
         )}

         {/* SIDEBAR */}
         <aside
            aria-label="Admin navigation"
            aria-hidden={!open}
            className={`
          fixed inset-y-0 left-0 z-50
          flex w-[270px] flex-col
          border-r border-[#493528]/70
          bg-[#17120f]
          shadow-2xl shadow-black/40
          transition-transform duration-300 ease-in-out
          lg:translate-x-0
          ${open
                  ? "translate-x-0"
                  : "-translate-x-full"
               }
        `}
         >

            {/* =====================================
            BRAND HEADER
        ===================================== */}

            <div className="relative flex h-[78px] shrink-0 items-center justify-between border-b border-[#493528]/70 px-5">

               <div className="flex items-center gap-3">

                  {/* FACTORIALCUBE LOGO */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#1a1001] p-1.5">
                     <img
                        src="/Factorialcube-logo.png"
                        alt="FactorialCube Logo"
                        className="h-full w-full object-contain"
                     />
                  </div>

                  <div>
                     <h2 className="text-sm font-black tracking-wider text-[#f5ebdd]">
                        FACTORIAL
                        <span className="text-[#d5a36c]">
                           CUBE
                        </span>
                     </h2>

                     <p className="mt-1 text-[9px] font-medium tracking-[0.3em] text-[#a99582]">
                        ADMIN CONTROL
                     </p>
                  </div>

               </div>

               {/* MOBILE CLOSE */}
               <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="rounded-lg p-2 text-[#b9a797] transition hover:bg-white/5 hover:text-[#e5bd88] lg:hidden"
               >
                  <X size={21} />
               </button>

            </div>

            {/* =====================================
            NAVIGATION
        ===================================== */}

            <nav className="custom-scrollbar flex-1 space-y-7 overflow-y-auto px-4 py-6">

               {navigation.map((group) => (
                  <div key={group.title}>

                     <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.22em] text-[#806b58]">
                        {group.title}
                     </p>

                     <div className="space-y-1">

                        {group.items.map((item) => {
                           const Icon = item.icon;

                           return (
                              <NavLink
                                 key={item.path}
                                 to={item.path}
                                 onClick={onClose}
                                 className={({ isActive }) =>
                                    `
                          group relative flex items-center gap-3
                          overflow-hidden rounded-xl px-3 py-2.5
                          text-sm transition-all duration-200

                          ${isActive
                                       ? "border border-[#75563d]/60 bg-gradient-to-r from-[#38251b] to-[#291c15] text-[#f5ebdd] shadow-md shadow-black/10"
                                       : "border border-transparent text-[#a99582] hover:border-white/5 hover:bg-[#211914] hover:text-[#f5ebdd]"
                                    }
                        `
                                 }
                              >
                                 {({ isActive }) => (
                                    <>
                                       {isActive && (
                                          <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#d5a36c] shadow-[0_0_8px_#d5a36c]" />
                                       )}

                                       <span
                                          className={`
                              flex h-9 w-9 shrink-0 items-center justify-center
                              rounded-lg transition-transform duration-200
                              group-hover:scale-105
                              ${item.bg} ${item.color}
                            `}
                                       >
                                          <Icon
                                             size={18}
                                             strokeWidth={2}
                                          />
                                       </span>

                                       <span className="flex-1 font-medium">
                                          {item.name}
                                       </span>

                                       {isActive ? (
                                          <span className="h-2 w-2 rounded-full bg-[#d5a36c] shadow-[0_0_10px_#d5a36c]" />
                                       ) : (
                                          <ChevronRight
                                             size={15}
                                             className="opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-60"
                                          />
                                       )}
                                    </>
                                 )}
                              </NavLink>
                           );
                        })}

                     </div>
                  </div>
               ))}

            </nav>

            {/* =====================================
            ADMIN PROFILE + LOGOUT
        ===================================== */}

            <div className="shrink-0 border-t border-[#493528]/70 p-4">

               {/* ADMIN PROFILE */}
               <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#493528]/50 bg-[#211914] p-3">

                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e5bd88] to-[#a96d3e] font-black text-[#17120f] shadow-md">
                     FC

                     <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#211914] bg-emerald-400" />
                  </div>

                  <div className="min-w-0 flex-1">
                     <p className="truncate text-sm font-bold text-[#f5ebdd]">
                        Administrator
                     </p>

                     <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                        <ShieldCheck size={12} />
                        Authorized Access
                     </p>
                  </div>

               </div>

               {/* LOGOUT ERROR */}
               {logoutError && (
                  <p
                     role="alert"
                     className="mb-3 rounded-lg border border-rose-400/20 bg-rose-400/10 p-2 text-xs text-rose-300"
                  >
                     {logoutError}
                  </p>
               )}

               {/* LOGOUT BUTTON */}
               <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="
              group flex w-full items-center gap-3
              rounded-xl border border-transparent
              px-3 py-3 text-sm font-medium
              text-rose-300
              transition-all duration-200
              hover:border-rose-400/10
              hover:bg-rose-400/10
              hover:text-rose-200
              disabled:cursor-not-allowed disabled:opacity-60
            "
               >
                  {loggingOut ? (
                     <Loader2
                        size={19}
                        className="animate-spin"
                     />
                  ) : (
                     <LogOut
                        size={19}
                        className="transition-transform duration-200 group-hover:-translate-x-0.5"
                     />
                  )}

                  <span>
                     {loggingOut ? "Logging out..." : "Logout"}
                  </span>
               </button>

               <p className="mt-4 text-center text-[9px] tracking-wider text-[#806b58]">
                  FACTORIALCUBE ADMIN PANEL
               </p>

            </div>

         </aside>
      </>
   );
}
