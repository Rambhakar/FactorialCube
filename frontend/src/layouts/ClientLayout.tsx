
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Coffee, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

import ClientSidebar from "../components/client/ClientSidebar";
import ClientTopbar from "../components/client/ClientTopbar";

const pageDetails: Record<
   string,
   { title: string; subtitle: string }
> = {
   dashboard: {
      title: "Dashboard",
      subtitle: "Your business workspace at a glance",
   },
   projects: {
      title: "My Projects",
      subtitle: "Track your projects and their progress",
   },
   updates: {
      title: "Project Updates",
      subtitle: "Stay informed about your latest work",
   },
   invoices: {
      title: "My Invoices",
      subtitle: "View and manage your invoices",
   },
   payments: {
      title: "Payments",
      subtitle: "Your payment history and transactions",
   },
   subscription: {
      title: "Subscriptions",
      subtitle: "Manage your active subscriptions",
   },
   support: {
      title: "Support Center",
      subtitle: "We're here to help you",
   },
   tickets: {
      title: "My Tickets",
      subtitle: "Track your support requests",
   },
   documents: {
      title: "Documents",
      subtitle: "Your important project documents",
   },
   profile: {
      title: "My Profile",
      subtitle: "Manage your personal information",
   },
   settings: {
      title: "Settings",
      subtitle: "Manage your account preferences",
   },
};

export default function ClientLayout() {
   const [sidebarOpen, setSidebarOpen] = useState(false);
   const location = useLocation();

   const currentPage =
      location.pathname.split("/").filter(Boolean).pop() || "dashboard";

   const page = pageDetails[currentPage] || {
      title: "Client Portal",
      subtitle: "Welcome to your FactorialCube workspace",
   };

   useEffect(() => {
      setSidebarOpen(false);
   }, [location.pathname]);

   return (
      <div className="relative min-h-screen overflow-x-hidden bg-[#17120f] text-[#f5e9dc]">

         {/* =====================================
             GLOBAL COFFEE BACKGROUND
         ===================================== */}

         <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

            <motion.div
               animate={{
                  x: [0, 30, 0],
                  y: [0, -20, 0],
                  scale: [1, 1.1, 1],
               }}
               transition={{
                  duration: 18,
                  repeat: Infinity,
                  ease: "easeInOut",
               }}
               className="absolute -right-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#a66a3f]/[0.07] blur-[110px]"
            />

            <motion.div
               animate={{
                  x: [0, -25, 0],
                  y: [0, 25, 0],
               }}
               transition={{
                  duration: 20,
                  repeat: Infinity,
                  ease: "easeInOut",
               }}
               className="absolute -bottom-40 -left-40 h-[450px] w-[450px] rounded-full bg-[#c58b55]/[0.06] blur-[110px]"
            />

            <div className="absolute inset-0 opacity-[0.025] [background-image:radial-gradient(#e5bd88_1px,transparent_1px)] [background-size:28px_28px]" />

         </div>

         {/* =====================================
             CLIENT SIDEBAR
         ===================================== */}

         <ClientSidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
         />

         {/* =====================================
             MAIN CONTENT
         ===================================== */}

         <div className="relative z-10 min-h-screen bg-transparent lg:pl-72">

            {/* TOPBAR */}

            <ClientTopbar
               title={page.title}
               subtitle={page.subtitle}
               onMenuClick={() => setSidebarOpen(true)}
            />

            {/* PAGE CONTENT */}

            <main className="min-h-[calc(100vh-76px)] bg-transparent px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">

               <div className="mx-auto w-full max-w-[1600px]">

                  <Outlet />

               </div>

            </main>

            {/* =====================================
                FOOTER
            ===================================== */}

            <footer className="border-t border-[#38291f] bg-[#17120f]/90 px-4 py-5 backdrop-blur-md sm:px-6 lg:px-8">

               <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">

                  <div className="flex items-center gap-2 text-xs text-[#927d69]">

                     <Coffee
                        size={15}
                        className="text-[#c58b55]"
                     />

                     <p>
                        © {new Date().getFullYear()} FactorialCube.
                        All rights reserved.
                     </p>

                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#927d69]">

                     <span>Built with care by</span>

                     <span className="font-semibold text-[#e5bd88]">
                        FactorialCube
                     </span>

                     <Sparkles
                        size={13}
                        className="text-[#c58b55]"
                     />

                  </div>

               </div>

            </footer>

         </div>

      </div>
   );
}


