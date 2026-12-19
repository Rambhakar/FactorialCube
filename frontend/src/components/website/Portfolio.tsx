
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  GraduationCap,
  HeartPulse,
  Coffee,
  ShoppingBag,
  Hotel,
  Monitor,
} from "lucide-react";

const projects = [
  {
    title: "School Management",
    category: "Education Platform",
    description:
      "A complete school management platform with student dashboards, online admissions, attendance and fee management.",
    image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1000&q=85",
    alt: "Modern school classroom and educational environment",
    icon: GraduationCap,
    number: "01",
    tags: ["React", "Dashboard", "Management"],
  },
  {
    title: "Hospital Management",
    category: "Healthcare Solution",
    description:
      "A modern healthcare management system concept for appointments, patient records and hospital operations.",
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=85",
    alt: "Modern healthcare professional and medical workspace",
    icon: HeartPulse,
    number: "02",
    tags: ["Web App", "Healthcare", "Admin"],
  },
  {
    title: "Restaurant Website",
    category: "Food & Hospitality",
    description:
      "An elegant restaurant experience with digital menus, online ordering and beautiful food presentation.",
    image:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85",
    alt: "Elegant restaurant dining and food presentation",
    icon: Coffee,
    number: "03",
    tags: ["Food Menu", "Ordering", "Website"],
  },
  {
    title: "E-commerce Store",
    category: "Online Shopping",
    description:
      "A premium online shopping experience concept with product discovery, cart and checkout interfaces.",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
    alt: "Online shopping and digital payment experience",
    icon: ShoppingBag,
    number: "04",
    tags: ["E-commerce", "Shopping", "Payments"],
  },
  {
    title: "Hotel Booking",
    category: "Travel & Hospitality",
    description:
      "A hotel booking experience concept with room discovery, availability and reservation management.",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85",
    alt: "Luxury hotel exterior and swimming pool",
    icon: Hotel,
    number: "05",
    tags: ["Booking", "Travel", "Website"],
  },
  {
    title: "Business Dashboard",
    category: "Business Technology",
    description:
      "A smart business dashboard concept for managing clients, projects and everyday operations.",
    image:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=85",
    alt: "Business data analytics and dashboard interface",
    icon: Monitor,
    number: "06",
    tags: ["CRM", "Analytics", "Dashboard"],
  },
];

export default function Portfolio() {
  return (
    <section
      id="portfolio"
      className="relative overflow-hidden bg-[#1c1511] px-5 py-16 sm:px-8 lg:py-20"
    >
      {/* BACKGROUND GLOW */}
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-[#a96d3e]/10 blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#e5bd88]/[0.06] blur-[120px]" />

      <div className="relative mx-auto max-w-7xl">

        {/* SECTION HEADING */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"
        >
          <div>
            <p className="mb-4 text-xs font-bold tracking-[0.25em] text-[#d5a36c] sm:text-sm">
              OUR SELECTED WORK
            </p>

            <h2 className="text-3xl font-black leading-tight text-[#f5ebdd] sm:text-4xl lg:text-5xl">
              Ideas Into

              <span className="block bg-gradient-to-r from-[#e5bd88] via-[#c58b54] to-[#a96d3e] bg-clip-text text-transparent">
                Digital Reality.
              </span>
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#b9a797] sm:text-base">
              Explore our digital project concepts across different
              industries, designed with creativity and modern technology.
            </p>
          </div>

          <Link
            to="/contact"
            className="group inline-flex w-fit items-center gap-2 text-sm font-bold text-[#e5bd88] transition-colors hover:text-white"
          >
            Start Your Project

            <ArrowUpRight
              size={19}
              className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
            />
          </Link>
        </motion.div>

        {/* PROJECT GRID */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">

          {projects.map((project, index) => {
            const Icon = project.icon;

            return (
              <motion.article
                key={project.number}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.55,
                  delay: (index % 3) * 0.08,
                }}
                whileHover={{ y: -7 }}
                className="group relative overflow-hidden rounded-2xl border border-[#493528] bg-[#261c16] transition-all duration-300 hover:border-[#c08a56] hover:shadow-[0_18px_45px_rgba(0,0,0,0.30)]"
              >
                {/* PROJECT IMAGE */}
                <div className="relative h-56 overflow-hidden bg-[#302219] sm:h-60">

                  <img
                    src={project.image}
                    alt={project.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />

                  {/* IMAGE OVERLAY */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1c1511]/90 via-[#1c1511]/10 to-black/20 transition duration-500 group-hover:from-[#1c1511]/75" />

                  {/* PROJECT NUMBER */}
                  <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#1c1511]/65 px-3 py-1.5 text-xs font-bold tracking-widest text-white backdrop-blur-md">
                    PROJECT / {project.number}
                  </span>

                  {/* CATEGORY */}
                  <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-[#1c1511]/65 px-3 py-1.5 text-[10px] font-semibold text-[#fff4e7] backdrop-blur-md sm:text-xs">
                    {project.category}
                  </span>

                  {/* ICON */}
                  <motion.div
                    whileHover={{ rotate: 8, scale: 1.12 }}
                    className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#e5bd88]/40 bg-[#fffaf3] text-[#76513a] shadow-lg transition-colors group-hover:bg-[#e5bd88]"
                  >
                    <Icon size={23} strokeWidth={1.7} />
                  </motion.div>

                  {/* HOVER ARROW */}
                  <div className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-3 items-center justify-center rounded-full border border-[#e5bd88]/60 bg-[#49352c]/80 text-[#e5bd88] opacity-0 shadow-lg backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <ArrowUpRight size={19} />
                  </div>
                </div>

                {/* PROJECT DETAILS */}
                <div className="p-6">

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-xl font-bold text-[#f5ebdd] transition-colors duration-300 group-hover:text-[#e5bd88]">
                      {project.title}
                    </h3>

                    <ArrowUpRight
                      size={20}
                      className="mt-1 shrink-0 text-[#d5a36c] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
                    />
                  </div>

                  <p className="mt-3 min-h-[75px] text-sm leading-7 text-[#b9a797]">
                    {project.description}
                  </p>

                  {/* TAGS */}
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-[#493528] pt-5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#75563d]/60 bg-[#38251b]/50 px-3 py-1.5 text-[10px] font-medium text-[#e5bd88] transition-colors duration-300 group-hover:border-[#a87953]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-[0.15em] text-[#9d8976]">
                      CONCEPT PREVIEW
                    </span>

                    <Link
                      to="/contact"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#e5bd88] transition hover:text-white"
                    >
                      Enquire Now
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}

        </div>

        {/* BOTTOM CTA */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#75563d]/50 bg-gradient-to-r from-[#302219] to-[#49352c] px-6 py-7 sm:flex-row sm:items-center sm:px-8"
        >
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#e5bd88]">
              HAVE AN IDEA?
            </p>

            <h3 className="mt-2 text-xl font-bold text-[#fffaf3] sm:text-2xl">
              Let's Build Something Meaningful.
            </h3>

            <p className="mt-2 text-sm text-[#cbb9a8]">
              Tell us about your project and let's make it happen.
            </p>
          </div>

          <Link
            to="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#e5bd88] px-6 py-3.5 text-sm font-bold text-[#241810] transition duration-300 hover:-translate-y-1 hover:bg-[#f5d5ab]"
          >
            Start a Project
            <ArrowUpRight size={17} />
          </Link>
        </motion.div>

      </div>
    </section>
  );
}
