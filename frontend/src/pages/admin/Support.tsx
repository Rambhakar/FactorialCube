
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
   Search,
   RefreshCw,
   MessageSquare,
   Clock,
   CheckCircle2,
   AlertCircle,
   AlertTriangle,
   X,
   Send,
   User,
   Mail,
   Calendar,
   Tag,
   Filter,
   ChevronRight,
   Headphones,
   Loader2,
   ArrowUpRight,
   CircleDot,
   UserCheck,
   Hash,
   ExternalLink,
} from "lucide-react";

// ======================================================
// TYPES
// ======================================================

type SupportStatus =
   | "open"
   | "in_progress"
   | "waiting_for_client"
   | "resolved"
   | "closed";

type SupportPriority = "low" | "medium" | "high" | "urgent";

type SupportCategory =
   | "general"
   | "technical"
   | "billing"
   | "project"
   | "website"
   | "other";

interface SupportUser {
   _id: string;
   firstName?: string;
   lastName?: string;
   email?: string;
   companyName?: string;
   role?: string;
}

interface SupportMessage {
   _id: string;
   sender: SupportUser | string;
   senderRole: "admin" | "client";
   message: string;
   attachments?: string[];
   createdAt: string;
}

interface SupportTicket {
   _id: string;
   ticketNumber: string;
   client: SupportUser | string;
   subject: string;
   description: string;
   category: SupportCategory;
   priority: SupportPriority;
   status: SupportStatus;
   messages: SupportMessage[];
   assignedTo?: SupportUser | string | null;
   resolvedAt?: string | null;
   closedAt?: string | null;
   lastMessageAt: string;
   createdAt: string;
   updatedAt: string;
}

interface Pagination {
   total: number;
   page: number;
   limit: number;
   totalPages: number;
}

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data?: T;
}

interface TicketListData {
   tickets: SupportTicket[];
   pagination: Pagination;
}

// ======================================================
// API CONFIGURATION
// ======================================================

const API_BASE =
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

async function apiRequest<T>(
   endpoint: string,
   options: RequestInit = {}
): Promise<ApiResponse<T>> {
   const token = localStorage.getItem("fc_access_token");

   const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
         "Content-Type": "application/json",
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
         ...options.headers,
      },
   });

   const result = await response.json().catch(() => ({
      success: false,
      message: "Invalid server response.",
   }));

   if (!response.ok || result.success === false) {
      throw new Error(result.message || "Something went wrong.");
   }

   return result as ApiResponse<T>;
}

// ======================================================
// HELPERS
// ======================================================

const statuses: SupportStatus[] = [
   "open",
   "in_progress",
   "waiting_for_client",
   "resolved",
   "closed",
];

const priorities: SupportPriority[] = [
   "low",
   "medium",
   "high",
   "urgent",
];

const categories: SupportCategory[] = [
   "general",
   "technical",
   "billing",
   "project",
   "website",
   "other",
];

function getUserName(user?: SupportUser | string | null) {
   if (!user) return "Unknown User";
   if (typeof user === "string") return "User";

   const name = `${user.firstName || ""} ${user.lastName || ""}`.trim();
   return name || user.email || "Unknown User";
}

function getUserEmail(user?: SupportUser | string | null) {
   if (!user || typeof user === "string") return "";
   return user.email || "";
}

function formatDate(date?: string) {
   if (!date) return "N/A";

   const parsed = new Date(date);
   if (Number.isNaN(parsed.getTime())) return "N/A";

   return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function formatDateTime(date?: string) {
   if (!date) return "N/A";

   const parsed = new Date(date);
   if (Number.isNaN(parsed.getTime())) return "N/A";

   return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
   });
}

function statusLabel(status: SupportStatus) {
   const labels: Record<SupportStatus, string> = {
      open: "Open",
      in_progress: "In Progress",
      waiting_for_client: "Waiting for Client",
      resolved: "Resolved",
      closed: "Closed",
   };

   return labels[status];
}

