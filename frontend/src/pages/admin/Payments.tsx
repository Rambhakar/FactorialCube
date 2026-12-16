import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Search,
   Plus,
   Wallet,
   CheckCircle2,
   Clock3,
   XCircle,
   Eye,
   X,
   IndianRupee,
   CreditCard,
   Banknote,
   CalendarDays,
   UserRound,
   RefreshCw,
   Smartphone,
   ReceiptText,
   AlertCircle,
   ShieldCheck,
   Loader2,
} from "lucide-react";

import adminPaymentsService, {
   type AdminPayment,
   type PaymentMethod,
   type PaymentStatus,
} from "../../services/adminPaymentsService";

import { adminInvoicesService } from "../../services/adminInvoicesService";
import type { Invoice } from "../../services/adminInvoicesService";

// ==========================================
// HELPERS
// ==========================================

const money = (amount: number, currency = "INR") =>
   new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
   }).format(amount || 0);

const formatDate = (date?: string | null) => {
   if (!date) return "Not available";

   return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
};

const getClientName = (client: AdminPayment["client"]) => {
   if (!client || typeof client === "string") return "Unknown client";

   return `${client.firstName || ""} ${client.lastName || ""}`.trim();
};

const getInvoiceNumber = (invoice: AdminPayment["invoice"]) => {
   if (!invoice || typeof invoice === "string") return "Not linked";
   return invoice.invoiceNumber;
};

const getMethodLabel = (method: PaymentMethod) => {
   const labels: Record<PaymentMethod, string> = {
      razorpay: "Razorpay",
      cash: "Cash",
      bank_transfer: "Bank Transfer",
   };

   return labels[method] || method;
};

const getStatusLabel = (status: PaymentStatus) => {
   const labels: Record<PaymentStatus, string> = {
      pending: "Pending",
      processing: "Processing",
      completed: "Completed",
      failed: "Failed",
      refunded: "Refunded",
   };

   return labels[status] || status;
};

const statusStyles: Record<PaymentStatus, string> = {
   completed:
      "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
   pending:
      "bg-amber-500/10 text-amber-400 border-amber-500/20",
   processing:
      "bg-sky-500/10 text-sky-400 border-sky-500/20",
   failed:
      "bg-rose-500/10 text-rose-400 border-rose-500/20",
   refunded:
      "bg-violet-500/10 text-violet-400 border-violet-500/20",
};

const methodIcon = {
   razorpay: CreditCard,
   cash: Banknote,
   bank_transfer: Wallet,
};

type OfflineForm = {
   invoiceId: string;
   amount: string;
   method: "cash" | "bank_transfer";
   transactionReference: string;
   notes: string;
};

const emptyForm: OfflineForm = {
   invoiceId: "",
   amount: "",
   method: "cash",
   transactionReference: "",
   notes: "",
};

// ==========================================
// COMPONENT
// ==========================================

