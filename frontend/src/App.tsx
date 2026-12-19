
import { Routes, Route, Navigate } from "react-router-dom";

// Layouts
import WebsiteLayout from "./layouts/WebsiteLayout";
import AdminLayout from "./layouts/AdminLayout";
import ClientLayout from "./layouts/ClientLayout";

// Authentication
import AdminLogin from "./pages/auth/AdminLogin";
import ClientLogin from "./pages/auth/ClientLogin";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

// Website Pages
import Home from "./components/website/Home";
import AboutPage from "./pages/website/AboutPage";
import ServicesPage from "./pages/website/ServicesPage";
import PortfolioPage from "./pages/website/PortfolioPage";
import PricingPage from "./pages/website/PricingPage";
import CertificatesPage from "./pages/website/CertificatesPage";
import TestimonialsPage from "./pages/website/TestimonialsPage";
import ContactPage from "./pages/website/ContactPage";

// Admin Pages
import Dashboard from "./pages/admin/Dashboard";
import Clients from "./pages/admin/Clients";
import Projects from "./pages/admin/Projects";
import Invoices from "./pages/admin/Invoices";
import Payments from "./pages/admin/Payments";
import Subscriptions from "./pages/admin/Subscriptions";
import Services from "./pages/admin/Services";
import Packages from "./pages/admin/Packages";
import Portfolio from "./pages/admin/Portfolio";
import Certificates from "./pages/admin/Certificates";
import Testimonials from "./pages/admin/Testimonials";
import Support from "./pages/admin/Support";
import Settings from "./pages/admin/Settings";
import ContactEnquiries from "./pages/admin/ContactEnquiries";

// Client Pages
import ClientDashboard from "./pages/client/ClientDashboard";
import ClientProjects from "./pages/client/ClientProjects";
import ClientInvoices from "./pages/client/ClientInvoices";
import ClientPayments from "./pages/client/ClientPayments";
import ClientSubscription from "./pages/client/ClientSubscription";
import ClientSupport from "./pages/client/ClientSupport";
import ClientProfile from "./pages/client/ClientProfile";
import ClientSettings from "./pages/client/ClientSettings";

// ======================================================
// CUSTOM ADMIN URLS
// ======================================================

const ADMIN_LOGIN_PATH = "/fc-control-login";
const ADMIN_PANEL_PATH = "/fc-control";

// ======================================================
// 404 PAGE
// ======================================================

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#17120f] px-5">
      <div className="text-center">
        <h1 className="text-7xl font-black text-[#d5a36c]">
          404
        </h1>

        <p className="mt-4 text-lg text-[#f5ebdd]">
          Page Not Found
        </p>

        <a
          href="/"
          className="mt-6 inline-block rounded-full bg-[#d5a36c] px-7 py-3 font-bold text-[#17120f] transition hover:brightness-110"
        >
          Back to Home
        </a>
      </div>
    </div>
  );
}

// ======================================================
// MAIN APP
// ======================================================

export default function App() {
  return (
    <AuthProvider>
      <Routes>

        {/* ==========================================
              PUBLIC WEBSITE
        ========================================== */}

        <Route element={<WebsiteLayout />}>
          <Route index element={<Home />} />

          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/certificates" element={<CertificatesPage />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* ==========================================
              AUTHENTICATION
        ========================================== */}

        {/* CUSTOM ADMIN LOGIN */}
        <Route
          path={ADMIN_LOGIN_PATH}
          element={<AdminLogin />}
        />

        {/* CLIENT LOGIN UNCHANGED */}
        <Route
          path="/client-login"
          element={<ClientLogin />}
        />

        {/* ==========================================
              PROTECTED ADMIN PANEL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["admin"]} />
          }
        >
          <Route
            path={ADMIN_PANEL_PATH}
            element={<AdminLayout />}
          >

            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<Dashboard />}
            />

            <Route
              path="clients"
              element={<Clients />}
            />

            <Route
              path="projects"
              element={<Projects />}
            />

            <Route
              path="invoices"
              element={<Invoices />}
            />

            <Route
              path="payments"
              element={<Payments />}
            />

            <Route
              path="subscriptions"
              element={<Subscriptions />}
            />

            <Route
              path="services"
              element={<Services />}
            />

            <Route
              path="packages"
              element={<Packages />}
            />

            <Route
              path="portfolio"
              element={<Portfolio />}
            />

            <Route
              path="certificates"
              element={<Certificates />}
            />

            <Route
              path="testimonials"
              element={<Testimonials />}
            />

            <Route
              path="support"
              element={<Support />}
            />

            <Route
              path="contact-enquiries"
              element={<ContactEnquiries />}
            />

            <Route
              path="settings"
              element={<Settings />}
            />

          </Route>
        </Route>

        {/* ==========================================
              PROTECTED CLIENT PORTAL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["client"]} />
          }
        >
          <Route path="/client" element={<ClientLayout />}>

            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<ClientDashboard />}
            />

            <Route
              path="projects"
              element={<ClientProjects />}
            />

            <Route
              path="invoices"
              element={<ClientInvoices />}
            />

            <Route
              path="payments"
              element={<ClientPayments />}
            />

            <Route
              path="subscription"
              element={<ClientSubscription />}
            />

            <Route
              path="subscriptions"
              element={<ClientSubscription />}
            />

            <Route
              path="support"
              element={<ClientSupport />}
            />

            <Route
              path="profile"
              element={<ClientProfile />}
            />

            <Route
              path="settings"
              element={<ClientSettings />}
            />

          </Route>
        </Route>

        {/* ==========================================
              FALLBACK
        ========================================== */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>
    </AuthProvider>
  );
}
