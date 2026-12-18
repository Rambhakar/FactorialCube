import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
   Users,
   UserPlus,
   Search,
   Mail,
   Phone,
   Eye,
   X,
   Building2,
   CheckCircle2,
   Clock3,
   Ban,
   Filter,
   ArrowUpRight,
   RefreshCw,
   Loader2,
   AlertCircle,
   Trash2,
   Download,
   Copy,
   Check,
   ShieldCheck,
   CalendarDays,
   SearchX,
   ChevronDown,
   ExternalLink,
   UserCheck,
   UserX,
} from "lucide-react";

import adminClientsService from "../../services/adminClientsService";
import { api } from "../../services/api";
import type {
   AdminClient,
   ClientStatus,
   CreateClientPayload,
} from "../../services/adminClientsService";

type FilterStatus = "All" | "Active" | "Pending" | "Inactive";
type SortMode = "newest" | "oldest" | "name";
type ConfirmationState =
   | { kind: "single"; client: AdminClient }
   | { kind: "bulk"; clients: AdminClient[] }
   | null;

type LinkedRecordCounts = {
   projects: number;
   invoices: number;
   payments: number;
   subscriptions: number;
   supportTickets: number;
};

type DeleteApiResponse = {
   success?: boolean;
   message?: string;
   data?: {
      clientId?: string;
      linkedRecords?: Partial<LinkedRecordCounts>;
      totalLinkedRecords?: number;
   };
};

type DeleteApiError = Error & {
   status?: number;
   payload?: DeleteApiResponse;
};

type BlockedDeleteClient = {
   client: AdminClient;
   message: string;
   linkedRecords: LinkedRecordCounts;
   totalLinkedRecords: number;
};

type ClientForm = {
   firstName: string;
   lastName: string;
   email: string;
   password: string;
   phone: string;
   companyName: string;
   status: ClientStatus;
};

const emptyForm: ClientForm = {
   firstName: "",
   lastName: "",
   email: "",
   password: "",
   phone: "",
   companyName: "",
   status: "active",
};

const fieldClass =
   "w-full rounded-xl border border-[#60432f]/70 bg-[#17120f] px-4 py-3 text-sm text-[#f5ebdd] outline-none transition placeholder:text-[#796757] focus:border-[#d5a36c] focus:ring-2 focus:ring-[#d5a36c]/10";

function getDisplayStatus(status: ClientStatus): FilterStatus {
   if (status === "active") return "Active";
   if (status === "pending") return "Pending";
   return "Inactive";
}

function getBackendStatus(status: FilterStatus): ClientStatus | undefined {
   if (status === "Active") return "active";
   if (status === "Pending") return "pending";
   if (status === "Inactive") return "suspended";
   return undefined;
}

function getClientName(client: AdminClient): string {
   return `${client.firstName ?? ""} ${client.lastName ?? ""}`.trim() || "Unnamed Client";
}

function getInitials(client: AdminClient): string {
   const initials = `${client.firstName?.charAt(0) ?? ""}${client.lastName?.charAt(0) ?? ""}`.toUpperCase();
   return initials || getClientName(client).slice(0, 2).toUpperCase();
}