export default function Payments() {
   const [payments, setPayments] = useState<AdminPayment[]>([]);
   const [invoices, setInvoices] = useState<Invoice[]>([]);

   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("all");
   const [methodFilter, setMethodFilter] = useState("all");

   const [modal, setModal] = useState<"create" | "view" | null>(null);
   const [selected, setSelected] = useState<AdminPayment | null>(null);
   const [form, setForm] = useState<OfflineForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [error, setError] = useState("");
   const [successMessage, setSuccessMessage] = useState("");
   const [confirmPayment, setConfirmPayment] = useState<AdminPayment | null>(null);
   const [verifyingId, setVerifyingId] = useState<string | null>(null);

   // ==========================================
   // LOAD PAYMENTS
   // ==========================================

   const loadPayments = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const response = await adminPaymentsService.getPayments({
            page: 1,
            limit: 100,
         });

         setPayments(response.payments || []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load payments."
         );
      } finally {
         setLoading(false);
      }
   }, []);

   // ==========================================
   // LOAD INVOICES FOR OFFLINE PAYMENT
   // ==========================================

   const loadInvoices = useCallback(async () => {
      try {
         const response = await adminInvoicesService.getInvoices({
            page: 1,
            limit: 100,
         });

         setInvoices(response.invoices || []);
      } catch (err) {
         console.error("Unable to load invoices:", err);
      }
   }, []);

   useEffect(() => {
      void loadPayments();
      void loadInvoices();
   }, [loadPayments, loadInvoices]);

   // ==========================================
   // STATS
   // ==========================================

   const stats = useMemo(() => {
      const completed = payments.filter(
         (p) => p.status === "completed"
      );

      const pending = payments.filter(
         (p) => p.status === "pending" || p.status === "processing"
      );

      const failed = payments.filter(
         (p) => p.status === "failed"
      );

      const refunded = payments.filter(
         (p) => p.status === "refunded"
      );

      const collected = completed.reduce(
         (sum, p) => sum + p.amount,
         0
      );

      const pendingAmount = pending.reduce(
         (sum, p) => sum + p.amount,
         0
      );

      const failedAmount = failed.reduce(
         (sum, p) => sum + p.amount,
         0
      );

      return [
         {
            label: "Total Collected",
            value: money(collected),
            count: completed.length,
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
         },
         {
            label: "Pending Payments",
            value: money(pendingAmount),
            count: pending.length,
            icon: Clock3,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
         },
         {
            label: "Failed Payments",
            value: money(failedAmount),
            count: failed.length,
            icon: XCircle,
            color: "text-rose-400",
            bg: "bg-rose-500/10",
         },
         {
            label: "Total Transactions",
            value: payments.length,
            count: payments.length,
            icon: Wallet,
            color: "text-sky-400",
            bg: "bg-sky-500/10",
         },
      ];
   }, [payments]);

   // ==========================================
   // FILTER PAYMENTS
   // ==========================================

   const filteredPayments = useMemo(() => {
      const text = search.toLowerCase().trim();

      return payments.filter((payment) => {
         const matchesSearch =
            payment.paymentNumber.toLowerCase().includes(text) ||
            getClientName(payment.client).toLowerCase().includes(text) ||
            getInvoiceNumber(payment.invoice).toLowerCase().includes(text) ||
            (payment.transactionReference || "")
               .toLowerCase()
               .includes(text);

         const matchesStatus =
            filter === "all" || payment.status === filter;

         const matchesMethod =
            methodFilter === "all" || payment.method === methodFilter;

         return matchesSearch && matchesStatus && matchesMethod;
      });
   }, [payments, search, filter, methodFilter]);

   // ==========================================
   // AVAILABLE INVOICES
   // ==========================================

   const availableInvoices = useMemo(() => {
      return invoices.filter((invoice) => {
         const status = invoice.status;
         const balance = Number(invoice.balanceDue ?? 0);

         return (
            status !== "draft" &&
            status !== "cancelled" &&
            balance > 0
         );
      });
   }, [invoices]);

   // ==========================================
   // MODAL HANDLERS
   // ==========================================

   const openCreate = () => {
      setError("");
      setSuccessMessage("");
      setForm(emptyForm);
      setModal("create");

      void loadInvoices();
   };

   const openView = async (payment: AdminPayment) => {
      setSelected(payment);
      setModal("view");

      try {
         const fullPayment =
            await adminPaymentsService.getPaymentById(payment._id);

         setSelected(fullPayment);
      } catch (err) {
         console.error("Unable to load payment details:", err);
      }
   };

   const closeModal = () => {
      if (saving) return;

      setModal(null);
      setSelected(null);
      setError("");
   };

   // ==========================================
   // RECORD OFFLINE PAYMENT
   // ==========================================

   const savePayment = async () => {
      setError("");
      setSuccessMessage("");

      const amount = Number(form.amount);

      if (!form.invoiceId) {
         setError("Please select an invoice.");
         return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
         setError("Please enter a valid payment amount.");
         return;
      }

      const selectedInvoice = availableInvoices.find(
         (invoice) => invoice._id === form.invoiceId
      );

      if (!selectedInvoice) {
         setError("Selected invoice is not available for payment.");
         return;
      }

      if (amount > Number(selectedInvoice.balanceDue || 0)) {
         setError("Payment amount cannot exceed the invoice balance.");
         return;
      }

      setSaving(true);

      try {
         await adminPaymentsService.recordOfflinePayment({
            invoiceId: form.invoiceId,
            amount,
            method: form.method,
            transactionReference:
               form.transactionReference.trim() || undefined,
            notes: form.notes.trim() || undefined,
         });

         setModal(null);
         setForm(emptyForm);
         setSuccessMessage(
            "Offline payment recorded successfully. It is awaiting verification."
         );

         await Promise.all([loadPayments(), loadInvoices()]);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to record payment."
         );
      } finally {
         setSaving(false);
      }
   };

   // ==========================================
   // VERIFY OFFLINE PAYMENT
   // ==========================================

   const verifyPayment = async () => {
      if (!confirmPayment || verifyingId) return;

      const paymentToVerify = confirmPayment;

      setError("");
      setSuccessMessage("");
      setVerifyingId(paymentToVerify._id);

      try {
         await adminPaymentsService.verifyOfflinePayment(paymentToVerify._id);

         setConfirmPayment(null);
         setSuccessMessage(
            `Payment ${paymentToVerify.paymentNumber} verified successfully. The invoice balance has been updated.`
         );

         await Promise.all([loadPayments(), loadInvoices()]);

         if (selected?._id === paymentToVerify._id) {
            const updatedPayment =
               await adminPaymentsService.getPaymentById(paymentToVerify._id);
            setSelected(updatedPayment);
         }
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to verify this payment. Please refresh and try again."
         );
      } finally {
         setVerifyingId(null);
      }
   };

   // ==========================================
   // SELECTED INVOICE BALANCE
   // ==========================================

   const selectedInvoice = availableInvoices.find(
      (invoice) => invoice._id === form.invoiceId
   );

   // ==========================================
   // UI
   // ==========================================

   return (
      <div className="space-y-7 text-[#f4e9dc]">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-sm text-[#bd9876]">
                  Finance / Transactions
               </p>

               <h1 className="mt-1 text-3xl font-bold">
                  Payments Management
               </h1>

               <p className="mt-2 text-sm text-[#9d8978]">
                  Track client payments, transactions and collections.
               </p>
            </div>

            <div className="flex flex-wrap gap-3">
               <button
                  onClick={() => void Promise.all([loadPayments(), loadInvoices()])}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#49382c] px-4 py-3 text-sm hover:bg-[#38291f] disabled:opacity-50"
               >
                  <RefreshCw
                     size={17}
                     className={loading ? "animate-spin" : ""}
                  />
                  Refresh
               </button>

               <button
                  onClick={openCreate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77]"
               >
                  <Plus size={19} />
                  Record Offline Payment
               </button>
            </div>
         </div>

         {/* SUCCESS MESSAGE */}

         {successMessage && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
               <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
               {successMessage}
               <button
                  onClick={() => setSuccessMessage("")}
                  className="ml-auto"
               >
                  <X size={17} />
               </button>
            </div>
         )}

         {/* ERROR */}

         {error && !modal && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
               <AlertCircle size={19} className="shrink-0" />
               <span>{error}</span>
               <button
                  onClick={() => setError("")}
                  className="ml-auto"
               >
                  <X size={17} />
               </button>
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
                        <stat.icon
                           size={23}
                           className={stat.color}
                        />
                     </div>

                     <span className="text-xs text-[#9d8978]">
                        {stat.count} records
                     </span>
                  </div>

                  <p className="mt-5 text-sm text-[#b9a493]">
                     {stat.label}
                  </p>

                  <h2 className="mt-1 text-2xl font-bold">
                     {stat.value}
                  </h2>
               </motion.div>
            ))}
         </div>

         {/* TRANSACTIONS TABLE */}

         <div className="rounded-2xl border border-[#49382c] bg-[#211914] p-5">
            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
               <div>
                  <h2 className="text-xl font-semibold">
                     All Transactions
                  </h2>

                  <p className="mt-1 text-sm text-[#9d8978]">
                     {filteredPayments.length} payments found
                  </p>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <div className="flex items-center gap-2 rounded-xl border border-[#49382c] bg-[#17120f] px-3">
                     <Search size={18} className="text-[#bd9876]" />

                     <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search transaction..."
                        className="w-full bg-transparent py-3 text-sm outline-none sm:w-48"
                     />
                  </div>

                  <select
                     value={filter}
                     onChange={(e) => setFilter(e.target.value)}
                     className="rounded-xl border border-[#49382c] bg-[#17120f] px-3 py-3 text-sm outline-none"
                  >
                     <option value="all">All Statuses</option>
                     <option value="completed">Completed</option>
                     <option value="pending">Pending</option>
                     <option value="processing">Processing</option>
                     <option value="failed">Failed</option>
                     <option value="refunded">Refunded</option>
                  </select>

                  <select
                     value={methodFilter}
                     onChange={(e) => setMethodFilter(e.target.value)}
                     className="rounded-xl border border-[#49382c] bg-[#17120f] px-3 py-3 text-sm outline-none"
                  >
                     <option value="all">All Methods</option>
                     <option value="razorpay">Razorpay</option>
                     <option value="cash">Cash</option>
                     <option value="bank_transfer">Bank Transfer</option>
                  </select>
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full min-w-[1000px] text-left">
                  <thead>
                     <tr className="border-b border-[#49382c] text-xs uppercase tracking-wider text-[#9d8978]">
                        <th className="px-3 py-4">Payment ID</th>
                        <th className="px-3 py-4">Client</th>
                        <th className="px-3 py-4">Amount</th>
                        <th className="px-3 py-4">Method</th>
                        <th className="px-3 py-4">Date</th>
                        <th className="px-3 py-4">Status</th>
                        <th className="px-3 py-4 text-right">Actions</th>
                     </tr>
                  </thead>

                  <tbody>
                     {loading ? (
                        <tr>
                           <td colSpan={7} className="py-16 text-center text-[#9d8978]">
                              <RefreshCw
                                 size={24}
                                 className="mx-auto mb-3 animate-spin"
                              />
                              Loading payments...
                           </td>
                        </tr>
                     ) : filteredPayments.map((payment) => {
                        const MethodIcon = methodIcon[payment.method];

                        return (
                           <tr
                              key={payment._id}
                              className="border-b border-[#49382c]/60 hover:bg-[#2b211a]"
                           >
                              <td className="px-3 py-4 font-semibold text-[#e5bd88]">
                                 {payment.paymentNumber}
                              </td>

                              <td className="px-3 py-4">
                                 {getClientName(payment.client)}
                              </td>

                              <td className="px-3 py-4 font-semibold">
                                 {money(payment.amount, payment.currency)}
                              </td>

                              <td className="px-3 py-4">
                                 <span className="flex items-center gap-2 text-sm text-[#c8b5a4]">
                                    <MethodIcon
                                       size={17}
                                       className="text-sky-400"
                                    />
                                    {getMethodLabel(payment.method)}
                                 </span>
                              </td>

                              <td className="px-3 py-4 text-sm text-[#b9a493]">
                                 {formatDate(payment.paidAt || payment.createdAt)}
                              </td>

                              <td className="px-3 py-4">
                                 <span
                                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles[payment.status]}`}
                                 >
                                    {getStatusLabel(payment.status)}
                                 </span>
                              </td>

                              <td className="px-3 py-4">
                                 <div className="flex justify-end gap-2">
                                    {payment.status === "pending" &&
                                       (payment.method === "cash" ||
                                          payment.method === "bank_transfer") && (
                                          <button
                                             title="Verify received offline payment"
                                             onClick={() => {
                                                setError("");
                                                setConfirmPayment(payment);
                                             }}
                                             disabled={verifyingId === payment._id}
                                             className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                          >
                                             {verifyingId === payment._id ? (
                                                <Loader2 size={15} className="animate-spin" />
                                             ) : (
                                                <ShieldCheck size={15} />
                                             )}
                                             Verify
                                          </button>
                                       )}

                                    <button
                                       title="View details"
                                       onClick={() => void openView(payment)}
                                       className="rounded-lg bg-sky-500/10 p-2 text-sky-400 hover:bg-sky-500/20"
                                    >
                                       <Eye size={17} />
                                    </button>
                                 </div>
                              </td>
                           </tr>
                        );
                     })}

                     {!loading && filteredPayments.length === 0 && (
                        <tr>
                           <td
                              colSpan={7}
                              className="py-12 text-center text-[#9d8978]"
                           >
                              No payment records found.
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {/* VERIFY PAYMENT CONFIRMATION */}

         {confirmPayment && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
               <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#211914] p-6 shadow-2xl"
               >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                     <ShieldCheck size={25} />
                  </div>

                  <h2 className="text-xl font-bold">Verify received payment?</h2>
                  <p className="mt-2 text-sm leading-6 text-[#b9a493]">
                     Confirm only after you have actually received and checked this cash or bank transfer.
                     Verification will mark the payment completed and update its invoice balance.
                  </p>

                  <div className="mt-5 space-y-3 rounded-xl bg-[#17120f] p-4">
                     <div className="flex justify-between gap-3 text-sm">
                        <span className="text-[#9d8978]">Payment ID</span>
                        <span className="font-medium">{confirmPayment.paymentNumber}</span>
                     </div>
                     <div className="flex justify-between gap-3 text-sm">
                        <span className="text-[#9d8978]">Client</span>
                        <span className="font-medium">{getClientName(confirmPayment.client)}</span>
                     </div>
                     <div className="flex justify-between gap-3 text-sm">
                        <span className="text-[#9d8978]">Method</span>
                        <span className="font-medium">{getMethodLabel(confirmPayment.method)}</span>
                     </div>
                     <div className="flex justify-between gap-3 text-sm">
                        <span className="text-[#9d8978]">Amount</span>
                        <span className="font-bold text-emerald-300">
                           {money(confirmPayment.amount, confirmPayment.currency)}
                        </span>
                     </div>
                     {confirmPayment.transactionReference && (
                        <div className="flex justify-between gap-3 text-sm">
                           <span className="text-[#9d8978]">Reference</span>
                           <span className="max-w-[60%] break-all text-right">
                              {confirmPayment.transactionReference}
                           </span>
                        </div>
                     )}
                  </div>

                  <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                     <button
                        type="button"
                        onClick={() => setConfirmPayment(null)}
                        disabled={verifyingId !== null}
                        className="flex-1 rounded-xl border border-[#594432] py-3 text-[#d5b99e] hover:bg-[#38291f] disabled:opacity-50"
                     >
                        Cancel
                     </button>
                     <button
                        type="button"
                        onClick={() => void verifyPayment()}
                        disabled={verifyingId !== null}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                     >
                        {verifyingId ? (
                           <>
                              <Loader2 size={17} className="animate-spin" />
                              Verifying...
                           </>
                        ) : (
                           <>
                              <ShieldCheck size={17} />
                              Confirm & Verify
                           </>
                        )}
                     </button>
                  </div>
               </motion.div>
            </div>
         )}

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
                              ? "Record Offline Payment"
                              : "Payment Details"}
                        </h2>

                        <p className="mt-1 text-sm text-[#9d8978]">
                           FactorialCube Transactions
                        </p>
                     </div>

                     <button
                        onClick={closeModal}
                        className="rounded-lg bg-[#38291f] p-2 text-[#d5b99e] hover:bg-[#49382c]"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {/* VIEW PAYMENT */}

                  {modal === "view" && selected ? (
                     <div className="space-y-5">
                        <div className="rounded-xl bg-[#17120f] p-4">
                           <p className="text-xs text-[#9d8978]">
                              Payment Number
                           </p>

                           <h3 className="mt-1 text-lg font-bold text-[#e5bd88]">
                              {selected.paymentNumber}
                           </h3>

                           <span
                              className={`mt-3 inline-block rounded-full border px-3 py-1 text-xs ${statusStyles[selected.status]}`}
                           >
                              {getStatusLabel(selected.status)}
                           </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <div>
                              <UserRound size={19} className="mb-2 text-sky-400" />
                              <p className="text-xs text-[#9d8978]">Client</p>
                              <p className="mt-1 font-medium">
                                 {getClientName(selected.client)}
                              </p>
                           </div>

                           <div>
                              <IndianRupee size={19} className="mb-2 text-emerald-400" />
                              <p className="text-xs text-[#9d8978]">Amount</p>
                              <p className="mt-1 font-medium">
                                 {money(selected.amount, selected.currency)}
                              </p>
                           </div>

                           <div>
                              <CreditCard size={19} className="mb-2 text-violet-400" />
                              <p className="text-xs text-[#9d8978]">Payment Method</p>
                              <p className="mt-1">
                                 {getMethodLabel(selected.method)}
                              </p>
                           </div>

                           <div>
                              <CalendarDays size={19} className="mb-2 text-amber-400" />
                              <p className="text-xs text-[#9d8978]">Created Date</p>
                              <p className="mt-1">
                                 {formatDate(selected.createdAt)}
                              </p>
                           </div>
                        </div>

                        <div className="rounded-xl bg-[#17120f] p-4">
                           <p className="text-xs text-[#9d8978]">
                              Invoice Reference
                           </p>

                           <p className="mt-1 font-semibold">
                              {getInvoiceNumber(selected.invoice)}
                           </p>

                           {selected.transactionReference && (
                              <>
                                 <p className="mt-4 text-xs text-[#9d8978]">
                                    Transaction Reference
                                 </p>
                                 <p className="mt-1 break-all text-sm">
                                    {selected.transactionReference}
                                 </p>
                              </>
                           )}

                           {selected.receiptNumber && (
                              <>
                                 <p className="mt-4 text-xs text-[#9d8978]">
                                    Receipt Number
                                 </p>
                                 <p className="mt-1 text-sm">
                                    {selected.receiptNumber}
                                 </p>
                              </>
                           )}

                           {selected.verifiedBy && (
                              <>
                                 <p className="mt-4 text-xs text-[#9d8978]">
                                    Verified By
                                 </p>
                                 <p className="mt-1 text-sm">
                                    {selected.verifiedBy.firstName}{" "}
                                    {selected.verifiedBy.lastName}
                                 </p>
                              </>
                           )}

                           {selected.failureReason && (
                              <>
                                 <p className="mt-4 text-xs text-rose-400">
                                    Failure Reason
                                 </p>
                                 <p className="mt-1 text-sm text-rose-300">
                                    {selected.failureReason}
                                 </p>
                              </>
                           )}

                           {selected.notes && (
                              <p className="mt-4 text-sm text-[#b9a493]">
                                 {selected.notes}
                              </p>
                           )}
                        </div>

                        <button
                           onClick={closeModal}
                           className="w-full rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77]"
                        >
                           Close Details
                        </button>
                     </div>
                  ) : (
                     /* CREATE OFFLINE PAYMENT */

                     <div className="space-y-4">
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
                           Offline payments are recorded as pending and require verification.
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Select Invoice *
                           </label>

                           <select
                              value={form.invoiceId}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    invoiceId: e.target.value,
                                    amount: "",
                                 })
                              }
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           >
                              <option value="">Select invoice</option>

                              {availableInvoices.map((invoice) => (
                                 <option
                                    key={invoice._id}
                                    value={invoice._id}
                                 >
                                    {invoice.invoiceNumber} | Balance:{" "}
                                    {money(invoice.balanceDue || 0)}
                                 </option>
                              ))}
                           </select>

                           {availableInvoices.length === 0 && (
                              <p className="mt-2 text-xs text-amber-400">
                                 No invoices with outstanding balances are available.
                              </p>
                           )}
                        </div>

                        {selectedInvoice && (
                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#9d8978]">
                                 Outstanding Invoice Balance
                              </p>

                              <p className="mt-1 text-xl font-bold text-[#e5bd88]">
                                 {money(selectedInvoice.balanceDue || 0)}
                              </p>
                           </div>
                        )}

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Amount (₹) *
                           </label>

                           <input
                              type="number"
                              min="0.01"
                              max={selectedInvoice?.balanceDue || undefined}
                              step="0.01"
                              value={form.amount}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    amount: e.target.value,
                                 })
                              }
                              placeholder="Enter payment amount"
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Payment Method *
                           </label>

                           <select
                              value={form.method}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    method: e.target.value as
                                       | "cash"
                                       | "bank_transfer",
                                 })
                              }
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           >
                              <option value="cash">Cash</option>
                              <option value="bank_transfer">Bank Transfer</option>
                           </select>
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Transaction Reference
                           </label>

                           <input
                              value={form.transactionReference}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    transactionReference: e.target.value,
                                 })
                              }
                              placeholder="Optional transaction / receipt reference"
                              maxLength={150}
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#bd9876]">
                              Notes
                           </label>

                           <textarea
                              rows={3}
                              value={form.notes}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    notes: e.target.value,
                                 })
                              }
                              placeholder="Payment description..."
                              maxLength={2000}
                              className="w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 outline-none"
                           />
                        </div>

                        {error && (
                           <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                              {error}
                           </div>
                        )}

                        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                           <button
                              onClick={closeModal}
                              disabled={saving}
                              className="flex-1 rounded-xl border border-[#594432] py-3 text-[#d5b99e] hover:bg-[#38291f]"
                           >
                              Cancel
                           </button>

                           <button
                              onClick={() => void savePayment()}
                              disabled={saving || availableInvoices.length === 0}
                              className="flex-1 rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f] hover:bg-[#e0ad77] disabled:cursor-not-allowed disabled:opacity-50"
                           >
                              {saving ? "Recording..." : "Record Payment"}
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

