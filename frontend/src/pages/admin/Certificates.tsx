
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Plus,
   Search,
   Award,
   ShieldCheck,
   CalendarDays,
   Pencil,
   Trash2,
   Eye,
   X,
   ExternalLink,
   Clock3,
   RefreshCw,
   Star,
   CheckCircle2,
} from "lucide-react";

import {
   certificateService,
   type Certificate,
   type CertificatePayload,
   type CertificateStatus,
} from "../../services/certificateService";

// Adjust the import path above if your service folder is elsewhere.

const inputClass =
   "w-full rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#f5e9dc] outline-none placeholder:text-[#806d5e] focus:border-[#c58b55]";

type CertificateForm = {
   title: string;
   slug: string;
   issuingOrganization: string;
   certificateNumber: string;
   description: string;
   category: string;
   imageUrl: string;
   credentialUrl: string;
   issueDate: string;
   expiryDate: string;
   isVerified: boolean;
   isFeatured: boolean;
   status: CertificateStatus;
   displayOrder: number;
   skillsText: string;
};

const emptyForm: CertificateForm = {
   title: "",
   slug: "",
   issuingOrganization: "",
   certificateNumber: "",
   description: "",
   category: "",
   imageUrl: "",
   credentialUrl: "",
   issueDate: "",
   expiryDate: "",
   isVerified: false,
   isFeatured: false,
   status: "draft",
   displayOrder: 0,
   skillsText: "",
};

const statusStyles: Record<CertificateStatus, string> = {
   draft: "bg-amber-500/15 text-amber-400",
   published: "bg-emerald-500/15 text-emerald-400",
   archived: "bg-red-500/15 text-red-400",
};

