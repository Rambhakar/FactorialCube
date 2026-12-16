
import { motion } from "framer-motion";
import { Quote, Star, MessageSquareQuote } from "lucide-react";

const testimonials = [
   {
      name: "Client Name",
      role: "Business Owner",
      review: "Your feedback will appear here once a real client review is added.",
      initials: "CN",
      color: "from-orange-500 to-amber-600",
   },
   {
      name: "Client Name",
      role: "Company Founder",
      review: "This space is reserved for an authentic project experience and client feedback.",
      initials: "CN",
      color: "from-violet-500 to-indigo-600",
   },
   {
      name: "Client Name",
      role: "Entrepreneur",
      review: "Verified testimonials help visitors understand the quality of our work.",
      initials: "CN",
      color: "from-emerald-500 to-teal-600",
   },
];

export default function Testimonials() {
   return (
      <section className="bg-[#1c1511] px-6 py-28">
         <div className="mx-auto max-w-7xl">
            <div className="mb-14 text-center">
               <p className="mb-5 text-sm font-semibold tracking-[0.35em] text-[#d5a36c]">
                  CLIENT EXPERIENCES
               </p>
               <h2 className="text-4xl font-black text-[#f5ebdd] md:text-6xl">
                  Words That
                  <span className="block text-[#d5a36c]">Matter.</span>
               </h2>
               <p className="mt-5 text-[#b9a797]">
                  Genuine experiences from the people we work with.
               </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
               {testimonials.map((item, index) => (
                  <motion.article
                     key={index}
                     initial={{ opacity: 0, y: 30 }}
                     whileInView={{ opacity: 1, y: 0 }}
                     viewport={{ once: true }}
                     transition={{ delay: index * 0.12 }}
                     whileHover={{ y: -7 }}
                     className="rounded-3xl border border-[#493528] bg-[#211914] p-8"
                  >
                     <div className="mb-6 flex items-center justify-between">
                        <Quote className="text-[#d5a36c]" size={35} />
                        <div className="flex gap-1 text-[#e5bd88]">
                           {[1, 2, 3, 4, 5].map((star) => (
                              <Star key={star} size={15} />
                           ))}
                        </div>
                     </div>

                     <MessageSquareQuote className="mb-4 text-[#a77b55]" size={22} />

                     <p className="min-h-28 leading-8 text-[#c7b8a6]">
                        {item.review}
                     </p>

                     <div className="mt-7 flex items-center gap-4 border-t border-[#493528] pt-6">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${item.color} text-sm font-bold text-white`}>
                           {item.initials}
                        </div>
                        <div>
                           <h3 className="font-bold text-[#f5ebdd]">{item.name}</h3>
                           <p className="mt-1 text-xs text-[#b9a797]">{item.role}</p>
                        </div>
                     </div>
                  </motion.article>
               ))}
            </div>

            <p className="mt-7 text-center text-xs text-[#998777]">
               Demo layout only. Replace with genuine client reviews before publishing.
            </p>
         </div>
      </section>
   );
}
