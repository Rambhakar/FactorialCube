
import { motion } from "framer-motion";
import {
   Code2,
   Smartphone,
   ShoppingBag,
   Search,
   Palette,
   MonitorSmartphone,
   ArrowUpRight,
   CheckCircle2,
} from "lucide-react";

const services = [
   {
      icon: Code2,
      title: "Website Development",
      description:
         "High-performance business websites designed to turn visitors into customers.",
      features: ["Business Websites", "Custom Web Applications", "Responsive Design"],
      color: "text-orange-300",
      bg: "bg-orange-400/10",
      glow: "group-hover:shadow-orange-500/10",
   },
   {
      icon: Smartphone,
      title: "App Development",
      description:
         "Smart and intuitive digital applications built around your business needs.",
      features: ["Web Applications", "Dashboard Systems", "Custom Solutions"],
      color: "text-sky-300",
      bg: "bg-sky-400/10",
      glow: "group-hover:shadow-sky-500/10",
   },
   {
      icon: ShoppingBag,
      title: "E-commerce Solutions",
      description:
         "Beautiful online stores with product management and seamless shopping experiences.",
      features: ["Online Stores", "Order Management", "Payment Integration"],
      color: "text-emerald-300",
      bg: "bg-emerald-400/10",
      glow: "group-hover:shadow-emerald-500/10",
   },
   {
      icon: Search,
      title: "SEO & Growth",
      description:
         "Improve your online visibility and help customers discover your business.",
      features: ["On-page SEO", "Technical SEO", "Performance Optimization"],
      color: "text-violet-300",
      bg: "bg-violet-400/10",
      glow: "group-hover:shadow-violet-500/10",
   },
   {
      icon: Palette,
      title: "UI/UX Design",
      description:
         "Distinctive interfaces that make your digital products beautiful and easy to use.",
      features: ["Website Design", "Prototypes", "Design Systems"],
      color: "text-pink-300",
      bg: "bg-pink-400/10",
      glow: "group-hover:shadow-pink-500/10",
   },
   {
      icon: MonitorSmartphone,
      title: "Business Management",
      description:
         "Custom management systems that simplify everyday business operations.",
      features: ["Admin Dashboards", "CRM Systems", "Business Automation"],
      color: "text-amber-300",
      bg: "bg-amber-400/10",
      glow: "group-hover:shadow-amber-500/10",
   },
];

export default function Services() {
   return (
      <section id="services" className="relative overflow-hidden bg-[#17120f] px-6 py-28">

         <div className="mx-auto max-w-7xl">

            <motion.div
               initial={{ opacity: 0, y: 30 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               className="mx-auto mb-16 max-w-3xl text-center"
            >
               <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                  WHAT WE CREATE
               </p>

               <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                  Solutions That
                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     Move Businesses Forward.
                  </span>
               </h2>

               <p className="mt-6 leading-8 text-[#b9a797]">
                  From the first idea to the final launch, we bring design,
                  development and technology together to create digital impact.
               </p>
            </motion.div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
               {services.map((service, index) => {
                  const Icon = service.icon;

                  return (
                     <motion.article
                        key={service.title}
                        initial={{ opacity: 0, y: 35 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.55, delay: (index % 3) * 0.1 }}
                        whileHover={{ y: -9 }}
                        className={`group rounded-3xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#1e1712] p-8 transition duration-300 hover:border-[#a8784d] hover:shadow-2xl ${service.glow}`}
                     >
                        <div className={`mb-7 flex h-16 w-16 items-center justify-center rounded-2xl ${service.bg} ${service.color} transition duration-300 group-hover:scale-110`}>
                           <Icon size={31} strokeWidth={1.8} />
                        </div>

                        <h3 className="text-2xl font-bold text-[#f5ebdd]">
                           {service.title}
                        </h3>

                        <p className="mt-4 min-h-[75px] leading-7 text-[#b9a797]">
                           {service.description}
                        </p>

                        <div className="my-7 h-px bg-gradient-to-r from-[#8c603e]/60 to-transparent" />

                        <ul className="space-y-3">
                           {service.features.map((feature) => (
                              <li
                                 key={feature}
                                 className="flex items-center gap-3 text-sm text-[#d8c8b8]"
                              >
                                 <CheckCircle2 size={17} className={service.color} />
                                 {feature}
                              </li>
                           ))}
                        </ul>

                        <a
                           href="/contact"
                           className={`mt-8 inline-flex items-center gap-2 text-sm font-bold ${service.color}`}
                        >
                           Explore Service
                           <ArrowUpRight size={17} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
                        </a>
                     </motion.article>
                  );
               })}
            </div>

         </div>
      </section>
   );
}
