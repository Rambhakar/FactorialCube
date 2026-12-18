import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   CreditCard,
   CheckCircle2,
   Clock3,
   AlertCircle,
   Search,
   ArrowUpRight,
   Receipt,
   IndianRupee,
   Eye,
   X,
   Printer,
   ShieldCheck,
   RefreshCw,
   FileText,
   CalendarDays,
} from "lucide-react";

import {
   getMyPayments,
   getMyPaymentById,
   type ClientPayment,
} from "../../services/clientBillingService";
import { api } from "../../services/api";

/* -----------------------------------------
   INVOICE TYPES + HELPERS
------------------------------------------ */

type ClientInvoice = {
   _id: string;
   invoiceNumber?: string;
   currency?: string;
   total?: number;
   amountPaid?: number;
   balanceDue?: number;
   status?: string;
   issueDate?: string | null;
   dueDate?: string | null;
   createdAt?: string;
   project?: { name?: string; status?: string } | string | null;
};

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | null {
   return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as AnyRecord)
      : null;
}

function readApiData(response: unknown): AnyRecord {
   const root = asRecord(response) || {};
   const nested = asRecord(root.data);

   const envelope =
      nested && ("success" in nested || "data" in nested)
         ? nested
         : root;

   if (envelope.success === false) {
      throw new Error(
         typeof envelope.message === "string"
            ? envelope.message
            : "Unable to load invoices."
      );
   }

   return asRecord(envelope.data) || envelope;
}

/* -----------------------------------------
   GET ALL CLIENT INVOICES
------------------------------------------ */

async function getAllClientInvoices(): Promise<ClientInvoice[]> {
   const fetchPage = async (page: number) => {
      const response = await api.get(
         `/client/invoices?page=${page}&limit=100`
      );

      const data = readApiData(response);

      const invoices = Array.isArray(data.invoices)
         ? (data.invoices as ClientInvoice[])
         : [];

      const pagination = asRecord(data.pagination);

      const totalPages = Math.max(
         1,
         Number(pagination?.totalPages) || 1
      );

      return { invoices, totalPages };
   };

   const firstPage = await fetchPage(1);

   if (firstPage.totalPages <= 1) {
      return firstPage.invoices;
   }

   const remainingPages = await Promise.all(
      Array.from(
         { length: firstPage.totalPages - 1 },
         (_, index) => fetchPage(index + 2)
      )
   );

   return [
      ...firstPage.invoices,
      ...remainingPages.flatMap((page) => page.invoices),
   ];
}

/* -----------------------------------------
   INVOICE BALANCE
------------------------------------------ */

function getInvoiceBalanceDue(invoice: ClientInvoice): number {
   const storedBalance = Number(invoice.balanceDue);

   if (
      invoice.balanceDue !== undefined &&
      invoice.balanceDue !== null &&
      Number.isFinite(storedBalance)
   ) {
      return Math.max(0, storedBalance);
   }

   const total = Number(invoice.total || 0);
   const paid = Number(invoice.amountPaid || 0);

   return Number.isFinite(total) && Number.isFinite(paid)
      ? Math.max(0, total - paid)
      : 0;
}

function getInvoiceCurrency(invoice: ClientInvoice): string {
   const code = String(invoice.currency || "INR").toUpperCase();

   return /^[A-Z]{3}$/.test(code) ? code : "INR";
}

function getInvoiceProjectName(invoice: ClientInvoice): string {
   if (typeof invoice.project === "string") {
      return "Project";
   }

   return invoice.project?.name || "General invoice";
}

function isInvoiceOutstanding(invoice: ClientInvoice): boolean {
   const status = String(invoice.status || "").toLowerCase();

   if (["draft", "cancelled", "paid"].includes(status)) {
      return false;
   }

   return getInvoiceBalanceDue(invoice) > 0;
}

function isInvoiceOverdue(invoice: ClientInvoice): boolean {
   if (String(invoice.status || "").toLowerCase() === "overdue") {
      return true;
   }

   if (!invoice.dueDate || getInvoiceBalanceDue(invoice) <= 0) {
      return false;
   }

   const dueDate = new Date(invoice.dueDate).getTime();

   return (
      Number.isFinite(dueDate) &&
      dueDate < Date.now() &&
      !["draft", "cancelled", "paid"].includes(
         String(invoice.status || "").toLowerCase()
      )
   );
}

