
import { motion } from "framer-motion";
import {
   ArrowUpRight,
   Sparkles,
   Target,
   Lightbulb,
   Rocket,
} from "lucide-react";

const values = [
   {
      icon: Lightbulb,
      title: "Creative Thinking",
      text: "Fresh ideas and thoughtful design for every digital challenge.",
      color: "text-amber-300",
      bg: "bg-amber-400/10",
   },
   {
      icon: Target,
      title: "Purpose Driven",
      text: "Every detail is designed around meaningful business goals.",
      color: "text-emerald-300",
      bg: "bg-emerald-400/10",
   },
   {
      icon: Rocket,
      title: "Future Ready",
      text: "Modern technologies that help businesses move forward.",
      color: "text-violet-300",
      bg: "bg-violet-400/10",
   },
];

export default function About() {
   return (
      <section
         id="about"
         className="relative overflow-hidden bg-[#1c1511] px-6 py-20 pb-10"
      >
         <div className="absolute -right-40 top-20 h-96 w-96 rounded-full bg-[#a9693c]/10 blur-[120px]" />

         <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <motion.div
               initial={{ opacity: 0, x: -45 }}
               whileInView={{ opacity: 1, x: 0 }}
               viewport={{ once: true, amount: 0.2 }}
               transition={{ duration: 0.8 }}
            >
               <div className="mb-6 flex items-center gap-2 text-sm font-semibold tracking-[0.3em] text-[#d5a36c]">
                  <Sparkles size={17} />
                  WHO WE ARE
               </div>

               <h2 className="text-4xl font-black leading-tight text-[#f5ebdd] md:text-6xl">
                  More Than An Agency.
                  <span className="mt-2 block bg-gradient-to-r from-[#e7bd8c] to-[#a96d3e] bg-clip-text text-transparent">
                     We Are Your Digital Partner.
                  </span>
               </h2>

               <p className="mt-8 max-w-xl text-base leading-8 text-[#b9a797]">
                  FactorialCube is a digital creative studio focused on building
                  modern websites, smart applications and memorable online
                  experiences. We combine design, technology and creativity
                  to turn business ideas into digital products.
               </p>

               <a
                  href="#services"
                  className="mt-9 inline-flex items-center gap-3 rounded-full border border-[#8b6040] px-7 py-4 font-semibold text-[#e5bd88] transition hover:bg-[#38251b]"
               >
                  Discover Our Approach
                  <ArrowUpRight size={18} />
               </a>
            </motion.div>

            <motion.div
               initial={{ opacity: 0, x: 45 }}
               whileInView={{ opacity: 1, x: 0 }}
               viewport={{ once: true, amount: 0.2 }}
               transition={{ duration: 0.8 }}
               className="grid gap-5"
            >
               {values.map((item) => {
                  const Icon = item.icon;

                  return (
                     <motion.div
                        key={item.title}
                        whileHover={{ x: 8 }}
                        transition={{ duration: 0.25 }}
                        className="flex gap-5 rounded-2xl border border-[#59402e]/70 bg-gradient-to-br from-[#302219] to-[#211914] p-6"
                     >
                        <div
                           className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}
                        >
                           <Icon size={27} />
                        </div>

                        <div>
                           <h3 className="text-xl font-bold text-[#f5ebdd]">
                              {item.title}
                           </h3>

                           <p className="mt-2 leading-7 text-[#b9a797]">
                              {item.text}
                           </p>
                        </div>
                     </motion.div>
                  );
               })}
            </motion.div>
         </div>
      </section>
   );
}
