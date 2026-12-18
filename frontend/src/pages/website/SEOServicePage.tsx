
import { useEffect } from "react";
import { Link } from "react-router-dom";

type SEOPageKey =
  | "jodhpur"
  | "rajasthan"
  | "school"
  | "college"
  | "restaurant"
  | "ecommerce"
  | "business";

interface SEOPageContent {
  title: string;
  metaTitle: string;
  description: string;
  intro: string;
  sectionTitle: string;
  sectionDescription: string;
  features: string[];
  faqs: { question: string; answer: string }[];
}

const SEO_PAGES: Record<SEOPageKey, SEOPageContent> = {
  jodhpur: {
    metaTitle: "Website Development Company in Jodhpur | FactorialCube",
    title: "Website Development Company in Jodhpur",
    description:
      "FactorialCube creates professional business websites, responsive web applications and custom digital solutions for businesses in Jodhpur, Rajasthan.",
    intro:
      "Looking for website development in Jodhpur? FactorialCube helps businesses build a professional online presence with responsive websites, modern design and practical digital solutions.",
    sectionTitle: "Professional Websites for Jodhpur Businesses",
    sectionDescription:
      "From small businesses to growing companies, we plan websites around your services, customers and business goals.",
    features: [
      "Professional business websites",
      "Mobile-friendly responsive design",
      "Website enquiry and contact forms",
      "WhatsApp and contact integration",
      "Search engine friendly page structure",
      "Website maintenance and support options",
    ],
    faqs: [
      {
        question: "Does FactorialCube provide website development in Jodhpur?",
        answer:
          "FactorialCube offers website development services for businesses looking to establish or improve their online presence in Jodhpur.",
      },
      {
        question: "Can you create a website for a small business?",
        answer:
          "Yes. A website can be planned around your business information, services, portfolio, contact details and customer enquiries.",
      },
      {
        question: "Will the website work on mobile devices?",
        answer:
          "We plan responsive website layouts so customers can browse and contact your business on mobile phones, tablets and desktops.",
      },
    ],
  },

  rajasthan: {
    metaTitle: "Website Development Company in Rajasthan | FactorialCube",
    title: "Website Development Company in Rajasthan",
    description:
      "Explore website development, e-commerce, business websites and custom web application services from FactorialCube for businesses across Rajasthan.",
    intro:
      "FactorialCube provides digital development solutions for businesses across Rajasthan. Build a professional online presence with a website designed around your business requirements.",
    sectionTitle: "Digital Solutions for Businesses Across Rajasthan",
    sectionDescription:
      "We work on website experiences that help companies explain their services, showcase their work and receive customer enquiries.",
    features: [
      "Business website development",
      "Custom website design",
      "E-commerce website solutions",
      "School and college websites",
      "Custom web applications",
      "Website maintenance and support options",
    ],
    faqs: [
      {
        question: "Does FactorialCube serve clients outside Jodhpur?",
        answer:
          "FactorialCube can discuss website and software projects with businesses across Rajasthan.",
      },
      {
        question: "Can you develop custom websites?",
        answer:
          "Yes. Website structure and functionality can be planned according to your project requirements.",
      },
      {
        question: "Can I enquire about an online store?",
        answer:
          "Yes. You can contact FactorialCube to discuss product catalogues, shopping carts, checkout and payment integration requirements.",
      },
    ],
  },

  school: {
    metaTitle: "School Website Development Company | FactorialCube",
    title: "School Website Development",
    description:
      "Create a professional school website with admission enquiries, academics, notices, galleries and important information for parents and students.",
    intro:
      "A school website should make it easy for parents and students to find important information. FactorialCube can develop a professional school website with sections planned around your institution.",
    sectionTitle: "Everything Your School Website Needs",
    sectionDescription:
      "Build a clear digital presence for your school with information that parents, students and visitors can find easily.",
    features: [
      "School introduction and infrastructure",
      "Online admission enquiry forms",
      "Academics and facilities pages",
      "Notices, announcements and events",
      "Photo gallery and activities",
      "Contact information and location",
    ],
    faqs: [
      {
        question: "Can you create a website for a private school?",
        answer:
          "Yes. A school website can be designed around the institution's identity, academics, facilities and admission information.",
      },
      {
        question: "Can parents submit admission enquiries online?",
        answer:
          "An admission enquiry form can be included so parents can submit their contact information and enquiry details.",
      },
      {
        question: "Can school staff update website information?",
        answer:
          "An admin content-management facility can be planned when required, depending on the school's project scope.",
      },
    ],
  },

  college: {
    metaTitle: "College Website Development | FactorialCube",
    title: "College Website Development",
    description:
      "Professional college websites with courses, departments, admission information, faculty, facilities, notices and enquiry forms.",
    intro:
      "Give your college a well-organized online presence. FactorialCube can create a website that helps prospective students and parents explore courses, facilities and admission information.",
    sectionTitle: "A Structured Website for Your Institution",
    sectionDescription:
      "Present your college information through organized pages that are easy to navigate and maintain.",
    features: [
      "College overview and introduction",
      "Courses and department information",
      "Admission and enquiry sections",
      "Faculty and infrastructure pages",
      "Notices and event updates",
      "Gallery and contact information",
    ],
    faqs: [
      {
        question: "Can you create a website for a private college?",
        answer:
          "Yes. The website can be planned around courses, departments, facilities, admissions and institutional information.",
      },
      {
        question: "Can students enquire about admission online?",
        answer:
          "Online enquiry forms can be added to collect prospective students' contact details and questions.",
      },
      {
        question: "Can the college have an admin panel?",
        answer:
          "An admin panel for managing selected website content can be included according to the project requirements.",
      },
    ],
  },

  restaurant: {
    metaTitle: "Restaurant Website Development | FactorialCube",
    title: "Restaurant Website Development",
    description:
      "Restaurant websites with digital menus, food galleries, table ordering options, party booking enquiries and contact information.",
    intro:
      "Make your restaurant easier to discover online. FactorialCube can develop a restaurant website that showcases your menu, food, location and customer services.",
    sectionTitle: "Websites Designed for Restaurants and Cafes",
    sectionDescription:
      "Give customers a convenient way to explore your restaurant and learn how to order or contact you.",
    features: [
      "Digital food menu and categories",
      "Food photography and gallery",
      "Online order enquiry options",
      "QR-based table ordering options",
      "Party and event booking enquiries",
      "Location, timings and contact details",
    ],
    faqs: [
      {
        question: "Can you create a restaurant menu website?",
        answer:
          "Yes. A restaurant website can include food categories, menu items, descriptions, images and contact details.",
      },
      {
        question: "Can customers order through a QR code?",
        answer:
          "A QR-based table ordering flow can be planned with suitable table identification and server-side order validation.",
      },
      {
        question: "Can customers enquire about parties?",
        answer:
          "Yes. A party booking enquiry form can collect customer details and event requirements.",
      },
    ],
  },

  ecommerce: {
    metaTitle: "E-commerce Website Development | FactorialCube",
    title: "E-commerce Website Development",
    description:
      "Build an online store with product catalogues, shopping carts, checkout, payment integration and order management.",
    intro:
      "Want to sell products online? FactorialCube can help plan an e-commerce website with product listings, customer shopping flows and order management functionality.",
    sectionTitle: "Build Your Own Online Store",
    sectionDescription:
      "Create a convenient shopping experience for your customers and a practical way to manage products and orders.",
    features: [
      "Product catalogue and categories",
      "Product details and image galleries",
      "Shopping cart and checkout",
      "Online payment integration",
      "Order management facilities",
      "Responsive shopping experience",
    ],
    faqs: [
      {
        question: "Can you develop an online shopping website?",
        answer:
          "Yes. An e-commerce project can include product listings, categories, cart, checkout and order management.",
      },
      {
        question: "Can online payment be integrated?",
        answer:
          "Payment gateway integration can be discussed according to the chosen provider and project requirements.",
      },
      {
        question: "Can I manage products from an admin panel?",
        answer:
          "Product and order management features can be included in the admin panel according to the project scope.",
      },
    ],
  },

  business: {
    metaTitle: "Business Website Development | FactorialCube",
    title: "Business Website Development",
    description:
      "Professional business websites with company information, services, portfolio, enquiry forms and responsive design from FactorialCube.",
    intro:
      "Your website is an important way for customers to understand your business. FactorialCube can build a professional website that presents your services and makes it easy for potential customers to contact you.",
    sectionTitle: "Create a Professional Online Presence",
    sectionDescription:
      "Organize your business information into a modern website that customers can access from any device.",
    features: [
      "Company profile and introduction",
      "Services and product information",
      "Portfolio and project showcase",
      "Contact and enquiry forms",
      "WhatsApp contact options",
      "Responsive design and SEO foundations",
    ],
    faqs: [
      {
        question: "Can you create a website for my company?",
        answer:
          "Yes. A company website can include your business introduction, services, projects, contact information and enquiry forms.",
      },
      {
        question: "Can I display my products and services?",
        answer:
          "Yes. Dedicated pages or sections can be created to showcase products, services and business information.",
      },
      {
        question: "Can you help with website maintenance?",
        answer:
          "Website maintenance and support requirements can be discussed as part of the project.",
      },
    ],
  },
};