function formatCurrencyTotals(totals: Map<string, number>): string {
   if (totals.size === 0) {
      return currency(0, "INR");
   }

   return Array.from(totals.entries())
      .map(([code, amount]) => currency(amount, code))
      .join(" + ");
}

/* -----------------------------------------
   GENERAL HELPERS
------------------------------------------ */

const currency = (amount: number, code = "INR") => {
   try {
      return new Intl.NumberFormat("en-IN", {
         style: "currency",
         currency: code || "INR",
         maximumFractionDigits: 2,
      }).format(Number(amount || 0));
   } catch {
      return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
   }
};

const dateFormat = (value?: string | null) => {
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
};

/* Project can be an ID string or populated object */

const getProjectName = (
   project: ClientPayment["project"]
): string => {
   if (!project || typeof project !== "object") {
      return "General";
   }

   return project.name || "General";
};

/* Invoice can be an ID string or populated object */

const getInvoiceNumber = (
   payment: ClientPayment
): string => {
   const invoice = payment.invoice;

   if (!invoice) return "Invoice";

   if (typeof invoice === "string") {
      return invoice;
   }

   return invoice.invoiceNumber || "Invoice";
};

const getInvoiceStatus = (
   payment: ClientPayment
): string => {
   const invoice = payment.invoice;

   if (!invoice || typeof invoice !== "object") {
      return "Not available";
   }

   return invoice.status || "Not available";
};

const paymentStatusLabel: Record<string, string> = {
   completed: "Successful",
   pending: "Pending",
   processing: "Processing",
   failed: "Failed",
   refunded: "Refunded",
};

const statusStyle = (status: string) => {
   const styles: Record<string, string> = {
      completed: "bg-emerald-400/10 text-emerald-400",
      pending: "bg-amber-400/10 text-amber-400",
      processing: "bg-sky-400/10 text-sky-400",
      failed: "bg-red-400/10 text-red-400",
      refunded: "bg-purple-400/10 text-purple-400",
   };

   return styles[status] || "bg-slate-400/10 text-slate-400";
};

const methodLabel: Record<string, string> = {
   razorpay: "Razorpay",
   phonepe: "PhonePe",
   cash: "Cash",
   bank_transfer: "Bank Transfer",
};

/* -----------------------------------------
   MAIN COMPONENT
------------------------------------------ */

