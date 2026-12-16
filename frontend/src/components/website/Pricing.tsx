
import { motion } from "framer-motion";
import { Check, Sparkles, Crown, Rocket, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const plans = [
   {
      name: "Starter",
      subtitle: "For small businesses",
      price: "₹9,999",
      icon: Rocket,
      color: "text-sky-300",
      bg: "bg-sky-400/10",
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
      price: "₹19,999",
      icon: Crown,
      color: "text-[#e5bd88]",
      bg: "bg-[#d5a36c]/15",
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
      icon: Sparkles,
      color: "text-violet-300",
      bg: "bg-violet-400/10",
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
      <section id="pricing" className="bg-[#1c1511] px-6 py-28">
         <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-16 max-w-3xl text-center">
               <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                  INVEST IN YOUR GROWTH
               </p>
               <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                  Plans That Fit
                  <span className="block bg-gradient-to-r from-[#e5bd88] to-[#a96d3e] bg-clip-text text-transparent">
                     Your Ambition.
                  </span>
               </h2>
               <p className="mt-6 leading-8 text-[#b9a797]">
                  Flexible digital solutions for businesses at every stage.
                  Final pricing depends on your project requirements.
               </p>
            </div>

            <div className="grid items-stretch gap-7 lg:grid-cols-3">
               {plans.map((plan, index) => {
                  const Icon = plan.icon;

                  return (
                     <motion.article
                        key={plan.name}
                        initial={{ opacity: 0, y: 35 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.12 }}
                        whileHover={{ y: -8 }}
                        className={`relative rounded-3xl border p-8 ${plan.popular
                              ? "border-[#c58b54] bg-gradient-to-b from-[#49301e] to-[#211914] shadow-2xl shadow-[#c58b54]/10"
                              : "border-[#493528] bg-[#211914]"
                           }`}
                     >
                        {plan.popular && (
                           <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-[#d5a36c] px-5 py-2 text-xs font-bold text-[#17120f]">
                              MOST POPULAR
                           </span>
                        )}

                        <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${plan.bg} ${plan.color}`}>
                           <Icon size={29} />
                        </div>

                        <h3 className="text-2xl font-bold text-[#f5ebdd]">
                           {plan.name}
                        </h3>
                        <p className="mt-2 text-sm text-[#b9a797]">{plan.subtitle}</p>

                        <div className="my-8">
                           <span className="text-4xl font-black text-[#e5bd88]">
                              {plan.price}
                           </span>
                           {plan.price !== "Custom" && (
                              <span className="ml-2 text-sm text-[#b9a797]">starting</span>
                           )}
                        </div>

                        <div className="mb-7 h-px bg-[#75563d]/50" />

                        <ul className="space-y-4">
                           {plan.features.map((feature) => (
                              <li key={feature} className="flex gap-3 text-sm text-[#d8c8b8]">
                                 <Check size={18} className="shrink-0 text-[#d5a36c]" />
                                 {feature}
                              </li>
                           ))}
                        </ul>

                        <Link
                           to="/contact"
                           className={`mt-10 flex w-full items-center justify-center gap-2 rounded-full py-4 font-bold transition ${plan.popular
                                 ? "bg-[#d5a36c] text-[#17120f] hover:bg-[#eac69a]"
                                 : "border border-[#75563d] text-[#e5bd88] hover:bg-[#38251b]"
                              }`}
                        >
                           Discuss Your Project <ArrowUpRight size={18} />
                        </Link>
                     </motion.article>
                  );
               })}
            </div>

            <p className="mt-8 text-center text-xs text-[#998777]">
               Illustrative starting prices. Hosting, domain, taxes and ongoing maintenance may be quoted separately.
            </p>
         </div>
      </section>
   );
}
