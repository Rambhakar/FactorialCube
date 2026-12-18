
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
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
         "High-performance business websites designed to showcase your brand and turn visitors into customers.",
      image:
         "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=85",
      alt: "Web developer working on a computer in a modern workspace",
      features: [
         "Business Websites",
         "Custom Web Applications",
         "Responsive Design",
      ],
      href: "/website-development-jodhpur",
      category: "WEB SOLUTIONS",
      number: "01",
   },
   {
      icon: Smartphone,
      title: "App Development",
      description:
         "Smart and intuitive digital applications built around your business requirements.",
      image:
         "https://img.magnific.com/free-vector/app-development-banner_33099-1720.jpg?semt=ais_hybrid&w=740&q=80",
      alt: "Modern smartphone displaying a mobile application",
      features: [
         "Web Applications",
         "Dashboard Systems",
         "Custom Solutions",
      ],
      href: "/contact",
      category: "APPLICATIONS",
      number: "02",
   },
   {
      icon: ShoppingBag,
      title: "E-commerce Solutions",
      description:
         "Beautiful online stores with product management and smooth shopping experiences.",
      image:
         "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
      alt: "Customer making a digital payment at a retail store",
      features: [
         "Online Stores",
         "Order Management",
         "Payment Integration",
      ],
      href: "/ecommerce-website-development",
      category: "ONLINE COMMERCE",
      number: "03",
   },
   {
      icon: Search,
      title: "SEO & Growth",
      description:
         "Improve your online visibility and help potential customers discover your business.",
      image:
         "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=85",
      alt: "Digital marketing analytics and website performance dashboard",
      features: [
         "On-page SEO",
         "Technical SEO",
         "Performance Optimization",
      ],
      href: "/contact",
      category: "DIGITAL VISIBILITY",
      number: "04",
   },
   {
      icon: Palette,
      title: "UI/UX Design",
      description:
         "Distinctive interfaces that make your digital products beautiful and easy to use.",
      image:
         "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1000&q=85",
      alt: "Creative graphic design and digital interface workspace",
      features: [
         "Website Design",
         "Prototypes",
         "Design Systems",
      ],
      href: "/contact",
      category: "CREATIVE DESIGN",
      number: "05",
   },
   {
      icon: MonitorSmartphone,
      title: "Business Management",
      description:
         "Custom management systems that simplify everyday business operations and workflows.",
      image:
         "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=85",
      alt: "Business analytics dashboard with charts and reports",
      features: [
         "Admin Dashboards",
         "CRM Systems",
         "Business Automation",
      ],
      href: "/business-website-development",
      category: "BUSINESS TECHNOLOGY",
      number: "06",
   },
];

