
import { motion } from "framer-motion";
import {
   Award,
   ShieldCheck,
   Trophy,
   BadgeCheck,
   ArrowUpRight,
} from "lucide-react";

const achievements = [
   {
      title: "Technical Excellence",
      category: "Development",
      icon: Award,
      color: "text-amber-300",
      bg: "bg-amber-400/10",
      description: "Showcase technical certifications and development achievements.",
   },
   {
      title: "Creative Recognition",
      category: "Design",
      icon: Trophy,
      color: "text-violet-300",
      bg: "bg-violet-400/10",
      description: "Display verified design awards and creative recognition.",
   },
   {
      title: "Professional Credentials",
      category: "Professional",
      icon: ShieldCheck,
      color: "text-emerald-300",
      bg: "bg-emerald-400/10",
      description: "Present relevant professional qualifications and credentials.",
   },
];

export default function Certificates() {
   return (
      <section className="bg-[#17120f] px-6 py-28">
         <div className="mx-auto max-w-7xl">
            <div className="mb-14 text-center">
               <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                  TRUST & CREDIBILITY
               </p>
               <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                  Our Achievements
                  <span className="block text-[#d5a36c]">& Recognition.</span>
               </h2>
               <p className="mx-auto mt-5 max-w-2xl leading-8 text-[#b9a797]">
                  A dedicated place to showcase our certifications,
                  qualifications and professional milestones.
               </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
               {achievements.map((item, index) => {
                  const Icon = item.icon;

                  return (
                     <motion.div
                        key={item.title}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.12 }}
                        whileHover={{ y: -8 }}
                        className="rounded-3xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#211914] p-8"
                     >
                        <div className={`mb-7 flex h-16 w-16 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}>
                           <Icon size={32} />
                        </div>

                        <p className="text-xs tracking-widest text-[#d5a36c]">
                           {item.category.toUpperCase()}
                        </p>
                        <h3 className="mt-3 text-xl font-bold text-[#f5ebdd]">
                           {item.title}
                        </h3>
                        <p className="mt-4 leading-7 text-[#b9a797]">
                           {item.description}
                        </p>

                        <div className="mt-7 flex items-center gap-2 text-sm text-[#d5a36c]">
                           <BadgeCheck size={18} />
                           Add verified achievement
                           <ArrowUpRight size={16} />
                        </div>
                     </motion.div>
                  );
               })}
            </div>
         </div>
      </section>
   );
}
