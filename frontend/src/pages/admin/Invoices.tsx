import {
   useCallback,
   useEffect,
   useMemo,
   useState,
} from "react";
import type { FormEvent } from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
   FileText,
   Plus,
   Search,
   X,
   Eye,
   Pencil,
   RefreshCw,
   Loader2,
   AlertTriangle,
   CheckCircle2,
   Clock3,
   Wallet,
   IndianRupee,
   CalendarDays,
   UserRound,
   Trash2,
   Send,
   Receipt,
   PlusCircle,
   MinusCircle,
} from "lucide-react";

import adminInvoicesService from "../../services/adminInvoicesService";

import type {
   Invoice,
   InvoiceItem,
   InvoicePayload,
   InvoiceStatus,
} from "../../services/adminInvoicesService";

import adminClientsService from "../../services/adminClientsService";
import type { AdminClient } from "../../services/adminClientsService";

// ==========================================
// CONSTANTS
// ==========================================

const statusOptions: {
   value: InvoiceStatus | "all";
   label: string;
}[] = [
      { value: "all", label: "All Statuses" },
      { value: "draft", label: "Draft" },
      { value: "sent", label: "Sent" },
      { value: "partially_paid", label: "Partially Paid" },
      { value: "paid", label: "Paid" },
      { value: "overdue", label: "Overdue" },
      { value: "cancelled", label: "Cancelled" },
   ];

interface InvoiceItemForm {
   description: string;
   quantity: string;
   unitPrice: string;
   taxRate: string;
}

interface InvoiceForm {
   clientId: string;
   projectId: string;
   issueDate: string;
   dueDate: string;
   items: InvoiceItemForm[];
   discount: string;
   gstEnabled: boolean;
   gstin: string;
   placeOfSupply: string;
   notes: string;
   terms: string;
}

const emptyItem: InvoiceItemForm = {
   description: "",
   quantity: "1",
   unitPrice: "",
   taxRate: "0",
};

const emptyForm: InvoiceForm = {
   clientId: "",
   projectId: "",
   issueDate: new Date().toISOString().slice(0, 10),
   dueDate: "",
   items: [{ ...emptyItem }],
   discount: "0",
   gstEnabled: false,
   gstin: "",
   placeOfSupply: "",
   notes: "",
   terms: "",
};

// ==========================================
// HELPERS
// ==========================================

function money(value: number, currency = "INR") {
   return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
   }).format(Number(value || 0));
}