function formatDate(value?: string | null) {
   if (!value) return "Not provided";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "Not provided";

   return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function toDateInput(value?: string | null) {
   if (!value) return "";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "";

   return date.toISOString().slice(0, 10);
}

function createSlug(value: string) {
   return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
}

function certificateToForm(
   certificate: Certificate
): CertificateForm {
   return {
      title: certificate.title,
      slug: certificate.slug,
      issuingOrganization: certificate.issuingOrganization,
      certificateNumber: certificate.certificateNumber || "",
      description: certificate.description || "",
      category: certificate.category,
      imageUrl: certificate.imageUrl,
      credentialUrl: certificate.credentialUrl || "",
      issueDate: toDateInput(certificate.issueDate),
      expiryDate: toDateInput(certificate.expiryDate),
      isVerified: certificate.isVerified,
      isFeatured: certificate.isFeatured,
      status: certificate.status,
      displayOrder: certificate.displayOrder,
      skillsText: certificate.skills?.join(", ") || "",
   };
}

function formToPayload(
   form: CertificateForm
): CertificatePayload {
   return {
      title: form.title.trim(),
      slug: createSlug(form.slug || form.title),
      issuingOrganization: form.issuingOrganization.trim(),
      certificateNumber: form.certificateNumber.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      imageUrl: form.imageUrl.trim(),
      credentialUrl: form.credentialUrl.trim() || undefined,
      issueDate: form.issueDate,
      expiryDate: form.expiryDate || null,
      isVerified: form.isVerified,
      isFeatured: form.isFeatured,
      status: form.status,
      displayOrder: Number(form.displayOrder) || 0,
      skills: form.skillsText
         .split(",")
         .map((skill) => skill.trim())
         .filter(Boolean),
   };
}

export default function Certificates() {
   const [certificates, setCertificates] = useState<Certificate[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<"all" | CertificateStatus>("all");

   const [modal, setModal] = useState(false);
   const [editingId, setEditingId] = useState<string | null>(null);
   const [preview, setPreview] = useState<Certificate | null>(null);

   const [form, setForm] = useState<CertificateForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   // ==========================================
   // LOAD CERTIFICATES
   // ==========================================

   const loadCertificates = useCallback(async () => {
      try {
         setLoading(true);
         setError("");

         const response = await certificateService.getAll({
            page: 1,
            limit: 100,
         });

         setCertificates(response.data.certificates || []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load certificates."
         );
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void loadCertificates();
   }, [loadCertificates]);

   // ==========================================
   // NOTIFICATIONS
   // ==========================================

   const showSuccess = (message: string) => {
      setSuccess(message);
      window.setTimeout(() => setSuccess(""), 3000);
   };

   // ==========================================
   // SEARCH AND FILTER
   // ==========================================

   const filtered = useMemo(() => {
      const query = search.toLowerCase().trim();

      return certificates.filter((certificate) => {
         const matchesSearch = [
            certificate.title,
            certificate.issuingOrganization,
            certificate.certificateNumber || "",
            certificate.category,
            certificate.slug,
         ].some((value) => value.toLowerCase().includes(query));

         const matchesFilter =
            filter === "all" || certificate.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [certificates, search, filter]);

   const publishedCount = certificates.filter(
      (item) => item.status === "published"
   ).length;

   const draftCount = certificates.filter(
      (item) => item.status === "draft"
   ).length;

   const archivedCount = certificates.filter(
      (item) => item.status === "archived"
   ).length;

   // ==========================================
   // ADD CERTIFICATE
   // ==========================================

   const openAdd = () => {
      setEditingId(null);
      setForm(emptyForm);
      setError("");
      setModal(true);
   };

   // ==========================================
   // EDIT CERTIFICATE
   // ==========================================

   const openEdit = (certificate: Certificate) => {
      setEditingId(certificate._id);
      setForm(certificateToForm(certificate));
      setError("");
      setModal(true);
   };

   // ==========================================
   // SAVE CERTIFICATE
   // ==========================================

   const saveCertificate = async (
      e: React.FormEvent<HTMLFormElement>
   ) => {
      e.preventDefault();

      try {
         setSaving(true);
         setError("");

         const payload = formToPayload(form);

         if (
            payload.expiryDate &&
            new Date(payload.expiryDate) <= new Date(payload.issueDate)
         ) {
            setError("Expiry date must be after issue date.");
            return;
         }

         if (editingId) {
            await certificateService.update(editingId, payload);
            showSuccess("Certificate updated successfully.");
         } else {
            await certificateService.create(payload);
            showSuccess("Certificate created successfully.");
         }

         setModal(false);
         setEditingId(null);
         setForm(emptyForm);

         await loadCertificates();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to save certificate."
         );
      } finally {
         setSaving(false);
      }
   };

   // ==========================================
   // DELETE CERTIFICATE
   // ==========================================

   const deleteCertificate = async (id: string) => {
      const confirmed = window.confirm(
         "Are you sure you want to delete this certificate?"
      );

      if (!confirmed) return;

      try {
         setError("");

         await certificateService.delete(id);

         setCertificates((prev) =>
            prev.filter((item) => item._id !== id)
         );

         if (preview?._id === id) {
            setPreview(null);
         }

         showSuccess("Certificate deleted successfully.");
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to delete certificate."
         );
      }
   };

   // ==========================================
   // UPDATE STATUS
   // ==========================================

   const changeStatus = async (
      certificate: Certificate,
      status: CertificateStatus
   ) => {
      try {
         setError("");

         await certificateService.updateStatus(
            certificate._id,
            status
         );

         await loadCertificates();

         showSuccess("Certificate status updated.");
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to update status."
         );
      }
   };

   // ==========================================
   // AUTO SLUG
   // ==========================================

   const updateTitle = (title: string) => {
      setForm((prev) => ({
         ...prev,
         title,
         slug: createSlug(title),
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
                  Achievements & Recognition
               </p>

               <h1 className="text-2xl font-bold sm:text-3xl">
                  Certificates Management
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Manage your company certificates and credentials.
               </p>
            </div>

            <div className="flex gap-2">
               <button
                  onClick={() => void loadCertificates()}
                  disabled={loading}
                  className="rounded-xl border border-[#49372b] p-3 text-[#e5bd88] hover:bg-[#302219] disabled:opacity-50"
                  title="Refresh"
               >
                  <RefreshCw
                     size={18}
                     className={loading ? "animate-spin" : ""}
                  />
               </button>

               <button
                  onClick={openAdd}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-semibold text-[#211914] transition hover:bg-[#e5bd88]"
               >
                  <Plus size={18} />
                  Add Certificate
               </button>
            </div>
         </div>

         {/* ALERTS */}

         {error && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
               <span>{error}</span>
               <button onClick={() => setError("")}>
                  <X size={17} />
               </button>
            </div>
         )}

         {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
               <CheckCircle2 size={18} />
               {success}
            </div>
         )}

         {/* STATS */}

         <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
               {
                  label: "Total Certificates",
                  value: certificates.length,
                  icon: Award,
                  color: "text-blue-400",
                  bg: "bg-blue-400/10",
               },
               {
                  label: "Published",
                  value: publishedCount,
                  icon: ShieldCheck,
                  color: "text-emerald-400",
                  bg: "bg-emerald-400/10",
               },
               {
                  label: "Draft",
                  value: draftCount,
                  icon: Clock3,
                  color: "text-amber-400",
                  bg: "bg-amber-400/10",
               },
               {
                  label: "Archived",
                  value: archivedCount,
                  icon: Star,
                  color: "text-red-400",
                  bg: "bg-red-400/10",
               },
            ].map((item, index) => (
               <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="rounded-2xl border border-[#38291f] bg-[#211914] p-5"
               >
                  <div className="flex items-center justify-between">
                     <div>
                        <p className="text-sm text-[#a99584]">
                           {item.label}
                        </p>
                        <h2 className="mt-2 text-3xl font-bold">
                           {item.value}
                        </h2>
                     </div>

                     <div className={`rounded-xl p-3 ${item.bg}`}>
                        <item.icon className={item.color} size={24} />
                     </div>
                  </div>
               </motion.div>
            ))}
         </div>

         {/* SEARCH AND FILTER */}

         <div className="flex flex-col gap-3 rounded-2xl border border-[#38291f] bg-[#211914] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
               <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8e7968]"
                  size={18}
               />

               <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search certificates..."
                  className={`${inputClass} pl-11`}
               />
            </div>

            <div className="flex flex-wrap gap-2">
               {(
                  ["all", "published", "draft", "archived"] as const
               ).map((item) => (
                  <button
                     key={item}
                     onClick={() => setFilter(item)}
                     className={`rounded-xl px-4 py-2 text-sm capitalize transition ${filter === item
                           ? "bg-[#c58b55] font-semibold text-[#211914]"
                           : "border border-[#49372b] text-[#bba997] hover:bg-[#302219]"
                        }`}
                  >
                     {item === "all" ? "All" : item}
                  </button>
               ))}
            </div>
         </div>

         {/* CERTIFICATE LIST */}

         {loading ? (
            <div className="rounded-2xl border border-[#38291f] bg-[#211914] py-20 text-center">
               <RefreshCw className="mx-auto mb-3 animate-spin text-[#c58b55]" size={32} />
               <p className="text-sm text-[#a99584]">
                  Loading certificates...
               </p>
            </div>
         ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#38291f] bg-[#211914] py-16 text-center">
               <Award className="mx-auto mb-3 text-[#c58b55]" size={42} />

               <h3 className="text-lg font-semibold">
                  No certificates found
               </h3>

               <p className="mt-1 text-sm text-[#a99584]">
                  Add a certificate or try another search.
               </p>
            </div>
         ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
               {filtered.map((certificate, index) => (
                  <motion.div
                     key={certificate._id}
                     initial={{ opacity: 0, y: 15 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.06 }}
                     className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]"
                  >
                     {/* IMAGE */}

                     <div className="relative flex min-h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-[#3b281b] via-[#2b1e16] to-[#17120f] p-6">
                        {certificate.imageUrl ? (
                           <img
                              src={certificate.imageUrl}
                              alt={certificate.title}
                              className="absolute inset-0 h-full w-full object-cover"
                           />
                        ) : (
                           <div className="relative text-center">
                              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#c58b55]/50 bg-[#c58b55]/10">
                                 <Award size={35} className="text-[#e5bd88]" />
                              </div>

                              <p className="text-xs font-semibold uppercase tracking-[3px] text-[#c58b55]">
                                 Certificate of Achievement
                              </p>

                              <h3 className="mt-2 text-xl font-bold">
                                 {certificate.title}
                              </h3>

                              <p className="mt-2 text-sm text-[#bba997]">
                                 {certificate.issuingOrganization}
                              </p>
                           </div>
                        )}

                        <span
                           className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[certificate.status]
                              }`}
                        >
                           {certificate.status}
                        </span>

                        {certificate.isFeatured && (
                           <span className="absolute bottom-4 left-4 flex items-center gap-1 rounded-full bg-[#c58b55] px-3 py-1 text-xs font-bold text-[#211914]">
                              <Star size={13} />
                              Featured
                           </span>
                        )}
                     </div>

                     {/* DETAILS */}

                     <div className="space-y-4 p-5">
                        <div>
                           <h3 className="text-lg font-bold">
                              {certificate.title}
                           </h3>

                           <p className="mt-1 text-sm text-[#c58b55]">
                              {certificate.issuingOrganization}
                           </p>

                           <p className="mt-1 text-xs text-[#8e7968]">
                              {certificate.category}
                           </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                           <div className="rounded-xl bg-[#17120f] p-3">
                              <p className="text-xs text-[#8e7968]">
                                 Certificate Number
                              </p>

                              <p className="mt-1 break-all font-medium text-[#e6d5c4]">
                                 {certificate.certificateNumber || "Not provided"}
                              </p>
                           </div>

                           <div className="rounded-xl bg-[#17120f] p-3">
                              <p className="text-xs text-[#8e7968]">
                                 Issue Date
                              </p>

                              <p className="mt-1 font-medium text-[#e6d5c4]">
                                 {formatDate(certificate.issueDate)}
                              </p>
                           </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                           {certificate.isVerified && (
                              <span className="flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400">
                                 <ShieldCheck size={13} />
                                 Verified
                              </span>
                           )}

                           {certificate.skills?.slice(0, 3).map((skill) => (
                              <span
                                 key={skill}
                                 className="rounded-lg bg-[#302219] px-2 py-1 text-xs text-[#cbb8a6]"
                              >
                                 {skill}
                              </span>
                           ))}
                        </div>

                        {/* ACTIONS */}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#49372b] pt-4">
                           <div className="flex gap-2">
                              <button
                                 onClick={() => setPreview(certificate)}
                                 title="Preview"
                                 className="rounded-lg bg-blue-500/10 p-2.5 text-blue-400 hover:bg-blue-500/20"
                              >
                                 <Eye size={17} />
                              </button>

                              <button
                                 onClick={() => openEdit(certificate)}
                                 title="Edit"
                                 className="rounded-lg bg-amber-500/10 p-2.5 text-amber-400 hover:bg-amber-500/20"
                              >
                                 <Pencil size={17} />
                              </button>

                              <button
                                 onClick={() => void deleteCertificate(certificate._id)}
                                 title="Delete"
                                 className="rounded-lg bg-red-500/10 p-2.5 text-red-400 hover:bg-red-500/20"
                              >
                                 <Trash2 size={17} />
                              </button>
                           </div>

                           <select
                              value={certificate.status}
                              onChange={(e) =>
                                 void changeStatus(
                                    certificate,
                                    e.target.value as CertificateStatus
                                 )
                              }
                              className="rounded-lg border border-[#49372b] bg-[#17120f] px-3 py-2 text-xs capitalize text-[#e5bd88] outline-none"
                           >
                              <option value="draft">Draft</option>
                              <option value="published">Published</option>
                              <option value="archived">Archived</option>
                           </select>

                           {certificate.credentialUrl && (
                              <a
                                 href={certificate.credentialUrl}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="flex items-center gap-2 text-xs text-[#e5bd88] hover:underline"
                              >
                                 Verify Certificate
                                 <ExternalLink size={14} />
                              </a>
                           )}
                        </div>
                     </div>
                  </motion.div>
               ))}
            </div>
         )}

         {/* ADD / EDIT MODAL */}

         {modal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
               <div className="my-auto max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#49372b] bg-[#211914] p-5 sm:p-7">

                  <div className="mb-6 flex items-center justify-between">
                     <div>
                        <h2 className="text-xl font-bold">
                           {editingId ? "Edit Certificate" : "Add Certificate"}
                        </h2>

                        <p className="mt-1 text-sm text-[#a99584]">
                           Enter certificate details.
                        </p>
                     </div>

                     <button
                        onClick={() => setModal(false)}
                        disabled={saving}
                        className="rounded-lg bg-[#302219] p-2 text-[#bba997]"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  <form onSubmit={saveCertificate} className="space-y-4">

                     <div className="grid gap-4 sm:grid-cols-2">

                        {/* TITLE */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Certificate Title *
                           </label>

                           <input
                              required
                              minLength={2}
                              maxLength={200}
                              className={inputClass}
                              placeholder="Certificate title"
                              value={form.title}
                              onChange={(e) => updateTitle(e.target.value)}
                           />
                        </div>

                        {/* SLUG */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Slug *
                           </label>

                           <input
                              required
                              className={inputClass}
                              placeholder="certificate-slug"
                              value={form.slug}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    slug: createSlug(e.target.value),
                                 })
                              }
                           />
                        </div>

                        {/* ORGANIZATION */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Issuing Organization *
                           </label>

                           <input
                              required
                              className={inputClass}
                              placeholder="Organization name"
                              value={form.issuingOrganization}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    issuingOrganization: e.target.value,
                                 })
                              }
                           />
                        </div>

                        {/* CATEGORY */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Category *
                           </label>

                           <input
                              required
                              className={inputClass}
                              placeholder="Development, Design, Marketing..."
                              value={form.category}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    category: e.target.value,
                                 })
                              }
                           />
                        </div>

                        {/* CERTIFICATE NUMBER */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Certificate Number
                           </label>

                           <input
                              className={inputClass}
                              placeholder="FC-2025-001"
                              value={form.certificateNumber}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    certificateNumber: e.target.value,
                                 })
                              }
                           />
                        </div>

                        {/* STATUS */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Status
                           </label>

                           <select
                              className={inputClass}
                              value={form.status}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    status: e.target.value as CertificateStatus,
                                 })
                              }
                           >
                              <option value="draft">Draft</option>
                              <option value="published">Published</option>
                              <option value="archived">Archived</option>
                           </select>
                        </div>

                        {/* ISSUE DATE */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Issue Date *
                           </label>

                           <input
                              required
                              type="date"
                              className={inputClass}
                              value={form.issueDate}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    issueDate: e.target.value,
                                 })
                              }
                           />
                        </div>

                        {/* EXPIRY DATE */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Expiry Date
                           </label>

                           <input
                              type="date"
                              className={inputClass}
                              value={form.expiryDate}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    expiryDate: e.target.value,
                                 })
                              }
                           />
                        </div>

                        {/* DISPLAY ORDER */}

                        <div>
                           <label className="mb-2 block text-sm text-[#cbb8a6]">
                              Display Order
                           </label>

                           <input
                              type="number"
                              min="0"
                              className={inputClass}
                              value={form.displayOrder}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    displayOrder: Number(e.target.value),
                                 })
                              }
                           />
                        </div>
                     </div>

                     {/* DESCRIPTION */}

                     <div>
                        <label className="mb-2 block text-sm text-[#cbb8a6]">
                           Description
                        </label>

                        <textarea
                           rows={3}
                           maxLength={3000}
                           className={inputClass}
                           placeholder="Certificate description..."
                           value={form.description}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 description: e.target.value,
                              })
                           }
                        />
                     </div>

                     {/* IMAGE URL */}

                     <div>
                        <label className="mb-2 block text-sm text-[#cbb8a6]">
                           Certificate Image URL *
                        </label>

                        <input
                           required
                           type="url"
                           className={inputClass}
                           placeholder="https://example.com/certificate.jpg"
                           value={form.imageUrl}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 imageUrl: e.target.value,
                              })
                           }
                        />

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Image URL required. File upload is not connected yet.
                        </p>
                     </div>

                     {/* CREDENTIAL URL */}

                     <div>
                        <label className="mb-2 block text-sm text-[#cbb8a6]">
                           Verification URL
                        </label>

                        <input
                           type="url"
                           className={inputClass}
                           placeholder="https://..."
                           value={form.credentialUrl}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 credentialUrl: e.target.value,
                              })
                           }
                        />
                     </div>

                     {/* SKILLS */}

                     <div>
                        <label className="mb-2 block text-sm text-[#cbb8a6]">
                           Skills
                        </label>

                        <input
                           className={inputClass}
                           placeholder="React, Node.js, UI Design"
                           value={form.skillsText}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 skillsText: e.target.value,
                              })
                           }
                        />

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Separate skills using commas.
                        </p>
                     </div>

                     {/* CHECKBOXES */}

                     <div className="flex flex-wrap gap-6 rounded-xl bg-[#17120f] p-4">
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#cbb8a6]">
                           <input
                              type="checkbox"
                              checked={form.isVerified}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    isVerified: e.target.checked,
                                 })
                              }
                              className="accent-[#c58b55]"
                           />
                           Verified Certificate
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#cbb8a6]">
                           <input
                              type="checkbox"
                              checked={form.isFeatured}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    isFeatured: e.target.checked,
                                 })
                              }
                              className="accent-[#c58b55]"
                           />
                           Featured Certificate
                        </label>
                     </div>

                     {/* FORM ACTIONS */}

                     <div className="flex justify-end gap-3 border-t border-[#49372b] pt-5">
                        <button
                           type="button"
                           disabled={saving}
                           onClick={() => setModal(false)}
                           className="rounded-xl border border-[#49372b] px-5 py-3 text-sm text-[#cbb8a6]"
                        >
                           Cancel
                        </button>

                        <button
                           type="submit"
                           disabled={saving}
                           className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                           {saving && (
                              <RefreshCw size={16} className="animate-spin" />
                           )}

                           {saving
                              ? "Saving..."
                              : editingId
                                 ? "Update Certificate"
                                 : "Save Certificate"}
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {/* PREVIEW MODAL */}

         {preview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
               <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#49372b] bg-[#211914]">

                  <div className="flex items-center justify-between border-b border-[#49372b] p-5">
                     <h2 className="font-bold">Certificate Preview</h2>

                     <button
                        onClick={() => setPreview(null)}
                        className="rounded-lg bg-[#302219] p-2 text-[#bba997]"
                     >
                        <X size={19} />
                     </button>
                  </div>

                  {preview.imageUrl && (
                     <img
                        src={preview.imageUrl}
                        alt={preview.title}
                        className="max-h-80 w-full bg-[#17120f] object-contain"
                     />
                  )}

                  <div className="space-y-3 p-5">
                     <h3 className="text-2xl font-bold">
                        {preview.title}
                     </h3>

                     <p className="text-[#c58b55]">
                        {preview.issuingOrganization}
                     </p>

                     <p className="text-sm text-[#bba997]">
                        {preview.description || "No description provided."}
                     </p>

                     <div className="space-y-2 border-t border-[#49372b] pt-4 text-sm text-[#bba997]">
                        <p>
                           <CalendarDays className="mr-2 inline" size={15} />
                           Issued: {formatDate(preview.issueDate)}
                        </p>

                        <p>
                           Expiry: {formatDate(preview.expiryDate)}
                        </p>

                        <p>
                           Certificate Number:{" "}
                           {preview.certificateNumber || "Not provided"}
                        </p>

                        <p className="capitalize">
                           Status: {preview.status}
                        </p>

                        <p>
                           Category: {preview.category}
                        </p>

                        {preview.skills?.length > 0 && (
                           <p>
                              Skills: {preview.skills.join(", ")}
                           </p>
                        )}

                        {preview.isVerified && (
                           <p className="text-emerald-400">
                              <ShieldCheck className="mr-1 inline" size={16} />
                              Verified Certificate
                           </p>
                        )}

                        {preview.credentialUrl && (
                           <a
                              href={preview.credentialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 pt-2 text-[#e5bd88] hover:underline"
                           >
                              Verify Online
                              <ExternalLink size={14} />
                           </a>
                        )}
                     </div>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}
