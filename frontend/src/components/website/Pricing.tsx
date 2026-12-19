
import { motion } from "framer-motion";
import {
   Check,
   Sparkles,
   Crown,
   Rocket,
   ArrowUpRight,
   ShieldCheck,
   Headphones,
} from "lucide-react";
import { Link } from "react-router-dom";

const plans = [
   {
      name: "Starter",
      subtitle: "For small businesses",
      price: "₹7,999",
      priceLabel: "Starting price",
      icon: Rocket,
      features: [
         "Professional business website",
         "Responsive mobile design",
         "Up to 5 pages",
         "Contact form integration",
         "Basic on-page SEO",
         "Launch assistance",
      ],
   },
   {
      name: "Professional",
      subtitle: "For growing businesses",
      price: "₹14,999",
      priceLabel: "Starting price",
      icon: Crown,
      popular: true,
      features: [
         "Everything in Starter",
         "Up to 10 pages",
         "Premium UI/UX design",
         "Advanced animations",
         "SEO optimization",
         "Admin content management",
         "Priority support",
      ],
   },
   {
      name: "Enterprise",
      subtitle: "For ambitious businesses",
      price: "Custom",
      priceLabel: "Based on your requirements",
      icon: Sparkles,
      features: [
         "Custom web applications",
         "Advanced admin dashboard",
         "Database integration",
         "Payment gateway integration",
         "Custom business workflows",
         "Advanced security setup",
         "Dedicated project support",
      ],
   },
];