function getJoinedDate(date?: string): string {
   if (!date) return "Not available";
   const parsed = new Date(date);
   if (Number.isNaN(parsed.getTime())) return "Not available";
   return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function getTimestamp(date?: string): number {
   if (!date) return 0;
   const timestamp = new Date(date).getTime();
   return Number.isNaN(timestamp) ? 0 : timestamp;
}

function statusStyle(status: ClientStatus): string {
   if (status === "active") {
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
   }
   if (status === "pending") {
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
   }
   return "border-rose-400/20 bg-rose-400/10 text-rose-300";
}

function csvCell(value: unknown): string {
   const text = String(value ?? "");
   return `"${text.replace(/"/g, '""')}"`;
}

// ==========================================
// DELETE API
// Use the shared API client so its configured base URL, credentials and
// access-token refresh behavior stay consistent with the rest of the app.
// ==========================================

function readDeleteApiResponse(value: unknown): DeleteApiResponse | undefined {
   if (!value || typeof value !== "object") return undefined;

   const candidate = value as Record<string, unknown>;

   // Standard backend response: { success, message, data: { linkedRecords } }
   if (
      "success" in candidate ||
      "message" in candidate ||
      "linkedRecords" in candidate
   ) {
      return candidate as DeleteApiResponse;
   }

   // Some HTTP clients wrap the backend payload in `data`.
   if (candidate.data && typeof candidate.data === "object") {
      return readDeleteApiResponse(candidate.data);
   }

   return undefined;
}

function normalizeDeleteApiError(error: unknown): DeleteApiError {
   const source =
      error && typeof error === "object"
         ? (error as Record<string, unknown>)
         : {};

   const response =
      source.response && typeof source.response === "object"
         ? (source.response as Record<string, unknown>)
         : {};

   const payload =
      readDeleteApiResponse(source.payload) ||
      readDeleteApiResponse(response.data) ||
      readDeleteApiResponse(source.data) ||
      readDeleteApiResponse(source.body);

   const status = Number(
      source.status ?? source.statusCode ?? response.status ?? 0
   ) || undefined;

   const message =
      (typeof source.message === "string" && source.message) ||
      payload?.message ||
      (status === 401
         ? "Session expire ho gayi. Please dobara login karein."
         : status === 403
            ? "Admin access required."
            : status === 404
               ? "Delete API route ya client record nahi mila (404)."
               : status === 409
                  ? "Client ke saath linked records hain, isliye permanent delete block hua."
                  : "Client delete nahi ho paaya. API response check karein.");

   const normalized = new Error(message) as DeleteApiError;
   normalized.status = status;
   normalized.payload = payload;
   return normalized;
}

async function deleteClientRequest(
   clientId: string
): Promise<DeleteApiResponse> {
   try {
      const result: unknown = await api.delete(
         `/admin/clients/${encodeURIComponent(clientId)}`
      );

      const payload = readDeleteApiResponse(result);

      if (payload?.success === false) {
         const requestError = new Error(
            payload.message || "Client delete nahi ho paaya."
         ) as DeleteApiError;
         requestError.payload = payload;
         throw requestError;
      }

      return payload || { success: true };
   } catch (error) {
      throw normalizeDeleteApiError(error);
   }
}

export default function Clients() {
   const [clients, setClients] = useState<AdminClient[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<FilterStatus>("All");
   const [sortMode, setSortMode] = useState<SortMode>("newest");
   const [selectedIds, setSelectedIds] = useState<string[]>([]);

   const [modalOpen, setModalOpen] = useState(false);
   const [selectedClient, setSelectedClient] = useState<AdminClient | null>(null);
   const [confirmation, setConfirmation] = useState<ConfirmationState>(null);
   const [blockedDeleteClients, setBlockedDeleteClients] = useState<BlockedDeleteClient[]>([]);
   const [suspendingBlocked, setSuspendingBlocked] = useState(false);
   const [form, setForm] = useState<ClientForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [updatingId, setUpdatingId] = useState<string | null>(null);
   const [deleting, setDeleting] = useState(false);
   const [copying, setCopying] = useState<"email" | "phone" | null>(null);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");
   const [totalClients, setTotalClients] = useState(0);

   const fetchClients = useCallback(async () => {
      setLoading(true);
      setError("");
      try {
         const result = await adminClientsService.getClients({
            search: search.trim(),
            status: getBackendStatus(filter),
            page: 1,
            limit: 100,
         });
         const nextClients = result.clients ?? [];
         setClients(nextClients);
         setTotalClients(result.pagination?.total ?? nextClients.length);
         setSelectedIds((current) => current.filter((id) => nextClients.some((client) => client._id === id)));
      } catch (err) {
         setError(err instanceof Error ? err.message : "Clients load nahi ho paaye.");
      } finally {
         setLoading(false);
      }
   }, [search, filter]);

   useEffect(() => {
      const timeout = window.setTimeout(() => void fetchClients(), 300);
      return () => window.clearTimeout(timeout);
   }, [fetchClients]);

   const sortedClients = useMemo(() => {
      const items = [...clients];
      if (sortMode === "name") {
         items.sort((a, b) => getClientName(a).localeCompare(getClientName(b)));
      } else if (sortMode === "oldest") {
         items.sort((a, b) => getTimestamp(a.createdAt) - getTimestamp(b.createdAt));
      } else {
         items.sort((a, b) => getTimestamp(b.createdAt) - getTimestamp(a.createdAt));
      }
      return items;
   }, [clients, sortMode]);

   const activeCount = useMemo(() => clients.filter((client) => client.status === "active").length, [clients]);
   const pendingCount = useMemo(() => clients.filter((client) => client.status === "pending").length, [clients]);
   const inactiveCount = useMemo(() => clients.filter((client) => client.status === "suspended").length, [clients]);
   const allVisibleSelected = sortedClients.length > 0 && sortedClients.every((client) => selectedIds.includes(client._id));
   const selectedClients = clients.filter((client) => selectedIds.includes(client._id));

   const stats = [
      { title: "Total Clients", value: totalClients, icon: Users, color: "text-sky-300", bg: "bg-sky-400/10", note: "Accounts in this result" },
      { title: "Active Clients", value: activeCount, icon: UserCheck, color: "text-emerald-300", bg: "bg-emerald-400/10", note: "Can access the portal" },
      { title: "Pending Clients", value: pendingCount, icon: Clock3, color: "text-amber-300", bg: "bg-amber-400/10", note: "Awaiting activation" },
      { title: "Suspended Clients", value: inactiveCount, icon: UserX, color: "text-rose-300", bg: "bg-rose-400/10", note: "Access currently blocked" },
   ];

   function openAddModal() {
      setForm(emptyForm);
      setError("");
      setSuccess("");
      setModalOpen(true);
   }

   function closeAddModal() {
      if (saving) return;
      setModalOpen(false);
      setForm(emptyForm);
   }

   async function saveClient(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      setError("");
      setSuccess("");
      if (form.password.length < 12) {
         setError("Password kam se kam 12 characters ka hona chahiye.");
         return;
      }
      const payload: CreateClientPayload = {
         firstName: form.firstName.trim(),
         lastName: form.lastName.trim(),
         email: form.email.trim().toLowerCase(),
         password: form.password,
         phone: form.phone.trim(),
         companyName: form.companyName.trim(),
         status: form.status,
      };
      setSaving(true);
      try {
         await adminClientsService.createClient(payload);
         setModalOpen(false);
         setForm(emptyForm);
         setSuccess("Client successfully create ho gaya.");
         await fetchClients();
      } catch (err) {
         setError(err instanceof Error ? err.message : "Client create nahi ho paaya.");
      } finally {
         setSaving(false);
      }
   }

   async function changeStatus(client: AdminClient) {
      const nextStatus: ClientStatus = client.status === "active" ? "suspended" : "active";
      setUpdatingId(client._id);
      setError("");
      setSuccess("");
      try {
         await adminClientsService.updateClientStatus(client._id, nextStatus);
         setSuccess(nextStatus === "active" ? "Client successfully activate ho gaya." : "Client successfully suspend ho gaya.");
         if (selectedClient?._id === client._id) {
            setSelectedClient((previous) => previous ? { ...previous, status: nextStatus } : null);
         }
         await fetchClients();
      } catch (err) {
         setError(err instanceof Error ? err.message : "Status update nahi ho paaya.");
      } finally {
         setUpdatingId(null);
      }
   }

   async function openClientDetails(client: AdminClient) {
      setSelectedClient(client);
      setError("");
      try {
         const latestClient = await adminClientsService.getClientById(client._id);
         setSelectedClient(latestClient);
      } catch (err) {
         setError(err instanceof Error ? err.message : "Client details load nahi ho paayi.");
      }
   }

   function toggleClientSelection(clientId: string) {
      setSelectedIds((current) => current.includes(clientId) ? current.filter((id) => id !== clientId) : [...current, clientId]);
   }

   function toggleSelectAll() {
      setSelectedIds((current) => allVisibleSelected
         ? current.filter((id) => !sortedClients.some((client) => client._id === id))
         : Array.from(new Set([...current, ...sortedClients.map((client) => client._id)]))
      );
   }

   function requestSingleDelete(client: AdminClient) {
      setConfirmation({ kind: "single", client });
      setError("");
   }

   function requestBulkDelete() {
      if (!selectedClients.length) return;
      setConfirmation({ kind: "bulk", clients: selectedClients });
      setError("");
   }

   async function confirmDelete() {
      if (!confirmation || deleting) return;

      const targets =
         confirmation.kind === "single"
            ? [confirmation.client]
            : confirmation.clients;

      setDeleting(true);
      setError("");
      setSuccess("");
      setBlockedDeleteClients([]);

      const deletedIds: string[] = [];
      const blocked: BlockedDeleteClient[] = [];
      const failures: string[] = [];

      try {
         // Process each client independently so one 409 does not hide
         // successful deletions in a bulk operation.
         for (const client of targets) {
            try {
               await deleteClientRequest(client._id);
               deletedIds.push(client._id);
            } catch (err) {
               const apiError = err as DeleteApiError;
               const linked = apiError.payload?.data?.linkedRecords;

               if ((apiError.status === 409 || Boolean(linked)) && linked) {
                  const linkedRecords: LinkedRecordCounts = {
                     projects: Number(linked.projects ?? 0),
                     invoices: Number(linked.invoices ?? 0),
                     payments: Number(linked.payments ?? 0),
                     subscriptions: Number(linked.subscriptions ?? 0),
                     supportTickets: Number(linked.supportTickets ?? 0),
                  };

                  const totalLinkedRecords = Number(
                     apiError.payload?.data?.totalLinkedRecords ??
                     Object.values(linkedRecords).reduce((sum, count) => sum + count, 0)
                  );

                  blocked.push({
                     client,
                     message: apiError.payload?.message ||
                        "This client has linked business records and cannot be permanently deleted.",
                     linkedRecords,
                     totalLinkedRecords,
                  });
               } else {
                  failures.push(
                     `${getClientName(client)}${apiError.status ? ` (HTTP ${apiError.status})` : ""}: ${err instanceof Error ? err.message : "Delete request failed."}`
                  );
               }
            }
         }

         if (deletedIds.length) {
            setClients((current) => current.filter((client) => !deletedIds.includes(client._id)));
            setTotalClients((current) => Math.max(0, current - deletedIds.length));
            setSelectedIds((current) => current.filter((id) => !deletedIds.includes(id)));
            if (selectedClient && deletedIds.includes(selectedClient._id)) {
               setSelectedClient(null);
            }
         }

         setConfirmation(null);
         await fetchClients();

         if (deletedIds.length) {
            setSuccess(
               deletedIds.length === 1
                  ? "Client account permanently delete ho gaya."
                  : `${deletedIds.length} client accounts successfully delete ho gaye.`
            );
         }

         if (blocked.length) {
            setBlockedDeleteClients(blocked);
         }

         if (failures.length) {
            setError(failures.join(" | "));
         }

         if (!deletedIds.length && !blocked.length && !failures.length) {
            setError("Koi client delete nahi hua. Please dobara try karein.");
         }
      } catch (err) {
         setError(err instanceof Error ? err.message : "Client delete nahi ho paaya.");
      } finally {
         setDeleting(false);
      }
   }

   // Suspend only the clients whose permanent deletion was blocked.
   // Their projects, invoices, payments and support history remain intact.
   async function suspendBlockedClients() {
      if (!blockedDeleteClients.length || suspendingBlocked) return;

      setSuspendingBlocked(true);
      setError("");
      setSuccess("");

      const suspendedIds: string[] = [];
      const failures: string[] = [];

      try {
         for (const item of blockedDeleteClients) {
            if (item.client.status === "suspended") {
               suspendedIds.push(item.client._id);
               continue;
            }

            try {
               await adminClientsService.updateClientStatus(item.client._id, "suspended");
               suspendedIds.push(item.client._id);
            } catch (err) {
               failures.push(
                  `${getClientName(item.client)}: ${err instanceof Error ? err.message : "Status update failed."}`
               );
            }
         }

         await fetchClients();

         setBlockedDeleteClients((current) =>
            current.filter((item) => !suspendedIds.includes(item.client._id))
         );

         if (suspendedIds.length) {
            setSuccess(
               `${suspendedIds.length} client account(s) suspend ho gaye. Linked records safe rahenge.`
            );
         }

         if (failures.length) setError(failures.join(" | "));
      } finally {
         setSuspendingBlocked(false);
      }
   }

   async function copyValue(value: string | undefined, kind: "email" | "phone") {
      if (!value) return;
      try {
         await navigator.clipboard.writeText(value);
         setCopying(kind);
         window.setTimeout(() => setCopying(null), 1400);
      } catch {
         setError("Clipboard access nahi mila. Value manually copy karein.");
      }
   }

   function exportClients() {
      if (!sortedClients.length) {
         setError("Export karne ke liye clients nahi mile.");
         return;
      }
      const header = ["First Name", "Last Name", "Email", "Phone", "Company", "Status", "Joined"];
      const rows = sortedClients.map((client) => [
         client.firstName,
         client.lastName,
         client.email,
         client.phone,
         client.companyName,
         client.status,
         client.createdAt,
      ]);
      const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `factorialcube-clients-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setSuccess(`${sortedClients.length} client records CSV mein export ho gaye.`);
   }

   return (
      <div className="mx-auto max-w-[1600px] space-y-7 text-[#f5ebdd]">
         {/* Page heading */}
         <section className="relative overflow-hidden rounded-[28px] border border-[#60432f]/70 bg-gradient-to-br from-[#352318] via-[#241913] to-[#17120f] p-6 shadow-[0_22px_70px_rgba(0,0,0,0.22)] sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border-[34px] border-[#d5a36c]/[0.06]" />
            <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-[#b77945]/10 blur-[90px]" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
               <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#d5a36c]/25 bg-[#d5a36c]/10 p-2 shadow-lg shadow-black/10">
                     <img src="/fc-logo.png" alt="FactorialCube" className="h-full w-full object-contain" />
                  </div>
                  <div>
                     <p className="text-[10px] font-black tracking-[0.28em] text-[#d5a36c]">FACTORIALCUBE · ADMIN</p>
                     <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Client Management</h1>
                     <p className="mt-2 max-w-xl text-sm leading-6 text-[#bba792]">Manage client accounts, access status and contact details from one workspace.</p>
                  </div>
               </div>
               <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => void fetchClients()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#806044]/70 bg-[#17120f]/50 px-4 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-white/[0.05] disabled:opacity-50">
                     <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                  </button>
                  <button type="button" onClick={exportClients} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#806044]/70 bg-[#17120f]/50 px-4 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-white/[0.05]">
                     <Download size={16} /> Export CSV
                  </button>
                  <button type="button" onClick={openAddModal} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e5bd88] to-[#b87945] px-5 py-3 text-sm font-black text-[#1d140e] shadow-lg shadow-[#b87945]/15 transition hover:-translate-y-0.5 hover:brightness-110">
                     <UserPlus size={18} /> Add New Client
                  </button>
               </div>
            </div>
         </section>

         {/* Alerts */}
         <AnimatePresence>
            {(error || success) && (
               <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${error ? "border-rose-400/20 bg-rose-400/10 text-rose-200" : "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"}`}>
                  {error ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
                  <p className="flex-1 leading-6">{error || success}</p>
                  <button type="button" onClick={() => { setError(""); setSuccess(""); }} aria-label="Dismiss message" className="rounded-lg p-1 opacity-70 hover:bg-white/10 hover:opacity-100"><X size={16} /></button>
               </motion.div>
            )}
         </AnimatePresence>

         {/* Summary cards */}
         <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item, index) => {
               const Icon = item.icon;
               return (
                  <motion.div key={item.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }} whileHover={{ y: -4 }} className="rounded-2xl border border-[#493528] bg-gradient-to-br from-[#261c16] to-[#1b1511] p-5 shadow-lg shadow-black/10">
                     <div className="flex items-center justify-between">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.bg} ${item.color}`}><Icon size={21} /></span>
                        <span className="text-3xl font-black tabular-nums">{item.value}</span>
                     </div>
                     <p className="mt-5 text-sm font-bold text-[#dfd0c0]">{item.title}</p>
                     <p className="mt-1 text-[11px] text-[#8f7b69]">{item.note}</p>
                  </motion.div>
               );
            })}
         </section>

         {/* Directory */}
         <section className="overflow-hidden rounded-2xl border border-[#493528] bg-[#211914]/95 shadow-xl shadow-black/10">
            <div className="border-b border-[#493528] p-5 sm:p-6">
               <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                  <div>
                     <div className="flex items-center gap-2">
                        <Users size={19} className="text-[#d5a36c]" />
                        <h2 className="text-lg font-black">Client Directory</h2>
                     </div>
                     <p className="mt-1 text-xs text-[#998675]">{totalClients} matching account{totalClients === 1 ? "" : "s"} · showing up to 100 records</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_auto_auto]">
                     <label className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] px-4 transition focus-within:border-[#b77d4b]">
                        <Search size={17} className="shrink-0 text-[#a99582]" />
                        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, phone..." className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-[#786858]" />
                        {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="text-[#988574] hover:text-white"><X size={15} /></button>}
                     </label>
                     <label className="flex items-center gap-2 rounded-xl border border-[#493528] bg-[#17120f] px-3">
                        <Filter size={16} className="text-[#d5a36c]" />
                        <select value={filter} onChange={(event) => setFilter(event.target.value as FilterStatus)} className="bg-transparent py-3 text-sm text-[#f5ebdd] outline-none">
                           <option className="bg-[#211914]" value="All">All Status</option>
                           <option className="bg-[#211914]" value="Active">Active</option>
                           <option className="bg-[#211914]" value="Pending">Pending</option>
                           <option className="bg-[#211914]" value="Inactive">Suspended</option>
                        </select>
                     </label>
                     <label className="flex items-center gap-2 rounded-xl border border-[#493528] bg-[#17120f] px-3">
                        <ChevronDown size={15} className="text-[#a99582]" />
                        <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} className="bg-transparent py-3 text-sm text-[#f5ebdd] outline-none">
                           <option className="bg-[#211914]" value="newest">Newest first</option>
                           <option className="bg-[#211914]" value="oldest">Oldest first</option>
                           <option className="bg-[#211914]" value="name">Name A–Z</option>
                        </select>
                     </label>
                  </div>
               </div>

               <AnimatePresence>
                  {selectedIds.length > 0 && (
                     <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
                           <p className="text-xs font-semibold text-rose-100">{selectedIds.length} client{selectedIds.length === 1 ? "" : "s"} selected</p>
                           <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => setSelectedIds([])} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#d7c6b5] hover:bg-white/5">Clear selection</button>
                              <button type="button" onClick={requestBulkDelete} className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-3 py-2 text-xs font-black text-white transition hover:bg-rose-400"><Trash2 size={14} /> Delete selected</button>
                           </div>
                        </div>
                     </motion.div>
                  )}
               </AnimatePresence>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-[#302219] text-[10px] font-black tracking-[0.16em] text-[#a99582]">
                     <tr>
                        <th className="w-12 px-5 py-4">
                           <input type="checkbox" aria-label="Select all visible clients" checked={allVisibleSelected} onChange={toggleSelectAll} className="h-4 w-4 accent-[#d5a36c]" />
                        </th>
                        <th className="px-4 py-4">CLIENT</th>
                        <th className="px-4 py-4">COMPANY</th>
                        <th className="px-4 py-4">CONTACT</th>
                        <th className="px-4 py-4">JOINED</th>
                        <th className="px-4 py-4">STATUS</th>
                        <th className="px-5 py-4 text-right">ACTIONS</th>
                     </tr>
                  </thead>
                  <tbody>
                     {loading ? (
                        <tr><td colSpan={7} className="px-6 py-16 text-center"><div className="flex items-center justify-center gap-3 text-[#d5a36c]"><Loader2 size={21} className="animate-spin" /> Loading client directory...</div></td></tr>
                     ) : sortedClients.length === 0 ? (
                        <tr><td colSpan={7} className="px-6 py-16 text-center">
                           <SearchX size={32} className="mx-auto text-[#806d5e]" />
                           <p className="mt-3 text-sm font-bold text-[#e7d9ca]">No clients found</p>
                           <p className="mt-1 text-xs text-[#8e7968]">Search ko change karein ya naya client add karein.</p>
                           <button type="button" onClick={() => { setSearch(""); setFilter("All"); }} className="mt-4 text-xs font-bold text-[#e5bd88] hover:underline">Clear filters</button>
                        </td></tr>
                     ) : sortedClients.map((client) => (
                        <tr key={client._id} className={`border-t border-[#493528]/80 transition hover:bg-[#302219]/45 ${selectedIds.includes(client._id) ? "bg-[#b77945]/[0.06]" : ""}`}>
                           <td className="px-5 py-5"><input type="checkbox" aria-label={`Select ${getClientName(client)}`} checked={selectedIds.includes(client._id)} onChange={() => toggleClientSelection(client._id)} className="h-4 w-4 accent-[#d5a36c]" /></td>
                           <td className="px-4 py-5">
                              <div className="flex items-center gap-3">
                                 <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e5bd88]/20 bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-xs font-black text-[#17120f]">{getInitials(client)}</div>
                                 <div className="min-w-0"><p className="max-w-[190px] truncate text-sm font-bold text-[#f5ebdd]">{getClientName(client)}</p><p className="mt-1 max-w-[190px] truncate text-[11px] text-[#9b8877]">{client.email}</p></div>
                              </div>
                           </td>
                           <td className="px-4 py-5 text-sm text-[#d9cabb]">{client.companyName || <span className="text-[#776656]">Not provided</span>}</td>
                           <td className="px-4 py-5">
                              <div className="space-y-1.5 text-xs">
                                 <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-[#c9b8a6] transition hover:text-[#e5bd88]"><Mail size={13} /> Email</a>
                                 {client.phone ? <a href={`tel:${client.phone}`} className="flex items-center gap-2 text-[#c9b8a6] transition hover:text-[#e5bd88]"><Phone size={13} /> {client.phone}</a> : <span className="text-[#776656]">Phone not provided</span>}
                              </div>
                           </td>
                           <td className="px-4 py-5 text-xs text-[#a99582]">{getJoinedDate(client.createdAt)}</td>
                           <td className="px-4 py-5"><span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold ${statusStyle(client.status)}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{getDisplayStatus(client.status)}</span></td>
                           <td className="px-5 py-5">
                              <div className="flex items-center justify-end gap-2">
                                 <button type="button" onClick={() => void openClientDetails(client)} title="View client details" className="rounded-lg border border-sky-400/15 bg-sky-400/10 p-2.5 text-sky-300 transition hover:bg-sky-400/20"><Eye size={16} /></button>
                                 <button type="button" onClick={() => void changeStatus(client)} disabled={updatingId === client._id} title={client.status === "active" ? "Suspend client" : "Activate client"} className={`rounded-lg border p-2.5 transition disabled:opacity-50 ${client.status === "active" ? "border-amber-400/15 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20" : "border-emerald-400/15 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"}`}>{updatingId === client._id ? <Loader2 size={16} className="animate-spin" /> : client.status === "active" ? <Ban size={16} /> : <CheckCircle2 size={16} />}</button>
                                 <button type="button" onClick={() => requestSingleDelete(client)} title="Delete client" className="rounded-lg border border-rose-400/15 bg-rose-400/10 p-2.5 text-rose-300 transition hover:bg-rose-400/20"><Trash2 size={16} /></button>
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            <div className="flex flex-col justify-between gap-2 border-t border-[#493528] px-5 py-4 text-[11px] text-[#887564] sm:flex-row sm:items-center">
               <span>Showing {sortedClients.length} of {totalClients} matching clients</span>
               <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-emerald-400" /> Admin-only client controls</span>
            </div>
         </section>

         {/* Create client modal */}
         <AnimatePresence>
            {modalOpen && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md" onMouseDown={(event) => { if (event.target === event.currentTarget) closeAddModal(); }}>
                  <motion.form initial={{ opacity: 0, scale: 0.96, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 12 }} onSubmit={saveClient} className="my-auto w-full max-w-2xl rounded-3xl border border-[#75563d] bg-[#211914] p-6 shadow-2xl sm:p-8">
                     <div className="mb-7 flex items-start justify-between gap-4">
                        <div><p className="text-[10px] font-black tracking-[0.22em] text-[#d5a36c]">NEW ACCOUNT</p><h2 className="mt-2 text-2xl font-black">Add New Client</h2><p className="mt-1 text-xs text-[#a99582]">Create a client login for the FactorialCube portal.</p></div>
                        <button type="button" onClick={closeAddModal} disabled={saving} aria-label="Close modal" className="rounded-xl border border-white/10 p-2 text-[#b9a797] transition hover:bg-white/5 hover:text-white disabled:opacity-40"><X size={19} /></button>
                     </div>
                     <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7]">First Name *<input required value={form.firstName} onChange={(event) => setForm((previous) => ({ ...previous, firstName: event.target.value }))} placeholder="First name" className={fieldClass} /></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7]">Last Name *<input required value={form.lastName} onChange={(event) => setForm((previous) => ({ ...previous, lastName: event.target.value }))} placeholder="Last name" className={fieldClass} /></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7] sm:col-span-2">Email Address *<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm((previous) => ({ ...previous, email: event.target.value }))} placeholder="client@example.com" className={fieldClass} /></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7] sm:col-span-2">Login Password *<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={form.password} onChange={(event) => setForm((previous) => ({ ...previous, password: event.target.value }))} placeholder="Minimum 12 characters" className={fieldClass} /><span className="block text-[10px] font-normal text-[#887564]">Password client ke login ke liye use hoga. Backend ko ise securely hash karna chahiye.</span></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7]">Phone Number<input type="tel" value={form.phone} onChange={(event) => setForm((previous) => ({ ...previous, phone: event.target.value }))} placeholder="+91 98765 43210" className={fieldClass} /></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7]">Company Name<input value={form.companyName} onChange={(event) => setForm((previous) => ({ ...previous, companyName: event.target.value }))} placeholder="Company / business" className={fieldClass} /></label>
                        <label className="space-y-2 text-xs font-semibold text-[#cbb9a7] sm:col-span-2">Account Status<select value={form.status} onChange={(event) => setForm((previous) => ({ ...previous, status: event.target.value as ClientStatus }))} className={fieldClass}><option className="bg-[#211914]" value="active">Active</option><option className="bg-[#211914]" value="pending">Pending</option><option className="bg-[#211914]" value="suspended">Suspended</option></select></label>
                     </div>
                     <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button type="button" onClick={closeAddModal} disabled={saving} className="rounded-xl border border-[#75563d] px-5 py-3 text-sm font-semibold text-[#d9cabb] transition hover:bg-white/5 disabled:opacity-40">Cancel</button>
                        <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e5bd88] to-[#b87945] px-6 py-3 text-sm font-black text-[#1d140e] disabled:cursor-not-allowed disabled:opacity-60">{saving ? <><Loader2 size={16} className="animate-spin" /> Creating account...</> : <><UserPlus size={16} /> Create Client <ArrowUpRight size={16} /></>}</button>
                     </div>
                  </motion.form>
               </div>
            )}
         </AnimatePresence>

         {/* Client details modal */}
         <AnimatePresence>
            {selectedClient && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedClient(null); }}>
                  <motion.div initial={{ opacity: 0, scale: 0.96, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-[#75563d] bg-[#211914] shadow-2xl">
                     <div className="relative overflow-hidden border-b border-[#493528] bg-gradient-to-br from-[#3b291e] to-[#211711] p-6">
                        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-[#e5bd88]/[0.07]" />
                        <div className="relative flex items-start justify-between gap-4"><div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e5bd88] to-[#9c6034] text-lg font-black text-[#17120f]">{getInitials(selectedClient)}</div><div><p className="text-[10px] font-black tracking-[0.2em] text-[#d5a36c]">CLIENT PROFILE</p><h2 className="mt-1 text-xl font-black">{getClientName(selectedClient)}</h2><span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusStyle(selectedClient.status)}`}>{getDisplayStatus(selectedClient.status)}</span></div></div><button type="button" onClick={() => setSelectedClient(null)} aria-label="Close profile" className="rounded-xl border border-white/10 p-2 text-[#cbb9a7] hover:bg-white/5"><X size={18} /></button></div>
                     </div>
                     <div className="space-y-3 p-6">
                        <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] p-3"><Mail size={17} className="shrink-0 text-sky-300" /><div className="min-w-0 flex-1"><p className="text-[9px] font-bold tracking-wider text-[#806d5e]">EMAIL ADDRESS</p><p className="break-all text-sm text-[#e2d4c5]">{selectedClient.email}</p></div><a href={`mailto:${selectedClient.email}`} title="Send email" className="rounded-lg p-2 text-[#d5a36c] hover:bg-white/5"><ExternalLink size={15} /></a><button type="button" onClick={() => void copyValue(selectedClient.email, "email")} title="Copy email" className="rounded-lg p-2 text-[#d5a36c] hover:bg-white/5">{copying === "email" ? <Check size={15} /> : <Copy size={15} />}</button></div>
                        <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] p-3"><Phone size={17} className="shrink-0 text-emerald-300" /><div className="min-w-0 flex-1"><p className="text-[9px] font-bold tracking-wider text-[#806d5e]">PHONE NUMBER</p><p className="text-sm text-[#e2d4c5]">{selectedClient.phone || "Not provided"}</p></div>{selectedClient.phone && <><a href={`tel:${selectedClient.phone}`} title="Call client" className="rounded-lg p-2 text-[#d5a36c] hover:bg-white/5"><Phone size={15} /></a><button type="button" onClick={() => void copyValue(selectedClient.phone, "phone")} title="Copy phone" className="rounded-lg p-2 text-[#d5a36c] hover:bg-white/5">{copying === "phone" ? <Check size={15} /> : <Copy size={15} />}</button></>}</div>
                        <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] p-3"><Building2 size={17} className="shrink-0 text-violet-300" /><div><p className="text-[9px] font-bold tracking-wider text-[#806d5e]">COMPANY</p><p className="text-sm text-[#e2d4c5]">{selectedClient.companyName || "Not provided"}</p></div></div>
                        <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] p-3"><CalendarDays size={17} className="shrink-0 text-amber-300" /><div><p className="text-[9px] font-bold tracking-wider text-[#806d5e]">JOINED</p><p className="text-sm text-[#e2d4c5]">{getJoinedDate(selectedClient.createdAt)}</p></div></div>
                        <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] p-3"><ShieldCheck size={17} className="shrink-0 text-[#d5a36c]" /><div><p className="text-[9px] font-bold tracking-wider text-[#806d5e]">ACCOUNT ROLE</p><p className="text-sm capitalize text-[#e2d4c5]">{selectedClient.role || "client"}</p></div></div>
                     </div>
                     <div className="flex flex-col gap-2 border-t border-[#493528] p-5 sm:flex-row">
                        <button type="button" onClick={() => void changeStatus(selectedClient)} disabled={updatingId === selectedClient._id} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#75563d] px-4 py-3 text-xs font-bold text-[#e5bd88] transition hover:bg-white/5 disabled:opacity-50">{updatingId === selectedClient._id ? <Loader2 size={15} className="animate-spin" /> : selectedClient.status === "active" ? <Ban size={15} /> : <CheckCircle2 size={15} />}{selectedClient.status === "active" ? "Suspend account" : "Activate account"}</button>
                        <button type="button" onClick={() => requestSingleDelete(selectedClient)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-xs font-bold text-rose-200 transition hover:bg-rose-400/20"><Trash2 size={15} /> Delete client</button>
                     </div>
                  </motion.div>
               </div>
            )}
         </AnimatePresence>

         {/* Delete confirmation */}
         <AnimatePresence>
            {confirmation && (
               <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
                  <motion.div initial={{ opacity: 0, scale: 0.94, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} className="w-full max-w-md rounded-3xl border border-rose-400/25 bg-[#211914] p-6 shadow-2xl shadow-black/40">
                     <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-400/10 text-rose-300"><Trash2 size={25} /></div>
                     <h2 className="mt-5 text-center text-xl font-black">Delete {confirmation.kind === "single" ? "this client" : `${confirmation.clients.length} clients`}?</h2>
                     <p className="mt-2 text-center text-sm leading-6 text-[#ad9986]">This action is permanent. The selected client account will be removed and cannot be restored from this page.</p>
                     {confirmation.kind === "single" && <div className="mt-4 rounded-xl border border-[#493528] bg-[#17120f] p-3 text-center"><p className="text-sm font-bold">{getClientName(confirmation.client)}</p><p className="mt-1 break-all text-xs text-[#998675]">{confirmation.client.email}</p></div>}
                     {confirmation.kind === "bulk" && <div className="mt-4 max-h-28 overflow-y-auto rounded-xl border border-[#493528] bg-[#17120f] p-3">{confirmation.clients.slice(0, 8).map((client) => <p key={client._id} className="truncate py-1 text-xs text-[#d9cabb]">• {getClientName(client)} <span className="text-[#887564]">({client.email})</span></p>)}{confirmation.clients.length > 8 && <p className="mt-1 text-[10px] text-[#887564]">And {confirmation.clients.length - 8} more...</p>}</div>}
                     <div className="mt-6 flex gap-3"><button type="button" onClick={() => setConfirmation(null)} disabled={deleting} className="flex-1 rounded-xl border border-[#75563d] px-4 py-3 text-sm font-bold text-[#d9cabb] transition hover:bg-white/5 disabled:opacity-50">Cancel</button><button type="button" onClick={() => void confirmDelete()} disabled={deleting} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-3 text-sm font-black text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-60">{deleting ? <><Loader2 size={16} className="animate-spin" /> Deleting...</> : <><Trash2 size={16} /> Yes, Delete</>}</button></div>
                  </motion.div>
               </div>
            )}
         </AnimatePresence>

         {/* Blocked deletion details: 409 Conflict */}
         <AnimatePresence>
            {blockedDeleteClients.length > 0 && (
               <div className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md">
                  <motion.div
                     initial={{ opacity: 0, scale: 0.96, y: 16 }}
                     animate={{ opacity: 1, scale: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.96, y: 12 }}
                     className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-amber-400/25 bg-[#211914] shadow-2xl shadow-black/50"
                  >
                     <div className="border-b border-amber-400/15 bg-gradient-to-r from-amber-400/[0.12] to-transparent p-6">
                        <div className="flex items-start gap-4">
                           <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                              <AlertCircle size={24} />
                           </div>
                           <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-black tracking-[0.2em] text-amber-300">SAFE DELETE PROTECTION</p>
                              <h2 className="mt-1 text-xl font-black text-[#fff4e7]">Some accounts cannot be deleted</h2>
                              <p className="mt-2 text-sm leading-6 text-[#bba792]">
                                 These clients have linked business records. Their history is protected, so the backend blocked permanent deletion.
                              </p>
                           </div>
                           <button
                              type="button"
                              onClick={() => setBlockedDeleteClients([])}
                              aria-label="Close blocked deletion details"
                              className="rounded-xl border border-white/10 p-2 text-[#cbb9a7] transition hover:bg-white/5 hover:text-white"
                           >
                              <X size={18} />
                           </button>
                        </div>
                     </div>

                     <div className="max-h-[55vh] space-y-4 overflow-y-auto p-5 sm:p-6">
                        {blockedDeleteClients.map((item) => {
                           const recordItems = [
                              { label: "Projects", value: item.linkedRecords.projects },
                              { label: "Invoices", value: item.linkedRecords.invoices },
                              { label: "Payments", value: item.linkedRecords.payments },
                              { label: "Subscriptions", value: item.linkedRecords.subscriptions },
                              { label: "Support tickets", value: item.linkedRecords.supportTickets },
                           ];

                           return (
                              <div key={item.client._id} className="rounded-2xl border border-[#60432f]/70 bg-[#17120f] p-4">
                                 <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                    <div className="min-w-0">
                                       <p className="truncate text-sm font-bold text-[#f5ebdd]">{getClientName(item.client)}</p>
                                       <p className="mt-1 break-all text-xs text-[#998675]">{item.client.email}</p>
                                    </div>
                                    <span className="inline-flex w-fit shrink-0 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-[10px] font-bold text-amber-300">
                                       {item.totalLinkedRecords} linked record(s)
                                    </span>
                                 </div>

                                 <p className="mt-3 text-xs leading-5 text-[#bba792]">{item.message}</p>

                                 <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                                    {recordItems.map((record) => (
                                       <div key={record.label} className="rounded-xl border border-[#493528] bg-[#211914] p-3 text-center">
                                          <p className="text-xl font-black tabular-nums text-[#e5bd88]">{record.value}</p>
                                          <p className="mt-1 text-[9px] font-semibold text-[#998675]">{record.label}</p>
                                       </div>
                                    ))}
                                 </div>

                                 <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#493528] pt-3">
                                    <span className={`text-[10px] font-bold ${item.client.status === "suspended" ? "text-emerald-300" : "text-amber-300"}`}>
                                       {item.client.status === "suspended" ? "Already suspended" : "Account is active"}
                                    </span>
                                    {item.client.status !== "suspended" && (
                                       <button
                                          type="button"
                                          onClick={async () => {
                                             setUpdatingId(item.client._id);
                                             try {
                                                await adminClientsService.updateClientStatus(item.client._id, "suspended");
                                                setClients((current) => current.map((client) => client._id === item.client._id ? { ...client, status: "suspended" } : client));
                                                setBlockedDeleteClients((current) => current.map((entry) => entry.client._id === item.client._id ? { ...entry, client: { ...entry.client, status: "suspended" } } : entry));
                                                setSuccess(`${getClientName(item.client)} ka account suspend ho gaya.`);
                                             } catch (err) {
                                                setError(err instanceof Error ? err.message : "Client suspend nahi ho paaya.");
                                             } finally {
                                                setUpdatingId(null);
                                             }
                                          }}
                                          disabled={updatingId === item.client._id}
                                          className="inline-flex items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-[10px] font-black text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
                                       >
                                          {updatingId === item.client._id ? <Loader2 size={13} className="animate-spin" /> : <Ban size={13} />}
                                          Suspend account
                                       </button>
                                    )}
                                 </div>
                              </div>
                           );
                        })}
                     </div>

                     <div className="flex flex-col-reverse gap-3 border-t border-[#493528] bg-[#17120f]/70 p-5 sm:flex-row sm:justify-between">
                        <button
                           type="button"
                           onClick={() => setBlockedDeleteClients([])}
                           className="rounded-xl border border-[#75563d] px-5 py-3 text-sm font-bold text-[#d9cabb] transition hover:bg-white/5"
                        >
                           Close
                        </button>
                        {blockedDeleteClients.some((item) => item.client.status !== "suspended") && (
                           <button
                              type="button"
                              onClick={() => void suspendBlockedClients()}
                              disabled={suspendingBlocked}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e5bd88] to-[#b87945] px-5 py-3 text-sm font-black text-[#1d140e] transition hover:brightness-110 disabled:opacity-60"
                           >
                              {suspendingBlocked ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                              {suspendingBlocked ? "Suspending..." : "Suspend all blocked active clients"}
                           </button>
                        )}
                     </div>
                  </motion.div>
               </div>
            )}
         </AnimatePresence>
      </div>
   );
}