export default function Services() {
   return (
      <section
         id="services"
         className="relative overflow-hidden bg-[#17120f] px-5 py-16 sm:px-8 lg:py-20"
      >
         {/* BACKGROUND EFFECTS */}
         <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#a35f32]/10 blur-[120px]" />

         <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#d5a36c]/[0.07] blur-[120px]" />

         <div className="relative mx-auto max-w-7xl">

            {/* SECTION HEADER */}
            <motion.div
               initial={{ opacity: 0, y: 25 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.65 }}
               className="mx-auto mb-11 max-w-3xl text-center"
            >
               <p className="mb-4 text-xs font-bold tracking-[0.25em] text-[#d5a36c] sm:text-sm">
                  WHAT WE CREATE
               </p>

               <h2 className="text-3xl font-black leading-tight text-[#f5ebdd] sm:text-4xl md:text-5xl">
                  Solutions That

                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     Move Businesses Forward.
                  </span>
               </h2>

               <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#b9a797] sm:text-base">
                  From the first idea to the final launch, we bring design,
                  development and technology together to create meaningful
                  digital experiences for your business.
               </p>
            </motion.div>

            {/* SERVICES GRID */}
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

               {services.map((service, index) => {
                  const Icon = service.icon;

                  return (
                     <motion.article
                        key={service.number}
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                           duration: 0.55,
                           delay: (index % 3) * 0.08,
                           ease: "easeOut",
                        }}
                        whileHover={{ y: -6 }}
                        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#201711] transition-all duration-300 hover:border-[#a8784d] hover:shadow-[0_16px_40px_rgba(0,0,0,0.3)]"
                     >
                        {/* SERVICE IMAGE */}
                        <div className="relative h-48 overflow-hidden bg-[#302219] sm:h-52">

                           <img
                              src={service.image}
                              alt={service.alt}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                           />

                           {/* IMAGE OVERLAY */}
                           <div className="absolute inset-0 bg-gradient-to-t from-[#17120f]/85 via-[#17120f]/10 to-black/10 transition-opacity duration-500 group-hover:from-[#17120f]/70" />

                           {/* PROJECT NUMBER */}
                           <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#17120f]/65 px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#fffaf3] backdrop-blur-md">
                              {service.number}
                           </span>

                           {/* CATEGORY */}
                           <span className="absolute bottom-4 left-4 rounded-full border border-[#e5bd88]/30 bg-[#49352c]/80 px-3 py-1.5 text-[9px] font-bold tracking-[0.15em] text-[#fff1dd] backdrop-blur-md">
                              {service.category}
                           </span>

                           {/* SERVICE ICON */}
                           <div className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#e5bd88]/30 bg-[#fffaf3] text-[#76513a] shadow-lg transition duration-300 group-hover:scale-110 group-hover:bg-[#e5bd88]">
                              <Icon size={22} strokeWidth={1.8} />
                           </div>
                        </div>

                        {/* SERVICE DETAILS */}
                        <div className="flex flex-1 flex-col p-6 sm:p-7">

                           <h3 className="text-xl font-bold text-[#f5ebdd] transition-colors duration-300 group-hover:text-[#e5bd88]">
                              {service.title}
                           </h3>

                           <p className="mt-3 min-h-[70px] text-sm leading-7 text-[#b9a797]">
                              {service.description}
                           </p>

                           {/* DIVIDER */}
                           <div className="my-5 h-px bg-gradient-to-r from-[#8c603e]/60 to-transparent" />

                           {/* FEATURES */}
                           <ul className="space-y-3">
                              {service.features.map((feature) => (
                                 <li
                                    key={feature}
                                    className="flex items-center gap-3 text-sm text-[#d8c8b8]"
                                 >
                                    <CheckCircle2
                                       size={16}
                                       className="shrink-0 text-[#e5bd88]"
                                    />

                                    {feature}
                                 </li>
                              ))}
                           </ul>

                           {/* SERVICE LINK */}
                           <div className="mt-auto pt-7">
                              <Link
                                 to={service.href}
                                 className="inline-flex items-center gap-2 text-sm font-bold text-[#e5bd88] transition-colors duration-300 hover:text-white"
                              >
                                 Explore Service

                                 <ArrowUpRight
                                    size={17}
                                    className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                                 />
                              </Link>
                           </div>

                        </div>
                     </motion.article>
                  );
               })}

            </div>

            {/* BOTTOM CTA */}
            <motion.div
               initial={{ opacity: 0, y: 20 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.6 }}
               className="mt-9 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#75563d]/60 bg-gradient-to-r from-[#302219] via-[#49352c] to-[#60432e] px-6 py-7 sm:flex-row sm:items-center sm:px-8"
            >
               <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[#e5bd88]">
                     HAVE A PROJECT IN MIND?
                  </p>

                  <h3 className="mt-2 text-xl font-bold text-[#fffaf3] sm:text-2xl">
                     Let's Create Something Great.
                  </h3>

                  <p className="mt-2 text-sm text-[#d3c0ad]">
                     Tell us about your idea. Let's build the right solution together.
                  </p>
               </div>

               <Link
                  to="/contact"
                  className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-[#e5bd88] px-6 py-3.5 text-sm font-bold text-[#241810] shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-[#f5d5ab]"
               >
                  Start Your Project

                  <ArrowUpRight
                     size={17}
                     className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
               </Link>
            </motion.div>

         </div>
      </section>
   );
}
