
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Plus, Search, Star, MessageSquareQuote, Pencil, Trash2,
   Eye, X, CheckCircle2, Clock3, UserRound, RefreshCw,
   AlertCircle, ShieldCheck, Archive, Loader2,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type TestimonialStatus = "draft" | "published" | "archived";

interface Testimonial {
   _id: string;
   clientName: string;
   clientRole?: string;
   companyName?: string;
   clientImage?: string;
   rating: number;
   review: string;
   project?: string | null;
   projectName?: string;
   companyLogo?: string;
   isVerified: boolean;
   isFeatured: boolean;
   status: TestimonialStatus;
   displayOrder: number;
   testimonialDate?: string | null;
   createdAt: string;
   updatedAt: string;
}

interface TestimonialForm {
   clientName: string;
   clientRole: string;
   companyName: string;
   clientImage: string;
   rating: number;
   review: string;
   project: string;
   projectName: string;
   companyLogo: string;
   isVerified: boolean;
   isFeatured: boolean;
   status: TestimonialStatus;
   displayOrder: number;
   testimonialDate: string;
}

const API_BASE_URL =
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

const emptyForm: TestimonialForm = {
   clientName: "",
   clientRole: "",
   companyName: "",
   clientImage: "",
   rating: 5,
   review: "",
   project: "",
   projectName: "",
   companyLogo: "",
   isVerified: false,
   isFeatured: false,
   status: "draft",
   displayOrder: 0,
   testimonialDate: "",
};

const inputClass =
   "w-full rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#f5e9dc] outline-none placeholder:text-[#806d5e] focus:border-[#c58b55]";

const statusLabel: Record<TestimonialStatus, string> = {
   draft: "Draft",
   published: "Published",
   archived: "Archived",
};

// ==========================================
// API HELPER
// ==========================================

async function apiRequest<T>(
   endpoint: string,
   options: RequestInit = {}
): Promise<T> {
   const token = localStorage.getItem("fc_access_token");

   const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
         ...(options.body ? { "Content-Type": "application/json" } : {}),
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
         ...options.headers,
      },
   });

   const result = await response.json().catch(() => null);

   if (!response.ok || result?.success === false) {
      throw new Error(
         result?.message || `Request failed (${response.status})`
      );
   }

   return result as T;
}

// ==========================================
// COMPONENT
// ==========================================

