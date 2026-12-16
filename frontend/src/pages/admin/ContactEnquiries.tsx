
import {
   useCallback,
   useEffect,
   useMemo,
   useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
   AlertCircle,
   ArrowUpRight,
   BadgeCheck,
   BriefcaseBusiness,
   CalendarDays,
   Check,
   CheckCircle2,
   ChevronLeft,
   ChevronRight,
   Clock3,
   Eye,
   FileText,
   Filter,
   Inbox,
   LoaderCircle,
   Mail,
   Phone,
   RefreshCw,
   Search,
   Sparkles,
   Trash2,
   X,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const configuredApiUrl = (
   import.meta.env.VITE_API_URL || "http://localhost:5000"
).trim().replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api/v1")
   ? configuredApiUrl
   : `${configuredApiUrl}/api/v1`;

const CONTACT_API = `${API_BASE_URL}/contact`;

// ==========================================
// TYPES
// ==========================================

type EnquiryStatus =
   | "new"
   | "contacted"
   | "in_progress"
   | "converted"
   | "closed";

type StatusFilter = "all" | EnquiryStatus;

type ContactEnquiry = {
   _id: string;
   name: string;
   email: string;
   phone?: string;
   service: string;
   projectDetails: string;
   status: EnquiryStatus;
   ipAddress?: string;
   userAgent?: string;
   createdAt: string;
   updatedAt?: string;
};

type Pagination = {
   total: number;
   page: number;
   limit: number;
   pages: number;
};

type ListResponse = {
   success: boolean;
   message?: string;
   data?: {
      enquiries?: ContactEnquiry[];
      pagination?: Pagination;
   };
};

type UpdateResponse = {
   success: boolean;
   message?: string;
   data?: {
      enquiry?: ContactEnquiry;
   };
};

const PAGE_SIZE = 20;

const STATUS_OPTIONS: {
   value: EnquiryStatus;
   label: string;
}[] = [
      { value: "new", label: "New" },
      { value: "contacted", label: "Contacted" },
      { value: "in_progress", label: "In Progress" },
      { value: "converted", label: "Converted" },
      { value: "closed", label: "Closed" },
   ];

const STATUS_STYLES: Record<EnquiryStatus, string> = {
   new: "border-amber-400/20 bg-amber-400/10 text-amber-300",

   contacted:
      "border-sky-400/20 bg-sky-400/10 text-sky-300",

   in_progress:
      "border-violet-400/20 bg-violet-400/10 text-violet-300",

   converted:
      "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",

   closed:
      "border-slate-400/20 bg-slate-400/10 text-slate-300",
};

// ==========================================
// HELPERS
// ==========================================

function getAdminToken(): string {
   const keys = [
      "fc_access_token",
      "token",
   ];

   for (const key of keys) {
      const localToken = localStorage.getItem(key);

      if (localToken?.trim()) {
         return localToken.trim();
      }

      const sessionToken = sessionStorage.getItem(key);

      if (sessionToken?.trim()) {
         return sessionToken.trim();
      }
   }

   return "";
}

function formatDate(value?: string): string {
   if (!value) return "Not available";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) {
      return "Not available";
   }

   return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function formatDateTime(value?: string): string {
   if (!value) return "Not available";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) {
      return "Not available";
   }

   return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
   });
}

function getInitials(name: string): string {
   return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
}

function getStatusLabel(status: EnquiryStatus): string {
   return (
      STATUS_OPTIONS.find((item) => item.value === status)?.label ||
      status
   );
}

// ==========================================
// API REQUEST
// ==========================================

async function contactApi<T>(
   endpoint: string,
   options: RequestInit = {}
): Promise<T> {
   const token = getAdminToken();

   if (!token) {
      throw new Error(
         "Admin login session nahi mili. Please dobara login karein."
      );
   }

   const response = await fetch(`${CONTACT_API}${endpoint}`, {
      ...options,

      headers: {
         Accept: "application/json",
         Authorization: `Bearer ${token}`,

         ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),

         ...options.headers,
      },

      credentials: "include",
   });

   const data = await response.json().catch(() => ({}));

   if (!response.ok || data.success === false) {
      if (response.status === 401) {
         throw new Error("Session expired. Please login again.");
      }

      if (response.status === 403) {
         throw new Error("Admin access required.");
      }

      if (response.status === 404) {
         throw new Error(
            "Contact API route nahi mila. Backend route mounting check karein."
         );
      }

      throw new Error(
         data.message || "Server request failed."
      );
   }

   return data as T;
}

