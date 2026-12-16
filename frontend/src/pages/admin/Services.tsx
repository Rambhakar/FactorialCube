
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Search, Plus, X, Pencil, Trash2, Eye, Code2,
   Globe, Smartphone, Palette, SearchCheck, ShieldCheck,
   Wrench, CheckCircle2, XCircle, Layers3, IndianRupee,
   RefreshCw,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
   import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = API_BASE.endsWith("/api/v1")
   ? `${API_BASE}/admin/services`
   : `${API_BASE}/api/v1/admin/services`;

type BillingCycle =
   | "one_time"
   | "monthly"
   | "quarterly"
   | "yearly";

type ServiceStatus = "active" | "inactive" | "archived";

type Service = {
   _id: string;
   name: string;
   slug: string;
   category: string;
   description: string;
   price: number;
   currency: string;
   billingCycle: BillingCycle;
   features: string[];
   status: ServiceStatus;
   isFeatured: boolean;
   displayOrder: number;
};

type ServiceForm = {
   name: string;
   category: string;
   description: string;
   price: string;
   billingCycle: BillingCycle;
   status: ServiceStatus;
   isFeatured: boolean;
};

const emptyForm: ServiceForm = {
   name: "",
   category: "Development",
   description: "",
   price: "",
   billingCycle: "one_time",
   status: "active",
   isFeatured: false,
};

// ==========================================
// API HELPERS
// ==========================================

const getToken = () => {
   return (
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      ""
   );
};

const apiRequest = async (
   endpoint: string,
   options: RequestInit = {}
) => {
   const token = getToken();

   const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
         "Content-Type": "application/json",
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
         ...options.headers,
      },
   });

   const result = await response.json().catch(() => ({}));

   if (!response.ok) {
      throw new Error(
         result.message || `Request failed (${response.status})`
      );
   }

   return result;
};

// ==========================================
// HELPERS
// ==========================================

const money = (amount: number) =>
   new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
   }).format(amount);

const billingLabels: Record<BillingCycle, string> = {
   one_time: "One Time",
   monthly: "Monthly",
   quarterly: "Quarterly",
   yearly: "Yearly",
};

const categoryIcons: Record<string, typeof Code2> = {
   Development: Code2,
   Design: Palette,
   Marketing: SearchCheck,
   Maintenance: Wrench,
   Security: ShieldCheck,
   "Mobile App": Smartphone,
   Hosting: Globe,
};

const categoryColors: Record<string, string> = {
   Development: "bg-sky-500/10 text-sky-400",
   Design: "bg-violet-500/10 text-violet-400",
   Marketing: "bg-emerald-500/10 text-emerald-400",
   Maintenance: "bg-amber-500/10 text-amber-400",
   Security: "bg-rose-500/10 text-rose-400",
   "Mobile App": "bg-cyan-500/10 text-cyan-400",
   Hosting: "bg-orange-500/10 text-orange-400",
};

const toForm = (service: Service): ServiceForm => ({
   name: service.name,
   category: service.category,
   description: service.description,
   price: String(service.price),
   billingCycle: service.billingCycle,
   status: service.status,
   isFeatured: service.isFeatured,
});

// ==========================================
// COMPONENT
// ==========================================

