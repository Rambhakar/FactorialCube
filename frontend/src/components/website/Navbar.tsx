
import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const links = [
  ["Home", "/"],
  ["About", "/about"],
  ["Services", "/services"],
  ["Portfolio", "/portfolio"],
  ["Pricing", "/pricing"],
  ["Contact", "/contact"],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7 }}
      className="fixed top-0 z-50 w-full border-b border-white/10 bg-[#17120f]/85 backdrop-blur-xl"
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-1 py-1">

        {/* BRAND LOGO */}
        <Link
          to="/"
          aria-label="FactorialCube Home"
          className="group flex shrink-0 items-center gap-2"
        >
          <img
            src="/public/Factorialcube-logo.png"
            alt="FactorialCube Logo"
            className="h-14 w-14 shrink-0 object-contain transition duration-300 group-hover:scale-110"
          />

          <div>
            <h1 className="text-lg font-black tracking-[0.16em] text-[#f5ebdd]">
              FACTORIAL<span className="text-[#d6a16a]">CUBE</span>
            </h1>

            <p className="mt-1 text-[9px] tracking-[0.35em] text-[#c7aa8b]">
              DIGITAL INNOVATION
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="hidden items-center gap-7 lg:flex">
          {links.map(([label, path]) => (
            <Link
              key={label}
              to={path}
              className="text-sm text-[#d9cabb] transition duration-300 hover:text-[#e5bd88]"
            >
              {label}
            </Link>
          ))}
        </div>

        {/* CONTACT BUTTON */}
        <Link
          to="/contact"
          className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#d5a36c] to-[#b87945] px-6 py-3 text-sm font-bold text-[#17120f] shadow-lg shadow-[#d5a36c]/10 transition duration-300 hover:-translate-y-1 hover:shadow-[#d5a36c]/25 lg:flex"
        >
          Let's Talk
          <ArrowUpRight size={17} />
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-lg p-2 text-[#f5ebdd] transition hover:bg-white/5 lg:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X size={27} /> : <Menu size={27} />}
        </button>
      </nav>

      {/* MOBILE NAVIGATION */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden border-t border-white/10 bg-[#211914] lg:hidden"
          >
            <div className="flex flex-col gap-5 px-7 py-7">
              {links.map(([label, path]) => (
                <Link
                  key={label}
                  to={path}
                  onClick={() => setOpen(false)}
                  className="text-sm text-[#f5ebdd] transition hover:text-[#d5a36c]"
                >
                  {label}
                </Link>
              ))}

              <Link
                to="/contact"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 font-semibold text-[#d5a36c]"
              >
                Let's Talk
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}