function formatDate(value?: string | null) {
   if (!value) return "Not set";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "Not set";

   return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function getDateInput(value?: string | null) {
   if (!value) return "";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "";

   return date.toISOString().slice(0, 10);
}

function getClientName(client: Invoice["client"]) {
   if (!client || typeof client === "string") {
      return "Unknown Client";
   }

   return `${client.firstName} ${client.lastName}`.trim();
}

function getStatusLabel(status: InvoiceStatus) {
   const labels: Record<InvoiceStatus, string> = {
      draft: "Draft",
      sent: "Sent",
      partially_paid: "Partially Paid",
      paid: "Paid",
      overdue: "Overdue",
      cancelled: "Cancelled",
   };

   return labels[status] ?? status;
}

function getStatusClass(status: InvoiceStatus) {
   const classes: Record<InvoiceStatus, string> = {
      draft: "text-slate-300 bg-slate-400/10 border-slate-400/20",
      sent: "text-sky-300 bg-sky-400/10 border-sky-400/20",
      partially_paid:
         "text-amber-300 bg-amber-400/10 border-amber-400/20",
      paid: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
      overdue: "text-rose-300 bg-rose-400/10 border-rose-400/20",
      cancelled: "text-slate-400 bg-slate-400/10 border-slate-400/20",
   };

   return classes[status];
}

function getInvoiceForm(invoice: Invoice): InvoiceForm {
   return {
      clientId:
         typeof invoice.client === "object"
            ? invoice.client._id
            : invoice.client,

      projectId:
         invoice.project && typeof invoice.project === "object"
            ? invoice.project._id
            : "",

      issueDate: getDateInput(invoice.issueDate),
      dueDate: getDateInput(invoice.dueDate),

      items: invoice.items.map((item) => ({
         description: item.description,
         quantity: String(item.quantity),
         unitPrice: String(item.unitPrice),
         taxRate: String(item.taxRate),
      })),

      discount: String(invoice.discount ?? 0),
      gstEnabled: invoice.gstEnabled,
      gstin: invoice.gstin ?? "",
      placeOfSupply: invoice.placeOfSupply ?? "",
      notes: invoice.notes ?? "",
      terms: invoice.terms ?? "",
   };
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Invoices() {
   const [invoices, setInvoices] = useState<Invoice[]>([]);
   const [clients, setClients] = useState<AdminClient[]>([]);

   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<InvoiceStatus | "all">("all");

   const [loading, setLoading] = useState(true);
   const [clientsLoading, setClientsLoading] = useState(false);
   const [saving, setSaving] = useState(false);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   const [showForm, setShowForm] = useState(false);
   const [editing, setEditing] = useState<Invoice | null>(null);
   const [selected, setSelected] = useState<Invoice | null>(null);

   const [form, setForm] = useState<InvoiceForm>(emptyForm);

   const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(
      null
   );

   // ==========================================
   // LOAD INVOICES
   // ==========================================

   const fetchInvoices = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const result = await adminInvoicesService.getInvoices({
            page: 1,
            limit: 100,
            status: filter === "all" ? undefined : filter,
         });

         setInvoices(result.invoices ?? []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load invoices."
         );
      } finally {
         setLoading(false);
      }
   }, [filter]);

   // ==========================================
   // LOAD CLIENTS
   // ==========================================

   const fetchClients = useCallback(async () => {
      setClientsLoading(true);

      try {
         const result = await adminClientsService.getClients({
            page: 1,
            limit: 100,
            status: "active",
         });

         setClients(result.clients ?? []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load clients."
         );
      } finally {
         setClientsLoading(false);
      }
   }, []);

   useEffect(() => {
      void fetchInvoices();
   }, [fetchInvoices]);

   // ==========================================
   // SEARCH
   // ==========================================

   const filteredInvoices = useMemo(() => {
      const query = search.trim().toLowerCase();

      if (!query) return invoices;

      return invoices.filter((invoice) => {
         const clientName = getClientName(invoice.client);

         return (
            invoice.invoiceNumber.toLowerCase().includes(query) ||
            clientName.toLowerCase().includes(query)
         );
      });
   }, [invoices, search]);

   // ==========================================
   // CALCULATIONS
   // ==========================================

   const stats = useMemo(() => {
      const totalInvoices = invoices.length;

      const paidAmount = invoices.reduce(
         (sum, invoice) => sum + Number(invoice.amountPaid || 0),
         0
      );

      const pendingAmount = invoices.reduce(
         (sum, invoice) =>
            sum +
            (invoice.status !== "cancelled"
               ? Number(invoice.balanceDue || 0)
               : 0),
         0
      );

      const totalRevenue = invoices.reduce(
         (sum, invoice) =>
            sum +
            (invoice.status !== "cancelled"
               ? Number(invoice.total || 0)
               : 0),
         0
      );

      return [
         {
            title: "Total Invoices",
            value: String(totalInvoices),
            icon: FileText,
            color: "text-sky-400",
            bg: "bg-sky-400/10",
         },
         {
            title: "Paid Amount",
            value: money(paidAmount),
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-400/10",
         },
         {
            title: "Pending Amount",
            value: money(pendingAmount),
            icon: Clock3,
            color: "text-amber-400",
            bg: "bg-amber-400/10",
         },
         {
            title: "Total Revenue",
            value: money(totalRevenue),
            icon: Wallet,
            color: "text-purple-400",
            bg: "bg-purple-400/10",
         },
      ];
   }, [invoices]);

   // ==========================================
   // FORM ACTIONS
   // ==========================================

   function openCreate() {
      setEditing(null);
      setForm({
         ...emptyForm,
         clientId: clients[0]?._id ?? "",
      });

      setError("");
      setSuccess("");
      setShowForm(true);

      void fetchClients();
   }

   function openEdit(invoice: Invoice) {
      if (
         invoice.status === "paid" ||
         invoice.status === "cancelled"
      ) {
         setError("Paid or cancelled invoices cannot be edited.");
         return;
      }

      setEditing(invoice);
      setForm(getInvoiceForm(invoice));

      setError("");
      setSuccess("");
      setShowForm(true);

      void fetchClients();
   }

   function closeForm() {
      if (saving) return;

      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
   }

   function updateItem(
      index: number,
      key: keyof InvoiceItemForm,
      value: string
   ) {
      setForm((previous) => ({
         ...previous,
         items: previous.items.map((item, itemIndex) =>
            itemIndex === index
               ? { ...item, [key]: value }
               : item
         ),
      }));
   }

   function addItem() {
      setForm((previous) => ({
         ...previous,
         items: [...previous.items, { ...emptyItem }],
      }));
   }

   function removeItem(index: number) {
      setForm((previous) => ({
         ...previous,
         items:
            previous.items.length <= 1
               ? previous.items
               : previous.items.filter(
                  (_, itemIndex) => itemIndex !== index
               ),
      }));
   }

   // ==========================================
   // LIVE TOTALS
   // ==========================================

   const totals = useMemo(() => {
      const subtotal = form.items.reduce((sum, item) => {
         return (
            sum +
            Math.max(0, Number(item.quantity || 0)) *
            Math.max(0, Number(item.unitPrice || 0))
         );
      }, 0);

      const taxAmount = form.items.reduce((sum, item) => {
         const amount =
            Math.max(0, Number(item.quantity || 0)) *
            Math.max(0, Number(item.unitPrice || 0));

         return sum + amount * (Number(item.taxRate || 0) / 100);
      }, 0);

      const discount = Math.max(0, Number(form.discount || 0));

      return {
         subtotal,
         taxAmount,
         discount,
         total: Math.max(0, subtotal + taxAmount - discount),
      };
   }, [form.items, form.discount]);

   // ==========================================
   // SAVE INVOICE
   // ==========================================

   async function saveInvoice(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();

      setError("");
      setSuccess("");

      if (!form.clientId) {
         setError("Please select an active client.");
         return;
      }

      if (!form.dueDate) {
         setError("Please select invoice due date.");
         return;
      }

      if (form.dueDate < form.issueDate) {
         setError("Due date cannot be earlier than issue date.");
         return;
      }

      if (form.items.length === 0) {
         setError("At least one invoice item is required.");
         return;
      }

      const items: InvoiceItem[] = [];

      for (const item of form.items) {
         const quantity = Number(item.quantity);
         const unitPrice = Number(item.unitPrice);
         const taxRate = Number(item.taxRate);

         if (!item.description.trim()) {
            setError("Every invoice item needs a description.");
            return;
         }

         if (
            !Number.isFinite(quantity) ||
            quantity <= 0 ||
            !Number.isFinite(unitPrice) ||
            unitPrice < 0 ||
            !Number.isFinite(taxRate) ||
            taxRate < 0 ||
            taxRate > 100
         ) {
            setError("Please enter valid quantity, price and tax rate.");
            return;
         }

         items.push({
            description: item.description.trim(),
            quantity,
            unitPrice,
            taxRate,
         });
      }

      if (form.gstEnabled) {
         const gstin = form.gstin.trim().toUpperCase();

         if (!/^[A-Z0-9]{15}$/.test(gstin)) {
            setError("Please enter a valid 15-character GSTIN.");
            return;
         }
      }

      if (totals.discount > totals.subtotal + totals.taxAmount) {
         setError("Discount cannot exceed invoice amount.");
         return;
      }

      const payload: InvoicePayload = {
         clientId: form.clientId,
         ...(form.projectId ? { projectId: form.projectId } : {}),
         items,
         discount: totals.discount,
         currency: "INR",
         gstEnabled: form.gstEnabled,
         ...(form.gstEnabled
            ? {
               gstin: form.gstin.trim().toUpperCase(),
               ...(form.placeOfSupply.trim()
                  ? { placeOfSupply: form.placeOfSupply.trim() }
                  : {}),
            }
            : {}),
         issueDate: form.issueDate,
         dueDate: form.dueDate,
         ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
         ...(form.terms.trim() ? { terms: form.terms.trim() } : {}),
      };

      setSaving(true);

      try {
         if (editing) {
            await adminInvoicesService.updateInvoice(editing._id, {
               items: payload.items,
               discount: payload.discount,
               dueDate: payload.dueDate,
               gstEnabled: payload.gstEnabled,
               gstin: payload.gstin ?? null,
               placeOfSupply: payload.placeOfSupply ?? null,
               notes: payload.notes ?? "",
               terms: payload.terms ?? "",
            });

            setSuccess("Invoice successfully updated.");
         } else {
            await adminInvoicesService.createInvoice(payload);

            setSuccess("New invoice successfully created.");
         }

         setShowForm(false);
         setEditing(null);
         setForm(emptyForm);

         await fetchInvoices();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Invoice could not be saved."
         );
      } finally {
         setSaving(false);
      }
   }

   // ==========================================
   // UPDATE STATUS
   // ==========================================

   async function changeStatus(
      invoice: Invoice,
      status: "sent" | "cancelled"
   ) {
      const message =
         status === "sent"
            ? `Send invoice ${invoice.invoiceNumber}?`
            : `Cancel invoice ${invoice.invoiceNumber}?`;

      if (!window.confirm(message)) return;

      setStatusUpdatingId(invoice._id);
      setError("");
      setSuccess("");

      try {
         const updated = await adminInvoicesService.updateStatus(
            invoice._id,
            status
         );

         setInvoices((previous) =>
            previous.map((item) =>
               item._id === updated._id ? updated : item
            )
         );

         if (selected?._id === updated._id) {
            setSelected(updated);
         }

         setSuccess(
            status === "sent"
               ? "Invoice marked as sent."
               : "Invoice cancelled successfully."
         );

         await fetchInvoices();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Invoice status could not be updated."
         );
      } finally {
         setStatusUpdatingId(null);
      }
   }

   // ==========================================
   // CLIENTS
   // ==========================================

   const activeClients = clients.filter(
      (client) => client.status === "active"
   );

   // ==========================================
   // RENDER
   // ==========================================

   return (
      <div className="mx-auto max-w-[1600px] space-y-8">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-xs font-bold tracking-[0.25em] text-[#d5a36c]">
                  FINANCE / BILLING
               </p>

               <h1 className="mt-2 text-3xl font-black text-[#f5ebdd] md:text-4xl">
                  Invoices Management
               </h1>

               <p className="mt-2 text-sm text-[#a99582]">
                  Create, manage and track client invoices.
               </p>
            </div>

            <div className="flex gap-3">
               <button
                  onClick={() => void fetchInvoices()}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-xl border border-[#75563d] px-4 py-3 text-sm font-semibold text-[#e5bd88] hover:bg-[#38251b] disabled:opacity-50"
               >
                  <RefreshCw
                     size={17}
                     className={loading ? "animate-spin" : ""}
                  />
               </button>

               <button
                  onClick={openCreate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] px-5 py-3 font-bold text-[#17120f]"
               >
                  <Plus size={19} />
                  Create Invoice
               </button>
            </div>
         </div>

         {/* ALERTS */}

         <AnimatePresence>
            {(error || success) && (
               <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${error
                        ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                        : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                     }`}
               >
                  {error ? (
                     <AlertTriangle size={18} />
                  ) : (
                     <CheckCircle2 size={18} />
                  )}

                  <p className="flex-1">{error || success}</p>

                  <button
                     onClick={() => {
                        setError("");
                        setSuccess("");
                     }}
                     aria-label="Dismiss alert"
                  >
                     <X size={17} />
                  </button>
               </motion.div>
            )}
         </AnimatePresence>

         {/* STATS */}

         <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item, index) => {
               const Icon = item.icon;

               return (
                  <motion.div
                     key={item.title}
                     initial={{ opacity: 0, y: 15 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.08 }}
                     className="rounded-2xl border border-[#493528] bg-[#211914] p-5"
                  >
                     <div className="flex items-center justify-between">
                        <span
                           className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                        >
                           <Icon size={24} />
                        </span>

                        <span className="text-xl font-black text-[#f5ebdd] sm:text-2xl">
                           {item.value}
                        </span>
                     </div>

                     <p className="mt-5 text-sm text-[#a99582]">
                        {item.title}
                     </p>
                  </motion.div>
               );
            })}
         </div>

         {/* INVOICE DIRECTORY */}

         <div className="overflow-hidden rounded-2xl border border-[#493528] bg-[#211914]">
            <div className="flex flex-col justify-between gap-4 border-b border-[#493528] p-5 lg:flex-row lg:items-center">
               <div>
                  <h2 className="text-lg font-bold text-[#f5ebdd]">
                     All Invoices
                  </h2>

                  <p className="mt-1 text-xs text-[#a99582]">
                     {filteredInvoices.length} invoices found
                  </p>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] px-4">
                     <Search size={18} className="text-[#a99582]" />

                     <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search invoice or client..."
                        className="w-full bg-transparent py-3 text-sm text-[#f5ebdd] outline-none sm:w-52"
                     />
                  </div>

                  <select
                     value={filter}
                     onChange={(event) =>
                        setFilter(event.target.value as InvoiceStatus | "all")
                     }
                     className="rounded-xl border border-[#493528] bg-[#17120f] px-4 py-3 text-sm text-[#f5ebdd] outline-none"
                  >
                     {statusOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                           {item.label}
                        </option>
                     ))}
                  </select>
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full min-w-[1000px] text-left">
                  <thead className="bg-[#302219] text-xs text-[#a99582]">
                     <tr>
                        <th className="px-6 py-4">INVOICE</th>
                        <th className="px-6 py-4">CLIENT</th>
                        <th className="px-6 py-4">INVOICE DATE</th>
                        <th className="px-6 py-4">DUE DATE</th>
                        <th className="px-6 py-4">AMOUNT</th>
                        <th className="px-6 py-4">BALANCE</th>
                        <th className="px-6 py-4">STATUS</th>
                        <th className="px-6 py-4">ACTIONS</th>
                     </tr>
                  </thead>

                  <tbody>
                     {loading ? (
                        <tr>
                           <td
                              colSpan={8}
                              className="p-12 text-center text-[#d5a36c]"
                           >
                              <span className="inline-flex items-center gap-3">
                                 <Loader2
                                    size={20}
                                    className="animate-spin"
                                 />
                                 Loading invoices...
                              </span>
                           </td>
                        </tr>
                     ) : filteredInvoices.length === 0 ? (
                        <tr>
                           <td
                              colSpan={8}
                              className="p-12 text-center text-[#a99582]"
                           >
                              <Receipt
                                 size={38}
                                 className="mx-auto mb-3 opacity-50"
                              />

                              No invoices found. Create your first invoice.
                           </td>
                        </tr>
                     ) : (
                        filteredInvoices.map((invoice) => (
                           <tr
                              key={invoice._id}
                              className="border-t border-[#493528] hover:bg-[#302219]/40"
                           >
                              <td className="px-6 py-5">
                                 <p className="font-semibold text-[#f5ebdd]">
                                    {invoice.invoiceNumber}
                                 </p>

                                 <p className="mt-1 text-xs text-[#a99582]">
                                    {invoice.currency}
                                 </p>
                              </td>

                              <td className="px-6 py-5 text-sm text-[#d9cabb]">
                                 {getClientName(invoice.client)}
                              </td>

                              <td className="px-6 py-5 text-sm text-[#a99582]">
                                 {formatDate(invoice.issueDate)}
                              </td>

                              <td className="px-6 py-5 text-sm text-[#a99582]">
                                 {formatDate(invoice.dueDate)}
                              </td>

                              <td className="px-6 py-5 font-semibold text-[#f5ebdd]">
                                 {money(invoice.total, invoice.currency)}
                              </td>

                              <td className="px-6 py-5 font-semibold text-amber-300">
                                 {money(invoice.balanceDue, invoice.currency)}
                              </td>

                              <td className="px-6 py-5">
                                 <span
                                    className={`rounded-full border px-3 py-1.5 text-xs ${getStatusClass(
                                       invoice.status
                                    )}`}
                                 >
                                    {getStatusLabel(invoice.status)}
                                 </span>
                              </td>

                              <td className="px-6 py-5">
                                 <div className="flex gap-2">
                                    <button
                                       onClick={() => setSelected(invoice)}
                                       title="View Invoice"
                                       className="rounded-lg bg-sky-400/10 p-2 text-sky-400"
                                    >
                                       <Eye size={17} />
                                    </button>

                                    <button
                                       onClick={() => openEdit(invoice)}
                                       title="Edit Invoice"
                                       disabled={
                                          invoice.status === "paid" ||
                                          invoice.status === "cancelled"
                                       }
                                       className="rounded-lg bg-amber-400/10 p-2 text-amber-400 disabled:opacity-30"
                                    >
                                       <Pencil size={17} />
                                    </button>

                                    {invoice.status === "draft" && (
                                       <button
                                          onClick={() =>
                                             void changeStatus(invoice, "sent")
                                          }
                                          disabled={
                                             statusUpdatingId === invoice._id
                                          }
                                          title="Mark as Sent"
                                          className="rounded-lg bg-emerald-400/10 p-2 text-emerald-400 disabled:opacity-40"
                                       >
                                          {statusUpdatingId === invoice._id ? (
                                             <Loader2
                                                size={17}
                                                className="animate-spin"
                                             />
                                          ) : (
                                             <Send size={17} />
                                          )}
                                       </button>
                                    )}
                                 </div>
                              </td>
                           </tr>
                        ))
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {/* CREATE / EDIT MODAL */}

         <AnimatePresence>
            {showForm && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
                  <motion.form
                     initial={{ opacity: 0, scale: 0.95, y: 20 }}
                     animate={{ opacity: 1, scale: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     onSubmit={saveInvoice}
                     className="my-auto max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-3xl border border-[#75563d] bg-[#211914] p-6 sm:p-7"
                  >
                     {/* FORM HEADER */}

                     <div className="flex items-center justify-between">
                        <div>
                           <h2 className="text-2xl font-bold text-[#f5ebdd]">
                              {editing
                                 ? "Edit Invoice"
                                 : "Create New Invoice"}
                           </h2>

                           <p className="mt-1 text-sm text-[#a99582]">
                              FactorialCube Billing
                           </p>
                        </div>

                        <button
                           type="button"
                           onClick={closeForm}
                           className="rounded-lg bg-[#38251b] p-2 text-[#e5bd88]"
                        >
                           <X size={21} />
                        </button>
                     </div>

                     {/* CLIENT */}

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Select Client *
                        </label>

                        <select
                           required
                           value={form.clientId}
                           onChange={(event) =>
                              setForm({
                                 ...form,
                                 clientId: event.target.value,
                              })
                           }
                           disabled={clientsLoading || Boolean(editing)}
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                        >
                           <option value="">
                              {clientsLoading
                                 ? "Loading clients..."
                                 : "Choose client"}
                           </option>

                           {activeClients.map((client) => (
                              <option key={client._id} value={client._id}>
                                 {client.firstName} {client.lastName} -{" "}
                                 {client.email}
                              </option>
                           ))}
                        </select>

                        {!clientsLoading && activeClients.length === 0 && (
                           <p className="mt-2 text-xs text-amber-400">
                              No active clients found. Create or activate a
                              client first.
                           </p>
                        )}
                     </div>

                     {/* DATES */}

                     <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Issue Date *
                           </label>

                           <input
                              required
                              type="date"
                              value={form.issueDate}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    issueDate: event.target.value,
                                 })
                              }
                              disabled={Boolean(editing)}
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Due Date *
                           </label>

                           <input
                              required
                              type="date"
                              value={form.dueDate}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    dueDate: event.target.value,
                                 })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>
                     </div>

                     {/* INVOICE ITEMS */}

                     <div>
                        <div className="mb-3 flex items-center justify-between">
                           <h3 className="font-bold text-[#f5ebdd]">
                              Invoice Items
                           </h3>

                           <button
                              type="button"
                              onClick={addItem}
                              disabled={form.items.length >= 100}
                              className="flex items-center gap-2 text-sm font-semibold text-[#e5bd88] disabled:opacity-40"
                           >
                              <PlusCircle size={17} />
                              Add Item
                           </button>
                        </div>

                        <div className="space-y-4">
                           {form.items.map((item, index) => (
                              <div
                                 key={index}
                                 className="rounded-2xl border border-[#75563d]/50 bg-[#17120f] p-4"
                              >
                                 <div className="mb-3 flex items-center justify-between">
                                    <p className="text-sm font-semibold text-[#e5bd88]">
                                       Item {index + 1}
                                    </p>

                                    {form.items.length > 1 && (
                                       <button
                                          type="button"
                                          onClick={() => removeItem(index)}
                                          className="text-rose-400"
                                          title="Remove item"
                                       >
                                          <MinusCircle size={18} />
                                       </button>
                                    )}
                                 </div>

                                 <input
                                    required
                                    minLength={2}
                                    maxLength={500}
                                    value={item.description}
                                    onChange={(event) =>
                                       updateItem(
                                          index,
                                          "description",
                                          event.target.value
                                       )
                                    }
                                    placeholder="Service / Description"
                                    className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-4 text-sm text-[#f5ebdd] outline-none focus:border-[#d5a36c]"
                                 />

                                 <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                    <div>
                                       <label className="mb-2 block text-xs text-[#a99582]">
                                          Quantity
                                       </label>

                                       <input
                                          required
                                          type="number"
                                          min="0.01"
                                          max="100000"
                                          step="0.01"
                                          value={item.quantity}
                                          onChange={(event) =>
                                             updateItem(
                                                index,
                                                "quantity",
                                                event.target.value
                                             )
                                          }
                                          className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-3 text-sm text-[#f5ebdd] outline-none"
                                       />
                                    </div>

                                    <div>
                                       <label className="mb-2 block text-xs text-[#a99582]">
                                          Unit Price ₹
                                       </label>

                                       <input
                                          required
                                          type="number"
                                          min="0"
                                          max="100000000"
                                          step="0.01"
                                          value={item.unitPrice}
                                          onChange={(event) =>
                                             updateItem(
                                                index,
                                                "unitPrice",
                                                event.target.value
                                             )
                                          }
                                          placeholder="0.00"
                                          className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-3 text-sm text-[#f5ebdd] outline-none"
                                       />
                                    </div>

                                    <div>
                                       <label className="mb-2 block text-xs text-[#a99582]">
                                          Tax Rate %
                                       </label>

                                       <input
                                          type="number"
                                          min="0"
                                          max="100"
                                          step="0.01"
                                          value={item.taxRate}
                                          onChange={(event) =>
                                             updateItem(
                                                index,
                                                "taxRate",
                                                event.target.value
                                             )
                                          }
                                          className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-3 text-sm text-[#f5ebdd] outline-none"
                                       />
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>

                     {/* DISCOUNT */}

                     <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Discount ₹
                           </label>

                           <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={form.discount}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    discount: event.target.value,
                                 })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>

                        <div className="flex items-center gap-3 pt-7">
                           <input
                              id="gstEnabled"
                              type="checkbox"
                              checked={form.gstEnabled}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    gstEnabled: event.target.checked,
                                 })
                              }
                              className="h-4 w-4 accent-[#d5a36c]"
                           />

                           <label
                              htmlFor="gstEnabled"
                              className="text-sm text-[#d9cabb]"
                           >
                              Enable GST details
                           </label>
                        </div>
                     </div>

                     {/* GST DETAILS */}

                     {form.gstEnabled && (
                        <div className="grid gap-4 rounded-2xl border border-[#75563d]/50 bg-[#17120f] p-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-sm text-[#d9cabb]">
                                 GSTIN *
                              </label>

                              <input
                                 required
                                 minLength={15}
                                 maxLength={15}
                                 value={form.gstin}
                                 onChange={(event) =>
                                    setForm({
                                       ...form,
                                       gstin: event.target.value.toUpperCase(),
                                    })
                                 }
                                 placeholder="15-character GSTIN"
                                 className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-3 text-sm uppercase text-[#f5ebdd] outline-none"
                              />
                           </div>

                           <div>
                              <label className="mb-2 block text-sm text-[#d9cabb]">
                                 Place of Supply
                              </label>

                              <input
                                 maxLength={100}
                                 value={form.placeOfSupply}
                                 onChange={(event) =>
                                    setForm({
                                       ...form,
                                       placeOfSupply: event.target.value,
                                    })
                                 }
                                 placeholder="e.g. Rajasthan"
                                 className="w-full rounded-xl border border-[#75563d]/60 bg-[#211914] p-3 text-sm text-[#f5ebdd] outline-none"
                              />
                           </div>
                        </div>
                     )}

                     {/* TOTAL SUMMARY */}

                     <div className="rounded-2xl border border-[#75563d]/50 bg-[#17120f] p-5">
                        <h3 className="mb-4 font-bold text-[#f5ebdd]">
                           Invoice Summary
                        </h3>

                        <div className="space-y-3 text-sm">
                           <div className="flex justify-between text-[#a99582]">
                              <span>Subtotal</span>
                              <span>{money(totals.subtotal)}</span>
                           </div>

                           <div className="flex justify-between text-[#a99582]">
                              <span>Tax Amount</span>
                              <span>{money(totals.taxAmount)}</span>
                           </div>

                           <div className="flex justify-between text-[#a99582]">
                              <span>Discount</span>
                              <span>- {money(totals.discount)}</span>
                           </div>

                           <div className="border-t border-[#493528] pt-3">
                              <div className="flex justify-between text-lg font-black text-[#e5bd88]">
                                 <span>Grand Total</span>
                                 <span>{money(totals.total)}</span>
                              </div>
                           </div>
                        </div>
                     </div>

                     {/* NOTES */}

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Notes
                        </label>

                        <textarea
                           rows={2}
                           maxLength={2000}
                           value={form.notes}
                           onChange={(event) =>
                              setForm({
                                 ...form,
                                 notes: event.target.value,
                              })
                           }
                           placeholder="Additional invoice notes..."
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                        />
                     </div>

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Terms & Conditions
                        </label>

                        <textarea
                           rows={2}
                           maxLength={3000}
                           value={form.terms}
                           onChange={(event) =>
                              setForm({
                                 ...form,
                                 terms: event.target.value,
                              })
                           }
                           placeholder="Payment terms and conditions..."
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                        />
                     </div>

                     {/* FORM ACTIONS */}

                     <div className="flex gap-3 pt-2">
                        <button
                           type="button"
                           onClick={closeForm}
                           disabled={saving}
                           className="flex-1 rounded-xl border border-[#75563d] py-4 text-[#d9cabb] disabled:opacity-50"
                        >
                           Cancel
                        </button>

                        <button
                           type="submit"
                           disabled={
                              saving ||
                              clientsLoading ||
                              activeClients.length === 0
                           }
                           className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] py-4 font-bold text-[#17120f] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                           {saving ? (
                              <>
                                 <Loader2
                                    size={18}
                                    className="animate-spin"
                                 />
                                 Saving...
                              </>
                           ) : editing ? (
                              "Save Changes"
                           ) : (
                              "Create Invoice"
                           )}
                        </button>
                     </div>
                  </motion.form>
               </div>
            )}
         </AnimatePresence>

         {/* INVOICE DETAILS */}

         <AnimatePresence>
            {selected && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
                  <motion.div
                     initial={{ opacity: 0, scale: 0.95, y: 20 }}
                     animate={{ opacity: 1, scale: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#75563d] bg-[#211914] p-6 sm:p-7"
                  >
                     <div className="flex items-center justify-between">
                        <div>
                           <h2 className="text-xl font-bold text-[#f5ebdd]">
                              Invoice Details
                           </h2>

                           <p className="mt-1 text-sm text-[#a99582]">
                              {selected.invoiceNumber}
                           </p>
                        </div>

                        <button
                           onClick={() => setSelected(null)}
                           className="rounded-lg bg-[#38251b] p-2 text-[#e5bd88]"
                        >
                           <X size={20} />
                        </button>
                     </div>

                     <div className="mt-6 rounded-2xl border border-[#493528] bg-[#17120f] p-5">
                        <p className="text-xs tracking-wider text-[#a99582]">
                           TOTAL INVOICE AMOUNT
                        </p>

                        <h3 className="mt-2 text-3xl font-black text-[#e5bd88]">
                           {money(selected.total, selected.currency)}
                        </h3>

                        <span
                           className={`mt-4 inline-flex rounded-full border px-3 py-1.5 text-xs ${getStatusClass(
                              selected.status
                           )}`}
                        >
                           {getStatusLabel(selected.status)}
                        </span>
                     </div>

                     <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl border border-[#493528] p-4">
                           <p className="text-xs text-[#a99582]">
                              CLIENT
                           </p>

                           <p className="mt-2 font-semibold text-[#f5ebdd]">
                              {getClientName(selected.client)}
                           </p>

                           {typeof selected.client === "object" && (
                              <p className="mt-1 text-xs text-[#a99582]">
                                 {selected.client.email}
                              </p>
                           )}
                        </div>

                        <div className="rounded-xl border border-[#493528] p-4">
                           <p className="text-xs text-[#a99582]">
                              DUE DATE
                           </p>

                           <p className="mt-2 font-semibold text-[#f5ebdd]">
                              {formatDate(selected.dueDate)}
                           </p>
                        </div>
                     </div>

                     <div className="mt-6">
                        <h3 className="mb-3 font-bold text-[#f5ebdd]">
                           Invoice Items
                        </h3>

                        <div className="overflow-x-auto rounded-xl border border-[#493528]">
                           <table className="w-full min-w-[450px] text-sm">
                              <thead className="bg-[#302219] text-[#a99582]">
                                 <tr>
                                    <th className="p-3 text-left">
                                       Description
                                    </th>
                                    <th className="p-3 text-right">
                                       Qty
                                    </th>
                                    <th className="p-3 text-right">
                                       Price
                                    </th>
                                    <th className="p-3 text-right">
                                       Amount
                                    </th>
                                 </tr>
                              </thead>

                              <tbody>
                                 {selected.items.map((item, index) => (
                                    <tr
                                       key={index}
                                       className="border-t border-[#493528] text-[#d9cabb]"
                                    >
                                       <td className="p-3">
                                          {item.description}
                                          <p className="mt-1 text-xs text-[#a99582]">
                                             Tax: {item.taxRate}%
                                          </p>
                                       </td>

                                       <td className="p-3 text-right">
                                          {item.quantity}
                                       </td>

                                       <td className="p-3 text-right">
                                          {money(item.unitPrice, selected.currency)}
                                       </td>

                                       <td className="p-3 text-right">
                                          {money(
                                             item.amount ??
                                             item.quantity * item.unitPrice,
                                             selected.currency
                                          )}
                                       </td>
                                    </tr>
                                 ))}
                              </tbody>
                           </table>
                        </div>
                     </div>

                     <div className="mt-5 space-y-3 rounded-xl border border-[#493528] p-4 text-sm">
                        <div className="flex justify-between text-[#a99582]">
                           <span>Subtotal</span>
                           <span>
                              {money(selected.subtotal, selected.currency)}
                           </span>
                        </div>

                        <div className="flex justify-between text-[#a99582]">
                           <span>Tax</span>
                           <span>
                              {money(selected.taxAmount, selected.currency)}
                           </span>
                        </div>

                        <div className="flex justify-between text-[#a99582]">
                           <span>Discount</span>
                           <span>
                              {money(selected.discount, selected.currency)}
                           </span>
                        </div>

                        <div className="flex justify-between font-bold text-emerald-300">
                           <span>Amount Paid</span>
                           <span>
                              {money(selected.amountPaid, selected.currency)}
                           </span>
                        </div>

                        <div className="flex justify-between font-bold text-amber-300">
                           <span>Balance Due</span>
                           <span>
                              {money(selected.balanceDue, selected.currency)}
                           </span>
                        </div>

                        <div className="flex justify-between border-t border-[#493528] pt-3 text-lg font-black text-[#e5bd88]">
                           <span>Total</span>
                           <span>
                              {money(selected.total, selected.currency)}
                           </span>
                        </div>
                     </div>

                     {selected.gstEnabled && (
                        <div className="mt-5 rounded-xl border border-[#493528] p-4 text-sm text-[#d9cabb]">
                           <p className="font-semibold text-[#e5bd88]">
                              GST Details
                           </p>

                           <p className="mt-2">
                              GSTIN: {selected.gstin || "Not available"}
                           </p>

                           <p className="mt-1">
                              Place of Supply:{" "}
                              {selected.placeOfSupply || "Not available"}
                           </p>
                        </div>
                     )}

                     {selected.notes && (
                        <div className="mt-5">
                           <p className="font-semibold text-[#e5bd88]">
                              Notes
                           </p>

                           <p className="mt-2 whitespace-pre-wrap text-sm text-[#a99582]">
                              {selected.notes}
                           </p>
                        </div>
                     )}

                     {selected.terms && (
                        <div className="mt-5">
                           <p className="font-semibold text-[#e5bd88]">
                              Terms & Conditions
                           </p>

                           <p className="mt-2 whitespace-pre-wrap text-sm text-[#a99582]">
                              {selected.terms}
                           </p>
                        </div>
                     )}

                     {/* STATUS ACTIONS */}

                     <div className="mt-7 flex flex-wrap gap-3">
                        {selected.status === "draft" && (
                           <button
                              onClick={() =>
                                 void changeStatus(selected, "sent")
                              }
                              disabled={statusUpdatingId === selected._id}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400/10 py-3 text-sm font-semibold text-emerald-300 disabled:opacity-50"
                           >
                              <Send size={17} />
                              Mark as Sent
                           </button>
                        )}

                        {selected.status !== "paid" &&
                           selected.status !== "cancelled" &&
                           selected.amountPaid === 0 && (
                              <button
                                 onClick={() =>
                                    void changeStatus(selected, "cancelled")
                                 }
                                 disabled={statusUpdatingId === selected._id}
                                 className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-400/10 py-3 text-sm font-semibold text-rose-300 disabled:opacity-50"
                              >
                                 <X size={17} />
                                 Cancel Invoice
                              </button>
                           )}
                     </div>

                     <button
                        onClick={() => setSelected(null)}
                        className="mt-4 w-full rounded-xl border border-[#75563d] py-3 text-[#e5bd88]"
                     >
                        Close
                     </button>
                  </motion.div>
               </div>
            )}
         </AnimatePresence>
      </div>
   );
}
