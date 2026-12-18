
import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
   ArrowRight,
   ArrowUpRight,
   Globe,
   Code2,
   GraduationCap,
   ShoppingCart,
   Utensils,
   Building2,
   Smartphone,
   Workflow,
   CheckCircle2,
   Sparkles,
   MonitorSmartphone,
   Search,
} from "lucide-react";

const services = [
   {
      icon: Globe,
      title: "Website Development",
      description:
         "Professional, responsive websites that present your business, services and brand with a polished online experience.",
      features: [
         "Business and company websites",
         "Responsive layouts",
         "Contact and enquiry forms",
         "SEO-friendly page structure",
      ],
      href: "/website-development-jodhpur",
      label: "Explore Website Development",
   },
   {
      icon: Code2,
      title: "Custom Software Development",
      description:
         "Custom web-based software designed around your business processes, team requirements and operational needs.",
      features: [
         "Custom business applications",
         "Admin dashboards",
         "Database-backed systems",
         "API development and integration",
      ],
      href: "/contact",
      label: "Discuss Your Software",
   },
   {
      icon: GraduationCap,
      title: "School & College Websites",
      description:
         "Digital platforms for educational institutions to present academics, facilities, admissions and important updates.",
      features: [
         "Admission enquiry forms",
         "Academics and facilities",
         "Notices and announcements",
         "Gallery and event sections",
      ],
      href: "/school-website-development",
      label: "Explore Education Websites",
   },
   {
      icon: ShoppingCart,
      title: "E-commerce Development",
      description:
         "Online shopping experiences with product catalogues, shopping carts, checkout and order management.",
      features: [
         "Product catalogues",
         "Shopping cart and checkout",
         "Payment gateway integration",
         "Order management",
      ],
      href: "/ecommerce-website-development",
      label: "Explore E-commerce",
   },
   {
      icon: Utensils,
      title: "Restaurant Website Development",
      description:
         "Restaurant and cafe websites with menus, food galleries, order enquiries and table-ordering solutions.",
      features: [
         "Digital food menus",
         "QR-based table ordering options",
         "Party booking enquiries",
         "Restaurant gallery",
      ],
      href: "/restaurant-website-development",
      label: "Explore Restaurant Websites",
   },
   {
      icon: Workflow,
      title: "Business Management Solutions",
      description:
         "Web-based systems to help businesses manage their customers, projects, records and everyday workflows.",
      features: [
         "Customer management",
         "Project and task tracking",
         "Billing and payment workflows",
         "Business dashboards",
      ],
      href: "/business-website-development",
      label: "Explore Business Solutions",
   },
];

const industries = [
   {
      icon: Building2,
      title: "Businesses in Jodhpur",
      description: "Professional websites for local businesses and companies.",
      href: "/website-development-jodhpur",
   },
   {
      icon: Globe,
      title: "Businesses Across Rajasthan",
      description: "Website and digital development for businesses across Rajasthan.",
      href: "/website-development-rajasthan",
   },
   {
      icon: GraduationCap,
      title: "Schools",
      description: "Modern school websites with admission and information sections.",
      href: "/school-website-development",
   },
   {
      icon: GraduationCap,
      title: "Colleges",
      description: "Organized websites for colleges and educational institutions.",
      href: "/college-website-development",
   },
   {
      icon: Utensils,
      title: "Restaurants & Cafes",
      description: "Digital menus, restaurant information and ordering experiences.",
      href: "/restaurant-website-development",
   },
   {
      icon: ShoppingCart,
      title: "Online Stores",
      description: "E-commerce websites for selling products online.",
      href: "/ecommerce-website-development",
   },
   {
      icon: Building2,
      title: "Small & Growing Businesses",
      description: "Digital presence and business-focused website solutions.",
      href: "/business-website-development",
   },
];

const processSteps = [
   {
      number: "01",
      title: "Discover",
      description: "Understand your business, audience and project requirements.",
   },
   {
      number: "02",
      title: "Plan",
      description: "Define the project structure, features and development approach.",
   },
   {
      number: "03",
      title: "Design",
      description: "Create a professional interface for your website or application.",
   },
   {
      number: "04",
      title: "Develop",
      description: "Build the agreed features and test the experience.",
   },
   {
      number: "05",
      title: "Launch",
      description: "Prepare the project for deployment and handover.",
   },
];