// ======================================================
// META TAG HELPER
// ======================================================

function updateMeta(
  attribute: "name" | "property",
  key: string,
  content: string
) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
}

// ======================================================
// SEO SERVICE PAGE
// ======================================================

interface SEOServicePageProps {
  page: SEOPageKey;
}

export default function SEOServicePage({
  page,
}: SEOServicePageProps) {
  const data = SEO_PAGES[page];

  const canonicalUrl =
    `https://factorialcube.in/${getSlug(page)}`;

  useEffect(() => {
    document.title = data.metaTitle;

    updateMeta("name", "description", data.description);
    updateMeta("name", "robots", "index, follow");

    updateMeta("property", "og:type", "website");
    updateMeta("property", "og:site_name", "FactorialCube");
    updateMeta("property", "og:title", data.metaTitle);
    updateMeta("property", "og:description", data.description);
    updateMeta("property", "og:url", canonicalUrl);
    updateMeta(
      "property",
      "og:image",
      "https://factorialcube.in/Factorialcube-logo.png"
    );

    updateMeta("name", "twitter:card", "summary_large_image");
    updateMeta("name", "twitter:title", data.metaTitle);
    updateMeta("name", "twitter:description", data.description);
    updateMeta(
      "name",
      "twitter:image",
      "https://factorialcube.in/Factorialcube-logo.png"
    );

    let canonical =
      document.head.querySelector<HTMLLinkElement>(
        'link[rel="canonical"]'
      );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }

    canonical.href = canonicalUrl;

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [data, canonicalUrl]);

  return (
    <main className="min-h-screen bg-[#100c0a] text-[#f5ebdd]">

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#493528]/50">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#d5a36c]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">

          <div className="mb-6 flex items-center gap-2 text-sm text-[#d5a36c]">
            <Link to="/" className="hover:text-white">
              Home
            </Link>

            <span>/</span>

            <Link to="/services" className="hover:text-white">
              Services
            </Link>

            <span>/</span>

            <span className="text-[#f5ebdd]">
              {page}
            </span>
          </div>

          <div className="max-w-4xl">

            <span className="inline-flex rounded-full border border-[#d5a36c]/30 bg-[#d5a36c]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e5bd88]">
              FactorialCube Digital Solutions
            </span>

            <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {data.title}
            </h1>

            <p className="mt-7 max-w-3xl text-base leading-8 text-[#c8b8a8] sm:text-lg">
              {data.intro}
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/contact"
                className="rounded-full bg-[#d5a36c] px-8 py-4 font-bold text-[#17120f] transition hover:bg-[#e5bd88]"
              >
                Start Your Project →
              </Link>

              <Link
                to="/portfolio"
                className="rounded-full border border-[#d5a36c]/50 px-8 py-4 font-semibold text-[#f5ebdd] transition hover:bg-[#d5a36c]/10"
              >
                Explore Our Work
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">

        <div className="max-w-3xl">
          <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
            What We Offer
          </span>

          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            {data.sectionTitle}
          </h2>

          <p className="mt-5 leading-8 text-[#b9a899]">
            {data.sectionDescription}
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {data.features.map((feature, index) => (
            <div
              key={feature}
              className="rounded-2xl border border-[#493528] bg-[#17120f] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#d5a36c]/70"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-lg font-bold text-[#e5bd88]">
                {String(index + 1).padStart(2, "0")}
              </div>

              <h3 className="text-lg font-bold text-[#f5ebdd]">
                {feature}
              </h3>
            </div>
          ))}

        </div>
      </section>

      {/* PROCESS */}
      <section className="border-y border-[#493528]/60 bg-[#17120f]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">

          <div className="max-w-3xl">
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
              Our Approach
            </span>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              From Idea to Digital Experience
            </h2>

            <p className="mt-5 leading-8 text-[#b9a899]">
              We discuss your requirements, plan the project,
              design the experience, develop the website and
              prepare it for launch.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              "Discover",
              "Plan",
              "Design",
              "Develop",
              "Launch",
            ].map((step, index) => (
              <div
                key={step}
                className="rounded-xl border border-[#493528] p-5"
              >
                <span className="text-sm font-bold text-[#d5a36c]">
                  STEP 0{index + 1}
                </span>

                <h3 className="mt-3 text-xl font-bold">
                  {step}
                </h3>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-5xl px-5 py-20 sm:px-8">

        <h2 className="text-3xl font-bold sm:text-4xl">
          Frequently Asked Questions
        </h2>

        <div className="mt-10 space-y-4">

          {data.faqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-[#493528] bg-[#17120f] p-6"
            >
              <summary className="cursor-pointer list-none pr-5 text-lg font-bold text-[#e5bd88]">
                {faq.question}
              </summary>

              <p className="mt-4 leading-8 text-[#b9a899]">
                {faq.answer}
              </p>
            </details>
          ))}

        </div>
      </section>

      {/* RELATED SERVICES */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">

        <h2 className="text-2xl font-bold">
          Explore More Services
        </h2>

        <div className="mt-6 flex flex-wrap gap-3">
          {Object.entries(SEO_PAGES)
            .filter(([key]) => key !== page)
            .map(([key, value]) => (
              <Link
                key={key}
                to={`/${getSlug(key as SEOPageKey)}`}
                className="rounded-full border border-[#493528] px-5 py-3 text-sm font-medium text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#d5a36c]/10"
              >
                {value.title}
              </Link>
            ))}
        </div>

      </section>

      {/* CTA */}
      <section className="border-t border-[#493528]/60 bg-[#17120f]">
        <div className="mx-auto max-w-5xl px-5 py-20 text-center">

          <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#d5a36c]">
            Let's Build Something Great
          </span>

          <h2 className="mt-5 text-3xl font-black sm:text-5xl">
            Have a Project in Mind?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-[#b9a899]">
            Tell us about your business and your requirements.
            Let's discuss a digital solution that fits your goals.
          </p>

          <Link
            to="/contact"
            className="mt-8 inline-flex rounded-full bg-[#d5a36c] px-9 py-4 font-bold text-[#17120f] transition hover:bg-[#e5bd88]"
          >
            Contact FactorialCube →
          </Link>

        </div>
      </section>

    </main>
  );
}

// ======================================================
// SEO ROUTE SLUGS
// ======================================================

function getSlug(page: SEOPageKey): string {
  const slugs: Record<SEOPageKey, string> = {
    jodhpur: "website-development-jodhpur",
    rajasthan: "website-development-rajasthan",
    school: "school-website-development",
    college: "college-website-development",
    restaurant: "restaurant-website-development",
    ecommerce: "ecommerce-website-development",
    business: "business-website-development",
  };

  return slugs[page];
}
