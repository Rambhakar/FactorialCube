
import { motion } from "framer-motion";
import {
   ArrowUpRight,
   GraduationCap,
   HeartPulse,
   Coffee,
   ShoppingBag,
   Hotel,
   Monitor,
} from "lucide-react";

const projects = [
   {
      title: "School Management",
      category: "Education Platform",
      description:
         "A complete school management platform with student dashboards, online admissions, attendance and fee management.",
      icon: GraduationCap,
      color: "#80B8FF",
      bg: "from-blue-500/20 to-indigo-500/5",
      number: "01",
      tags: ["React", "Dashboard", "Management"],
   },
   {
      title: "Hospital Management",
      category: "Healthcare Solution",
      description:
         "A modern healthcare management system for appointments, patient records and hospital operations.",
      icon: HeartPulse,
      color: "#F18B9B",
      bg: "from-rose-500/20 to-pink-500/5",
      number: "02",
      tags: ["Web App", "Healthcare", "Admin"],
   },
   {
      title: "Restaurant Website",
      category: "Food & Hospitality",
      description:
         "An elegant restaurant experience with digital menus, online ordering and beautiful food presentation.",
      icon: Coffee,
      color: "#D6A36D",
      bg: "from-orange-500/20 to-amber-500/5",
      number: "03",
      tags: ["3D Design", "Ordering", "Website"],
   },
   {
      title: "E-commerce Store",
      category: "Online Shopping",
      description:
         "A premium online shopping experience with product discovery, cart and checkout interfaces.",
      icon: ShoppingBag,
      color: "#80D6B0",
      bg: "from-emerald-500/20 to-teal-500/5",
      number: "04",
      tags: ["E-commerce", "Shopping", "Payments"],
   },
   {
      title: "Hotel Booking",
      category: "Travel & Hospitality",
      description:
         "A hotel booking experience with room discovery, availability and reservation management.",
      icon: Hotel,
      color: "#BBA2F5",
      bg: "from-violet-500/20 to-purple-500/5",
      number: "05",
      tags: ["Booking", "Travel", "Website"],
   },
   {
      title: "Business Dashboard",
      category: "Business Technology",
      description:
         "A smart business dashboard concept for managing clients, projects and everyday operations.",
      icon: Monitor,
      color: "#75CBEA",
      bg: "from-cyan-500/20 to-sky-500/5",
      number: "06",
      tags: ["CRM", "Analytics", "Dashboard"],
   },
];

export default function Portfolio() {
   return (
      <section id="portfolio" className="relative overflow-hidden bg-[#1c1511] px-6 py-28">
         <div className="mx-auto max-w-7xl">

            <motion.div
               initial={{ opacity: 0, y: 30 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end"
            >
               <div>
                  <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                     OUR SELECTED WORK
                  </p>
                  <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                     Ideas Into
                     <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                        Digital Reality.
                     </span>
                  </h2>
                  <p className="mt-5 max-w-xl leading-8 text-[#b9a797]">
                     Explore our collection of digital experiences and
                     innovative project concepts.
                  </p>
               </div>

               <a
                  href="/contact"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#e5bd88]"
               >
                  Start Your Project <ArrowUpRight size={18} />
               </a>
            </motion.div>

            <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">
               {projects.map((project, index) => {
                  const Icon = project.icon;

                  return (
                     <motion.article
                        key={project.number}
                        initial={{ opacity: 0, y: 35 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{ duration: 0.55, delay: (index % 3) * 0.1 }}
                        whileHover={{ y: -10 }}
                        className="group overflow-hidden rounded-3xl border border-[#493528] bg-[#211914] transition hover:border-[#a8784d]"
                     >
                        <div className={`relative flex h-60 items-center justify-center overflow-hidden bg-gradient-to-br ${project.bg}`}>
                           <span className="absolute left-6 top-5 text-sm tracking-widest text-white/40">
                              PROJECT / {project.number}
                           </span>

                           <div
                              className="absolute h-40 w-40 rounded-full blur-[70px] opacity-30 transition duration-500 group-hover:scale-150"
                              style={{ backgroundColor: project.color }}
                           />

                           <div
                              className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-white/20 bg-[#211914]/70 shadow-2xl backdrop-blur-xl transition duration-500 group-hover:rotate-6 group-hover:scale-110"
                              style={{ color: project.color }}
                           >
                              <Icon size={57} strokeWidth={1.4} />
                           </div>

                           <span className="absolute bottom-5 right-6 rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs text-white/70">
                              {project.category}
                           </span>
                        </div>

                        <div className="p-7">
                           <div className="flex items-start justify-between gap-3">
                              <h3 className="text-2xl font-bold text-[#f5ebdd]">
                                 {project.title}
                              </h3>
                              <ArrowUpRight
                                 size={22}
                                 className="shrink-0 text-[#d5a36c] transition group-hover:-translate-y-1 group-hover:translate-x-1"
                              />
                           </div>

                           <p className="mt-4 min-h-[84px] text-sm leading-7 text-[#b9a797]">
                              {project.description}
                           </p>

                           <div className="mt-6 flex flex-wrap gap-2">
                              {project.tags.map((tag) => (
                                 <span
                                    key={tag}
                                    className="rounded-full border border-[#75563d]/50 px-3 py-2 text-xs text-[#d5b99a]"
                                 >
                                    {tag}
                                 </span>
                              ))}
                           </div>
                        </div>
                     </motion.article>
                  );
               })}
            </div>

         </div>
      </section>
   );
}