export default function ServicesPage() {
   useEffect(() => {
      document.title =
         "Website & Software Development Services | FactorialCube";

      const description =
         "Explore FactorialCube services including website development, custom software, school and college websites, restaurant websites and e-commerce solutions in Jodhpur and Rajasthan.";

      let meta = document.querySelector<HTMLMetaElement>(
         'meta[name="description"]'
      );

      if (!meta) {
         meta = document.createElement("meta");
         meta.name = "description";
         document.head.appendChild(meta);
      }

      meta.content = description;

      let canonical = document.querySelector<HTMLLinkElement>(
         'link[rel="canonical"]'
      );

      if (!canonical) {
         canonical = document.createElement("link");
         canonical.rel = "canonical";
         document.head.appendChild(canonical);
      }

      canonical.href = "https://factorialcube.in/services";
   }, []);

   return (
      <main className="min-h-screen overflow-hidden bg-[#100c0a] text-[#f5ebdd]">

         {/* =========================================
          HERO
      ========================================= */}

         <section className="relative border-b border-[#493528]/50">
            <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#d5a36c]/10 blur-[120px]" />

            <div className="pointer-events-none absolute -bottom-40 -left-40 h-[400px] w-[400px] rounded-full bg-[#8c532c]/10 blur-[100px]" />

            <div className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">

               <div className="mb-8 flex items-center gap-2 text-sm text-[#a99582]">
                  <Link to="/" className="transition hover:text-[#e5bd88]">
                     Home
                  </Link>
                  <span>/</span>
                  <span className="text-[#e5bd88]">Services</span>
               </div>

               <div className="max-w-4xl">
                  <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d5a36c]/30 bg-[#d5a36c]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e5bd88]">
                     <Sparkles size={15} />
                     What We Do
                  </div>

                  <h1 className="text-4xl font-black leading-[1.13] tracking-tight sm:text-5xl lg:text-7xl">
                     Digital Solutions.
                     <span className="mt-2 block text-[#d5a36c]">
                        Built Around Your Business.
                     </span>
                  </h1>

                  <p className="mt-8 max-w-2xl text-base leading-8 text-[#b9a899] sm:text-lg">
                     From professional websites to custom software, we create
                     digital experiences designed around your ideas, customers
                     and business requirements.
                  </p>

                  <div className="mt-10 flex flex-wrap gap-4">
                     <Link
                        to="/contact"
                        className="group inline-flex items-center gap-3 rounded-full bg-[#d5a36c] px-8 py-4 font-bold text-[#17120f] transition hover:bg-[#e5bd88]"
                     >
                        Start Your Project
                        <ArrowUpRight
                           size={19}
                           className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
                        />
                     </Link>

                     <Link
                        to="/portfolio"
                        className="inline-flex items-center gap-3 rounded-full border border-[#d5a36c]/40 px-8 py-4 font-semibold text-[#f5ebdd] transition hover:bg-[#d5a36c]/10"
                     >
                        Explore Our Work
                        <ArrowRight size={18} />
                     </Link>
                  </div>
               </div>

               <div className="mt-20 grid gap-4 border-t border-[#493528] pt-8 sm:grid-cols-3">
                  <div>
                     <Globe className="mb-3 text-[#d5a36c]" size={25} />
                     <h3 className="font-bold">Web Experiences</h3>
                     <p className="mt-2 text-sm text-[#a99582]">
                        Websites designed for people and businesses.
                     </p>
                  </div>

                  <div>
                     <Code2 className="mb-3 text-[#d5a36c]" size={25} />
                     <h3 className="font-bold">Custom Development</h3>
                     <p className="mt-2 text-sm text-[#a99582]">
                        Software built around your requirements.
                     </p>
                  </div>

                  <div>
                     <Workflow className="mb-3 text-[#d5a36c]" size={25} />
                     <h3 className="font-bold">Digital Solutions</h3>
                     <p className="mt-2 text-sm text-[#a99582]">
                        Practical tools for everyday business workflows.
                     </p>
                  </div>
               </div>

            </div>
         </section>

         {/* =========================================
          MAIN SERVICES
      ========================================= */}

         <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">

            <div className="max-w-3xl">
               <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
                  Our Expertise
               </span>

               <h2 className="mt-5 text-3xl font-black sm:text-5xl">
                  Solutions for Every Digital Need
               </h2>

               <p className="mt-6 leading-8 text-[#b9a899]">
                  Explore our development services and find the right starting
                  point for your next digital project.
               </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

               {services.map((service, index) => {
                  const Icon = service.icon;

                  return (
                     <article
                        key={service.title}
                        className="group flex h-full flex-col rounded-3xl border border-[#493528]/80 bg-[#17120f] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#d5a36c]/70 hover:bg-[#1d1712]"
                     >
                        <div className="flex items-center justify-between">
                           <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d5a36c]/20 bg-[#d5a36c]/10 text-[#e5bd88] transition group-hover:bg-[#d5a36c] group-hover:text-[#17120f]">
                              <Icon size={26} strokeWidth={1.7} />
                           </div>

                           <span className="text-sm font-bold text-[#806b57]">
                              0{index + 1}
                           </span>
                        </div>

                        <h3 className="mt-7 text-xl font-bold text-[#f5ebdd]">
                           {service.title}
                        </h3>

                        <p className="mt-4 min-h-[84px] text-sm leading-7 text-[#b9a899]">
                           {service.description}
                        </p>

                        <div className="my-6 h-px bg-[#493528]/80" />

                        <div className="space-y-3">
                           {service.features.map((feature) => (
                              <div
                                 key={feature}
                                 className="flex items-start gap-3 text-sm text-[#c8b8a8]"
                              >
                                 <CheckCircle2
                                    size={17}
                                    className="mt-0.5 shrink-0 text-[#d5a36c]"
                                 />
                                 <span>{feature}</span>
                              </div>
                           ))}
                        </div>

                        <div className="mt-auto pt-8">
                           <Link
                              to={service.href}
                              className="inline-flex items-center gap-2 text-sm font-bold text-[#e5bd88] transition hover:text-white"
                           >
                              {service.label}
                              <ArrowUpRight
                                 size={17}
                                 className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
                              />
                           </Link>
                        </div>
                     </article>
                  );
               })}

            </div>
         </section>

         {/* =========================================
          INDUSTRIES / SEO PAGES
      ========================================= */}

         <section className="border-y border-[#493528]/60 bg-[#17120f]">
            <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">

               <div className="max-w-3xl">
                  <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
                     Industries We Serve
                  </span>

                  <h2 className="mt-5 text-3xl font-black sm:text-5xl">
                     Websites for Your Industry
                  </h2>

                  <p className="mt-6 leading-8 text-[#b9a899]">
                     Different industries have different requirements.
                     Explore the website solutions we can plan for your business
                     or institution.
                  </p>
               </div>

               <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                  {industries.map((industry) => {
                     const Icon = industry.icon;

                     return (
                        <Link
                           key={industry.href}
                           to={industry.href}
                           className="group flex items-start gap-5 rounded-2xl border border-[#493528] bg-[#100c0a] p-6 transition duration-300 hover:border-[#d5a36c]/70 hover:bg-[#211910]"
                        >
                           <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-[#d5a36c] transition group-hover:bg-[#d5a36c] group-hover:text-[#17120f]">
                              <Icon size={23} />
                           </div>

                           <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-[#f5ebdd]">
                                 {industry.title}
                              </h3>

                              <p className="mt-2 text-sm leading-6 text-[#a99582]">
                                 {industry.description}
                              </p>

                              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#d5a36c]">
                                 Explore Page
                                 <ArrowUpRight size={16} />
                              </span>
                           </div>
                        </Link>
                     );
                  })}

               </div>

            </div>
         </section>

         {/* =========================================
          OUR PROCESS
      ========================================= */}

         <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">

            <div className="max-w-3xl">
               <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
                  How We Work
               </span>

               <h2 className="mt-5 text-3xl font-black sm:text-5xl">
                  A Clear Path From Idea to Launch
               </h2>
            </div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">

               {processSteps.map((step) => (
                  <div
                     key={step.number}
                     className="rounded-2xl border border-[#493528] bg-[#17120f] p-6 transition hover:border-[#d5a36c]/60"
                  >
                     <span className="text-3xl font-black text-[#d5a36c]">
                        {step.number}
                     </span>

                     <h3 className="mt-6 text-xl font-bold">
                        {step.title}
                     </h3>

                     <p className="mt-3 text-sm leading-7 text-[#a99582]">
                        {step.description}
                     </p>
                  </div>
               ))}

            </div>
         </section>

         {/* =========================================
          WHY FACTORIALCUBE
      ========================================= */}

         <section className="border-y border-[#493528]/60 bg-[#17120f]">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:items-center">

               <div>
                  <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
                     Why FactorialCube
                  </span>

                  <h2 className="mt-5 text-3xl font-black sm:text-5xl">
                     Technology That Works Around Your Goals
                  </h2>

                  <p className="mt-6 leading-8 text-[#b9a899]">
                     Every project starts with understanding what you need.
                     We focus on a clear structure, useful features and a
                     digital experience built for your intended audience.
                  </p>

                  <Link
                     to="/about"
                     className="mt-8 inline-flex items-center gap-2 font-bold text-[#e5bd88] transition hover:text-white"
                  >
                     Discover FactorialCube
                     <ArrowRight size={18} />
                  </Link>
               </div>

               <div className="grid gap-5 sm:grid-cols-2">

                  {[
                     {
                        icon: Smartphone,
                        title: "Responsive Experiences",
                        text: "Layouts planned for mobile, tablet and desktop.",
                     },
                     {
                        icon: Search,
                        title: "SEO Foundations",
                        text: "Structured content and clear page organization.",
                     },
                     {
                        icon: MonitorSmartphone,
                        title: "Modern Technology",
                        text: "Development choices based on project needs.",
                     },
                     {
                        icon: Workflow,
                        title: "Project-Focused",
                        text: "Features planned around your actual requirements.",
                     },
                  ].map((item) => {
                     const Icon = item.icon;

                     return (
                        <div
                           key={item.title}
                           className="rounded-2xl border border-[#493528] bg-[#100c0a] p-6"
                        >
                           <Icon size={26} className="text-[#d5a36c]" />

                           <h3 className="mt-5 font-bold">
                              {item.title}
                           </h3>

                           <p className="mt-3 text-sm leading-7 text-[#a99582]">
                              {item.text}
                           </p>
                        </div>
                     );
                  })}

               </div>

            </div>
         </section>

         {/* =========================================
          FINAL CTA
      ========================================= */}

         <section className="relative overflow-hidden">
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d5a36c]/10 blur-[100px]" />

            <div className="relative mx-auto max-w-5xl px-5 py-24 text-center sm:px-8 lg:py-32">

               <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
                  Let's Create Something Together
               </span>

               <h2 className="mt-6 text-4xl font-black leading-tight sm:text-6xl">
                  Have an Idea?
                  <span className="block text-[#d5a36c]">
                     Let's Build It.
                  </span>
               </h2>

               <p className="mx-auto mt-7 max-w-2xl leading-8 text-[#b9a899]">
                  Tell us about your business, your idea and what you want
                  to achieve. Let's discuss the right digital solution
                  for your next project.
               </p>

               <div className="mt-10 flex flex-wrap justify-center gap-4">
                  <Link
                     to="/contact"
                     className="inline-flex items-center gap-3 rounded-full bg-[#d5a36c] px-9 py-4 font-bold text-[#17120f] transition hover:bg-[#e5bd88]"
                  >
                     Start a Project
                     <ArrowUpRight size={19} />
                  </Link>

                  <Link
                     to="/portfolio"
                     className="inline-flex items-center gap-3 rounded-full border border-[#d5a36c]/40 px-9 py-4 font-semibold text-[#f5ebdd] transition hover:bg-[#d5a36c]/10"
                  >
                     View Portfolio
                     <ArrowRight size={18} />
                  </Link>
               </div>

            </div>
         </section>

      </main>
   );
}




