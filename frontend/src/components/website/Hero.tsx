
import { motion } from "framer-motion";
import {
   ArrowRight,
   ArrowUpRight,
   Code2,
   Play,
   Sparkles,
} from "lucide-react";
import HeroCube from "./HeroCube";

export default function Hero() {
   return (
      <section
         id="home"
         className="relative flex min-h-screen items-center overflow-hidden bg-[#17120f] px-6 pb-16 pt-32"
      >
         {/* Background Effects */}
         <div className="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-[#a35f32]/20 blur-[130px]" />
         <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#d5a36c]/10 blur-[130px]" />

         <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
               backgroundImage:
                  "linear-gradient(#d5a36c 1px, transparent 1px), linear-gradient(90deg, #d5a36c 1px, transparent 1px)",
               backgroundSize: "65px 65px",
               maskImage: "linear-gradient(to bottom, black, transparent)",
            }}
         />

         <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-2">

            {/* LEFT CONTENT */}
            <motion.div
               initial={{ opacity: 0, x: -35 }}
               animate={{ opacity: 1, x: 0 }}
               transition={{ duration: 0.8, ease: "easeOut" }}
            >
               {/* Top Badge */}
               <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#8c603e]/50 bg-[#38251b]/50 px-5 py-3 backdrop-blur-xl">
                  <Sparkles size={15} className="text-[#e5bd88]" />

                  <span className="text-[10px] font-bold tracking-[0.2em] text-[#e5bd88] sm:text-xs">
                     CREATIVITY MEETS TECHNOLOGY
                  </span>

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
               </div>

               {/* Heading */}
               <h1 className="text-5xl font-black leading-[1.08] tracking-tight text-[#f5ebdd] sm:text-6xl md:text-7xl">
                  We Build

                  <span className="block bg-gradient-to-r from-[#e5bd88] via-[#c58b54] to-[#f5ebdd] bg-clip-text text-transparent">
                     Digital
                  </span>

                  Experiences<span className="text-[#d5a36c]">.</span>
               </h1>

               {/* Description */}
               <p className="mt-8 max-w-xl text-base leading-8 text-[#bba998] md:text-lg">
                  Transforming ambitious ideas into extraordinary digital
                  experiences through creative design, powerful technology
                  and innovative solutions.
               </p>

               {/* Small Developer Identity */}
               <div className="mt-6 flex items-center gap-2 text-xs font-medium tracking-wide text-[#bba998]">
                  <Code2 size={16} className="text-[#d5a36c]" />
                  Web Development • Modern Design • Digital Innovation
               </div>

               {/* Buttons */}
               <div className="mt-10 flex flex-wrap gap-4">
                  <a
                     href="#work"
                     className="group flex items-center gap-3 rounded-full bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] px-7 py-4 font-bold text-[#17120f] shadow-lg shadow-[#a35f32]/10 transition duration-300 hover:-translate-y-1 hover:shadow-[#a35f32]/25"
                  >
                     Explore Our Work

                     <ArrowRight
                        size={18}
                        className="transition-transform group-hover:translate-x-1"
                     />
                  </a>

                  <a
                     href="#contact"
                     className="group flex items-center gap-3 rounded-full border border-[#75563d] px-7 py-4 text-sm font-semibold text-[#f5ebdd] transition duration-300 hover:-translate-y-1 hover:border-[#d5a36c] hover:bg-[#38251b]"
                  >
                     <Play size={16} className="text-[#d5a36c]" />

                     Start a Project

                     <ArrowUpRight
                        size={15}
                        className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                     />
                  </a>
               </div>

               {/* Highlights */}
               {/* <div className="mt-14 flex flex-wrap gap-10 border-t border-white/10 pt-8">
                  <div>
                     <h3 className="text-3xl font-bold text-[#e5bd88]">
                        360°
                     </h3>
                     <p className="mt-1 text-xs text-[#a99582]">
                        Digital Solutions
                     </p>
                  </div>

                  <div>
                     <h3 className="text-3xl font-bold text-[#e5bd88]">
                        3D
                     </h3>
                     <p className="mt-1 text-xs text-[#a99582]">
                        Creative Experiences
                     </p>
                  </div>

                  <div>
                     <h3 className="text-3xl font-bold text-[#e5bd88]">
                        ∞
                     </h3>
                     <p className="mt-1 text-xs text-[#a99582]">
                        Possibilities
                     </p>
                  </div>
               </div> */}
            </motion.div>

            {/* RIGHT 3D VISUAL */}
            <motion.div
               initial={{ opacity: 0, scale: 0.88 }}
               animate={{ opacity: 1, scale: 1 }}
               transition={{ duration: 1.1, delay: 0.15 }}
               className="relative"
            >
               <div className="absolute inset-10 rounded-full bg-[#b87945]/15 blur-[90px]" />

               <HeroCube />

               {/* Floating Badge */}
               <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{
                     duration: 4,
                     repeat: Infinity,
                     ease: "easeInOut",
                  }}
                  className="absolute left-2 top-8 flex items-center gap-3 rounded-xl border border-[#75563d]/70 bg-[#211914]/90 px-4 py-3 shadow-xl backdrop-blur-xl sm:left-0"
               >
                  <Code2 size={20} className="text-[#e5bd88]" />

                  <div>
                     <p className="text-xs font-bold text-[#f5ebdd]">
                        Creative Development
                     </p>
                     <p className="mt-1 text-[10px] text-[#a99582]">
                        Ideas into reality
                     </p>
                  </div>
               </motion.div>

               {/* Bottom Badge */}
               <div className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#75563d]/70 bg-[#211914]/85 px-5 py-3 text-[10px] font-semibold tracking-[0.16em] text-[#e5bd88] backdrop-blur-xl sm:text-xs">
                  ✦ ENGINEERED TO CREATE IMPACT
               </div>
            </motion.div>
         </div>
      </section>
   );
}
