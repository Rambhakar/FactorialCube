
import { Link } from "react-router-dom";

import {
   Layers3,
   Camera,
   BriefcaseBusiness,
   Users,
   UserRound,
} from "lucide-react";

export default function Footer() {
   const socialLinks = [
      {
         icon: Camera,
         href: "https://instagram.com",
         label: "Instagram",
      },
      {
         icon: BriefcaseBusiness,
         href: "https://linkedin.com",
         label: "LinkedIn",
      },
      {
         icon: Users,
         href: "https://facebook.com",
         label: "Facebook",
      },
   ];

   const exploreLinks = [
      ["About", "/about"],
      ["Services", "/services"],
      ["Portfolio", "/portfolio"],
      ["Pricing", "/pricing"],
      ["Contact", "/contact"],
   ];

   return (
      <footer className="border-t border-[#493528] bg-[#120e0b] px-6 pt-20">
         <div className="mx-auto grid max-w-7xl gap-12 pb-16 md:grid-cols-2 lg:grid-cols-3">

            {/* Brand Section */}
            <div className="lg:col-span-2">
               <Link to="/" className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-[#17120f]">
                     <Layers3 size={27} />
                  </div>

                  <div>
                     <h2 className="text-xl font-black tracking-[0.16em] text-[#f5ebdd]">
                        FACTORIAL<span className="text-[#d5a36c]">CUBE</span>
                     </h2>

                     <p className="text-[9px] tracking-[0.35em] text-[#a99582]">
                        DIGITAL INNOVATION
                     </p>
                  </div>
               </Link>

               <p className="mt-7 max-w-md leading-8 text-[#a99582]">
                  Creating thoughtful digital experiences through creative
                  design, modern technology and meaningful innovation.
               </p>

               {/* Social Links */}
               <div className="mt-8 flex gap-3">
                  {socialLinks.map((item) => {
                     const Icon = item.icon;

                     return (
                        <a
                           key={item.label}
                           href={item.href}
                           target="_blank"
                           rel="noreferrer"
                           aria-label={item.label}
                           className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#493528] text-[#d5a36c] transition hover:border-[#d5a36c] hover:bg-[#38251b]"
                        >
                           <Icon size={19} />
                        </a>
                     );
                  })}
               </div>
            </div>

            {/* Explore Links */}
            <div>
               <h3 className="mb-7 font-bold text-[#f5ebdd]">
                  Explore
               </h3>

               <div className="space-y-4">
                  {exploreLinks.map(([name, path]) => (
                     <Link
                        key={name}
                        to={path}
                        className="block text-sm text-[#a99582] transition hover:text-[#e5bd88]"
                     >
                        {name}
                     </Link>
                  ))}
               </div>
            </div>
         </div>

         {/* Copyright */}
         <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 border-t border-[#493528] py-7 text-xs text-[#8f7d6d] md:flex-row md:items-center">
            <p>
               © {new Date().getFullYear()} FactorialCube. All rights reserved.
            </p>

            <div className="flex items-center gap-5">
               <p>Designed with creativity. Built with technology.</p>

               {/* Subtle Client Login Icon */}
               <Link
                  to="/client-login"
                  aria-label="Client Login"
                  title="Client Login"
                  className="text-[#8f7d6d]/35 transition duration-300 hover:text-[#d5a36c]"
               >
                  <UserRound size={14} />
               </Link>
            </div>
         </div>
      </footer>
   );
}