export default function Pricing() {
   return (
      <section
         id="pricing"
         className="relative overflow-hidden bg-[#1c1511] px-5 py-16 sm:px-8 lg:py-20"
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
               <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#75563d]/60 bg-[#38251b]/60 px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-[#e5bd88] sm:text-xs">
                  <Sparkles size={14} />
                  INVEST IN YOUR GROWTH
               </div>

               <h2 className="text-3xl font-black leading-tight text-[#f5ebdd] sm:text-4xl md:text-5xl">
                  Plans That Fit

                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     Your Ambition.
                  </span>
               </h2>

               <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#b9a797] sm:text-base">
                  Choose a starting package for your next digital project.
                  Need something different? We can plan a solution around
                  your business requirements.
               </p>
            </motion.div>

            {/* PRICING CARDS */}
            <div className="grid items-stretch gap-6 lg:grid-cols-3">

               {plans.map((plan, index) => {
                  const Icon = plan.icon;

                  return (
                     <motion.article
                        key={plan.name}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                           duration: 0.55,
                           delay: index * 0.12,
                        }}
                        whileHover={{ y: -7 }}
                        className={`group relative flex h-full flex-col overflow-visible rounded-2xl border p-7 transition-all duration-300 sm:p-8 ${plan.popular
                              ? "border-[#bd8955]/80 bg-gradient-to-b from-[#49301e] via-[#302219] to-[#211914] shadow-[0_15px_45px_rgba(197,139,84,0.12)]"
                              : "border-[#493528] bg-gradient-to-b from-[#302219] to-[#211914] hover:border-[#a8784d] hover:shadow-xl hover:shadow-black/20"
                           }`}
                     >
                        {/* POPULAR BADGE */}
                        {plan.popular && (
                           <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#f5d6a8]/50 bg-gradient-to-r from-[#d5a36c] to-[#e5bd88] px-5 py-2 text-[10px] font-black tracking-[0.14em] text-[#241810] shadow-lg">
                              <span className="flex items-center gap-1.5">
                                 <Sparkles size={12} />
                                 MOST POPULAR
                              </span>
                           </div>
                        )}

                        {/* ICON */}
                        <div
                           className={`flex h-12 w-12 items-center justify-center rounded-xl border ${plan.popular
                                 ? "border-[#e5bd88]/30 bg-[#e5bd88]/15 text-[#e5bd88]"
                                 : "border-[#75563d]/50 bg-[#38251b] text-[#d5a36c]"
                              } transition duration-300 group-hover:scale-110`}
                        >
                           <Icon size={25} strokeWidth={1.7} />
                        </div>

                        {/* PLAN INFO */}
                        <div className="mt-6">
                           <h3 className="text-2xl font-bold text-[#f5ebdd]">
                              {plan.name}
                           </h3>

                           <p className="mt-2 text-sm text-[#b9a797]">
                              {plan.subtitle}
                           </p>
                        </div>

                        {/* PRICE */}
                        <div className="mt-7">
                           <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span
                                 className={`text-4xl font-black tracking-tight sm:text-[2.65rem] ${plan.popular
                                       ? "text-[#e5bd88]"
                                       : "text-[#f5ebdd]"
                                    }`}
                              >
                                 {plan.price}
                              </span>

                              {plan.price !== "Custom" && (
                                 <span className="text-xs font-medium text-[#a99582]">
                                    onwards
                                 </span>
                              )}
                           </div>

                           <p className="mt-2 text-xs text-[#a99582]">
                              {plan.priceLabel}
                           </p>
                        </div>

                        {/* DIVIDER */}
                        <div
                           className={`my-7 h-px ${plan.popular
                                 ? "bg-gradient-to-r from-[#e5bd88]/70 to-transparent"
                                 : "bg-gradient-to-r from-[#75563d]/70 to-transparent"
                              }`}
                        />

                        {/* FEATURES */}
                        <div className="flex-1">
                           <p className="mb-5 text-[10px] font-bold tracking-[0.18em] text-[#d5a36c]">
                              WHAT'S INCLUDED
                           </p>

                           <ul className="space-y-4">
                              {plan.features.map((feature) => (
                                 <li
                                    key={feature}
                                    className="flex items-start gap-3 text-sm text-[#dfd0c0]"
                                 >
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d5a36c]/15">
                                       <Check
                                          size={13}
                                          className="text-[#e5bd88]"
                                          strokeWidth={2.5}
                                       />
                                    </span>

                                    <span>{feature}</span>
                                 </li>
                              ))}
                           </ul>
                        </div>

                        {/* CTA */}
                        <Link
                           to="/contact"
                           className={`mt-9 flex w-full items-center justify-center gap-2.5 rounded-full px-5 py-3.5 text-sm font-bold transition-all duration-300 ${plan.popular
                                 ? "bg-gradient-to-r from-[#d5a36c] to-[#e5bd88] text-[#241810] shadow-lg shadow-[#d5a36c]/10 hover:-translate-y-1 hover:shadow-[#d5a36c]/25"
                                 : "border border-[#75563d] bg-[#38251b]/50 text-[#e5bd88] hover:-translate-y-1 hover:border-[#e5bd88] hover:bg-[#49352c]"
                              }`}
                        >
                           {plan.price === "Custom"
                              ? "Get Custom Quote"
                              : "Discuss Your Project"}

                           <ArrowUpRight
                              size={17}
                              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                           />
                        </Link>

                     </motion.article>
                  );
               })}

            </div>

            {/* BOTTOM TRUST DETAILS */}
            <motion.div
               initial={{ opacity: 0, y: 18 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.55 }}
               className="mt-9 grid gap-4 rounded-2xl border border-[#493528] bg-[#211914] p-5 sm:grid-cols-2 sm:p-6"
            >
               <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-[#e5bd88]">
                     <ShieldCheck size={21} />
                  </div>

                  <div>
                     <h4 className="text-sm font-bold text-[#f5ebdd]">
                        Project-Focused Pricing
                     </h4>

                     <p className="mt-1 text-xs text-[#a99582]">
                        Final scope and price confirmed before work begins.
                     </p>
                  </div>
               </div>

               <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-[#e5bd88]">
                     <Headphones size={21} />
                  </div>

                  <div>
                     <h4 className="text-sm font-bold text-[#f5ebdd]">
                        Project Support
                     </h4>

                     <p className="mt-1 text-xs text-[#a99582]">
                        Support arrangements discussed for each project.
                     </p>
                  </div>
               </div>
            </motion.div>

            {/* PRICE NOTE */}
            <p className="mt-6 text-center text-xs leading-6 text-[#998777]">
               Prices are starting prices. Final cost depends on features,
               integrations and project requirements. Domain, hosting,
               taxes and ongoing maintenance may be quoted separately.
            </p>

         </div>
      </section>
   );
}
