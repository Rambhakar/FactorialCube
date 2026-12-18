
import { motion } from "framer-motion";
import {
   MessageCircle,
   PenTool,
   Code2,
   Rocket,
   CheckCircle2,
   ArrowRight,
} from "lucide-react";

const steps = [
   {
      number: "01",
      title: "Discovery",
      description:
         "We understand your business, goals, audience and project requirements before getting started.",
      icon: MessageCircle,
      image:
         "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=85",
      alt: "Team discussing ideas and project requirements",
      label: "UNDERSTAND THE VISION",
   },
   {
      number: "02",
      title: "Strategy & Design",
      description:
         "We plan the experience and create a thoughtful visual direction for your digital product.",
      icon: PenTool,
      image:
         "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=85",
      alt: "Creative designer working on a digital interface",
      label: "PLAN THE EXPERIENCE",
   },
   {
      number: "03",
      title: "Development",
      description:
         "We transform the approved design into a responsive, functional and reliable product.",
      icon: Code2,
      image:
         "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85",
      alt: "Developer working on a website with computer and code",
      label: "BUILD WITH PURPOSE",
   },
   {
      number: "04",
      title: "Launch & Support",
      description:
         "We test the final product, prepare it for launch and provide support as agreed.",
      icon: Rocket,
      image:
         "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=85",
      alt: "Team collaborating on final project delivery",
      label: "READY TO LAUNCH",
   },
];

export default function Process() {
   return (
      <section
         id="process"
         className="relative overflow-hidden bg-[#17120f] px-5 py-16 sm:px-8 lg:py-20"
      >
         {/* BACKGROUND GLOW */}
         <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#a35f32]/10 blur-[120px]" />

         <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#d5a36c]/[0.07] blur-[120px]" />

         <div className="relative mx-auto max-w-7xl">

            {/* SECTION HEADER */}
            <motion.div
               initial={{ opacity: 0, y: 25 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.6 }}
               className="mx-auto mb-12 max-w-3xl text-center"
            >
               <span className="inline-flex items-center rounded-full border border-[#75563d]/60 bg-[#38251b]/60 px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-[#e5bd88] sm:text-xs">
                  HOW WE WORK
               </span>

               <h2 className="mt-5 text-3xl font-black leading-tight text-[#f5ebdd] sm:text-4xl md:text-5xl">
                  From Vision

                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     To Reality.
                  </span>
               </h2>

               <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#b9a797] sm:text-base">
                  A clear and thoughtful process that transforms your
                  ideas into meaningful digital experiences.
               </p>
            </motion.div>

            {/* PROCESS STEPS */}
            <div className="relative">

               {/* CONNECTING LINE */}
               <div className="absolute left-[12%] right-[12%] top-7 hidden h-px bg-gradient-to-r from-transparent via-[#d5a36c]/60 to-transparent lg:block" />

               <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {steps.map((step, index) => {
                     const Icon = step.icon;

                     return (
                        <motion.article
                           key={step.number}
                           initial={{ opacity: 0, y: 25 }}
                           whileInView={{ opacity: 1, y: 0 }}
                           viewport={{ once: true, amount: 0.15 }}
                           transition={{
                              duration: 0.55,
                              delay: index * 0.1,
                           }}
                           whileHover={{ y: -6 }}
                           className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#493528] bg-[#211914] transition-all duration-300 hover:border-[#a8784d] hover:shadow-[0_15px_40px_rgba(0,0,0,0.25)]"
                        >
                           {/* PHOTO */}
                           <div className="relative h-44 overflow-hidden bg-[#302219]">
                              <img
                                 src={step.image}
                                 alt={step.alt}
                                 loading="lazy"
                                 decoding="async"
                                 className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                              />

                              {/* PHOTO OVERLAY */}
                              <div className="absolute inset-0 bg-gradient-to-t from-[#17120f]/85 via-[#17120f]/10 to-[#17120f]/10" />

                              {/* STEP NUMBER */}
                              <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#17120f]/70 px-3 py-1.5 text-xs font-bold tracking-widest text-[#fffaf3] backdrop-blur-md">
                                 {step.number}
                              </span>

                              {/* ICON */}
                              <div className="absolute bottom-4 left-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#e5bd88]/35 bg-[#fffaf3] text-[#805a3d] shadow-lg transition duration-300 group-hover:scale-110 group-hover:bg-[#e5bd88]">
                                 <Icon size={24} strokeWidth={1.7} />
                              </div>
                           </div>

                           {/* CONTENT */}
                           <div className="flex flex-1 flex-col p-5 sm:p-6">

                              <span className="text-[9px] font-bold tracking-[0.17em] text-[#d5a36c]">
                                 {step.label}
                              </span>

                              <h3 className="mt-3 text-xl font-bold text-[#f5ebdd] transition-colors group-hover:text-[#e5bd88]">
                                 {step.title}
                              </h3>

                              <p className="mt-3 text-sm leading-7 text-[#b9a797]">
                                 {step.description}
                              </p>

                              {/* BOTTOM DETAIL */}
                              <div className="mt-auto flex items-center justify-between border-t border-[#493528] pt-4 mt-5">
                                 <span className="text-[10px] font-medium tracking-wider text-[#998675]">
                                    PROCESS STEP {step.number}
                                 </span>

                                 <ArrowRight
                                    size={17}
                                    className="text-[#d5a36c] transition-transform duration-300 group-hover:translate-x-1"
                                 />
                              </div>

                           </div>
                        </motion.article>
                     );
                  })}
               </div>
            </div>

            {/* QUALITY PROMISE */}
            <motion.div
               initial={{ opacity: 0, y: 18 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.6 }}
               className="mt-8 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#493528] bg-[#211914]/90 px-5 py-5 text-center"
            >
               <CheckCircle2
                  size={21}
                  className="shrink-0 text-[#d5a36c]"
               />

               <p className="text-sm text-[#d9cabb]">
                  Clear communication. Thoughtful execution. Quality at every stage.
               </p>
            </motion.div>

         </div>
      </section>
   );
}
