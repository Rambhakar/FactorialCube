import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
   LayoutDashboard,
   FolderKanban,
   ReceiptText,
   CreditCard,
   Headset,
   UserRound,
   Settings,
   LogOut,
   Layers3,
   X,
   Loader2,
   ChevronRight,
   ShieldCheck,
   Sparkles,
   AlertTriangle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

type NavigationItem = {
   name: string;
   path: string;
   icon: typeof LayoutDashboard;
   color: string;
   bg: string;
};

type NavigationGroup = {
   title: string;
   items: NavigationItem[];
};

const navigation: NavigationGroup[] = [
   {
      title: "WORKSPACE",
      items: [
         {
            name: "Dashboard",
            path: "/client/dashboard",
            icon: LayoutDashboard,
            color: "text-sky-300",
            bg: "bg-sky-400/10",
         },
         {
            name: "My Projects",
            path: "/client/projects",
            icon: FolderKanban,
            color: "text-violet-300",
            bg: "bg-violet-400/10",
         },
      ],
   },
   {
      title: "BILLING",
      items: [
         {
            name: "My Invoices",
            path: "/client/invoices",
            icon: ReceiptText,
            color: "text-amber-300",
            bg: "bg-amber-400/10",
         },
         {
            name: "Payments",
            path: "/client/payments",
            icon: CreditCard,
            color: "text-emerald-300",
            bg: "bg-emerald-400/10",
         },
      ],
   },
   {
      title: "SUPPORT",
      items: [
         {
            name: "Support Center",
            path: "/client/support",
            icon: Headset,
            color: "text-rose-300",
            bg: "bg-rose-400/10",
         },
      ],
   },
   {
      title: "ACCOUNT",
      items: [
         {
            name: "My Profile",
            path: "/client/profile",
            icon: UserRound,
            color: "text-pink-300",
            bg: "bg-pink-400/10",
         },
         {
            name: "Settings",
            path: "/client/settings",
            icon: Settings,
            color: "text-slate-300",
            bg: "bg-slate-400/10",
         },
      ],
   },
];

type Props = {
   open: boolean;
   onClose: () => void;
};