// ==========================================
// STATUS BADGE
// ==========================================

function StatusBadge({
   status,
}: {
   status: EnquiryStatus;
}) {
   return (
      <span
         className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${STATUS_STYLES[status]}`}
      >
         <span className="h-1.5 w-1.5 rounded-full bg-current" />
         {getStatusLabel(status)}
      </span>
   );
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
   label,
   value,
   icon: Icon,
   tone,
   description,
}: {
   label: string;
   value: number;
   icon: typeof Inbox;
   tone: string;
   description: string;
}) {
   return (
      <motion.div
         initial={{ opacity: 0, y: 15 }}
         animate={{ opacity: 1, y: 0 }}
         className="rounded-2xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#211914] p-5"
      >
         <div className="flex items-center justify-between">
            <div
               className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
            >
               <Icon size={21} />
            </div>

            <span className="text-xs font-semibold text-[#806b58]">
               CURRENT PAGE
            </span>
         </div>

         <p className="mt-5 text-sm font-medium text-[#a99582]">
            {label}
         </p>

         <p className="mt-1 text-3xl font-black text-[#f5ebdd]">
            {value}
         </p>

         <p className="mt-2 text-xs text-[#806b58]">
            {description}
         </p>
      </motion.div>
   );
}

// ==========================================
// EMPTY STATE
// ==========================================

function EmptyState({
   search,
}: {
   search: string;
}) {
   return (
      <div className="px-6 py-16 text-center">
         <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#493528] bg-[#302219] text-[#d5a36c]">
            <Inbox size={28} />
         </div>

         <h3 className="mt-5 text-lg font-bold text-[#f5ebdd]">
            No enquiries found
         </h3>

         <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8e7968]">
            {search
               ? "Try another name, email or service."
               : "New customer enquiries submitted through your website will appear here."}
         </p>
      </div>
   );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function ContactEnquiries() {
   const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);

   const [selectedEnquiry, setSelectedEnquiry] =
      useState<ContactEnquiry | null>(null);

   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [updating, setUpdating] = useState(false);
   const [deleting, setDeleting] = useState(false);
   const [deleteTarget, setDeleteTarget] = useState<ContactEnquiry | null>(null);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   const [search, setSearch] = useState("");
   const [debouncedSearch, setDebouncedSearch] = useState("");

   const [statusFilter, setStatusFilter] =
      useState<StatusFilter>("all");

   const [page, setPage] = useState(1);

   const [pagination, setPagination] = useState<Pagination>({
      total: 0,
      page: 1,
      limit: PAGE_SIZE,
      pages: 0,
   });

   const [newStatus, setNewStatus] =
      useState<EnquiryStatus>("new");

   // ==========================================
   // SEARCH DEBOUNCE
   // ==========================================

   useEffect(() => {
      const timer = window.setTimeout(() => {
         setDebouncedSearch(search.trim());
         setPage(1);
      }, 350);

      return () => window.clearTimeout(timer);
   }, [search]);

   // ==========================================
   // LOAD ENQUIRIES
   // ==========================================

   const loadEnquiries = useCallback(
      async (isRefresh = false) => {
         try {
            if (isRefresh) {
               setRefreshing(true);
            } else {
               setLoading(true);
            }

            setError("");
            setSuccess("");

            const params = new URLSearchParams({
               page: String(page),
               limit: String(PAGE_SIZE),
            });

            if (statusFilter !== "all") {
               params.set("status", statusFilter);
            }

            if (debouncedSearch) {
               params.set("search", debouncedSearch);
            }

            const result = await contactApi<ListResponse>(
               `/admin?${params.toString()}`
            );

            const rows = result.data?.enquiries || [];

            setEnquiries(rows);

            setPagination(
               result.data?.pagination || {
                  total: rows.length,
                  page,
                  limit: PAGE_SIZE,
                  pages: rows.length ? 1 : 0,
               }
            );

            setSelectedEnquiry((current) => {
               if (!current) return null;

               return (
                  rows.find((item) => item._id === current._id) ||
                  null
               );
            });
         } catch (err) {
            console.error("Contact enquiries load error:", err);

            setEnquiries([]);

            setError(
               err instanceof Error
                  ? err.message
                  : "Unable to load contact enquiries."
            );
         } finally {
            setLoading(false);
            setRefreshing(false);
         }
      },
      [page, statusFilter, debouncedSearch]
   );

   useEffect(() => {
      void loadEnquiries();
   }, [loadEnquiries]);

   // ==========================================
   // STATISTICS
   // These stats are for currently loaded page.
   // ==========================================

   const stats = useMemo(() => {
      return {
         total: enquiries.length,

         new: enquiries.filter(
            (item) => item.status === "new"
         ).length,

         inProgress: enquiries.filter(
            (item) => item.status === "in_progress"
         ).length,

         converted: enquiries.filter(
            (item) => item.status === "converted"
         ).length,
      };
   }, [enquiries]);

   // ==========================================
   // OPEN DETAILS
   // ==========================================

   function openEnquiry(enquiry: ContactEnquiry) {
      setSelectedEnquiry(enquiry);
      setNewStatus(enquiry.status);
      setSuccess("");
      setError("");
   }

   // ==========================================
   // UPDATE STATUS
   // ==========================================

   async function handleUpdateStatus() {
      if (!selectedEnquiry || updating) return;

      if (selectedEnquiry.status === newStatus) {
         setSuccess("This enquiry already has this status.");
         return;
      }

      try {
         setUpdating(true);
         setError("");
         setSuccess("");

         const result = await contactApi<UpdateResponse>(
            `/admin/${encodeURIComponent(selectedEnquiry._id)}/status`,
            {
               method: "PATCH",

               body: JSON.stringify({
                  status: newStatus,
               }),
            }
         );

         const updatedEnquiry = result.data?.enquiry || {
            ...selectedEnquiry,
            status: newStatus,
         };

         setEnquiries((previous) =>
            previous.map((item) =>
               item._id === updatedEnquiry._id
                  ? updatedEnquiry
                  : item
            )
         );

         setSelectedEnquiry(updatedEnquiry);

         setNewStatus(updatedEnquiry.status);

         setSuccess(
            result.message || "Enquiry status updated successfully."
         );
      } catch (err) {
         console.error("Contact status update error:", err);

         setError(
            err instanceof Error
               ? err.message
               : "Unable to update enquiry status."
         );
      } finally {
         setUpdating(false);
      }
   }

   // ==========================================
   // DELETE ENQUIRY (ADMIN ONLY)
   // DELETE /api/v1/contact/admin/:contactId
   // ==========================================

   async function handleDeleteEnquiry() {
      if (!deleteTarget || deleting) return;

      const target = deleteTarget;

      try {
         setDeleting(true);
         setError("");
         setSuccess("");

         const result = await contactApi<{
            success: boolean;
            message?: string;
         }>(`/admin/${encodeURIComponent(target._id)}`, {
            method: "DELETE",
         });

         // Remove the deleted enquiry from the current page immediately.
         setEnquiries((previous) =>
            previous.filter((item) => item._id !== target._id)
         );

         setPagination((previous) => {
            const total = Math.max(0, previous.total - 1);
            return {
               ...previous,
               total,
               pages: Math.ceil(total / previous.limit),
            };
         });

         if (selectedEnquiry?._id === target._id) {
            setSelectedEnquiry(null);
         }

         setDeleteTarget(null);
         setSuccess(result.message || `Enquiry from ${target.name} deleted successfully.`);

         // If the last record on a later page was deleted, go back one page.
         if (enquiries.length === 1 && page > 1) {
            setPage((current) => Math.max(1, current - 1));
         }
      } catch (err) {
         console.error("Delete contact enquiry error:", err);
         setError(
            err instanceof Error
               ? err.message
               : "Unable to delete contact enquiry."
         );
      } finally {
         setDeleting(false);
      }
   }

   // ==========================================
   // CLOSE MODAL
   // ==========================================

   function closeDetails() {
      setSelectedEnquiry(null);
      setError("");
      setSuccess("");
   }

   // ==========================================
   // RENDER
   // ==========================================

   return (
      <div className="relative min-h-screen overflow-hidden bg-[#17120f] p-4 text-[#f5ebdd] sm:p-6 lg:p-8">

         {/* BACKGROUND ATMOSPHERE */}

         <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#c58b55]/5 blur-[100px]" />

         <div className="pointer-events-none absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-[#c58b55]/5 blur-[100px]" />

         <div className="relative z-10 mx-auto max-w-[1600px] space-y-7">

            {/* =====================================
                HEADER
            ===================================== */}

            <motion.div
               initial={{ opacity: 0, y: 15 }}
               animate={{ opacity: 1, y: 0 }}
               className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center"
            >
               <div>
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-[#d5a36c]">
                     <Sparkles size={14} />
                     FACTORIALCUBE MANAGEMENT
                  </div>

                  <h1 className="text-3xl font-black tracking-tight text-[#f5ebdd] sm:text-4xl">
                     Contact{" "}
                     <span className="text-[#d5a36c]">
                        Enquiries
                     </span>
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-[#998777]">
                     Manage customer leads, review project requests
                     and keep track of every new business opportunity.
                  </p>
               </div>

               <button
                  type="button"
                  onClick={() => void loadEnquiries(true)}
                  disabled={loading || refreshing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#75563d]/60 bg-[#302219] px-5 py-3 text-sm font-bold text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#3b291e] disabled:cursor-not-allowed disabled:opacity-50"
               >
                  <RefreshCw
                     size={17}
                     className={
                        refreshing ? "animate-spin" : ""
                     }
                  />

                  {refreshing ? "Refreshing..." : "Refresh Enquiries"}
               </button>
            </motion.div>

            {/* =====================================
                ERROR MESSAGE
            ===================================== */}

            {success && !selectedEnquiry && !deleteTarget && (
               <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-300"
               >
                  <CheckCircle2 size={19} className="shrink-0" />
                  <p className="text-sm">{success}</p>
               </div>
            )}

            {error && !selectedEnquiry && (
               <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-300"
               >
                  <AlertCircle size={20} className="mt-0.5 shrink-0" />

                  <div className="flex-1">
                     <p className="text-sm font-bold">
                        Could not load enquiries
                     </p>

                     <p className="mt-1 text-sm text-red-300/80">
                        {error}
                     </p>
                  </div>

                  <button
                     type="button"
                     onClick={() => void loadEnquiries(true)}
                     className="text-xs font-bold underline"
                  >
                     Retry
                  </button>
               </div>
            )}

            {/* =====================================
                STATISTICS
            ===================================== */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

               <StatCard
                  label="Enquiries on page"
                  value={stats.total}
                  description="Currently loaded records"
                  icon={Inbox}
                  tone="bg-[#d5a36c]/10 text-[#d5a36c]"
               />

               <StatCard
                  label="New enquiries"
                  value={stats.new}
                  description="Awaiting first response"
                  icon={Sparkles}
                  tone="bg-amber-400/10 text-amber-300"
               />

               <StatCard
                  label="In progress"
                  value={stats.inProgress}
                  description="Currently being handled"
                  icon={Clock3}
                  tone="bg-violet-400/10 text-violet-300"
               />

               <StatCard
                  label="Converted leads"
                  value={stats.converted}
                  description="Successful conversions"
                  icon={BadgeCheck}
                  tone="bg-emerald-400/10 text-emerald-300"
               />

            </div>

            {/* =====================================
                FILTER PANEL
            ===================================== */}

            <section className="rounded-2xl border border-[#493528] bg-[#211914] p-4 sm:p-5">

               <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

                  {/* SEARCH */}

                  <div className="relative w-full xl:max-w-md">
                     <Search
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#806b58]"
                     />

                     <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, email, phone or service..."
                        className="w-full rounded-xl border border-[#493528] bg-[#17120f] py-3.5 pl-12 pr-4 text-sm text-[#f5ebdd] outline-none transition placeholder:text-[#705e50] focus:border-[#d5a36c]"
                     />
                  </div>

                  {/* FILTER */}

                  <div className="flex flex-wrap items-center gap-2">
                     <span className="mr-1 inline-flex items-center gap-2 text-xs font-bold text-[#806b58]">
                        <Filter size={15} />
                        STATUS
                     </span>

                     {[
                        { value: "all", label: "All" },
                        { value: "new", label: "New" },
                        { value: "contacted", label: "Contacted" },
                        { value: "in_progress", label: "In Progress" },
                        { value: "converted", label: "Converted" },
                        { value: "closed", label: "Closed" },
                     ].map((filter) => (
                        <button
                           key={filter.value}
                           type="button"
                           onClick={() => {
                              setStatusFilter(
                                 filter.value as StatusFilter
                              );
                              setPage(1);
                           }}
                           className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${statusFilter === filter.value
                              ? "border-[#d5a36c]/50 bg-[#d5a36c]/15 text-[#e5bd88]"
                              : "border-[#493528] bg-[#17120f] text-[#a99582] hover:border-[#75563d] hover:text-[#f5ebdd]"
                              }`}
                        >
                           {filter.label}
                        </button>
                     ))}
                  </div>

               </div>

               <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#493528]/70 pt-4 text-xs text-[#806b58]">
                  <span>
                     Showing{" "}
                     <strong className="text-[#d5a36c]">
                        {enquiries.length}
                     </strong>{" "}
                     records on this page
                  </span>

                  <span>
                     Matching records:{" "}
                     <strong className="text-[#d5a36c]">
                        {pagination.total}
                     </strong>
                  </span>
               </div>

            </section>

            {/* =====================================
                ENQUIRIES TABLE
            ===================================== */}

            <section className="overflow-hidden rounded-2xl border border-[#493528] bg-[#211914]">

               <div className="flex flex-col justify-between gap-3 border-b border-[#493528] px-5 py-5 sm:flex-row sm:items-center">

                  <div>
                     <h2 className="flex items-center gap-2 font-bold text-[#f5ebdd]">
                        <Inbox size={19} className="text-[#d5a36c]" />
                        Customer Enquiries
                     </h2>

                     <p className="mt-1 text-xs text-[#806b58]">
                        Real submissions from your website contact form
                     </p>
                  </div>

                  <span className="w-fit rounded-full border border-[#75563d]/50 bg-[#302219] px-3 py-1.5 text-xs font-bold text-[#d5a36c]">
                     {pagination.total} TOTAL MATCHES
                  </span>

               </div>

               {loading ? (
                  <div className="flex flex-col items-center justify-center py-20">
                     <LoaderCircle
                        size={36}
                        className="animate-spin text-[#d5a36c]"
                     />

                     <p className="mt-4 text-sm font-semibold text-[#998777]">
                        Loading customer enquiries...
                     </p>
                  </div>
               ) : enquiries.length === 0 ? (
                  <EmptyState search={search} />
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full min-w-[1050px]">

                        <thead className="border-b border-[#493528] bg-[#302219]/60">
                           <tr>
                              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Customer
                              </th>

                              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Phone
                              </th>

                              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Service
                              </th>

                              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Submitted
                              </th>

                              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Status
                              </th>

                              <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-[#806b58]">
                                 Action
                              </th>
                           </tr>
                        </thead>

                        <tbody className="divide-y divide-[#493528]/70">

                           {enquiries.map((enquiry, index) => (
                              <motion.tr
                                 key={enquiry._id}
                                 initial={{ opacity: 0, y: 8 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 transition={{ delay: index * 0.025 }}
                                 className="transition hover:bg-[#302219]/60"
                              >
                                 {/* CUSTOMER */}

                                 <td className="px-5 py-4">
                                    <div className="flex items-center gap-3">

                                       <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#75563d]/40 bg-gradient-to-br from-[#e5bd88]/20 to-[#a96d3e]/10 text-xs font-black text-[#e5bd88]">
                                          {getInitials(enquiry.name)}
                                       </div>

                                       <div className="min-w-0">
                                          <p className="truncate text-sm font-bold text-[#f5ebdd]">
                                             {enquiry.name}
                                          </p>

                                          <a
                                             href={`mailto:${encodeURIComponent(enquiry.email)}`}
                                             className="mt-1 block truncate text-xs text-[#998777] transition hover:text-[#d5a36c]"
                                          >
                                             {enquiry.email}
                                          </a>
                                       </div>

                                    </div>
                                 </td>

                                 {/* PHONE */}

                                 <td className="px-5 py-4">
                                    {enquiry.phone ? (
                                       <a
                                          href={`tel:${enquiry.phone.replace(/[^\d+]/g, "")}`}
                                          className="inline-flex items-center gap-2 text-sm text-[#d9cabb] transition hover:text-[#e5bd88]"
                                          title={`Call ${enquiry.name}`}
                                       >
                                          <Phone size={14} className="shrink-0 text-[#d5a36c]" />
                                          <span className="whitespace-nowrap">{enquiry.phone}</span>
                                       </a>
                                    ) : (
                                       <span className="text-xs text-[#806b58]">
                                          Not provided
                                       </span>
                                    )}
                                 </td>

                                 {/* SERVICE */}

                                 <td className="px-5 py-4">
                                    <div className="flex items-center gap-2 text-sm text-[#d9cabb]">
                                       <BriefcaseBusiness
                                          size={15}
                                          className="shrink-0 text-[#d5a36c]"
                                       />

                                       {enquiry.service}
                                    </div>
                                 </td>

                                 {/* DATE */}

                                 <td className="px-5 py-4">
                                    <div className="flex items-center gap-2 text-xs text-[#a99582]">
                                       <CalendarDays size={15} />

                                       {formatDate(enquiry.createdAt)}
                                    </div>
                                 </td>

                                 {/* STATUS */}

                                 <td className="px-5 py-4">
                                    <StatusBadge status={enquiry.status} />
                                 </td>

                                 {/* ACTION */}

                                 <td className="px-5 py-4 text-right">
                                    <div className="inline-flex items-center justify-end gap-2">
                                       <button
                                          type="button"
                                          onClick={() => openEnquiry(enquiry)}
                                          className="inline-flex items-center gap-2 rounded-lg border border-[#75563d]/50 bg-[#302219] px-3.5 py-2 text-xs font-bold text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#d5a36c]/10"
                                       >
                                          <Eye size={15} />
                                          View Details
                                          <ArrowUpRight size={13} />
                                       </button>

                                       <button
                                          type="button"
                                          onClick={() => setDeleteTarget(enquiry)}
                                          aria-label={`Delete enquiry from ${enquiry.name}`}
                                          title="Delete enquiry"
                                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300 transition hover:border-red-400/60 hover:bg-red-500/20 hover:text-red-200"
                                       >
                                          <Trash2 size={16} />
                                       </button>
                                    </div>
                                 </td>

                              </motion.tr>
                           ))}

                        </tbody>
                     </table>
                  </div>
               )}

               {/* =====================================
                   PAGINATION
               ===================================== */}

               {!loading && pagination.pages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#493528] px-5 py-4">

                     <p className="text-xs text-[#806b58]">
                        Page{" "}
                        <strong className="text-[#e5bd88]">
                           {pagination.page}
                        </strong>{" "}
                        of{" "}
                        <strong className="text-[#e5bd88]">
                           {pagination.pages}
                        </strong>
                     </p>

                     <div className="flex items-center gap-2">

                        <button
                           type="button"
                           disabled={page <= 1}
                           onClick={() => setPage((current) => current - 1)}
                           className="flex items-center gap-1 rounded-lg border border-[#493528] px-3 py-2 text-xs font-bold text-[#d9cabb] transition hover:bg-[#302219] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                           <ChevronLeft size={15} />
                           Previous
                        </button>

                        <button
                           type="button"
                           disabled={page >= pagination.pages}
                           onClick={() => setPage((current) => current + 1)}
                           className="flex items-center gap-1 rounded-lg border border-[#493528] px-3 py-2 text-xs font-bold text-[#d9cabb] transition hover:bg-[#302219] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                           Next
                           <ChevronRight size={15} />
                        </button>

                     </div>
                  </div>
               )}

            </section>

            {/* =====================================
                FOOTER
            ===================================== */}

            <footer className="flex flex-col justify-between gap-2 border-t border-[#493528]/70 pt-5 text-xs text-[#705e50] sm:flex-row">
               <p>
                  © {new Date().getFullYear()} FactorialCube.
                  All rights reserved.
               </p>

               <p className="flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  Contact Management
               </p>
            </footer>

         </div>

         {/* ==========================================
             ENQUIRY DETAILS MODAL
         ========================================== */}

         <AnimatePresence>
            {selectedEnquiry && (
               <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
                  onMouseDown={(e) => {
                     if (e.target === e.currentTarget) {
                        closeDetails();
                     }
                  }}
               >
                  <motion.div
                     initial={{ opacity: 0, y: 25, scale: 0.98 }}
                     animate={{ opacity: 1, y: 0, scale: 1 }}
                     exit={{ opacity: 0, y: 20, scale: 0.98 }}
                     className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-[#60432d] bg-[#211914] shadow-2xl shadow-black/50"
                  >

                     {/* MODAL HEADER */}

                     <div className="flex items-center justify-between border-b border-[#493528] bg-gradient-to-r from-[#38251b] to-[#211914] px-6 py-5">

                        <div>
                           <p className="text-[10px] font-bold tracking-[0.25em] text-[#d5a36c]">
                              CUSTOMER ENQUIRY
                           </p>

                           <h2 className="mt-1 text-xl font-black text-[#f5ebdd]">
                              Enquiry Details
                           </h2>
                        </div>

                        <button
                           type="button"
                           onClick={closeDetails}
                           aria-label="Close details"
                           className="rounded-xl border border-[#75563d]/50 p-2 text-[#a99582] transition hover:bg-white/5 hover:text-white"
                        >
                           <X size={20} />
                        </button>
                     </div>

                     <div className="max-h-[75vh] space-y-6 overflow-y-auto p-6">

                        {/* CUSTOMER PROFILE */}

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                           <div className="flex items-center gap-4">

                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-lg font-black text-[#17120f]">
                                 {getInitials(selectedEnquiry.name)}
                              </div>

                              <div className="min-w-0">
                                 <h3 className="text-lg font-bold text-[#f5ebdd]">
                                    {selectedEnquiry.name}
                                 </h3>

                                 <p className="mt-1 break-all text-xs text-[#998777]">
                                    {selectedEnquiry.email}
                                 </p>
                              </div>

                           </div>

                           <StatusBadge status={selectedEnquiry.status} />
                        </div>

                        {/* CONTACT ACTIONS */}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                           {selectedEnquiry.phone ? (
                              <a
                                 href={`tel:${selectedEnquiry.phone.replace(/[^\d+]/g, "")}`}
                                 className="flex items-center justify-center gap-2 rounded-xl border border-[#75563d]/60 bg-[#302219] px-4 py-3 text-sm font-bold text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#d5a36c]/10"
                              >
                                 <Phone size={17} />
                                 Call Customer
                                 <ArrowUpRight size={14} />
                              </a>
                           ) : (
                              <div
                                 title="This enquiry was submitted without a phone number."
                                 className="flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#493528] bg-[#302219]/50 px-4 py-3 text-sm font-bold text-[#806b58]"
                              >
                                 <Phone size={17} />
                                 Phone not provided
                              </div>
                           )}

                           <a
                              href={`mailto:${selectedEnquiry.email}`}
                              className="flex items-center justify-center gap-2 rounded-xl border border-[#75563d]/60 bg-[#302219] px-4 py-3 text-sm font-bold text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#d5a36c]/10"
                           >
                              <Mail size={17} />
                              Send Email
                              <ArrowUpRight size={14} />
                           </a>
                        </div>

                        {/* SERVICE */}

                        <div className="rounded-2xl border border-[#493528] bg-[#17120f] p-4">

                           <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#806b58]">
                              <BriefcaseBusiness size={15} />
                              Requested Service
                           </div>

                           <p className="mt-3 text-base font-bold text-[#e5bd88]">
                              {selectedEnquiry.service}
                           </p>

                        </div>

                        {/* PROJECT DESCRIPTION */}

                        <div className="rounded-2xl border border-[#493528] bg-[#17120f] p-4">

                           <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#806b58]">
                              <FileText size={15} />
                              Project Details
                           </div>

                           <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#d9cabb]">
                              {selectedEnquiry.projectDetails}
                           </p>

                        </div>

                        {/* SUBMISSION DETAILS */}

                        <div className="grid gap-3 sm:grid-cols-2">

                           <div className="rounded-xl border border-[#493528] bg-[#302219]/50 p-4">
                              <p className="text-xs text-[#806b58]">
                                 Submitted On
                              </p>

                              <p className="mt-2 text-sm font-semibold text-[#d9cabb]">
                                 {formatDateTime(selectedEnquiry.createdAt)}
                              </p>
                           </div>

                           <div className="rounded-xl border border-[#493528] bg-[#302219]/50 p-4">
                              <p className="text-xs text-[#806b58]">
                                 Last Updated
                              </p>

                              <p className="mt-2 text-sm font-semibold text-[#d9cabb]">
                                 {formatDateTime(
                                    selectedEnquiry.updatedAt ||
                                    selectedEnquiry.createdAt
                                 )}
                              </p>
                           </div>

                        </div>

                        {/* STATUS UPDATE */}

                        <div className="rounded-2xl border border-[#75563d]/50 bg-gradient-to-br from-[#38251b] to-[#211914] p-5">

                           <div className="flex items-center gap-2">
                              <RefreshCw
                                 size={17}
                                 className="text-[#d5a36c]"
                              />

                              <h3 className="text-sm font-bold text-[#f5ebdd]">
                                 Update Enquiry Status
                              </h3>
                           </div>

                           <p className="mt-1 text-xs leading-5 text-[#998777]">
                              Change the status to track this lead.
                              Your update will be saved to MongoDB.
                           </p>

                           <select
                              value={newStatus}
                              onChange={(e) =>
                                 setNewStatus(
                                    e.target.value as EnquiryStatus
                                 )
                              }
                              className="mt-4 w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] px-4 py-3 text-sm text-[#f5ebdd] outline-none focus:border-[#d5a36c]"
                           >
                              {STATUS_OPTIONS.map((item) => (
                                 <option
                                    key={item.value}
                                    value={item.value}
                                 >
                                    {item.label}
                                 </option>
                              ))}
                           </select>

                           <button
                              type="button"
                              onClick={handleUpdateStatus}
                              disabled={
                                 updating ||
                                 newStatus === selectedEnquiry.status
                              }
                              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] py-3 font-bold text-[#17120f] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                           >
                              {updating ? (
                                 <>
                                    <LoaderCircle
                                       size={17}
                                       className="animate-spin"
                                    />
                                    Saving Changes...
                                 </>
                              ) : (
                                 <>
                                    <Check size={18} />
                                    Save Status
                                 </>
                              )}
                           </button>

                        </div>

                        {/* MODAL FEEDBACK */}

                        {success && (
                           <div
                              role="status"
                              className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300"
                           >
                              <CheckCircle2 size={18} className="shrink-0" />
                              {success}
                           </div>
                        )}

                        {error && (
                           <div
                              role="alert"
                              className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
                           >
                              <AlertCircle size={18} className="shrink-0" />
                              {error}
                           </div>
                        )}

                     </div>

                     {/* MODAL FOOTER */}

                     <div className="flex flex-col-reverse gap-3 border-t border-[#493528] px-6 py-4 sm:flex-row">
                        <button
                           type="button"
                           onClick={closeDetails}
                           className="flex-1 rounded-xl border border-[#75563d]/50 py-3 text-sm font-bold text-[#d9cabb] transition hover:bg-[#302219]"
                        >
                           Close Details
                        </button>

                        <button
                           type="button"
                           onClick={() => setDeleteTarget(selectedEnquiry)}
                           className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-3 text-sm font-bold text-red-300 transition hover:border-red-400/60 hover:bg-red-500/20"
                        >
                           <Trash2 size={16} />
                           Delete Enquiry
                        </button>
                     </div>

                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>

         {/* ==========================================
             DELETE CONFIRMATION DIALOG
         ========================================== */}

         <AnimatePresence>
            {deleteTarget && (
               <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                  onMouseDown={(event) => {
                     if (event.target === event.currentTarget && !deleting) {
                        setDeleteTarget(null);
                     }
                  }}
               >
                  <motion.div
                     role="alertdialog"
                     aria-modal="true"
                     aria-labelledby="delete-enquiry-title"
                     aria-describedby="delete-enquiry-description"
                     initial={{ opacity: 0, y: 20, scale: 0.97 }}
                     animate={{ opacity: 1, y: 0, scale: 1 }}
                     exit={{ opacity: 0, y: 15, scale: 0.97 }}
                     className="w-full max-w-md rounded-3xl border border-red-500/25 bg-[#211914] p-6 shadow-2xl shadow-black/60"
                  >
                     <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-300">
                        <Trash2 size={22} />
                     </div>

                     <h2
                        id="delete-enquiry-title"
                        className="mt-5 text-xl font-black text-[#f5ebdd]"
                     >
                        Delete this enquiry?
                     </h2>

                     <p
                        id="delete-enquiry-description"
                        className="mt-3 text-sm leading-6 text-[#a99582]"
                     >
                        You are about to permanently delete the enquiry from{" "}
                        <span className="font-bold text-[#f5ebdd]">
                           {deleteTarget.name}
                        </span>. This action cannot be undone.
                     </p>

                     <div className="mt-5 rounded-xl border border-[#493528] bg-[#17120f] p-4">
                        <p className="truncate text-sm font-semibold text-[#e5bd88]">
                           {deleteTarget.email}
                        </p>
                        {deleteTarget.phone && (
                           <p className="mt-1 text-xs text-[#998777]">
                              {deleteTarget.phone}
                           </p>
                        )}
                     </div>

                     {error && (
                        <div
                           role="alert"
                           className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
                        >
                           <AlertCircle size={17} className="mt-0.5 shrink-0" />
                           <span>{error}</span>
                        </div>
                     )}

                     <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                        <button
                           type="button"
                           disabled={deleting}
                           onClick={() => setDeleteTarget(null)}
                           className="flex-1 rounded-xl border border-[#75563d]/50 py-3 text-sm font-bold text-[#d9cabb] transition hover:bg-[#302219] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                           Cancel
                        </button>

                        <button
                           type="button"
                           disabled={deleting}
                           onClick={() => void handleDeleteEnquiry()}
                           className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/15 py-3 text-sm font-bold text-red-200 transition hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                           {deleting ? (
                              <>
                                 <LoaderCircle size={17} className="animate-spin" />
                                 Deleting...
                              </>
                           ) : (
                              <>
                                 <Trash2 size={16} />
                                 Delete Permanently
                              </>
                           )}
                        </button>
                     </div>
                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>

      </div>
   );
}



