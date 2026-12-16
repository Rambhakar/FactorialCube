
import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
   Mail,
   Phone,
   PhoneCall,
   MapPin,
   Send,
   LoaderCircle,
   CheckCircle2,
   AlertCircle,
   UserRound,
   BriefcaseBusiness,
   MessageSquareText,
   ShieldCheck,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const configuredApiUrl = (
   import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api/v1")
   ? configuredApiUrl
   : `${configuredApiUrl}/api/v1`;

const CONTACT_API = `${API_BASE_URL}/contact`;

// ==========================================
// TYPES
// ==========================================

type ContactForm = {
   name: string;
   email: string;
   phone: string;
   service: string;
   message: string;
};

type ApiResponse = {
   success: boolean;
   message?: string;
   data?: {
      enquiry?: {
         id: string;
         status: string;
      };
   };
   errors?: Record<string, string[]>;
};

// ==========================================
// CONTACT COMPONENT
// ==========================================

export default function Contact() {
   const [form, setForm] = useState<ContactForm>({
      name: "",
      email: "",
      phone: "",
      service: "Website Development",
      message: "",
   });

   const [loading, setLoading] = useState(false);
   const [successMessage, setSuccessMessage] = useState("");
   const [errorMessage, setErrorMessage] = useState("");

   // ==========================================
   // FORM SUBMISSION
   // ==========================================

   async function handleSubmit(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();

      if (loading) return;

      setSuccessMessage("");
      setErrorMessage("");

      const phone = form.phone.trim();

      if (!/^\+?[0-9 ().-]{7,20}$/.test(phone)) {
         setErrorMessage("Please enter a valid phone number.");
         return;
      }

      try {
         setLoading(true);

         const response = await fetch(CONTACT_API, {
            method: "POST",
            headers: {
               "Content-Type": "application/json",
               Accept: "application/json",
            },
            body: JSON.stringify({
               name: form.name.trim(),
               email: form.email.trim().toLowerCase(),
               phone,
               service: form.service,
               projectDetails: form.message.trim(),
            }),
         });

         let result: ApiResponse;

         try {
            result = await response.json();
         } catch {
            throw new Error(
               "Server returned an invalid response. Please try again."
            );
         }

         if (!response.ok || !result.success) {
            const validationErrors = result.errors
               ? Object.values(result.errors).flat().join(" ")
               : "";

            throw new Error(
               validationErrors ||
               result.message ||
               "Unable to submit your enquiry. Please try again."
            );
         }

         setSuccessMessage(
            result.message ||
            "Your enquiry has been submitted successfully!"
         );

         setForm({
            name: "",
            email: "",
            phone: "",
            service: "Website Development",
            message: "",
         });
      } catch (error) {
         console.error("Contact form submission error:", error);

         if (error instanceof TypeError) {
            setErrorMessage(
               "Unable to connect to the server. Please try again."
            );
         } else {
            setErrorMessage(
               error instanceof Error
                  ? error.message
                  : "Something went wrong. Please try again."
            );
         }
      } finally {
         setLoading(false);
      }
   }

   // ==========================================
   // UPDATE FORM FIELDS
   // ==========================================

   function updateField(field: keyof ContactForm, value: string) {
      setForm((previous) => ({
         ...previous,
         [field]: value,
      }));

      setSuccessMessage("");
      setErrorMessage("");
   }

   // ==========================================
   // CONTACT INFORMATION
   // ==========================================

   const contactInformation = [
      {
         icon: Mail,
         title: "Email Address",
         value: "FactorialCube@gmail.com",
         href: "mailto:FactorialCube@gmail.com",
      },
      {
         icon: PhoneCall,
         title: "Phone Number",
         value: "+91 89554 19560",
         href: "tel:+918955419560",
      },
      {
         icon: MapPin,
         title: "Location",
         value: "India",
         href: undefined,
      },
   ];

   // ==========================================
   // UI
   // ==========================================

   return (
      <section
         id="contact"
         className="relative overflow-hidden bg-[#17120f] px-6 py-24 md:py-28"
      >
         {/* Background Effects */}
         <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#a35f32]/10 blur-[120px]" />
         <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#d5a36c]/10 blur-[130px]" />

         <div className="relative mx-auto grid max-w-7xl items-start gap-14 lg:grid-cols-2">

            {/* LEFT CONTENT */}
            <motion.div
               initial={{ opacity: 0, x: -30 }}
               whileInView={{ opacity: 1, x: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.7 }}
            >
               <p className="mb-5 text-xs font-bold tracking-[0.3em] text-[#d5a36c]">
                  LET'S CONNECT
               </p>

               <h2 className="text-4xl font-black leading-tight text-[#f5ebdd] md:text-6xl">
                  Have An Idea?
                  <span className="block text-[#d5a36c]">
                     Let's Build It.
                  </span>
               </h2>

               <p className="mt-7 max-w-lg leading-8 text-[#b9a797]">
                  Tell us about your business and your vision. Let's explore
                  how FactorialCube can help bring your next digital project
                  to life.
               </p>

               {/* CONTACT DETAILS */}
               <div className="mt-12 space-y-7">
                  {contactInformation.map((item) => {
                     const Icon = item.icon;

                     return (
                        <div
                           key={item.title}
                           className="group flex items-center gap-5"
                        >
                           <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#75563d]/40 bg-[#d5a36c]/10 text-[#d5a36c] transition duration-300 group-hover:border-[#d5a36c] group-hover:bg-[#d5a36c]/20">
                              <Icon size={22} />
                           </div>

                           <div>
                              <p className="text-xs text-[#a99582]">
                                 {item.title}
                              </p>

                              {item.href ? (
                                 <a
                                    href={item.href}
                                    className="mt-1 inline-block font-semibold text-[#f5ebdd] transition hover:text-[#d5a36c]"
                                 >
                                    {item.value}
                                 </a>
                              ) : (
                                 <p className="mt-1 font-semibold text-[#f5ebdd]">
                                    {item.value}
                                 </p>
                              )}
                           </div>
                        </div>
                     );
                  })}
               </div>

               {/* TRUST NOTE */}
               <div className="mt-12 flex max-w-md items-center gap-4 rounded-2xl border border-[#493528] bg-[#211914]/70 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-[#d5a36c]">
                     <ShieldCheck size={23} />
                  </div>

                  <div>
                     <h3 className="text-sm font-bold text-[#f5ebdd]">
                        Your Details Are Protected
                     </h3>
                     <p className="mt-1 text-xs leading-5 text-[#a99582]">
                        Your project information is submitted securely to our
                        contact enquiry system.
                     </p>
                  </div>
               </div>
            </motion.div>

            {/* CONTACT FORM */}
            <motion.form
               onSubmit={handleSubmit}
               initial={{ opacity: 0, x: 30 }}
               whileInView={{ opacity: 1, x: 0 }}
               viewport={{ once: true }}
               transition={{ duration: 0.7 }}
               className="rounded-3xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#211914] p-6 shadow-2xl shadow-black/20 sm:p-8 md:p-10"
            >
               <div className="mb-8">
                  <p className="mb-2 text-[10px] font-bold tracking-[0.25em] text-[#d5a36c]">
                     PROJECT ENQUIRY
                  </p>

                  <h3 className="text-2xl font-bold text-[#f5ebdd]">
                     Start A Conversation
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-[#a99582]">
                     Share your details and tell us what you want to build.
                  </p>
               </div>

               <div className="space-y-5">

                  {/* NAME */}
                  <div>
                     <label
                        htmlFor="contact-name"
                        className="mb-2 flex items-center gap-2 text-sm font-medium text-[#d9cabb]"
                     >
                        <UserRound size={15} className="text-[#d5a36c]" />
                        Your Name
                     </label>

                     <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) =>
                           updateField("name", e.target.value)
                        }
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] px-5 py-4 text-sm text-[#f5ebdd] outline-none transition placeholder:text-[#806b58] focus:border-[#d5a36c] focus:ring-1 focus:ring-[#d5a36c]/30"
                     />
                  </div>

                  {/* EMAIL */}
                  <div>
                     <label
                        htmlFor="contact-email"
                        className="mb-2 flex items-center gap-2 text-sm font-medium text-[#d9cabb]"
                     >
                        <Mail size={15} className="text-[#d5a36c]" />
                        Email Address
                     </label>

                     <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) =>
                           updateField("email", e.target.value)
                        }
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] px-5 py-4 text-sm text-[#f5ebdd] outline-none transition placeholder:text-[#806b58] focus:border-[#d5a36c] focus:ring-1 focus:ring-[#d5a36c]/30"
                     />
                  </div>

                  {/* PHONE NUMBER */}
                  <div>
                     <label
                        htmlFor="contact-phone"
                        className="mb-2 flex items-center gap-2 text-sm font-medium text-[#d9cabb]"
                     >
                        <Phone size={15} className="text-[#d5a36c]" />
                        Phone Number
                     </label>

                     <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        required
                        minLength={7}
                        maxLength={20}
                        pattern="^[+]?[0-9 ().-]{7,20}$"
                        autoComplete="tel"
                        inputMode="tel"
                        value={form.phone}
                        onChange={(e) =>
                           updateField("phone", e.target.value)
                        }
                        placeholder="+91 98765 43210"
                        title="Enter a valid phone number with country code if needed."
                        className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] px-5 py-4 text-sm text-[#f5ebdd] outline-none transition placeholder:text-[#806b58] focus:border-[#d5a36c] focus:ring-1 focus:ring-[#d5a36c]/30"
                     />

                     <p className="mt-2 text-[11px] text-[#806b58]">
                        Include your country code for international numbers.
                     </p>
                  </div>

                  {/* SERVICE */}
                  <div>
                     <label
                        htmlFor="contact-service"
                        className="mb-2 flex items-center gap-2 text-sm font-medium text-[#d9cabb]"
                     >
                        <BriefcaseBusiness size={15} className="text-[#d5a36c]" />
                        Select Service
                     </label>

                     <select
                        id="contact-service"
                        name="service"
                        required
                        value={form.service}
                        onChange={(e) =>
                           updateField("service", e.target.value)
                        }
                        className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] px-5 py-4 text-sm text-[#f5ebdd] outline-none transition focus:border-[#d5a36c]"
                     >
                        <option>Website Development</option>
                        <option>App Development</option>
                        <option>E-commerce</option>
                        <option>SEO & Digital Growth</option>
                        <option>UI/UX Design</option>
                        <option>Business Management System</option>
                        <option>Custom Software Development</option>
                        <option>Other</option>
                     </select>
                  </div>

                  {/* PROJECT DETAILS */}
                  <div>
                     <label
                        htmlFor="contact-message"
                        className="mb-2 flex items-center gap-2 text-sm font-medium text-[#d9cabb]"
                     >
                        <MessageSquareText size={15} className="text-[#d5a36c]" />
                        Project Details
                     </label>

                     <textarea
                        id="contact-message"
                        name="message"
                        required
                        minLength={10}
                        maxLength={5000}
                        rows={4}
                        value={form.message}
                        onChange={(e) =>
                           updateField("message", e.target.value)
                        }
                        placeholder="Tell us about your project, requirements and ideas..."
                        className="w-full resize-none rounded-xl border border-[#75563d]/60 bg-[#17120f] px-5 py-4 text-sm leading-6 text-[#f5ebdd] outline-none transition placeholder:text-[#806b58] focus:border-[#d5a36c] focus:ring-1 focus:ring-[#d5a36c]/30"
                     />
                  </div>

                  {/* SUCCESS */}
                  {successMessage && (
                     <div
                        role="status"
                        aria-live="polite"
                        className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-400"
                     >
                        <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                        <p className="text-sm leading-6">{successMessage}</p>
                     </div>
                  )}

                  {/* ERROR */}
                  {errorMessage && (
                     <div
                        role="alert"
                        aria-live="assertive"
                        className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400"
                     >
                        <AlertCircle size={20} className="mt-0.5 shrink-0" />
                        <p className="text-sm leading-6">{errorMessage}</p>
                     </div>
                  )}

                  {/* SUBMIT */}
                  <button
                     type="submit"
                     disabled={loading}
                     className="group flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] py-4 font-bold text-[#17120f] shadow-lg shadow-[#a96d3e]/10 transition duration-300 hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                     {loading ? (
                        <>
                           <LoaderCircle size={19} className="animate-spin" />
                           Sending Enquiry...
                        </>
                     ) : (
                        <>
                           Send Enquiry
                           <Send
                              size={18}
                              className="transition-transform group-hover:translate-x-1"
                           />
                        </>
                     )}
                  </button>

                  <p className="flex items-center justify-center gap-2 text-center text-[11px] text-[#998777]">
                     <ShieldCheck size={14} />
                     Your enquiry will be submitted securely.
                  </p>
               </div>
            </motion.form>
         </div>
      </section>
   );
}