export default function ClientPayments() {
   const [payments, setPayments] = useState<ClientPayment[]>([]);
   const [invoices, setInvoices] = useState<ClientInvoice[]>([]);

   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("All");

   const [selectedPayment, setSelectedPayment] =
      useState<ClientPayment | null>(null);

   const [loading, setLoading] = useState(true);
   const [invoiceLoading, setInvoiceLoading] = useState(true);
   const [detailLoading, setDetailLoading] = useState(false);

   const [error, setError] = useState("");
   const [invoiceError, setInvoiceError] = useState("");

   /* -----------------------------------------
      FETCH PAYMENTS + INVOICES
   ------------------------------------------ */

   const fetchPayments = async () => {
      setLoading(true);
      setInvoiceLoading(true);

      setError("");
      setInvoiceError("");

      const [paymentResult, invoiceResult] = await Promise.allSettled([
         getMyPayments(1, 100),
         getAllClientInvoices(),
      ]);

      if (paymentResult.status === "fulfilled") {
         setPayments(
            Array.isArray(paymentResult.value)
               ? paymentResult.value
               : []
         );
      } else {
         setPayments([]);

         setError(
            paymentResult.reason instanceof Error
               ? paymentResult.reason.message
               : "Unable to load payments."
         );
      }

      if (invoiceResult.status === "fulfilled") {
         setInvoices(invoiceResult.value);
      } else {
         setInvoices([]);

         setInvoiceError(
            invoiceResult.reason instanceof Error
               ? invoiceResult.reason.message
               : "Unable to load outstanding invoice balances."
         );
      }

      setLoading(false);
      setInvoiceLoading(false);
   };

   useEffect(() => {
      void fetchPayments();
   }, []);

   /* -----------------------------------------
      PAYMENT STATISTICS
   ------------------------------------------ */

   const successfulPayments = payments.filter(
      (payment) => payment.status === "completed"
   );

   const pendingPayments = payments.filter(
      (payment) =>
         payment.status === "pending" ||
         payment.status === "processing"
   );

   const successfulAmount = successfulPayments.reduce(
      (sum, payment) =>
         sum + Number(payment.amount || 0),
      0
   );

   /* -----------------------------------------
      ACTUAL OUTSTANDING INVOICES
   ------------------------------------------ */

   const outstandingInvoices = useMemo(
      () => invoices.filter(isInvoiceOutstanding),
      [invoices]
   );

   const outstandingByCurrency = useMemo(() => {
      const totals = new Map<string, number>();

      outstandingInvoices.forEach((invoice) => {
         const code = getInvoiceCurrency(invoice);

         totals.set(
            code,
            (totals.get(code) || 0) +
            getInvoiceBalanceDue(invoice)
         );
      });

      return totals;
   }, [outstandingInvoices]);

   const outstandingAmountLabel =
      formatCurrencyTotals(outstandingByCurrency);

   const overdueInvoices =
      outstandingInvoices.filter(isInvoiceOverdue);

   const pendingTransactionAmount = pendingPayments.reduce(
      (sum, payment) =>
         sum + Number(payment.amount || 0),
      0
   );

   /* -----------------------------------------
      SEARCH AND FILTER
   ------------------------------------------ */

   const filteredPayments = useMemo(() => {
      const query = search.toLowerCase().trim();

      return payments.filter((payment) => {
         const invoiceNumber = getInvoiceNumber(payment);
         const projectName = getProjectName(payment.project);

         const paymentNumber = String(
            payment.paymentNumber || ""
         );

         const matchesSearch =
            paymentNumber.toLowerCase().includes(query) ||
            invoiceNumber.toLowerCase().includes(query) ||
            projectName.toLowerCase().includes(query) ||
            (payment.transactionReference || "")
               .toLowerCase()
               .includes(query) ||
            (payment.receiptNumber || "")
               .toLowerCase()
               .includes(query) ||
            (payment.razorpayPaymentId || "")
               .toLowerCase()
               .includes(query);

         const matchesFilter =
            filter === "All" || payment.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [payments, search, filter]);

   /* -----------------------------------------
      STATISTICS CARDS
   ------------------------------------------ */

   const stats = [
      {
         label: "Total Transactions",
         value: payments.length,
         note: "All payment records",
         icon: CreditCard,
         color: "text-blue-400",
         bg: "bg-blue-400/10",
      },
      {
         label: "Successful Payments",
         value: currency(successfulAmount),
         note: `${successfulPayments.length} completed transactions`,
         icon: CheckCircle2,
         color: "text-emerald-400",
         bg: "bg-emerald-400/10",
      },
      {
         label: "Outstanding Amount",
         value: invoiceLoading
            ? "Loading..."
            : invoiceError
               ? "Unavailable"
               : outstandingAmountLabel,
         note: invoiceLoading
            ? "Fetching your invoice balances"
            : invoiceError
               ? "Invoice balances could not be loaded"
               : `${outstandingInvoices.length} unpaid invoice${outstandingInvoices.length === 1 ? "" : "s"}`,
         icon: IndianRupee,
         color: "text-amber-400",
         bg: "bg-amber-400/10",
      },
      {
         label: "Pending Transactions",
         value: pendingPayments.length,
         note: `${currency(pendingTransactionAmount)} awaiting confirmation`,
         icon: Clock3,
         color: "text-sky-400",
         bg: "bg-sky-400/10",
      },
      {
         label: "Failed Transactions",
         value: payments.filter(
            (payment) => payment.status === "failed"
         ).length,
         note: "Unsuccessful attempts",
         icon: AlertCircle,
         color: "text-red-400",
         bg: "bg-red-400/10",
      },
   ];

   /* -----------------------------------------
      FETCH SINGLE PAYMENT DETAILS
   ------------------------------------------ */

   const openPayment = async (payment: ClientPayment) => {
      setSelectedPayment(payment);
      setError("");

      try {
         setDetailLoading(true);

         const latest = await getMyPaymentById(payment._id);

         setSelectedPayment(latest);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load payment details."
         );
      } finally {
         setDetailLoading(false);
      }
   };

   /* -----------------------------------------
      PRINT RECEIPT
   ------------------------------------------ */

   const printReceipt = () => {
      window.print();
   };

   /* -----------------------------------------
      CLOSE MODAL
   ------------------------------------------ */

   const closePayment = () => {
      if (detailLoading) return;
      setSelectedPayment(null);
   };

   /* -----------------------------------------
      UI
   ------------------------------------------ */

   return (
      <div className="min-h-screen space-y-7 bg-[#17120f] p-4 text-[#f5e9dc] sm:p-7 lg:p-9">

         {/* HEADER */}

         <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
         >
            <div>
               <div className="flex items-center gap-2 text-xs text-[#8e7968]">
                  <span>Client Portal</span>
                  <span>/</span>
                  <span className="text-[#e5bd88]">Payments</span>
               </div>

               <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                  My Payments{" "}
                  <span className="text-[#c58b55]">.</span>
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Track transactions, pending balances and payment receipts.
               </p>
            </div>

            <button
               onClick={() => void fetchPayments()}
               disabled={loading || invoiceLoading}
               className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#e5bd88] hover:border-[#c58b55] disabled:opacity-50"
            >
               <RefreshCw
                  size={17}
                  className={loading || invoiceLoading ? "animate-spin" : ""}
               />
               Refresh Payments
            </button>
         </motion.div>

         {/* ERROR */}

         {error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
               <span>{error}</span>

               <button onClick={() => setError("")}>
                  <X size={17} />
               </button>
            </div>
         )}

         {/* STATISTICS */}

         <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-5">
            {stats.map((stat, index) => (
               <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="rounded-2xl border border-[#38291f] bg-[#211914] p-5 transition hover:-translate-y-1 hover:border-[#765238]"
               >
                  <div className="flex items-start justify-between">
                     <div>
                        <p className="text-sm text-[#a99584]">
                           {stat.label}
                        </p>

                        <h3 className="mt-3 break-words text-2xl font-black">
                           {loading && !invoiceLoading
                              ? "..."
                              : stat.value}
                        </h3>

                        <p className="mt-2 text-xs text-[#806d5e]">
                           {stat.note}
                        </p>
                     </div>

                     <div className={`rounded-xl p-3 ${stat.bg}`}>
                        <stat.icon size={22} className={stat.color} />
                     </div>
                  </div>
               </motion.div>
            ))}
         </section>

         {/* PAYMENT OVERVIEW */}

         <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">

            {/* SUCCESSFUL PAYMENTS */}

            <div className="relative overflow-hidden rounded-2xl border border-[#60432d] bg-gradient-to-br from-[#49301f] via-[#302116] to-[#211914] p-6">
               <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full border-[28px] border-[#e5bd88]/10" />

               <div className="relative">
                  <div className="flex items-center gap-3">
                     <div className="rounded-xl bg-[#e5bd88]/15 p-3 text-[#e5bd88]">
                        <IndianRupee size={23} />
                     </div>

                     <p className="text-sm text-[#cbb8a6]">
                        Total Successful Payments
                     </p>
                  </div>

                  <h2 className="mt-5 text-3xl font-black sm:text-4xl">
                     {loading ? "..." : currency(successfulAmount)}
                  </h2>

                  <p className="mt-2 text-xs text-[#bba997]">
                     Total amount received against your invoices.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                     {[
                        {
                           label: "Successful",
                           value: successfulPayments.length,
                           color: "text-emerald-400",
                        },
                        {
                           label: "Pending Transactions",
                           value: pendingPayments.length,
                           color: "text-amber-400",
                        },
                        {
                           label: "Open Invoices",
                           value: invoiceLoading
                              ? "..."
                              : outstandingInvoices.length,
                           color: "text-sky-300",
                        },
                        {
                           label: "Failed",
                           value: payments.filter(
                              (payment) => payment.status === "failed"
                           ).length,
                           color: "text-red-400",
                        },
                     ].map((item) => (
                        <div
                           key={item.label}
                           className="rounded-xl border border-white/10 bg-black/10 px-4 py-3"
                        >
                           <p className="text-xs text-[#bba997]">
                              {item.label}
                           </p>

                           <p className={`mt-1 font-bold ${item.color}`}>
                              {loading ? "..." : item.value}
                           </p>
                        </div>
                     ))}
                  </div>
               </div>
            </div>

            {/* ACTUAL OUTSTANDING AMOUNT */}

            <div className="relative overflow-hidden rounded-2xl border border-[#765238]/60 bg-gradient-to-br from-[#2b1d14] via-[#211914] to-[#17120f] p-6">
               <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border-[24px] border-[#e5bd88]/[0.07]" />

               <div className="relative">
                  <div className="flex items-center gap-3">
                     <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                        <IndianRupee size={23} />
                     </div>

                     <div>
                        <h3 className="font-bold">Amount Remaining</h3>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Outstanding invoice balance
                        </p>
                     </div>
                  </div>

                  <p className="mt-5 break-words text-3xl font-black text-[#f5e9dc]">
                     {invoiceLoading
                        ? "Loading..."
                        : invoiceError
                           ? "Unavailable"
                           : outstandingAmountLabel}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                     <div className="rounded-xl border border-white/[0.07] bg-black/15 p-3">
                        <p className="text-xs text-[#a99584]">
                           Unpaid invoices
                        </p>

                        <p className="mt-1 text-xl font-bold text-[#e5bd88]">
                           {invoiceLoading
                              ? "..."
                              : outstandingInvoices.length}
                        </p>
                     </div>

                     <div className="rounded-xl border border-white/[0.07] bg-black/15 p-3">
                        <p className="text-xs text-[#a99584]">
                           Overdue invoices
                        </p>

                        <p className="mt-1 text-xl font-bold text-rose-300">
                           {invoiceLoading
                              ? "..."
                              : overdueInvoices.length}
                        </p>
                     </div>
                  </div>

                  {invoiceError ? (
                     <p className="mt-4 text-xs leading-5 text-rose-300">
                        {invoiceError}
                     </p>
                  ) : (
                     <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs text-emerald-300">
                        <ShieldCheck size={16} />

                        {outstandingInvoices.length > 0
                           ? "Balance is calculated from your unpaid invoices."
                           : "No outstanding invoice balance found."}
                     </div>
                  )}
               </div>
            </div>
         </section>

         {/* OUTSTANDING INVOICES */}

         <section className="overflow-hidden rounded-2xl border border-[#60432d]/70 bg-[#211914]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#38291f] p-5 sm:flex-row sm:items-center sm:p-6">
               <div>
                  <div className="flex items-center gap-2">
                     <FileText size={19} className="text-[#e5bd88]" />

                     <h2 className="font-bold">
                        Pending Amount by Invoice
                     </h2>
                  </div>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     Remaining balance for invoices issued to your account.
                  </p>
               </div>

               <div className="rounded-xl border border-[#c58b55]/20 bg-[#c58b55]/[0.07] px-4 py-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#a99584]">
                     Total outstanding
                  </p>

                  <p className="mt-1 break-words text-lg font-black text-[#e5bd88]">
                     {invoiceLoading
                        ? "Loading..."
                        : invoiceError
                           ? "Unavailable"
                           : outstandingAmountLabel}
                  </p>
               </div>
            </div>

            {invoiceError ? (
               <div className="p-6 text-sm text-rose-300">
                  <div className="flex items-center gap-2 font-semibold">
                     <AlertCircle size={17} />
                     Invoice balances could not be loaded.
                  </div>

                  <p className="mt-2 text-xs text-rose-200/70">
                     {invoiceError}
                  </p>
               </div>
            ) : invoiceLoading ? (
               <div className="p-8 text-center text-sm text-[#a99584]">
                  <RefreshCw
                     size={19}
                     className="mx-auto mb-3 animate-spin text-[#c58b55]"
                  />
                  Loading outstanding invoices...
               </div>
            ) : outstandingInvoices.length === 0 ? (
               <div className="p-8 text-center">
                  <CheckCircle2
                     size={30}
                     className="mx-auto text-emerald-400"
                  />

                  <p className="mt-3 text-sm font-semibold">
                     You have no pending invoice amount
                  </p>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     New unpaid invoice balances will appear here.
                  </p>
               </div>
            ) : (
               <div className="divide-y divide-[#38291f]">
                  {outstandingInvoices.map((invoice) => {
                     const overdue = isInvoiceOverdue(invoice);
                     const balance = getInvoiceBalanceDue(invoice);

                     return (
                        <div
                           key={invoice._id}
                           className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#302219]/40 sm:flex-row sm:items-center sm:px-6"
                        >
                           <div className="flex min-w-0 items-start gap-3">
                              <div className="rounded-xl bg-[#c58b55]/10 p-3 text-[#e5bd88]">
                                 <Receipt size={19} />
                              </div>

                              <div className="min-w-0">
                                 <p className="break-all text-sm font-bold text-[#f5e9dc]">
                                    {invoice.invoiceNumber ||
                                       `Invoice ${invoice._id.slice(-6)}`}
                                 </p>

                                 <p className="mt-1 text-xs text-[#a99584]">
                                    {getInvoiceProjectName(invoice)}
                                 </p>

                                 <p className="mt-2 flex items-center gap-1 text-[11px] text-[#806d5e]">
                                    <CalendarDays size={12} />
                                    Due: {dateFormat(invoice.dueDate)}
                                 </p>
                              </div>
                           </div>

                           <div className="flex items-center justify-between gap-4 sm:justify-end">
                              <div className="sm:text-right">
                                 <p className="text-[10px] uppercase tracking-wider text-[#806d5e]">
                                    Remaining amount
                                 </p>

                                 <p className="mt-1 text-lg font-black text-[#e5bd88]">
                                    {currency(
                                       balance,
                                       getInvoiceCurrency(invoice)
                                    )}
                                 </p>
                              </div>

                              <span
                                 className={`rounded-full border px-3 py-1.5 text-[10px] font-bold ${overdue
                                       ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                                       : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                                    }`}
                              >
                                 {overdue ? "Overdue" : "Due"}
                              </span>
                           </div>
                        </div>
                     );
                  })}
               </div>
            )}
         </section>

         {/* TRANSACTION HISTORY */}

         <section className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]">
            <div className="space-y-4 border-b border-[#38291f] p-5 sm:p-6">
               <div>
                  <h2 className="font-bold">
                     Transaction History
                  </h2>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     Your complete payment activity.
                  </p>
               </div>

               <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  {/* SEARCH */}

                  <div className="relative w-full lg:max-w-sm">
                     <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#806d5e]"
                     />

                     <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search payment, invoice or transaction..."
                        className="w-full rounded-xl border border-[#49372b] bg-[#17120f] py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#705e50] focus:border-[#c58b55]"
                     />
                  </div>

                  {/* FILTERS */}

                  <div className="flex flex-wrap gap-2">
                     {[
                        { label: "All", value: "All" },
                        { label: "Successful", value: "completed" },
                        { label: "Pending", value: "pending" },
                        { label: "Processing", value: "processing" },
                        { label: "Failed", value: "failed" },
                        { label: "Refunded", value: "refunded" },
                     ].map((item) => (
                        <button
                           key={item.value}
                           onClick={() => setFilter(item.value)}
                           className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === item.value
                                 ? "bg-[#c58b55] text-[#211914]"
                                 : "border border-[#49372b] bg-[#17120f] text-[#a99584] hover:border-[#c58b55]"
                              }`}
                        >
                           {item.label}
                        </button>
                     ))}
                  </div>
               </div>
            </div>

            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto md:block">
               <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-[#302219] text-xs uppercase tracking-wider text-[#a99584]">
                     <tr>
                        <th className="px-6 py-4">Transaction</th>
                        <th className="px-6 py-4">Project / Invoice</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Method</th>
                        <th className="px-6 py-4">Amount</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Action</th>
                     </tr>
                  </thead>

                  <tbody className="divide-y divide-[#38291f]">
                     {filteredPayments.map((payment) => (
                        <tr
                           key={payment._id}
                           className="transition hover:bg-[#302219]/50"
                        >
                           <td className="px-6 py-5">
                              <p className="text-sm font-bold">
                                 {payment.paymentNumber}
                              </p>

                              <p className="mt-1 text-[10px] text-[#806d5e]">
                                 {payment.transactionReference ||
                                    payment.razorpayPaymentId ||
                                    payment.receiptNumber ||
                                    "No transaction reference"}
                              </p>
                           </td>

                           <td className="px-6 py-5">
                              <p className="text-sm font-semibold">
                                 {getProjectName(payment.project)}
                              </p>

                              <p className="mt-1 text-xs text-[#8e7968]">
                                 {getInvoiceNumber(payment)}
                              </p>
                           </td>

                           <td className="px-6 py-5 text-sm text-[#bba997]">
                              {dateFormat(
                                 payment.paidAt || payment.createdAt
                              )}
                           </td>

                           <td className="px-6 py-5 text-sm text-[#bba997]">
                              {methodLabel[payment.method] || payment.method}
                           </td>

                           <td className="px-6 py-5 text-sm font-bold">
                              {currency(payment.amount, payment.currency)}
                           </td>

                           <td className="px-6 py-5">
                              <span
                                 className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(payment.status)}`}
                              >
                                 {paymentStatusLabel[payment.status] ||
                                    payment.status}
                              </span>
                           </td>

                           <td className="px-6 py-5 text-right">
                              <button
                                 onClick={() => void openPayment(payment)}
                                 title="View transaction"
                                 className="rounded-lg bg-blue-400/10 p-2.5 text-blue-400 hover:bg-blue-400/20"
                              >
                                 <Eye size={16} />
                              </button>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>

            {/* MOBILE CARDS */}

            <div className="space-y-3 p-4 md:hidden">
               {filteredPayments.map((payment) => (
                  <div
                     key={payment._id}
                     className="rounded-xl border border-[#49372b] bg-[#17120f] p-4"
                  >
                     <div className="flex items-start justify-between gap-3">
                        <div>
                           <p className="text-sm font-bold">
                              {payment.paymentNumber}
                           </p>

                           <p className="mt-1 text-xs text-[#8e7968]">
                              {getProjectName(payment.project)}
                           </p>

                           <p className="mt-1 text-[10px] text-[#806d5e]">
                              {getInvoiceNumber(payment)}
                           </p>
                        </div>

                        <span
                           className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle(payment.status)}`}
                        >
                           {paymentStatusLabel[payment.status] ||
                              payment.status}
                        </span>
                     </div>

                     <div className="mt-4 flex items-center justify-between border-t border-[#38291f] pt-3">
                        <div>
                           <p className="text-xs text-[#806d5e]">
                              Amount
                           </p>

                           <p className="mt-1 font-bold">
                              {currency(payment.amount, payment.currency)}
                           </p>
                        </div>

                        <button
                           onClick={() => void openPayment(payment)}
                           className="flex items-center gap-2 rounded-lg bg-[#c58b55]/10 px-3 py-2 text-xs font-semibold text-[#e5bd88]"
                        >
                           <Eye size={15} />
                           Details
                        </button>
                     </div>
                  </div>
               ))}
            </div>

            {/* EMPTY STATE */}

            {!loading && filteredPayments.length === 0 && (
               <div className="p-12 text-center">
                  <CreditCard
                     size={35}
                     className="mx-auto text-[#705e50]"
                  />

                  <p className="mt-3 font-semibold">
                     No transactions found
                  </p>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     {payments.length === 0
                        ? "Your payment records will appear here."
                        : "Try another search or filter."}
                  </p>
               </div>
            )}

            {loading && (
               <div className="p-12 text-center text-sm text-[#a99584]">
                  Loading your transactions...
               </div>
            )}

            <div className="border-t border-[#38291f] px-5 py-4 text-xs text-[#8e7968]">
               Showing {filteredPayments.length} of {payments.length} transactions
            </div>
         </section>

         {/* SUPPORT BANNER */}

         <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#38291f] bg-[#211914] p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
               <h3 className="font-bold">
                  Having trouble with a payment?
               </h3>

               <p className="mt-1 text-xs text-[#a99584]">
                  Contact our support team for transaction-related assistance.
               </p>
            </div>

            <button
               onClick={() => {
                  window.location.href = "/client/support";
               }}
               className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
            >
               Contact Support
               <ArrowUpRight size={16} />
            </button>
         </section>

         {/* PAYMENT DETAILS MODAL */}

         {selectedPayment && (
            <div
               className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
               onClick={closePayment}
            >
               <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="my-6 w-full max-w-lg rounded-2xl border border-[#60432d] bg-[#211914] p-5 sm:p-7"
               >
                  {/* MODAL HEADER */}

                  <div className="flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#c58b55]/15 p-3 text-[#e5bd88]">
                           <Receipt size={22} />
                        </div>

                        <div>
                           <h2 className="font-bold">
                              Payment Receipt
                           </h2>

                           <p className="text-xs text-[#8e7968]">
                              {selectedPayment.paymentNumber}
                           </p>
                        </div>
                     </div>

                     <button
                        onClick={closePayment}
                        disabled={detailLoading}
                        className="rounded-lg p-2 text-[#a99584] hover:bg-[#49372b] disabled:opacity-50"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {/* MODAL CONTENT */}

                  {detailLoading ? (
                     <div className="py-12 text-center text-sm text-[#a99584]">
                        Loading payment details...
                     </div>
                  ) : (
                     <>
                        {/* AMOUNT AND STATUS */}

                        <div className="my-6 rounded-2xl border border-[#49372b] bg-[#17120f] p-5 text-center">
                           <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                              {selectedPayment.status === "completed" ? (
                                 <CheckCircle2 size={30} />
                              ) : selectedPayment.status === "failed" ? (
                                 <AlertCircle size={30} />
                              ) : (
                                 <Clock3 size={30} />
                              )}
                           </div>

                           <p className="mt-4 text-xs text-[#8e7968]">
                              Payment Status
                           </p>

                           <h2 className="mt-2 text-3xl font-black">
                              {currency(
                                 selectedPayment.amount,
                                 selectedPayment.currency
                              )}
                           </h2>

                           <span
                              className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(selectedPayment.status)}`}
                           >
                              {paymentStatusLabel[selectedPayment.status] ||
                                 selectedPayment.status}
                           </span>
                        </div>

                        {/* PAYMENT INFORMATION */}

                        <div className="space-y-4">
                           {[
                              [
                                 "Payment Number",
                                 selectedPayment.paymentNumber || "Not available",
                              ],
                              [
                                 "Receipt Number",
                                 selectedPayment.receiptNumber || "Not generated",
                              ],
                              [
                                 "Transaction Reference",
                                 selectedPayment.transactionReference ||
                                 selectedPayment.razorpayPaymentId ||
                                 "Not available",
                              ],
                              [
                                 "Invoice Number",
                                 getInvoiceNumber(selectedPayment),
                              ],
                              [
                                 "Invoice Status",
                                 getInvoiceStatus(selectedPayment),
                              ],
                              [
                                 "Project",
                                 getProjectName(selectedPayment.project),
                              ],
                              [
                                 "Payment Date",
                                 dateFormat(
                                    selectedPayment.paidAt ||
                                    selectedPayment.createdAt
                                 ),
                              ],
                              [
                                 "Payment Method",
                                 methodLabel[selectedPayment.method] ||
                                 selectedPayment.method,
                              ],
                              [
                                 "Verified Date",
                                 dateFormat(selectedPayment.verifiedAt),
                              ],
                           ].map(([label, value]) => (
                              <div
                                 key={label}
                                 className="flex flex-col justify-between gap-1 border-b border-[#38291f] pb-3 sm:flex-row sm:items-center"
                              >
                                 <span className="text-xs text-[#8e7968]">
                                    {label}
                                 </span>

                                 <span className="break-all text-sm font-semibold sm:text-right">
                                    {value}
                                 </span>
                              </div>
                           ))}
                        </div>

                        {/* FAILURE REASON */}

                        {selectedPayment.failureReason && (
                           <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4">
                              <p className="text-xs font-semibold text-red-400">
                                 Failure Reason
                              </p>

                              <p className="mt-1 text-sm text-[#d4b9a5]">
                                 {selectedPayment.failureReason}
                              </p>
                           </div>
                        )}

                        {/* REFUND INFORMATION */}

                        {selectedPayment.refundAmount ? (
                           <div className="mt-4 rounded-xl border border-purple-400/20 bg-purple-400/5 p-4">
                              <p className="text-xs text-purple-300">
                                 Refund Amount
                              </p>

                              <p className="mt-1 font-bold text-purple-300">
                                 {currency(
                                    selectedPayment.refundAmount,
                                    selectedPayment.currency
                                 )}
                              </p>

                              <p className="mt-1 text-xs text-[#a99584]">
                                 Refunded on{" "}
                                 {dateFormat(selectedPayment.refundedAt)}
                              </p>
                           </div>
                        ) : null}

                        {/* NOTES */}

                        {selectedPayment.notes && (
                           <div className="mt-4 rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#8e7968]">
                                 Notes
                              </p>

                              <p className="mt-1 text-sm">
                                 {selectedPayment.notes}
                              </p>
                           </div>
                        )}

                        {/* ACTIONS */}

                        <div className="mt-6 flex gap-3">
                           <button
                              onClick={printReceipt}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#c58b55] py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
                           >
                              <Printer size={17} />
                              Print Receipt
                           </button>

                           <button
                              onClick={closePayment}
                              className="rounded-xl border border-[#49372b] px-5 py-3 text-sm font-semibold text-[#e5bd88]"
                           >
                              Close
                           </button>
                        </div>
                     </>
                  )}
               </motion.div>
            </div>
         )}
      </div>
   );
   
}