export default function Services() {
   const [services, setServices] = useState<Service[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("All");

   const [modal, setModal] = useState<
      "create" | "edit" | "view" | null
   >(null);

   const [selected, setSelected] = useState<Service | null>(null);
   const [form, setForm] = useState<ServiceForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [error, setError] = useState("");

   // ========================================
   // FETCH SERVICES
   // ========================================

   const fetchServices = useCallback(async () => {
      try {
         setLoading(true);
         setError("");

         const result = await apiRequest(
            "?page=1&limit=100"
         );

         setServices(result.data?.services || []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load services"
         );
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void fetchServices();
   }, [fetchServices]);

   // ========================================
   // STATS
   // ========================================

   const activeCount = services.filter(
      s => s.status === "active"
   ).length;

   const inactiveCount = services.filter(
      s => s.status === "inactive"
   ).length;

   const featuredCount = services.filter(
      s => s.isFeatured
   ).length;

   // ========================================
   // SEARCH + FILTER
   // ========================================

   const filteredServices = useMemo(() => {
      return services.filter(service => {
         const query = search.toLowerCase();

         const matchesSearch =
            service.name.toLowerCase().includes(query) ||
            service.category.toLowerCase().includes(query) ||
            service.description.toLowerCase().includes(query);

         const matchesFilter =
            filter === "All" ||
            service.status === filter ||
            service.category === filter;

         return matchesSearch && matchesFilter;
      });
   }, [services, search, filter]);

   // ========================================
   // MODALS
   // ========================================

   const openCreate = () => {
      setSelected(null);
      setForm(emptyForm);
      setError("");
      setModal("create");
   };

   const openEdit = (service: Service) => {
      setSelected(service);
      setForm(toForm(service));
      setError("");
      setModal("edit");
   };

   const closeModal = () => {
      setModal(null);
      setSelected(null);
      setForm(emptyForm);
   };

   // ========================================
   // CREATE / UPDATE SERVICE
   // ========================================

   const saveService = async () => {
      const price = Number(form.price);

      if (
         !form.name.trim() ||
         !form.description.trim() ||
         !form.category.trim() ||
         !Number.isFinite(price) ||
         price < 0
      ) {
         alert("Please enter valid service details and price.");
         return;
      }

      const payload = {
         name: form.name.trim(),
         category: form.category,
         description: form.description.trim(),
         price,
         currency: "INR",
         billingCycle: form.billingCycle,
         status: form.status,
         isFeatured: form.isFeatured,
      };

      try {
         setSaving(true);
         setError("");

         if (modal === "edit" && selected) {
            await apiRequest(`/${selected._id}`, {
               method: "PATCH",
               body: JSON.stringify(payload),
            });
         } else {
            await apiRequest("", {
               method: "POST",
               body: JSON.stringify(payload),
            });
         }

         closeModal();
         await fetchServices();
      } catch (err) {
         const message =
            err instanceof Error
               ? err.message
               : "Unable to save service";

         setError(message);
         alert(message);
      } finally {
         setSaving(false);
      }
   };

   // ========================================
   // TOGGLE STATUS
   // ========================================

   const toggleStatus = async (service: Service) => {
      const newStatus: ServiceStatus =
         service.status === "active" ? "inactive" : "active";

      try {
         await apiRequest(`/${service._id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus }),
         });

         await fetchServices();
      } catch (err) {
         alert(
            err instanceof Error
               ? err.message
               : "Unable to update service status"
         );
      }
   };

   // ========================================
   // DELETE SERVICE
   // ========================================

   const deleteService = async (service: Service) => {
      if (
         !window.confirm(
            `Delete "${service.name}" service?`
         )
      ) return;

      try {
         await apiRequest(`/${service._id}`, {
            method: "DELETE",
         });

         await fetchServices();
      } catch (err) {
         alert(
            err instanceof Error
               ? err.message
               : "Unable to delete service"
         );
      }
   };

   // ========================================
   // DASHBOARD STATS
   // ========================================

   const stats = [
      {
         label: "Total Services",
         value: services.length,
         icon: Layers3,
         color: "text-sky-400",
         bg: "bg-sky-500/10",
      },
      {
         label: "Active Services",
         value: activeCount,
         icon: CheckCircle2,
         color: "text-emerald-400",
         bg: "bg-emerald-500/10",
      },
      {
         label: "Inactive Services",
         value: inactiveCount,
         icon: XCircle,
         color: "text-rose-400",
         bg: "bg-rose-500/10",
      },
      {
         label: "Featured Services",
         value: featuredCount,
         icon: Palette,
         color: "text-violet-400",
         bg: "bg-violet-500/10",
      },
   ];

   // ========================================
   // UI
   // ========================================

   return (
      <div className="space-y-7 text-[#f4e9dc]">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-sm text-[#bd9876]">
                  Website Content / Services
               </p>

               <h1 className="mt-1 text-3xl font-bold">
                  Services Management
               </h1>

               <p className="mt-2 text-sm text-[#9d8978]">
                  Manage the services offered by FactorialCube.
               </p>
            </div>

            <div className="flex gap-2">
               <button
                  onClick={() => void fetchServices()}
                  disabled={loading}
                  className="rounded-xl border border-[#49382c] p-3 text-[#bd9876] hover:bg-[#2b211a]"
                  title="Refresh"
               >
                  <RefreshCw
                     size={19}
                     className={loading ? "animate-spin" : ""}
                  />
               </button>

               <button
                  onClick={openCreate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77]"
               >
                  <Plus size={19} />
                  Add New Service
               </button>
            </div>
         </div>

         {/* ERROR */}

         {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
               {error}
            </div>
         )}

         {/* STATS */}

         <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat, index) => (
               <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                  className="rounded-2xl border border-[#49382c] bg-[#211914] p-5"
               >
                  <div className="flex items-center justify-between">
                     <div className={`rounded-xl p-3 ${stat.bg}`}>
                        <stat.icon size={23} className={stat.color} />
                     </div>
                     <span className="text-xs text-[#9d8978]">
                        Overview
                     </span>
                  </div>

                  <p className="mt-5 text-sm text-[#b9a493]">
                     {stat.label}
                  </p>

                  <h2 className="mt-1 text-3xl font-bold">
                     {loading ? "..." : stat.value}
                  </h2>
               </motion.div>
            ))}
         </div>

         {/* SERVICES LIST */}

         <div className="rounded-2xl border border-[#49382c] bg-[#211914] p-5">

            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
               <div>
                  <h2 className="text-xl font-semibold">
                     All Services
                  </h2>

                  <p className="mt-1 text-sm text-[#9d8978]">
                     {filteredServices.length} services found
                  </p>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex items-center gap-2 rounded-xl border border-[#49382c] bg-[#17120f] px-3">
                     <Search size={18} className="text-[#bd9876]" />

                     <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search services..."
                        className="w-full bg-transparent py-3 text-sm outline-none sm:w-52"
                     />
                  </div>

                  <select
                     value={filter}
                     onChange={e => setFilter(e.target.value)}
                     className="rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 text-sm outline-none"
                  >
                     {[
                        "All",
                        "active",
                        "inactive",
                        "Development",
                        "Design",
                        "Marketing",
                        "Maintenance",
                        "Security",
                        "Mobile App",
                        "Hosting",
                     ].map(option => (
                        <option key={option} value={option}>
                           {option === "active"
                              ? "Active"
                              : option === "inactive"
                                 ? "Inactive"
                                 : option}
                        </option>
                     ))}
                  </select>
               </div>
            </div>

            {loading ? (
               <div className="py-16 text-center text-[#bd9876]">
                  <RefreshCw
                     className="mx-auto mb-3 animate-spin"
                     size={28}
                  />
                  Loading services...
               </div>
            ) : (
               <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                  {filteredServices.map((service, index) => {
                     const CategoryIcon =
                        categoryIcons[service.category] || Code2;

                     return (
                        <motion.div
                           key={service._id}
                           initial={{ opacity: 0, y: 12 }}
                           animate={{ opacity: 1, y: 0 }}
                           transition={{ delay: index * 0.04 }}
                           className="rounded-2xl border border-[#49382c] bg-[#17120f] p-5 transition hover:border-[#9b704b]"
                        >
                           <div className="flex items-start justify-between">
                              <div
                                 className={`rounded-xl p-3 ${categoryColors[service.category] ||
                                    "bg-sky-500/10 text-sky-400"
                                    }`}
                              >
                                 <CategoryIcon size={24} />
                              </div>

                              <span
                                 className={`rounded-full border px-3 py-1 text-xs ${service.status === "active"
                                       ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                                       : service.status === "archived"
                                          ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
                                          : "border-rose-500/20 bg-rose-500/10 text-rose-400"
                                    }`}
                              >
                                 {service.status}
                              </span>
                           </div>

                           <div className="mt-5 flex flex-wrap items-center gap-2">
                              <span className="text-xs text-[#bd9876]">
                                 {service.category}
                              </span>

                              {service.isFeatured && (
                                 <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] text-amber-400">
                                    ★ Featured
                                 </span>
                              )}
                           </div>

                           <h3 className="mt-2 text-lg font-bold">
                              {service.name}
                           </h3>

                           <p className="mt-2 min-h-12 text-sm leading-6 text-[#9d8978]">
                              {service.description}
                           </p>

                           <div className="mt-5 flex items-end justify-between border-t border-[#49382c] pt-4">
                              <div>
                                 <p className="text-xs text-[#9d8978]">
                                    Service Price
                                 </p>

                                 <p className="mt-1 text-xl font-bold text-[#e5bd88]">
                                    {money(service.price)}
                                 </p>

                                 <p className="text-xs text-[#9d8978]">
                                    {billingLabels[service.billingCycle]}
                                 </p>
                              </div>

                              <div className="flex gap-2">
                                 <button
                                    title="View"
                                    onClick={() => {
                                       setSelected(service);
                                       setModal("view");
                                    }}
                                    className="rounded-lg bg-sky-500/10 p-2 text-sky-400 hover:bg-sky-500/20"
                                 >
                                    <Eye size={17} />
                                 </button>

                                 <button
                                    title="Edit"
                                    onClick={() => openEdit(service)}
                                    className="rounded-lg bg-amber-500/10 p-2 text-amber-400 hover:bg-amber-500/20"
                                 >
                                    <Pencil size={17} />
                                 </button>

                                 <button
                                    title="Delete"
                                    onClick={() => void deleteService(service)}
                                    className="rounded-lg bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                                 >
                                    <Trash2 size={17} />
                                 </button>
                              </div>
                           </div>

                           {service.status !== "archived" && (
                              <button
                                 onClick={() => void toggleStatus(service)}
                                 className="mt-4 w-full rounded-lg border border-[#49382c] py-2 text-xs text-[#bd9876] transition hover:bg-[#2b211a]"
                              >
                                 {service.status === "active"
                                    ? "Deactivate Service"
                                    : "Activate Service"}
                              </button>
                           )}
                        </motion.div>
                     );
                  })}

                  {filteredServices.length === 0 && (
                     <div className="col-span-full py-12 text-center text-[#9d8978]">
                        No services found.
                     </div>
                  )}
               </div>
            )}
         </div>

         {/* MODAL */}

         {modal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
               <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#594432] bg-[#211914] p-6 shadow-2xl"
               >
                  <div className="mb-6 flex items-center justify-between">
                     <div>
                        <h2 className="text-xl font-bold">
                           {modal === "create"
                              ? "Add New Service"
                              : modal === "edit"
                                 ? "Edit Service"
                                 : "Service Details"}
                        </h2>

                        <p className="mt-1 text-sm text-[#9d8978]">
                           FactorialCube Services
                        </p>
                     </div>

                     <button
                        onClick={closeModal}
                        className="rounded-lg bg-[#38291f] p-2 text-[#d5b99e] hover:bg-[#49382c]"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {modal === "view" && selected ? (
                     <div className="space-y-5">
                        <div className="rounded-xl bg-[#17120f] p-5">
                           <p className="text-xs text-[#9d8978]">
                              Service Name
                           </p>

                           <h3 className="mt-2 text-2xl font-bold text-[#e5bd88]">
                              {selected.name}
                           </h3>

                           <p className="mt-2 text-sm text-[#b9a493]">
                              {selected.description}
                           </p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <Layers3 className="mb-2 text-sky-400" size={20} />
                              <p className="text-xs text-[#9d8978]">Category</p>
                              <p className="mt-1">{selected.category}</p>
                           </div>

                           <div>
                              <IndianRupee className="mb-2 text-emerald-400" size={20} />
                              <p className="text-xs text-[#9d8978]">Price</p>
                              <p className="mt-1">{money(selected.price)}</p>
                           </div>

                           <div>
                              <Code2 className="mb-2 text-violet-400" size={20} />
                              <p className="text-xs text-[#9d8978]">Billing</p>
                              <p className="mt-1">
                                 {billingLabels[selected.billingCycle]}
                              </p>
                           </div>

                           <div>
                              <CheckCircle2 className="mb-2 text-amber-400" size={20} />
                              <p className="text-xs text-[#9d8978]">Status</p>
                              <p className="mt-1">{selected.status}</p>
                           </div>
                        </div>

                        <p className="rounded-xl bg-[#17120f] p-4 text-sm text-[#b9a493]">
                           Featured Service: {selected.isFeatured ? "Yes" : "No"}
                        </p>

                        {selected.features?.length > 0 && (
                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="mb-2 text-sm font-semibold text-[#e5bd88]">
                                 Features
                              </p>
                              {selected.features.map((feature, index) => (
                                 <p key={index} className="py-1 text-sm text-[#b9a493]">
                                    • {feature}
                                 </p>
                              ))}
                           </div>
                        )}

                        <button
                           onClick={closeModal}
                           className="w-full rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77]"
                        >
                           Close Details
                        </button>
                     </div>
                  ) : (
                     <div className="space-y-4">

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Service Name *
                           </label>

                           <input
                              value={form.name}
                              onChange={e =>
                                 setForm({ ...form, name: e.target.value })
                              }
                              placeholder="e.g. Website Development"
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Description *
                           </label>

                           <textarea
                              rows={3}
                              value={form.description}
                              onChange={e =>
                                 setForm({
                                    ...form,
                                    description: e.target.value,
                                 })
                              }
                              placeholder="Describe your service..."
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#bd9876]">
                                 Category
                              </label>

                              <select
                                 value={form.category}
                                 onChange={e =>
                                    setForm({
                                       ...form,
                                       category: e.target.value,
                                    })
                                 }
                                 className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                              >
                                 {[
                                    "Development",
                                    "Design",
                                    "Marketing",
                                    "Maintenance",
                                    "Security",
                                    "Mobile App",
                                    "Hosting",
                                 ].map(category => (
                                    <option key={category}>{category}</option>
                                 ))}
                              </select>
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#bd9876]">
                                 Price (₹) *
                              </label>

                              <input
                                 type="number"
                                 min="0"
                                 value={form.price}
                                 onChange={e =>
                                    setForm({
                                       ...form,
                                       price: e.target.value,
                                    })
                                 }
                                 placeholder="Enter price"
                                 className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                              />
                           </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#bd9876]">
                                 Billing Type
                              </label>

                              <select
                                 value={form.billingCycle}
                                 onChange={e =>
                                    setForm({
                                       ...form,
                                       billingCycle: e.target.value as BillingCycle,
                                    })
                                 }
                                 className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                              >
                                 <option value="one_time">One Time</option>
                                 <option value="monthly">Monthly</option>
                                 <option value="quarterly">Quarterly</option>
                                 <option value="yearly">Yearly</option>
                              </select>
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#bd9876]">
                                 Status
                              </label>

                              <select
                                 value={form.status}
                                 onChange={e =>
                                    setForm({
                                       ...form,
                                       status: e.target.value as ServiceStatus,
                                    })
                                 }
                                 className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                              >
                                 <option value="active">Active</option>
                                 <option value="inactive">Inactive</option>
                                 <option value="archived">Archived</option>
                              </select>
                           </div>
                        </div>

                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#49382c] bg-[#17120f] p-4">
                           <input
                              type="checkbox"
                              checked={form.isFeatured}
                              onChange={e =>
                                 setForm({
                                    ...form,
                                    isFeatured: e.target.checked,
                                 })
                              }
                              className="h-4 w-4 accent-[#c58b55]"
                           />

                           <span>
                              <span className="block text-sm font-medium">
                                 Featured Service
                              </span>

                              <span className="text-xs text-[#9d8978]">
                                 Highlight this service on the website.
                              </span>
                           </span>
                        </label>

                        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                           <button
                              onClick={closeModal}
                              disabled={saving}
                              className="flex-1 rounded-xl border border-[#594432] py-3 text-[#d5b99e] hover:bg-[#38291f]"
                           >
                              Cancel
                           </button>

                           <button
                              onClick={() => void saveService()}
                              disabled={saving}
                              className="flex-1 rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77] disabled:cursor-not-allowed disabled:opacity-60"
                           >
                              {saving
                                 ? "Saving..."
                                 : modal === "edit"
                                    ? "Save Changes"
                                    : "Create Service"}
                           </button>
                        </div>
                     </div>
                  )}
               </motion.div>
            </div>
         )}
      </div>
   );
}
