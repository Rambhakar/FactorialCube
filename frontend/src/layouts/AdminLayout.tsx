
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, Bell, Search, ChevronDown } from "lucide-react";
import AdminSidebar from "../components/admin/AdminSidebar";

export default function AdminLayout() {
   const [sidebarOpen, setSidebarOpen] = useState(false);

   return (
      <div className="min-h-screen bg-[#120e0b] text-[rgb(245,235,221)]">
         <AdminSidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
         />

         <div className="min-h-screen lg:pl-[270px]">
            <header className="sticky top-0 z-30 flex h-[78px] items-center justify-between border-b border-[#493528] bg-[#17120f]/95 px-5 backdrop-blur-xl md:px-8">
               <div className="flex items-center gap-4">
                  <button
                     onClick={() => setSidebarOpen(true)}
                     className="rounded-xl border border-[#493528] p-2 text-[#e5bd88] lg:hidden"
                     aria-label="Open sidebar"
                  >
                     <Menu size={22} />
                  </button>

                  <div className="hidden items-center gap-3 rounded-xl border border-[#493528] bg-[#211914] px-4 py-2.5 md:flex">
                     <Search size={17} className="text-[#a99582]" />
                     <input
                        placeholder="Search dashboard..."
                        className="w-52 bg-transparent text-sm outline-none placeholder:text-[#806b58]"
                     />
                  </div>

                  <h2 className="text-sm font-semibold text-[#d9cabb] md:hidden">
                     Admin Panel
                  </h2>
               </div>

               <div className="flex items-center gap-3 md:gap-5">
                  {/* <button
                     aria-label="Notifications"
                     onClick={() => alert("Notifications panel will be connected later.")}
                     className="relative rounded-xl border border-[#493528] p-2.5 text-amber-300 hover:bg-[#211914]"
                  >
                     <Bell size={20} />
                     <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-400" />
                  </button> */}

                  <div className="flex items-center gap-2">
                     <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-sm font-bold text-[#17120f]">
                        FC
                     </div>
                     <div className="hidden sm:block">
                        <p className="text-xs font-bold">Administrator</p>
                        <p className="text-[10px] text-[#a99582]">Super Admin</p>
                     </div>
                     <ChevronDown size={15} className="text-[#a99582]" />
                  </div>
               </div>
            </header>

            <div className="p-5 md:p-8">
               <Outlet />
            </div>
         </div>
      </div>
   );
}
