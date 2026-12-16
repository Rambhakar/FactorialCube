
import { motion } from "framer-motion";
import {
   MessageCircle,
   PenTool,
   Code2,
   Rocket,
   CheckCircle2,
} from "lucide-react";

const steps = [
   {
      number: "01",
      title: "Discovery",
      description:
         "We understand your business, goals, audience and project requirements.",
      icon: MessageCircle,
      color: "#E5B77E",
   },
   {
      number: "02",
      title: "Strategy & Design",
      description:
         "We plan the experience and create a visual direction for your product.",
      icon: PenTool,
      color: "#B8A0F0",
   },
   {
      number: "03",
      title: "Development",
      description:
         "We turn the approved design into a responsive and functional product.",
      icon: Code2,
      color: "#80C9E8",
   },
   {
      number: "04",
      title: "Launch & Support",
      description:
         "We test, launch and help you maintain your digital experience.",
      icon: Rocket,
      color: "#82D4A8",
   },
];

export default function Process() {
   return (
      <section className="bg-[#17120f] px-6 py-28">
         <div className="mx-auto max-w-7xl">

            <div className="mx-auto mb-16 max-w-3xl text-center">
               <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                  HOW WE WORK
               </p>

               <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                  From Vision
                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     To Reality.
                  </span>
               </h2>

               <p className="mt-6 leading-8 text-[#b9a797]">
                  A thoughtful process that transforms your ideas
                  into meaningful digital experiences.
               </p>
            </div>

            <div className="relative grid gap-8 md:grid-cols-2 lg:grid-cols-4">
               <div className="absolute left-[12%] right-[12%] top-11 hidden h-px bg-gradient-to-r from-[#d5a36c]/10 via-[#d5a36c]/70 to-[#d5a36c]/10 lg:block" />

               {steps.map((step, index) => {
                  const Icon = step.icon;

                  return (
                     <motion.div
                        key={step.number}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: index * 0.12 }}
                        className="relative"
                     >
                        <div
                           className="relative z-10 mb-8 flex h-[88px] w-[88px] items-center justify-center rounded-3xl border border-[#75563d] bg-[#211914] shadow-xl"
                           style={{ color: step.color }}
                        >
                           <Icon size={37} strokeWidth={1.5} />
                           <span className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#d5a36c] text-xs font-bold text-[#17120f]">
                              {step.number}
                           </span>
                        </div>

                        <h3 className="text-xl font-bold text-[#f5ebdd]">
                           {step.title}
                        </h3>

                        <p className="mt-4 leading-7 text-[#b9a797]">
                           {step.description}
                        </p>
                     </motion.div>
                  );
               })}
            </div>

            <div className="mt-16 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#493528] bg-[#211914] px-6 py-5 text-center">
               <CheckCircle2 className="text-[#d5a36c]" size={21} />
               <p className="text-sm text-[#d9cabb]">
                  Clear communication. Thoughtful execution. Quality at every stage.
               </p>
            </div>

         </div>
      </section>
   );
}
