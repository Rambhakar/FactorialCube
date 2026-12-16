
import { Menu, ChevronDown, UserRound, Coffee, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

interface ClientTopbarProps {
   onMenuClick: () => void;
   title: string;
   subtitle?: string;
}

export default function ClientTopbar({
   onMenuClick,
   title,
   subtitle,
}: ClientTopbarProps) {
   const { user } = useAuth();

   const fullName =
      [user?.firstName, user?.lastName]
         .filter(Boolean)
         .join(" ") || "Client";

   const initials = fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");

   return (
      <header className="sticky top-0 z-40 border-b border-[#49372b] bg-[#1c1511]/95 text-[#f5e9dc] shadow-[0_8px_30px_rgba(0,0,0,0.15)] backdrop-blur-xl">

         <div className="flex h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

            {/* LEFT SECTION */}

            <div className="flex min-w-0 items-center gap-3">

               {/* MOBILE MENU */}

               <motion.button
                  type="button"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={onMenuClick}
                  aria-label="Open navigation menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#60432d] bg-[#302219] text-[#e5bd88] transition hover:border-[#c58b55] hover:bg-[#49301f] lg:hidden"
               >
                  <Menu size={21} />
               </motion.button>

               {/* PAGE TITLE */}

               <div className="min-w-0">

                  <div className="flex items-center gap-2">

                     <h1 className="truncate text-lg font-bold text-[#f5e9dc] sm:text-xl">
                        {title}
                     </h1>

                     <Sparkles
                        size={15}
                        className="hidden shrink-0 text-[#c58b55] sm:block"
                     />

                  </div>

                  {subtitle && (
                     <p className="hidden truncate text-xs text-[#a99584] sm:block">
                        {subtitle}
                     </p>
                  )}

               </div>
            </div>

            {/* RIGHT SECTION */}

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">

               {/* WELCOME MESSAGE */}

               <div className="hidden text-right sm:block">

                  <p className="text-sm font-semibold text-[#e5bd88]">
                     Welcome back
                  </p>

                  <p className="max-w-[150px] truncate text-xs text-[#a99584]">
                     {fullName}
                  </p>

               </div>

               {/* COFFEE PROFILE ICON */}

               <div className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[#60432d] bg-[#302219] text-[#c58b55] sm:flex">
                  <Coffee size={17} />
               </div>

               {/* PROFILE BUTTON */}

               <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
               >
                  <Link
                     to="/client/profile"
                     aria-label="Open profile"
                     className="group flex items-center gap-2 rounded-xl border border-[#60432d] bg-[#302219] p-1.5 pr-2 transition hover:border-[#c58b55] hover:bg-[#49301f]"
                  >

                     <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c58b55]/30 bg-gradient-to-br from-[#a66a3f] to-[#49301f] text-xs font-bold text-[#fff0d9] shadow-inner">
                        {initials || <UserRound size={17} />}
                     </div>

                     <ChevronDown
                        size={15}
                        className="hidden text-[#c58b55] transition group-hover:text-[#e5bd88] sm:block"
                     />

                  </Link>
               </motion.div>

            </div>

         </div>

      </header>
   );
}