export default function ClientSidebar({ open, onClose }: Props) {
   const navigate = useNavigate();
   const { user, logout } = useAuth();
   const [loggingOut, setLoggingOut] = useState(false);
   const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
   const [logoutError, setLogoutError] = useState("");

   const displayName = user
      ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Client Account"
      : "Client Account";

   const initials = user
      ? `${user.firstName?.charAt(0) ?? ""}${user.lastName?.charAt(0) ?? ""}`.toUpperCase() || "CL"
      : "CL";

   const openLogoutConfirm = () => {
      setLogoutError("");
      setShowLogoutConfirm(true);
   };

   const closeLogoutConfirm = () => {
      if (loggingOut) return;
      setLogoutError("");
      setShowLogoutConfirm(false);
   };

   const handleLogout = async () => {
      if (loggingOut) return;

      setLoggingOut(true);
      setLogoutError("");

      try {
         await logout();
         setShowLogoutConfirm(false);
         onClose();
         navigate("/client-login", { replace: true });
      } catch {
         setLogoutError("We couldn't sign you out. Please try again.");
      } finally {
         setLoggingOut(false);
      }
   };

   return (
      <>
         {/* Mobile backdrop */}
         {open && (
            <button
               type="button"
               aria-label="Close sidebar"
               onClick={onClose}
               className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
            />
         )}

         <aside
            aria-label="Client navigation"
            className={`fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col overflow-hidden border-r border-[#60432f]/50 bg-[#15100d] text-[#f5ebdd] shadow-[24px_0_70px_rgba(0,0,0,0.38)] transition-transform duration-300 ease-out lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"
               }`}
         >
            {/* Subtle ambient highlights */}
            <div className="pointer-events-none absolute -left-24 top-32 h-56 w-56 rounded-full bg-[#b77945]/[0.08] blur-3xl" />
            <div className="pointer-events-none absolute -right-28 bottom-32 h-64 w-64 rounded-full bg-[#7250a5]/[0.06] blur-3xl" />

            {/* Brand */}
            <div className="relative flex h-[82px] shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
               <div className="flex items-center gap-3">
                  <div className="relative flex h-11 w-15 items-center justify-center rounded-[14px] ">
                     {/* <Layers3 size={23} strokeWidth={2.25} /> */}
                     <img src="/public/Factorialcube-logo.png" alt="Client Logo" />
                     <span className="absolute -bottom-1 -right-0 h-3 w-3 rounded-full border-2 border-[#15100d] bg-emerald-400" />
                  </div>

                  <div>
                     <h2 className="text-[13px] font-black tracking-[0.12em] text-[#fff7ed]">
                        FACTORIAL<span className="text-[#d9a36d]">CUBE</span>
                     </h2>
                     <p className="mt-1 text-[9px] font-semibold tracking-[0.32em] text-[#927b67]">
                        YOUR PORTAL
                     </p>
                  </div>
               </div>

               <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="rounded-xl border border-white/[0.07] p-2 text-[#b9a797] transition hover:border-white/15 hover:bg-white/[0.06] hover:text-white lg:hidden"
               >
                  <X size={19} />
               </button>
            </div>

            {/* Welcome panel */}
            {/* <div className="relative mx-4 mt-5 overflow-hidden rounded-2xl border border-[#8c6545]/35 bg-gradient-to-br from-[#3b291e] via-[#2b1e17] to-[#211711] p-4 shadow-[0_12px_28px_rgba(0,0,0,0.18)]">
               <div className="pointer-events-none absolute -right-7 -top-9 h-28 w-28 rounded-full border-[16px] border-[#e5bd88]/[0.07]" />

               <div className="relative flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)]" />
                  <p className="text-[9px] font-bold tracking-[0.23em] text-[#c8a47e]">
                     WELCOME BACK
                  </p>
               </div>

               <h3 className="relative mt-2 truncate text-[17px] font-extrabold tracking-tight text-[#fff4e7]">
                  {user?.firstName || "Hello"}!
               </h3>
               <p className="relative mt-1 text-[11px] leading-5 text-[#bba38d]">
                  Your workspace, all in one place.
               </p>
            </div> */}

            {/* Navigation */}
            <nav className="custom-scrollbar relative flex-1 space-y-6 overflow-y-auto px-4 py-6">
               {navigation.map((group) => (
                  <section key={group.title} aria-label={group.title}>
                     <div className="mb-2.5 flex items-center gap-2 px-3">
                        <span className="h-px w-3 bg-[#8c6749]/60" />
                        <p className="text-[9px] font-extrabold tracking-[0.24em] text-[#806b58]">
                           {group.title}
                        </p>
                     </div>

                     <div className="space-y-1">
                        {group.items.map((item) => {
                           const Icon = item.icon;

                           return (
                              <NavLink
                                 key={item.path}
                                 to={item.path}
                                 onClick={onClose}
                                 className={({ isActive }) =>
                                    `group relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-[13px] transition-all duration-200 ${isActive
                                       ? "border-[#9a704e]/45 bg-gradient-to-r from-[#493020]/90 to-[#302117]/80 text-[#fff3e4] shadow-[0_7px_18px_rgba(0,0,0,0.16)]"
                                       : "border-transparent text-[#aa9785] hover:border-white/[0.06] hover:bg-white/[0.035] hover:text-[#fff2e4]"
                                    }`
                                 }
                              >
                                 {({ isActive }) => (
                                    <>
                                       {isActive && (
                                          <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-gradient-to-b from-[#f0c995] to-[#b97845] shadow-[0_0_12px_rgba(218,163,109,0.45)]" />
                                       )}

                                       <span
                                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] transition duration-200 group-hover:scale-[1.04] ${item.bg} ${item.color} ${isActive ? "ring-1 ring-white/[0.07]" : ""
                                             }`}
                                       >
                                          <Icon size={17} strokeWidth={2.1} />
                                       </span>

                                       <span className="min-w-0 flex-1 truncate font-semibold">
                                          {item.name}
                                       </span>

                                       {isActive ? (
                                          <span className="h-1.5 w-1.5 rounded-full bg-[#e5b77f] shadow-[0_0_9px_rgba(229,183,127,0.75)]" />
                                       ) : (
                                          <ChevronRight
                                             size={14}
                                             className="translate-x-[-3px] text-[#8e7968] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-80"
                                          />
                                       )}
                                    </>
                                 )}
                              </NavLink>
                           );
                        })}
                     </div>
                  </section>
               ))}

               <div className="mx-2 rounded-xl border border-[#60432f]/35 bg-[#201711]/75 px-3 py-3">
                  <div className="flex items-center gap-2 text-[#d4a574]">
                     <Sparkles size={14} />
                     <span className="text-[10px] font-bold tracking-wide">
                        FactorialCube
                     </span>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-4 text-[#887564]">
                     Need a hand? Visit the Support Center and our team will help you.
                  </p>
               </div>
            </nav>

            {/* Profile and logout */}
            <div className="relative shrink-0 border-t border-white/[0.07] bg-[#120e0b]/80 p-4">
               <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#211914] p-3">
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0c995] to-[#a86c3e] text-[12px] font-black text-[#21150e] shadow-md">
                     {initials}
                     <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#211914] bg-emerald-400" />
                  </div>

                  <div className="min-w-0 flex-1">
                     <p className="truncate text-[12px] font-bold text-[#f7ecdf]">
                        {displayName}
                     </p>
                     <p className="mt-1 flex items-center gap-1.5 text-[9px] font-semibold text-emerald-300/90">
                        <ShieldCheck size={11} /> Client account
                     </p>
                  </div>
               </div>

               <button
                  type="button"
                  onClick={openLogoutConfirm}
                  className="group flex w-full items-center gap-3 rounded-xl border border-rose-400/10 bg-rose-400/[0.045] px-3 py-2.5 text-[12px] font-semibold text-rose-300 transition-all duration-200 hover:border-rose-400/25 hover:bg-rose-400/[0.10] hover:text-rose-200"
               >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-400/[0.09] transition-colors group-hover:bg-rose-400/[0.14]">
                     <LogOut size={16} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
                  </span>
                  <span className="flex-1 text-left">Logout</span>
                  <ChevronRight
                     size={15}
                     className="text-rose-300/50 transition-transform group-hover:translate-x-0.5"
                  />
               </button>

               <p className="mt-3 text-center text-[8px] font-semibold tracking-[0.2em] text-[#705c4c]">
                  POWERED BY FACTORIALCUBE
               </p>
            </div>
         </aside>

         {/* Logout confirmation modal */}
         {showLogoutConfirm && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
               <button
                  type="button"
                  aria-label="Close logout confirmation"
                  onClick={closeLogoutConfirm}
                  disabled={loggingOut}
                  className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm disabled:cursor-wait"
               />

               <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="logout-dialog-title"
                  aria-describedby="logout-dialog-description"
                  className="relative w-full max-w-[410px] overflow-hidden rounded-[26px] border border-[#8c6545]/35 bg-[#1b1410] p-6 shadow-[0_28px_100px_rgba(0,0,0,0.65)] sm:p-7"
               >
                  <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-rose-400/[0.07] blur-3xl" />

                  <div className="relative flex items-start justify-between">
                     <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/15 bg-rose-400/[0.09] text-rose-300 shadow-[0_8px_24px_rgba(244,63,94,0.08)]">
                        <AlertTriangle size={26} strokeWidth={1.8} />
                     </div>

                     <button
                        type="button"
                        onClick={closeLogoutConfirm}
                        disabled={loggingOut}
                        aria-label="Close dialog"
                        className="rounded-xl border border-white/[0.07] p-2 text-[#a99582] transition hover:border-white/15 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                     >
                        <X size={17} />
                     </button>
                  </div>

                  <div className="relative mt-5">
                     <p className="text-[9px] font-bold tracking-[0.24em] text-rose-300/80">
                        END YOUR SESSION
                     </p>
                     <h2
                        id="logout-dialog-title"
                        className="mt-2 text-[22px] font-extrabold tracking-tight text-[#fff4e7]"
                     >
                        Logout from your account?
                     </h2>
                     <p
                        id="logout-dialog-description"
                        className="mt-2 text-[12px] leading-6 text-[#bba895]"
                     >
                        Are you sure you want to log out? You will need to sign in again
                        to access your client workspace.
                     </p>

                     {logoutError && (
                        <p
                           role="alert"
                           className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-3 py-2.5 text-[11px] leading-5 text-rose-200"
                        >
                           {logoutError}
                        </p>
                     )}
                  </div>

                  <div className="relative mt-7 grid grid-cols-2 gap-3">
                     <button
                        type="button"
                        onClick={closeLogoutConfirm}
                        disabled={loggingOut}
                        className="rounded-xl border border-[#604b3a] bg-[#251b14] px-4 py-3 text-[12px] font-bold text-[#d7c5b2] transition hover:border-[#8c6545] hover:bg-[#302218] disabled:cursor-not-allowed disabled:opacity-50"
                     >
                        Stay Logged In
                     </button>

                     <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex items-center justify-center gap-2 rounded-xl border border-rose-300/20 bg-gradient-to-r from-[#a83d43] to-[#852d38] px-4 py-3 text-[12px] font-bold text-white shadow-[0_8px_22px_rgba(168,61,67,0.18)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                     >
                        {loggingOut ? (
                           <>
                              <Loader2 size={15} className="animate-spin" />
                              Logging out...
                           </>
                        ) : (
                           <>
                              <LogOut size={15} />
                              Yes, Logout
                           </>
                        )}
                     </button>
                  </div>
               </section>
            </div>
         )}
      </>
   );
}