function priorityLabel(priority: SupportPriority) {
   return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function statusStyle(status: SupportStatus) {
   const styles: Record<SupportStatus, string> = {
      open: "bg-blue-500/10 text-blue-400 border-blue-500/20",
      in_progress: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      waiting_for_client:
         "bg-purple-500/10 text-purple-400 border-purple-500/20",
      resolved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      closed: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
   };

   return styles[status];
}

function priorityStyle(priority: SupportPriority) {
   const styles: Record<SupportPriority, string> = {
      low: "text-zinc-400 bg-zinc-500/10",
      medium: "text-blue-400 bg-blue-500/10",
      high: "text-orange-400 bg-orange-500/10",
      urgent: "text-red-400 bg-red-500/10",
   };

   return styles[priority];
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function Support() {
   const [tickets, setTickets] = useState<SupportTicket[]>([]);
   const [pagination, setPagination] = useState<Pagination>({
      total: 0,
      page: 1,
      limit: 100,
      totalPages: 1,
   });

   const [selectedTicket, setSelectedTicket] =
      useState<SupportTicket | null>(null);

   const [search, setSearch] = useState("");
   const [statusFilter, setStatusFilter] = useState("all");
   const [priorityFilter, setPriorityFilter] = useState("all");

   const [loading, setLoading] = useState(true);
   const [detailLoading, setDetailLoading] = useState(false);
   const [replyLoading, setReplyLoading] = useState(false);
   const [actionLoading, setActionLoading] = useState(false);

   const [reply, setReply] = useState("");
   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   // ------------------------------------------------------
   // LOAD TICKETS
   // ------------------------------------------------------

   const loadTickets = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const params = new URLSearchParams({
            page: String(pagination.page),
            limit: String(pagination.limit),
         });

         if (statusFilter !== "all") {
            params.set("status", statusFilter);
         }

         if (priorityFilter !== "all") {
            params.set("priority", priorityFilter);
         }

         const response = await apiRequest<TicketListData>(
            `/support/admin?${params.toString()}`
         );

         const data = response.data;

         setTickets(data?.tickets || []);

         if (data?.pagination) {
            setPagination(data.pagination);
         }
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to load support tickets."
         );
      } finally {
         setLoading(false);
      }
   }, [pagination.page, pagination.limit, statusFilter, priorityFilter]);

   useEffect(() => {
      loadTickets();
   }, [loadTickets]);

   // ------------------------------------------------------
   // LOAD SINGLE TICKET
   // ------------------------------------------------------

   const openTicket = async (ticketId: string) => {
      setSelectedTicket(null);
      setDetailLoading(true);
      setReply("");
      setError("");

      try {
         const response = await apiRequest<{ ticket: SupportTicket }>(
            `/support/admin/${ticketId}`
         );

         if (response.data?.ticket) {
            setSelectedTicket(response.data.ticket);
         }
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to load ticket details."
         );
      } finally {
         setDetailLoading(false);
      }
   };

   // ------------------------------------------------------
   // SEND REPLY
   // ------------------------------------------------------

   const sendReply = async () => {
      if (!selectedTicket || !reply.trim()) return;

      setReplyLoading(true);
      setError("");
      setSuccess("");

      try {
         const response = await apiRequest<{ ticket: SupportTicket }>(
            `/support/${selectedTicket._id}/reply`,
            {
               method: "POST",
               body: JSON.stringify({
                  message: reply.trim(),
                  attachments: [],
               }),
            }
         );

         if (response.data?.ticket) {
            setSelectedTicket(response.data.ticket);
         }

         setReply("");
         setSuccess("Reply sent successfully.");
         await loadTickets();
      } catch (err) {
         setError(err instanceof Error ? err.message : "Unable to send reply.");
      } finally {
         setReplyLoading(false);
      }
   };

   // ------------------------------------------------------
   // UPDATE STATUS
   // ------------------------------------------------------

   const changeStatus = async (status: SupportStatus) => {
      if (!selectedTicket) return;

      setActionLoading(true);
      setError("");
      setSuccess("");

      try {
         const response = await apiRequest<{ ticket: SupportTicket }>(
            `/support/admin/${selectedTicket._id}/status`,
            {
               method: "PATCH",
               body: JSON.stringify({ status }),
            }
         );

         if (response.data?.ticket) {
            setSelectedTicket((previous) =>
               previous
                  ? { ...previous, ...response.data!.ticket }
                  : response.data!.ticket
            );
         }

         setSuccess("Ticket status updated.");
         await loadTickets();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to update ticket status."
         );
      } finally {
         setActionLoading(false);
      }
   };

   // ------------------------------------------------------
   // UPDATE PRIORITY
   // ------------------------------------------------------

   const changePriority = async (priority: SupportPriority) => {
      if (!selectedTicket) return;

      setActionLoading(true);
      setError("");
      setSuccess("");

      try {
         const response = await apiRequest<{ ticket: SupportTicket }>(
            `/support/admin/${selectedTicket._id}/priority`,
            {
               method: "PATCH",
               body: JSON.stringify({ priority }),
            }
         );

         if (response.data?.ticket) {
            setSelectedTicket((previous) =>
               previous
                  ? { ...previous, ...response.data!.ticket }
                  : response.data!.ticket
            );
         }

         setSuccess("Ticket priority updated.");
         await loadTickets();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to update priority."
         );
      } finally {
         setActionLoading(false);
      }
   };

   // ------------------------------------------------------
   // ASSIGN TICKET
   // ------------------------------------------------------

   const assignTicketToAdmin = async () => {
      if (!selectedTicket) return;

      const adminId = window.prompt(
         "Enter the MongoDB ObjectId of the admin to assign this ticket:"
      );

      if (!adminId?.trim()) return;

      setActionLoading(true);
      setError("");
      setSuccess("");

      try {
         const response = await apiRequest<{ ticket: SupportTicket }>(
            `/support/admin/${selectedTicket._id}/assign`,
            {
               method: "PATCH",
               body: JSON.stringify({ adminId: adminId.trim() }),
            }
         );

         if (response.data?.ticket) {
            setSelectedTicket(response.data.ticket);
         }

         setSuccess("Ticket assigned successfully.");
         await loadTickets();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to assign ticket."
         );
      } finally {
         setActionLoading(false);
      }
   };

   // ------------------------------------------------------
   // SEARCH
   // ------------------------------------------------------

   const filteredTickets = useMemo(() => {
      const query = search.toLowerCase().trim();

      if (!query) return tickets;

      return tickets.filter((ticket) => {
         const clientName = getUserName(ticket.client).toLowerCase();
         const clientEmail = getUserEmail(ticket.client).toLowerCase();

         return (
            ticket.ticketNumber.toLowerCase().includes(query) ||
            ticket.subject.toLowerCase().includes(query) ||
            clientName.includes(query) ||
            clientEmail.includes(query)
         );
      });
   }, [tickets, search]);

   // ------------------------------------------------------
   // STATS
   // ------------------------------------------------------

   const stats = useMemo(
      () => [
         {
            label: "Total Tickets",
            value: pagination.total,
            icon: MessageSquare,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
         },
         {
            label: "Open Tickets",
            value: tickets.filter((ticket) => ticket.status === "open").length,
            icon: CircleDot,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
         },
         {
            label: "In Progress",
            value: tickets.filter((ticket) => ticket.status === "in_progress")
               .length,
            icon: Clock,
            color: "text-purple-400",
            bg: "bg-purple-500/10",
         },
         {
            label: "Resolved",
            value: tickets.filter((ticket) => ticket.status === "resolved").length,
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
         },
      ],
      [tickets, pagination.total]
   );

   // ======================================================
   // UI
   // ======================================================

   return (
      <div className="min-h-screen bg-[#0c0c0e] text-white p-4 sm:p-6 lg:p-8">
         <div className="mx-auto max-w-[1600px] space-y-7">

            {/* HEADER */}

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
               <div>
                  <div className="mb-2 flex items-center gap-2 text-sm text-amber-400">
                     <Headphones size={16} />
                     <span className="font-medium tracking-wider">
                        FACTORIALCUBE SUPPORT
                     </span>
                  </div>

                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                     Support Center
                  </h1>

                  <p className="mt-2 text-sm text-zinc-400">
                     Manage client queries, support tickets and conversations.
                  </p>
               </div>

               <button
                  onClick={loadTickets}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium transition hover:bg-white/[0.08] disabled:opacity-50"
               >
                  <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                  Refresh Tickets
               </button>
            </div>

            {/* NOTIFICATIONS */}

            <AnimatePresence>
               {error && (
                  <motion.div
                     initial={{ opacity: 0, y: -8 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0 }}
                     className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                  >
                     <span className="flex items-center gap-2">
                        <AlertCircle size={17} />
                        {error}
                     </span>
                     <button onClick={() => setError("")}>
                        <X size={17} />
                     </button>
                  </motion.div>
               )}

               {success && (
                  <motion.div
                     initial={{ opacity: 0, y: -8 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0 }}
                     className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
                  >
                     <span className="flex items-center gap-2">
                        <CheckCircle2 size={17} />
                        {success}
                     </span>
                     <button onClick={() => setSuccess("")}>
                        <X size={17} />
                     </button>
                  </motion.div>
               )}
            </AnimatePresence>

            {/* STATS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
               {stats.map((stat, index) => {
                  const Icon = stat.icon;

                  return (
                     <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.07 }}
                        className="rounded-2xl border border-white/[0.07] bg-[#151518] p-5"
                     >
                        <div className="flex items-center justify-between">
                           <div>
                              <p className="text-sm text-zinc-400">{stat.label}</p>
                              <h2 className="mt-3 text-3xl font-bold tabular-nums">
                                 {stat.value}
                              </h2>
                           </div>

                           <div className={`rounded-xl p-3 ${stat.bg}`}>
                              <Icon className={stat.color} size={23} />
                           </div>
                        </div>
                     </motion.div>
                  );
               })}
            </div>

            {/* FILTERS */}

            <div className="rounded-2xl border border-white/[0.07] bg-[#151518] p-4 sm:p-5">
               <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                  <Filter size={17} className="text-amber-400" />
                  Filter Support Tickets
               </div>

               <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="relative">
                     <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                     />
                     <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search ticket, client, email..."
                        className="w-full rounded-xl border border-white/10 bg-[#0e0e10] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-zinc-600 focus:border-amber-500/50"
                     />
                  </div>

                  <select
                     value={statusFilter}
                     onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPagination((previous) => ({ ...previous, page: 1 }));
                     }}
                     className="rounded-xl border border-white/10 bg-[#0e0e10] px-4 py-3 text-sm text-zinc-300 outline-none focus:border-amber-500/50"
                  >
                     <option value="all">All Statuses</option>
                     {statuses.map((status) => (
                        <option key={status} value={status}>
                           {statusLabel(status)}
                        </option>
                     ))}
                  </select>

                  <select
                     value={priorityFilter}
                     onChange={(e) => {
                        setPriorityFilter(e.target.value);
                        setPagination((previous) => ({ ...previous, page: 1 }));
                     }}
                     className="rounded-xl border border-white/10 bg-[#0e0e10] px-4 py-3 text-sm text-zinc-300 outline-none focus:border-amber-500/50"
                  >
                     <option value="all">All Priorities</option>
                     {priorities.map((priority) => (
                        <option key={priority} value={priority}>
                           {priorityLabel(priority)}
                        </option>
                     ))}
                  </select>
               </div>
            </div>

            {/* TICKET TABLE */}

            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151518]">
               <div className="flex flex-col gap-2 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                     <h2 className="text-lg font-semibold">All Support Tickets</h2>
                     <p className="mt-1 text-xs text-zinc-500">
                        Showing {filteredTickets.length} of {pagination.total} tickets
                        on this page
                     </p>
                  </div>

                  <span className="w-fit rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400">
                     Live API Data
                  </span>
               </div>

               {loading ? (
                  <div className="flex min-h-[300px] items-center justify-center">
                     <div className="text-center">
                        <Loader2
                           size={30}
                           className="mx-auto animate-spin text-amber-400"
                        />
                        <p className="mt-3 text-sm text-zinc-500">
                           Loading support tickets...
                        </p>
                     </div>
                  </div>
               ) : filteredTickets.length === 0 ? (
                  <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
                     <div className="rounded-2xl bg-white/[0.04] p-5">
                        <MessageSquare size={32} className="text-zinc-500" />
                     </div>
                     <h3 className="mt-4 text-lg font-semibold">
                        No tickets found
                     </h3>
                     <p className="mt-2 max-w-sm text-sm text-zinc-500">
                        There are no support tickets matching your current filters.
                     </p>
                  </div>
               ) : (
                  <>
                     <div className="overflow-x-auto">
                        <table className="w-full min-w-[950px] text-left">
                           <thead>
                              <tr className="border-b border-white/[0.06] text-xs uppercase tracking-wider text-zinc-500">
                                 <th className="px-5 py-4 font-medium">Ticket</th>
                                 <th className="px-5 py-4 font-medium">Client</th>
                                 <th className="px-5 py-4 font-medium">Category</th>
                                 <th className="px-5 py-4 font-medium">Priority</th>
                                 <th className="px-5 py-4 font-medium">Status</th>
                                 <th className="px-5 py-4 font-medium">Last Activity</th>
                                 <th className="px-5 py-4 text-right font-medium">
                                    Action
                                 </th>
                              </tr>
                           </thead>

                           <tbody className="divide-y divide-white/[0.05]">
                              {filteredTickets.map((ticket, index) => (
                                 <motion.tr
                                    key={ticket._id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: index * 0.025 }}
                                    className="transition hover:bg-white/[0.025]"
                                 >
                                    <td className="px-5 py-4">
                                       <p className="font-semibold text-amber-400">
                                          {ticket.ticketNumber}
                                       </p>
                                       <p className="mt-1 max-w-[220px] truncate text-sm text-white">
                                          {ticket.subject}
                                       </p>
                                    </td>

                                    <td className="px-5 py-4">
                                       <p className="text-sm font-medium">
                                          {getUserName(ticket.client)}
                                       </p>
                                       <p className="mt-1 text-xs text-zinc-500">
                                          {getUserEmail(ticket.client) || "Email unavailable"}
                                       </p>
                                    </td>

                                    <td className="px-5 py-4">
                                       <span className="rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-xs capitalize text-zinc-300">
                                          {ticket.category}
                                       </span>
                                    </td>

                                    <td className="px-5 py-4">
                                       <span
                                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${priorityStyle(ticket.priority)}`}
                                       >
                                          {ticket.priority === "urgent" && (
                                             <AlertTriangle size={13} />
                                          )}
                                          {priorityLabel(ticket.priority)}
                                       </span>
                                    </td>

                                    <td className="px-5 py-4">
                                       <span
                                          className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium ${statusStyle(ticket.status)}`}
                                       >
                                          {statusLabel(ticket.status)}
                                       </span>
                                    </td>

                                    <td className="px-5 py-4 text-xs text-zinc-400">
                                       {formatDate(ticket.lastMessageAt)}
                                    </td>

                                    <td className="px-5 py-4 text-right">
                                       <button
                                          onClick={() => openTicket(ticket._id)}
                                          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-400"
                                       >
                                          View Details
                                          <ArrowUpRight size={14} />
                                       </button>
                                    </td>
                                 </motion.tr>
                              ))}
                           </tbody>
                        </table>
                     </div>

                     {/* PAGINATION */}

                     <div className="flex flex-col gap-3 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-zinc-500">
                           Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                        </p>

                        <div className="flex items-center gap-2">
                           <button
                              disabled={pagination.page <= 1 || loading}
                              onClick={() =>
                                 setPagination((previous) => ({
                                    ...previous,
                                    page: previous.page - 1,
                                 }))
                              }
                              className="rounded-lg border border-white/10 px-4 py-2 text-xs text-zinc-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                           >
                              Previous
                           </button>

                           <button
                              disabled={
                                 pagination.page >= pagination.totalPages || loading
                              }
                              onClick={() =>
                                 setPagination((previous) => ({
                                    ...previous,
                                    page: previous.page + 1,
                                 }))
                              }
                              className="rounded-lg border border-white/10 px-4 py-2 text-xs text-zinc-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                           >
                              Next
                           </button>
                        </div>
                     </div>
                  </>
               )}
            </div>

            {/* FOOTER NOTE */}

            <div className="flex items-center justify-center gap-2 pb-4 text-xs text-zinc-600">
               <Headphones size={14} />
               FactorialCube Support Management
            </div>
         </div>

         {/* =================================================
          TICKET DETAIL MODAL
      ================================================= */}

         <AnimatePresence>
            {(selectedTicket || detailLoading) && (
               <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
                  onClick={() => {
                     if (!detailLoading) setSelectedTicket(null);
                  }}
               >
                  <motion.div
                     initial={{ opacity: 0, y: 20, scale: 0.98 }}
                     animate={{ opacity: 1, y: 0, scale: 1 }}
                     exit={{ opacity: 0, y: 20, scale: 0.98 }}
                     onClick={(e) => e.stopPropagation()}
                     className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151518] shadow-2xl"
                  >
                     {detailLoading || !selectedTicket ? (
                        <div className="flex min-h-[400px] items-center justify-center">
                           <Loader2
                              size={32}
                              className="animate-spin text-amber-400"
                           />
                        </div>
                     ) : (
                        <>
                           {/* MODAL HEADER */}

                           <div className="flex items-start justify-between border-b border-white/[0.08] p-5 sm:p-6">
                              <div className="min-w-0">
                                 <div className="mb-2 flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-amber-400">
                                       {selectedTicket.ticketNumber}
                                    </span>

                                    <span
                                       className={`rounded-lg border px-2 py-1 text-[10px] font-medium ${statusStyle(selectedTicket.status)}`}
                                    >
                                       {statusLabel(selectedTicket.status)}
                                    </span>
                                 </div>

                                 <h2 className="break-words text-xl font-bold sm:text-2xl">
                                    {selectedTicket.subject}
                                 </h2>

                                 <p className="mt-2 text-xs text-zinc-500">
                                    Created {formatDateTime(selectedTicket.createdAt)}
                                 </p>
                              </div>

                              <button
                                 onClick={() => setSelectedTicket(null)}
                                 className="ml-3 rounded-xl border border-white/10 p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                              >
                                 <X size={20} />
                              </button>
                           </div>

                           {/* MODAL BODY */}

                           <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_290px]">
                              {/* CONVERSATION */}

                              <div className="min-w-0 border-b border-white/[0.07] p-5 sm:p-6 lg:border-b-0 lg:border-r">
                                 <div className="mb-5 flex items-center gap-2">
                                    <MessageSquare
                                       size={18}
                                       className="text-amber-400"
                                    />
                                    <h3 className="font-semibold">Ticket Conversation</h3>
                                 </div>

                                 {/* ORIGINAL DESCRIPTION */}

                                 <div className="mb-5 rounded-xl border border-amber-500/15 bg-amber-500/[0.04] p-4">
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                       <span className="text-xs font-semibold text-amber-400">
                                          Original Issue
                                       </span>
                                       <span className="text-[10px] text-zinc-500">
                                          {formatDateTime(selectedTicket.createdAt)}
                                       </span>
                                    </div>

                                    <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                                       {selectedTicket.description}
                                    </p>
                                 </div>

                                 {/* MESSAGES */}

                                 <div className="space-y-4">
                                    {selectedTicket.messages?.map((message) => {
                                       const isAdmin = message.senderRole === "admin";

                                       return (
                                          <div
                                             key={message._id}
                                             className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                                          >
                                             <div
                                                className={`max-w-[90%] rounded-2xl border p-4 sm:max-w-[85%] ${isAdmin
                                                      ? "border-amber-500/20 bg-amber-500/[0.07]"
                                                      : "border-white/[0.07] bg-white/[0.035]"
                                                   }`}
                                             >
                                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                                   <span
                                                      className={`text-xs font-semibold ${isAdmin ? "text-amber-400" : "text-zinc-200"}`}
                                                   >
                                                      {isAdmin
                                                         ? "Support Team"
                                                         : getUserName(message.sender)}
                                                   </span>

                                                   <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wider text-zinc-400">
                                                      {message.senderRole}
                                                   </span>

                                                   <span className="text-[10px] text-zinc-600">
                                                      {formatDateTime(message.createdAt)}
                                                   </span>
                                                </div>

                                                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-300">
                                                   {message.message}
                                                </p>

                                                {message.attachments?.length ? (
                                                   <div className="mt-3 space-y-2">
                                                      {message.attachments.map((url, index) => (
                                                         <a
                                                            key={`${url}-${index}`}
                                                            href={url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="flex items-center gap-2 text-xs text-amber-400 hover:underline"
                                                         >
                                                            <ExternalLink size={13} />
                                                            Attachment {index + 1}
                                                         </a>
                                                      ))}
                                                   </div>
                                                ) : null}
                                             </div>
                                          </div>
                                       );
                                    })}
                                 </div>

                                 {/* REPLY BOX */}

                                 {selectedTicket.status === "closed" ? (
                                    <div className="mt-6 rounded-xl border border-zinc-500/20 bg-zinc-500/[0.06] p-4 text-sm text-zinc-400">
                                       This ticket is closed. Replies are disabled by the
                                       server.
                                    </div>
                                 ) : (
                                    <div className="mt-6 border-t border-white/[0.07] pt-5">
                                       <label className="mb-3 block text-sm font-semibold">
                                          Reply to Client
                                       </label>

                                       <textarea
                                          value={reply}
                                          onChange={(e) => setReply(e.target.value)}
                                          rows={4}
                                          maxLength={5000}
                                          placeholder="Write your response to the client..."
                                          className="w-full resize-y rounded-xl border border-white/10 bg-[#0e0e10] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-amber-500/50"
                                       />

                                       <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                          <span className="text-[11px] text-zinc-600">
                                             {reply.length}/5000 characters
                                          </span>

                                          <button
                                             onClick={sendReply}
                                             disabled={!reply.trim() || replyLoading}
                                             className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                                          >
                                             {replyLoading ? (
                                                <Loader2 size={16} className="animate-spin" />
                                             ) : (
                                                <Send size={16} />
                                             )}
                                             Send Reply
                                          </button>
                                       </div>
                                    </div>
                                 )}
                              </div>

                              {/* TICKET SIDEBAR */}

                              <aside className="space-y-6 bg-[#111113] p-5 sm:p-6">
                                 <div>
                                    <h3 className="mb-4 text-sm font-semibold">
                                       Ticket Information
                                    </h3>

                                    <div className="space-y-4">
                                       <div>
                                          <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                             <User size={13} />
                                             Client
                                          </label>

                                          <p className="text-sm font-medium">
                                             {getUserName(selectedTicket.client)}
                                          </p>

                                          <p className="mt-1 break-all text-xs text-zinc-500">
                                             {getUserEmail(selectedTicket.client) ||
                                                "Email unavailable"}
                                          </p>
                                       </div>

                                       <div>
                                          <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                             <Tag size={13} />
                                             Category
                                          </label>
                                          <p className="text-sm capitalize">
                                             {selectedTicket.category}
                                          </p>
                                       </div>

                                       <div>
                                          <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                             <Calendar size={13} />
                                             Created At
                                          </label>
                                          <p className="text-sm">
                                             {formatDateTime(selectedTicket.createdAt)}
                                          </p>
                                       </div>

                                       <div>
                                          <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                             <Clock size={13} />
                                             Last Activity
                                          </label>
                                          <p className="text-sm">
                                             {formatDateTime(selectedTicket.lastMessageAt)}
                                          </p>
                                       </div>

                                       <div>
                                          <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                             <UserCheck size={13} />
                                             Assigned Admin
                                          </label>
                                          <p className="text-sm">
                                             {selectedTicket.assignedTo
                                                ? getUserName(selectedTicket.assignedTo)
                                                : "Not assigned"}
                                          </p>
                                       </div>

                                       {selectedTicket.resolvedAt && (
                                          <div>
                                             <label className="mb-2 flex items-center gap-2 text-[11px] text-zinc-500">
                                                <CheckCircle2 size={13} />
                                                Resolved At
                                             </label>
                                             <p className="text-sm">
                                                {formatDateTime(selectedTicket.resolvedAt)}
                                             </p>
                                          </div>
                                       )}
                                    </div>
                                 </div>

                                 <div className="border-t border-white/[0.07] pt-5">
                                    <h3 className="mb-3 text-sm font-semibold">
                                       Update Status
                                    </h3>

                                    <select
                                       value={selectedTicket.status}
                                       disabled={actionLoading}
                                       onChange={(e) =>
                                          changeStatus(e.target.value as SupportStatus)
                                       }
                                       className="w-full rounded-xl border border-white/10 bg-[#0c0c0e] px-3 py-3 text-sm text-zinc-300 outline-none focus:border-amber-500/50 disabled:opacity-50"
                                    >
                                       {statuses.map((status) => (
                                          <option key={status} value={status}>
                                             {statusLabel(status)}
                                          </option>
                                       ))}
                                    </select>
                                 </div>

                                 <div>
                                    <h3 className="mb-3 text-sm font-semibold">
                                       Update Priority
                                    </h3>

                                    <select
                                       value={selectedTicket.priority}
                                       disabled={actionLoading}
                                       onChange={(e) =>
                                          changePriority(e.target.value as SupportPriority)
                                       }
                                       className="w-full rounded-xl border border-white/10 bg-[#0c0c0e] px-3 py-3 text-sm text-zinc-300 outline-none focus:border-amber-500/50 disabled:opacity-50"
                                    >
                                       {priorities.map((priority) => (
                                          <option key={priority} value={priority}>
                                             {priorityLabel(priority)}
                                          </option>
                                       ))}
                                    </select>
                                 </div>

                                 <div className="border-t border-white/[0.07] pt-5">
                                    <button
                                       onClick={assignTicketToAdmin}
                                       disabled={actionLoading}
                                       className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-zinc-300 transition hover:border-amber-500/30 hover:bg-amber-500/10 hover:text-amber-400 disabled:opacity-50"
                                    >
                                       <UserCheck size={16} />
                                       Assign to Admin
                                    </button>
                                    <p className="mt-2 text-[10px] leading-5 text-zinc-600">
                                       Assignment currently uses the admin MongoDB ObjectId.
                                    </p>
                                 </div>

                                 {actionLoading && (
                                    <p className="flex items-center gap-2 text-xs text-amber-400">
                                       <Loader2 size={13} className="animate-spin" />
                                       Updating ticket...
                                    </p>
                                 )}
                              </aside>
                           </div>
                        </>
                     )}
                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>
      </div>
   );
}