export default function Testimonials() {
   const [items, setItems] = useState<Testimonial[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("all");

   const [modal, setModal] = useState(false);
   const [editingId, setEditingId] = useState<string | null>(null);
   const [preview, setPreview] = useState<Testimonial | null>(null);

   const [form, setForm] = useState<TestimonialForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [actionId, setActionId] = useState<string | null>(null);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   // ==========================================
   // FETCH TESTIMONIALS
   // ==========================================

   const fetchTestimonials = async () => {
      try {
         setLoading(true);
         setError("");

         const result = await apiRequest<{
            success: boolean;
            data: Testimonial[];
            pagination?: {
               total: number;
               page: number;
               limit: number;
               totalPages: number;
            };
         }>("/testimonials/admin?page=1&limit=100");

         setItems(Array.isArray(result.data) ? result.data : []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load testimonials"
         );
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchTestimonials();
   }, []);

   // ==========================================
   // NOTIFICATIONS
   // ==========================================

   const showSuccess = (message: string) => {
      setSuccess(message);
      setError("");
      window.setTimeout(() => setSuccess(""), 3500);
   };

   // ==========================================
   // FILTER AND SEARCH
   // ==========================================

   const filtered = useMemo(() => {
      return items.filter((item) => {
         const searchText = search.toLowerCase();

         const matchesSearch =
            item.clientName.toLowerCase().includes(searchText) ||
            (item.companyName || "").toLowerCase().includes(searchText) ||
            item.review.toLowerCase().includes(searchText) ||
            (item.projectName || "").toLowerCase().includes(searchText);

         const matchesFilter =
            filter === "all" ||
            (filter === "featured" && item.isFeatured) ||
            item.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [items, search, filter]);

   // ==========================================
   // STATS
   // ==========================================

   const published = items.filter(
      (item) => item.status === "published"
   ).length;

   const draft = items.filter(
      (item) => item.status === "draft"
   ).length;

   const featured = items.filter(
      (item) => item.isFeatured
   ).length;

   const averageRating = items.length
      ? (
         items.reduce((sum, item) => sum + item.rating, 0) /
         items.length
      ).toFixed(1)
      : "0.0";

   // ==========================================
   // ADD TESTIMONIAL
   // ==========================================

   const openAdd = () => {
      setEditingId(null);
      setForm(emptyForm);
      setError("");
      setModal(true);
   };

   // ==========================================
   // EDIT TESTIMONIAL
   // ==========================================

   const openEdit = (item: Testimonial) => {
      setEditingId(item._id);

      setForm({
         clientName: item.clientName || "",
         clientRole: item.clientRole || "",
         companyName: item.companyName || "",
         clientImage: item.clientImage || "",
         rating: item.rating || 5,
         review: item.review || "",
         project: item.project || "",
         projectName: item.projectName || "",
         companyLogo: item.companyLogo || "",
         isVerified: item.isVerified || false,
         isFeatured: item.isFeatured || false,
         status: item.status || "draft",
         displayOrder: item.displayOrder || 0,
         testimonialDate: item.testimonialDate
            ? item.testimonialDate.slice(0, 10)
            : "",
      });

      setError("");
      setModal(true);
   };

   // ==========================================
   // CREATE / UPDATE
   // ==========================================

   const saveTestimonial = async (
      e: React.FormEvent<HTMLFormElement>
   ) => {
      e.preventDefault();

      try {
         setSaving(true);
         setError("");

         const payload = {
            clientName: form.clientName.trim(),
            clientRole: form.clientRole.trim(),
            companyName: form.companyName.trim(),
            clientImage: form.clientImage.trim(),
            rating: Number(form.rating),
            review: form.review.trim(),
            project: form.project.trim() || null,
            projectName: form.projectName.trim(),
            companyLogo: form.companyLogo.trim(),
            isVerified: form.isVerified,
            isFeatured: form.isFeatured,
            status: form.status,
            displayOrder: Number(form.displayOrder),
            testimonialDate: form.testimonialDate
               ? new Date(
                  `${form.testimonialDate}T00:00:00.000Z`
               ).toISOString()
               : null,
         };

         if (editingId) {
            await apiRequest(
               `/testimonials/admin/${editingId}`,
               {
                  method: "PATCH",
                  body: JSON.stringify(payload),
               }
            );

            showSuccess("Testimonial updated successfully!");
         } else {
            await apiRequest("/testimonials/admin", {
               method: "POST",
               body: JSON.stringify(payload),
            });

            showSuccess("Testimonial created successfully!");
         }

         setModal(false);
         setEditingId(null);
         setForm(emptyForm);

         await fetchTestimonials();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to save testimonial"
         );
      } finally {
         setSaving(false);
      }
   };

   // ==========================================
   // DELETE TESTIMONIAL
   // ==========================================

   const deleteTestimonial = async (id: string) => {
      if (
         !window.confirm(
            "Are you sure you want to delete this testimonial?"
         )
      ) {
         return;
      }

      try {
         setActionId(id);
         setError("");

         await apiRequest(`/testimonials/admin/${id}`, {
            method: "DELETE",
         });

         setItems((prev) => prev.filter((item) => item._id !== id));

         if (preview?._id === id) setPreview(null);

         showSuccess("Testimonial deleted successfully!");
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to delete testimonial"
         );
      } finally {
         setActionId(null);
      }
   };

   // ==========================================
   // FEATURED TOGGLE
   // ==========================================

   const toggleFeatured = async (item: Testimonial) => {
      try {
         setActionId(item._id);
         setError("");

         const updated = {
            ...item,
            isFeatured: !item.isFeatured,
         };

         await apiRequest(
            `/testimonials/admin/${item._id}`,
            {
               method: "PATCH",
               body: JSON.stringify({
                  isFeatured: updated.isFeatured,
               }),
            }
         );

         setItems((prev) =>
            prev.map((current) =>
               current._id === item._id ? updated : current
            )
         );

         showSuccess(
            updated.isFeatured
               ? "Added to featured testimonials"
               : "Removed from featured testimonials"
         );
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to update featured status"
         );
      } finally {
         setActionId(null);
      }
   };

   // ==========================================
   // STATUS TOGGLE
   // ==========================================

   const toggleStatus = async (item: Testimonial) => {
      const newStatus: TestimonialStatus =
         item.status === "published" ? "draft" : "published";

      try {
         setActionId(item._id);
         setError("");

         await apiRequest(
            `/testimonials/admin/${item._id}`,
            {
               method: "PATCH",
               body: JSON.stringify({
                  status: newStatus,
               }),
            }
         );

         setItems((prev) =>
            prev.map((current) =>
               current._id === item._id
                  ? { ...current, status: newStatus }
                  : current
            )
         );

         showSuccess(
            newStatus === "published"
               ? "Testimonial published successfully!"
               : "Testimonial moved to draft"
         );
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to update testimonial status"
         );
      } finally {
         setActionId(null);
      }
   };

   // ==========================================
   // FORM FIELD HELPER
   // ==========================================

   const updateForm = <K extends keyof TestimonialForm>(
      key: K,
      value: TestimonialForm[K]
   ) => {
      setForm((prev) => ({
         ...prev,
         [key]: value,
      }));
   };

   // ==========================================
   // UI
   // ==========================================

   return (
      <div className="min-h-screen space-y-7 bg-[#17120f] p-4 text-[#f5e9dc] sm:p-6 lg:p-8">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="mb-2 text-xs font-semibold uppercase tracking-[3px] text-[#c58b55]">
                  Client Feedback
               </p>

               <h1 className="text-2xl font-bold sm:text-3xl">
                  Testimonials Management
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Manage customer reviews and showcase client experiences.
               </p>
            </div>

            <div className="flex gap-2">
               <button
                  onClick={fetchTestimonials}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] px-4 py-3 text-sm text-[#d9c6b4] hover:bg-[#302219] disabled:opacity-50"
               >
                  <RefreshCw
                     size={17}
                     className={loading ? "animate-spin" : ""}
                  />
                  Refresh
               </button>

               <button
                  onClick={openAdd}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-semibold text-[#211914] hover:bg-[#e5bd88]"
               >
                  <Plus size={18} />
                  Add Testimonial
               </button>
            </div>
         </div>

         {/* ALERTS */}

         {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
               <AlertCircle size={19} className="mt-0.5 shrink-0" />
               <div className="flex-1">{error}</div>
               <button onClick={() => setError("")}>
                  <X size={17} />
               </button>
            </div>
         )}

         {success && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
               <CheckCircle2 size={19} />
               {success}
            </div>
         )}

         {/* STATS */}

         <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
               {
                  label: "Total Reviews",
                  value: items.length,
                  icon: MessageSquareQuote,
                  color: "text-blue-400",
                  bg: "bg-blue-400/10",
               },
               {
                  label: "Published",
                  value: published,
                  icon: CheckCircle2,
                  color: "text-emerald-400",
                  bg: "bg-emerald-400/10",
               },
               {
                  label: "Draft Reviews",
                  value: draft,
                  icon: Clock3,
                  color: "text-amber-400",
                  bg: "bg-amber-400/10",
               },
               {
                  label: "Average Rating",
                  value: `${averageRating} / 5`,
                  icon: Star,
                  color: "text-yellow-400",
                  bg: "bg-yellow-400/10",
               },
            ].map((item, index) => (
               <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                  className="rounded-2xl border border-[#38291f] bg-[#211914] p-5"
               >
                  <div className="flex items-center justify-between">
                     <div>
                        <p className="text-sm text-[#a99584]">
                           {item.label}
                        </p>
                        <h2 className="mt-2 text-2xl font-bold">
                           {item.value}
                        </h2>
                     </div>

                     <div className={`rounded-xl p-3 ${item.bg}`}>
                        <item.icon className={item.color} size={23} />
                     </div>
                  </div>
               </motion.div>
            ))}
         </div>

         {/* SEARCH AND FILTER */}

         <div className="flex flex-col gap-3 rounded-2xl border border-[#38291f] bg-[#211914] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
               <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8e7968]"
                  size={18}
               />

               <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, company or review..."
                  className={`${inputClass} pl-11`}
               />
            </div>

            <div className="flex flex-wrap gap-2">
               {[
                  { label: "All", value: "all" },
                  { label: "Published", value: "published" },
                  { label: "Draft", value: "draft" },
                  { label: "Archived", value: "archived" },
                  { label: "Featured", value: "featured" },
               ].map((item) => (
                  <button
                     key={item.value}
                     onClick={() => setFilter(item.value)}
                     className={`rounded-xl px-4 py-2 text-sm transition ${filter === item.value
                           ? "bg-[#c58b55] font-semibold text-[#211914]"
                           : "border border-[#49372b] text-[#bba997] hover:bg-[#302219]"
                        }`}
                  >
                     {item.label}
                  </button>
               ))}
            </div>
         </div>

         {/* TESTIMONIAL LIST */}

         {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#38291f] bg-[#211914] py-20">
               <Loader2
                  className="mb-4 animate-spin text-[#c58b55]"
                  size={36}
               />
               <p className="text-sm text-[#a99584]">
                  Loading testimonials...
               </p>
            </div>
         ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#38291f] bg-[#211914] py-16 text-center">
               <MessageSquareQuote
                  className="mx-auto mb-3 text-[#c58b55]"
                  size={42}
               />

               <h3 className="text-lg font-semibold">
                  No testimonials found
               </h3>

               <p className="mt-1 text-sm text-[#a99584]">
                  Try another search or add a testimonial.
               </p>
            </div>
         ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
               {filtered.map((item, index) => (
                  <motion.div
                     key={item._id}
                     initial={{ opacity: 0, y: 15 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.04 }}
                     className="rounded-2xl border border-[#38291f] bg-[#211914] p-5 sm:p-6"
                  >
                     {/* CARD TOP */}

                     <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex gap-1 text-yellow-400">
                           {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                 key={i}
                                 size={17}
                                 fill={
                                    i < item.rating
                                       ? "currentColor"
                                       : "none"
                                 }
                                 className={
                                    i < item.rating ? "" : "text-[#675343]"
                                 }
                              />
                           ))}
                        </div>

                        <div className="flex flex-wrap gap-2">
                           <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "published"
                                    ? "bg-emerald-500/10 text-emerald-400"
                                    : item.status === "draft"
                                       ? "bg-amber-500/10 text-amber-400"
                                       : "bg-gray-500/10 text-gray-400"
                                 }`}
                           >
                              {statusLabel[item.status]}
                           </span>

                           {item.isFeatured && (
                              <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-400">
                                 Featured
                              </span>
                           )}

                           {item.isVerified && (
                              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
                                 Verified
                              </span>
                           )}
                        </div>
                     </div>

                     {/* REVIEW */}

                     <MessageSquareQuote
                        size={28}
                        className="mb-3 text-[#c58b55]/70"
                     />

                     <p className="min-h-24 whitespace-pre-wrap text-sm leading-7 text-[#d0bdab]">
                        “{item.review}”
                     </p>

                     {item.projectName && (
                        <p className="mt-3 text-xs text-[#c58b55]">
                           Project: {item.projectName}
                        </p>
                     )}

                     {/* DIVIDER */}

                     <div className="my-5 border-t border-[#49372b]" />

                     {/* CLIENT DETAILS */}

                     <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 items-center gap-3">
                           {item.clientImage ? (
                              <img
                                 src={item.clientImage}
                                 alt={item.clientName}
                                 className="h-12 w-12 shrink-0 rounded-full object-cover"
                              />
                           ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c58b55]/15 text-[#e5bd88]">
                                 <UserRound size={22} />
                              </div>
                           )}

                           <div className="min-w-0">
                              <h3 className="truncate font-semibold">
                                 {item.clientName}
                              </h3>

                              <p className="mt-1 text-xs text-[#a99584]">
                                 {[item.clientRole, item.companyName]
                                    .filter(Boolean)
                                    .join(" · ") || "Client"}
                              </p>
                           </div>
                        </div>

                        {/* ACTIONS */}

                        <div className="flex flex-wrap gap-2">
                           <button
                              onClick={() => setPreview(item)}
                              title="Preview"
                              className="rounded-lg bg-blue-500/10 p-2.5 text-blue-400 hover:bg-blue-500/20"
                           >
                              <Eye size={16} />
                           </button>

                           <button
                              onClick={() => openEdit(item)}
                              title="Edit"
                              className="rounded-lg bg-amber-500/10 p-2.5 text-amber-400 hover:bg-amber-500/20"
                           >
                              <Pencil size={16} />
                           </button>

                           <button
                              onClick={() => toggleFeatured(item)}
                              disabled={actionId === item._id}
                              title="Toggle featured"
                              className="rounded-lg bg-purple-500/10 p-2.5 text-purple-400 hover:bg-purple-500/20 disabled:opacity-50"
                           >
                              <Star
                                 size={16}
                                 fill={
                                    item.isFeatured ? "currentColor" : "none"
                                 }
                              />
                           </button>

                           <button
                              onClick={() => toggleStatus(item)}
                              disabled={actionId === item._id}
                              title="Publish / move to draft"
                              className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50"
                           >
                              {item.status === "published" ? (
                                 <Archive size={16} />
                              ) : (
                                 <CheckCircle2 size={16} />
                              )}
                           </button>

                           <button
                              onClick={() => deleteTestimonial(item._id)}
                              disabled={actionId === item._id}
                              title="Delete"
                              className="rounded-lg bg-red-500/10 p-2.5 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                           >
                              {actionId === item._id ? (
                                 <Loader2 size={16} className="animate-spin" />
                              ) : (
                                 <Trash2 size={16} />
                              )}
                           </button>
                        </div>
                     </div>

                     {item.testimonialDate && (
                        <p className="mt-4 text-xs text-[#806d5e]">
                           Review date:{" "}
                           {new Date(item.testimonialDate).toLocaleDateString()}
                        </p>
                     )}
                  </motion.div>
               ))}
            </div>
         )}

         {/* ADD / EDIT MODAL */}

         {modal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
               <div className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#49372b] bg-[#211914] p-5 sm:p-7">

                  <div className="mb-6 flex items-center justify-between">
                     <div>
                        <h2 className="text-xl font-bold">
                           {editingId
                              ? "Edit Testimonial"
                              : "Add Testimonial"}
                        </h2>

                        <p className="mt-1 text-sm text-[#a99584]">
                           Add client feedback and rating.
                        </p>
                     </div>

                     <button
                        type="button"
                        onClick={() => {
                           setModal(false);
                           setError("");
                        }}
                        className="rounded-lg bg-[#302219] p-2 text-[#bba997]"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  <form onSubmit={saveTestimonial} className="space-y-5">

                     {/* CLIENT DETAILS */}

                     <div>
                        <h3 className="mb-3 text-sm font-semibold text-[#c58b55]">
                           Client Information
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Client Name *
                              </label>
                              <input
                                 required
                                 minLength={2}
                                 maxLength={150}
                                 className={inputClass}
                                 placeholder="Client name"
                                 value={form.clientName}
                                 onChange={(e) =>
                                    updateForm("clientName", e.target.value)
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Role / Designation
                              </label>
                              <input
                                 maxLength={150}
                                 className={inputClass}
                                 placeholder="Business Owner"
                                 value={form.clientRole}
                                 onChange={(e) =>
                                    updateForm("clientRole", e.target.value)
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Company Name
                              </label>
                              <input
                                 maxLength={150}
                                 className={inputClass}
                                 placeholder="Company name"
                                 value={form.companyName}
                                 onChange={(e) =>
                                    updateForm("companyName", e.target.value)
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Rating *
                              </label>
                              <select
                                 required
                                 className={inputClass}
                                 value={form.rating}
                                 onChange={(e) =>
                                    updateForm("rating", Number(e.target.value))
                                 }
                              >
                                 {[5, 4, 3, 2, 1].map((rating) => (
                                    <option key={rating} value={rating}>
                                       {rating} Stars
                                    </option>
                                 ))}
                              </select>
                           </div>
                        </div>
                     </div>

                     {/* REVIEW */}

                     <div>
                        <label className="mb-2 block text-sm text-[#cbb8a6]">
                           Client Review *
                        </label>

                        <textarea
                           required
                           minLength={5}
                           maxLength={3000}
                           rows={4}
                           className={inputClass}
                           placeholder="Write the client's feedback..."
                           value={form.review}
                           onChange={(e) =>
                              updateForm("review", e.target.value)
                           }
                        />
                     </div>

                     {/* IMAGES */}

                     <div>
                        <h3 className="mb-3 text-sm font-semibold text-[#c58b55]">
                           Images
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Client Photo URL
                              </label>
                              <input
                                 type="url"
                                 className={inputClass}
                                 placeholder="https://example.com/client.jpg"
                                 value={form.clientImage}
                                 onChange={(e) =>
                                    updateForm("clientImage", e.target.value)
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Company Logo URL
                              </label>
                              <input
                                 type="url"
                                 className={inputClass}
                                 placeholder="https://example.com/logo.png"
                                 value={form.companyLogo}
                                 onChange={(e) =>
                                    updateForm("companyLogo", e.target.value)
                                 }
                              />
                           </div>
                        </div>
                     </div>

                     {/* PROJECT */}

                     <div>
                        <h3 className="mb-3 text-sm font-semibold text-[#c58b55]">
                           Project Information
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Project Name
                              </label>
                              <input
                                 maxLength={150}
                                 className={inputClass}
                                 placeholder="e.g. School Management Website"
                                 value={form.projectName}
                                 onChange={(e) =>
                                    updateForm("projectName", e.target.value)
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Project MongoDB ID (Optional)
                              </label>
                              <input
                                 className={inputClass}
                                 placeholder="Project ObjectId"
                                 value={form.project}
                                 onChange={(e) =>
                                    updateForm("project", e.target.value)
                                 }
                              />
                           </div>
                        </div>
                     </div>

                     {/* SETTINGS */}

                     <div>
                        <h3 className="mb-3 text-sm font-semibold text-[#c58b55]">
                           Publishing Settings
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Review Status
                              </label>
                              <select
                                 className={inputClass}
                                 value={form.status}
                                 onChange={(e) =>
                                    updateForm(
                                       "status",
                                       e.target.value as TestimonialStatus
                                    )
                                 }
                              >
                                 <option value="draft">Draft</option>
                                 <option value="published">Published</option>
                                 <option value="archived">Archived</option>
                              </select>
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Display Order
                              </label>
                              <input
                                 type="number"
                                 min={0}
                                 className={inputClass}
                                 value={form.displayOrder}
                                 onChange={(e) =>
                                    updateForm(
                                       "displayOrder",
                                       Math.max(0, Number(e.target.value))
                                    )
                                 }
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#cbb8a6]">
                                 Testimonial Date
                              </label>
                              <input
                                 type="date"
                                 className={inputClass}
                                 value={form.testimonialDate}
                                 onChange={(e) =>
                                    updateForm("testimonialDate", e.target.value)
                                 }
                              />
                           </div>
                        </div>
                     </div>

                     {/* CHECKBOXES */}

                     <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#49372b] bg-[#17120f] p-3 text-sm text-[#d9c6b4]">
                           <input
                              type="checkbox"
                              checked={form.isFeatured}
                              onChange={(e) =>
                                 updateForm("isFeatured", e.target.checked)
                              }
                              className="h-4 w-4 accent-[#c58b55]"
                           />
                           <Star size={17} className="text-purple-400" />
                           Featured Testimonial
                        </label>

                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#49372b] bg-[#17120f] p-3 text-sm text-[#d9c6b4]">
                           <input
                              type="checkbox"
                              checked={form.isVerified}
                              onChange={(e) =>
                                 updateForm("isVerified", e.target.checked)
                              }
                              className="h-4 w-4 accent-[#c58b55]"
                           />
                           <ShieldCheck size={17} className="text-blue-400" />
                           Verified Testimonial
                        </label>
                     </div>

                     {/* FORM BUTTONS */}

                     <div className="flex flex-col-reverse justify-end gap-3 pt-3 sm:flex-row">
                        <button
                           type="button"
                           onClick={() => setModal(false)}
                           disabled={saving}
                           className="rounded-xl border border-[#49372b] px-5 py-3 text-sm text-[#cbb8a6]"
                        >
                           Cancel
                        </button>

                        <button
                           type="submit"
                           disabled={saving}
                           className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                           {saving && (
                              <Loader2 size={17} className="animate-spin" />
                           )}

                           {saving
                              ? "Saving..."
                              : editingId
                                 ? "Update Testimonial"
                                 : "Save Testimonial"}
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {/* PREVIEW MODAL */}

         {preview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
               <div className="my-auto w-full max-w-lg rounded-2xl border border-[#49372b] bg-[#211914] p-6">

                  <div className="mb-5 flex items-center justify-between">
                     <h2 className="text-lg font-bold">
                        Testimonial Preview
                     </h2>

                     <button
                        onClick={() => setPreview(null)}
                        className="rounded-lg bg-[#302219] p-2 text-[#bba997]"
                     >
                        <X size={19} />
                     </button>
                  </div>

                  <div className="mb-4 flex gap-1 text-yellow-400">
                     {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                           key={i}
                           size={18}
                           fill={
                              i < preview.rating ? "currentColor" : "none"
                           }
                        />
                     ))}
                  </div>

                  <MessageSquareQuote
                     size={32}
                     className="mb-3 text-[#c58b55]"
                  />

                  <p className="whitespace-pre-wrap text-sm leading-7 text-[#d0bdab]">
                     “{preview.review}”
                  </p>

                  {preview.companyLogo && (
                     <img
                        src={preview.companyLogo}
                        alt="Company logo"
                        className="mt-5 h-10 max-w-32 object-contain"
                     />
                  )}

                  <div className="mt-6 flex items-center gap-3 border-t border-[#49372b] pt-5">
                     {preview.clientImage ? (
                        <img
                           src={preview.clientImage}
                           alt={preview.clientName}
                           className="h-12 w-12 rounded-full object-cover"
                        />
                     ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#c58b55]/15 text-[#e5bd88]">
                           <UserRound size={22} />
                        </div>
                     )}

                     <div>
                        <p className="font-semibold">
                           {preview.clientName}
                        </p>

                        <p className="text-xs text-[#a99584]">
                           {[preview.clientRole, preview.companyName]
                              .filter(Boolean)
                              .join(" · ") || "Client"}
                        </p>

                        {preview.isVerified && (
                           <p className="mt-1 flex items-center gap-1 text-xs text-blue-400">
                              <ShieldCheck size={13} />
                              Verified Client
                           </p>
                        )}
                     </div>
                  </div>

                  {preview.projectName && (
                     <p className="mt-4 text-xs text-[#c58b55]">
                        Project: {preview.projectName}
                     </p>
                  )}
               </div>
            </div>
         )}
      </div>
   );
}
