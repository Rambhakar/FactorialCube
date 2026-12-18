
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import {
   Menu,
   Search,
   ShieldCheck,
   LayoutDashboard,
   ChevronRight,
   Sparkles,
} from "lucide-react";

import AdminSidebar from "../components/admin/AdminSidebar";

const PAGE_TITLES: Record<string, string> = {
   dashboard: "Dashboard",
   clients: "Client Management",
   projects: "Project Management",
   invoices: "Invoices",
   payments: "Payments",
   subscriptions: "Subscriptions",
   services: "Services",
   packages: "Packages",
   portfolio: "Portfolio Management",
   certificates: "Certificates",
   testimonials: "Testimonials",
   support: "Support Center",
   "contact-enquiries": "Contact Enquiries",
   settings: "Settings",
};

export default function AdminLayout() {
   const [sidebarOpen, setSidebarOpen] = useState(false);

   const location = useLocation();

   const currentPath = location.pathname
      .split("/")
      .filter(Boolean)
      .pop() || "dashboard";

   const pageTitle =
      PAGE_TITLES[currentPath] || "Admin Workspace";

   return (
      <div className="min-h-screen bg-[#120e0b] text-[#f5ebdd]">

         {/* =========================================
          SIDEBAR
      ========================================= */}

         <AdminSidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
         />

         {/* =========================================
          MAIN CONTENT
      ========================================= */}

         <div className="min-h-screen lg:pl-[270px]">

            {/* =======================================
            TOP HEADER
        ======================================= */}

            <header className="sticky top-0 z-30 border-b border-[#493528]/80 bg-[#17120f]/95 shadow-[0_4px_25px_rgba(0,0,0,0.12)] backdrop-blur-xl">

               <div className="flex h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

                  {/* LEFT HEADER */}
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">

                     {/* MOBILE MENU */}
                     <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Open admin sidebar"
                        aria-expanded={sidebarOpen}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#493528] bg-[#211914] text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#302219] lg:hidden"
                     >
                        <Menu size={21} />
                     </button>

                     {/* PAGE TITLE */}
                     <div className="min-w-0">

                        <div className="mb-1 hidden items-center gap-2 text-[10px] font-medium tracking-wide text-[#958271] sm:flex">
                           <LayoutDashboard size={12} />

                           <span>Workspace</span>

                           <ChevronRight size={12} />

                           <span className="text-[#d5a36c]">
                              {pageTitle}
                           </span>
                        </div>

                        <h1 className="truncate text-sm font-bold text-[#fffaf3] sm:text-base">
                           {pageTitle}
                        </h1>
                     </div>
                  </div>

                  {/* RIGHT HEADER */}
                  <div className="flex shrink-0 items-center gap-2 sm:gap-4">

                     {/* SEARCH DESIGN */}
                     <div className="hidden items-center gap-2.5 rounded-xl border border-[#493528] bg-[#211914] px-3.5 py-2.5 md:flex">
                        <Search
                           size={16}
                           className="text-[#a99582]"
                        />

                        <input
                           type="search"
                           aria-label="Dashboard search"
                           placeholder="Search dashboard..."
                           className="w-40 bg-transparent text-xs text-[#fffaf3] outline-none placeholder:text-[#806b58] lg:w-48"
                        />
                     </div>

                     {/* ADMIN STATUS */}
                     <div className="hidden items-center gap-2 rounded-full border border-[#75563d]/50 bg-[#38251b]/60 px-3 py-2 sm:flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />

                        <span className="text-[10px] font-bold tracking-wider text-[#e5bd88]">
                           ADMIN ACCESS
                        </span>
                     </div>

                     {/* ADMIN PROFILE */}
                     <div className="flex items-center gap-2.5 rounded-xl border border-[#493528] bg-[#211914] px-2.5 py-2 sm:px-3">

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e5bd88]/40 bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-xs font-black text-[#241810] shadow-md shadow-black/20">
                           FC
                        </div>

                        <div className="hidden sm:block">
                           <p className="text-xs font-bold text-[#f5ebdd]">
                              Administrator
                           </p>

                           <p className="mt-0.5 text-[10px] text-[#a99582]">
                              Super Admin
                           </p>
                        </div>

                        <ShieldCheck
                           size={16}
                           className="ml-1 hidden text-[#d5a36c] sm:block"
                        />
                     </div>

                  </div>
               </div>

               {/* MOBILE CURRENT PAGE */}
               <div className="flex items-center gap-2 border-t border-[#493528]/50 px-4 py-2.5 sm:hidden">
                  <Sparkles size={13} className="text-[#d5a36c]" />

                  <span className="text-[10px] font-medium tracking-wide text-[#a99582]">
                     FACTORIALCUBE ADMIN WORKSPACE
                  </span>
               </div>

            </header>

            {/* =======================================
            PAGE CONTENT
        ======================================= */}

            <main className="min-h-[calc(100vh-72px)] bg-[#120e0b] p-4 sm:p-6 lg:p-8">

               <div className="mx-auto w-full max-w-[1600px]">

                  <Outlet />

               </div>

            </main>

         </div>
      </div>
   );
}
