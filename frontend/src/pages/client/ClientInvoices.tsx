
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   FileText,
   CheckCircle2,
   Clock3,
   Search,
   Eye,
   X,
   Printer,
   IndianRupee,
   Receipt,
   RefreshCw,
   Download,
} from "lucide-react";

import {
   getMyInvoices,
   getMyInvoiceById,
   type ClientInvoice,
} from "../../services/clientBillingService";

/* -----------------------------------------
   HELPERS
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
   project: ClientInvoice["project"]
): string => {
   if (!project || typeof project !== "object") {
      return "General";
   }

   return project.name || "General";
};

const statusLabel: Record<string, string> = {
   draft: "Draft",
   sent: "Pending",
   partially_paid: "Partially Paid",
   paid: "Paid",
   overdue: "Overdue",
   cancelled: "Cancelled",
};

const statusStyle = (status: string) => {
   const styles: Record<string, string> = {
      paid: "bg-emerald-400/10 text-emerald-400",
      sent: "bg-amber-400/10 text-amber-400",
      partially_paid: "bg-sky-400/10 text-sky-400",
      overdue: "bg-rose-400/10 text-rose-400",
      draft: "bg-slate-400/10 text-slate-400",
      cancelled: "bg-red-400/10 text-red-400",
   };

   return styles[status] || "bg-slate-400/10 text-slate-400";
};

/* -----------------------------------------
   COMPONENT
------------------------------------------ */

export default function ClientInvoices() {
   const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("All");

   const [selectedInvoice, setSelectedInvoice] =
      useState<ClientInvoice | null>(null);

   const [loading, setLoading] = useState(true);
   const [detailLoading, setDetailLoading] = useState(false);
   const [error, setError] = useState("");

   /* -----------------------------------------
      FETCH INVOICES
   ------------------------------------------ */

   const fetchInvoices = async () => {
      try {
         setLoading(true);
         setError("");

         const data = await getMyInvoices(1, 100);

         setInvoices(Array.isArray(data) ? data : []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load invoices."
         );
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      void fetchInvoices();
   }, []);

   /* -----------------------------------------
      STATISTICS
   ------------------------------------------ */

   const totalAmount = invoices.reduce(
      (sum, invoice) => sum + Number(invoice.total || 0),
      0
   );

   const paidAmount = invoices.reduce(
      (sum, invoice) => sum + Number(invoice.amountPaid || 0),
      0
   );

   const pendingAmount = invoices.reduce(
      (sum, invoice) => sum + Number(invoice.balanceDue || 0),
      0
   );

   const overdueCount = invoices.filter(
      (invoice) => invoice.status === "overdue"
   ).length;

   const stats = [
      {
         label: "Total Invoices",
         value: invoices.length,
         note: "All generated invoices",
         icon: FileText,
         color: "text-blue-400",
         bg: "bg-blue-400/10",
      },
      {
         label: "Total Amount",
         value: currency(totalAmount),
         note: "Total billed amount",
         icon: IndianRupee,
         color: "text-[#e5bd88]",
         bg: "bg-[#c58b55]/10",
      },
      {
         label: "Amount Paid",
         value: currency(paidAmount),
         note: "Payments received",
         icon: CheckCircle2,
         color: "text-emerald-400",
         bg: "bg-emerald-400/10",
      },
      {
         label: "Balance Due",
         value: currency(pendingAmount),
         note: `${overdueCount} overdue invoices`,
         icon: Clock3,
         color: "text-amber-400",
         bg: "bg-amber-400/10",
      },
   ];

   /* -----------------------------------------
      SEARCH AND FILTER
   ------------------------------------------ */

   const filteredInvoices = useMemo(() => {
      const query = search.toLowerCase().trim();

      return invoices.filter((invoice) => {
         const invoiceNumber = String(
            invoice.invoiceNumber || ""
         ).toLowerCase();

         const projectName = getProjectName(
            invoice.project
         ).toLowerCase();

         const matchesSearch =
            invoiceNumber.includes(query) ||
            projectName.includes(query);

         const matchesFilter =
            filter === "All" || invoice.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [invoices, search, filter]);

   /* -----------------------------------------
      FETCH SINGLE INVOICE
   ------------------------------------------ */

   const openInvoice = async (invoice: ClientInvoice) => {
      setSelectedInvoice(invoice);
      setDetailLoading(true);
      setError("");

      try {
         const latest = await getMyInvoiceById(invoice._id);

         setSelectedInvoice(latest);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load invoice details."
         );
      } finally {
         setDetailLoading(false);
      }
   };

   /* -----------------------------------------
      PRINT INVOICE
   ------------------------------------------ */

   const printInvoice = () => {
      window.print();
   };

   /* -----------------------------------------
      DOWNLOAD INVOICE CSV
   ------------------------------------------ */

   const downloadInvoice = () => {
      if (!selectedInvoice) return;

      const invoice = selectedInvoice;

      const items = Array.isArray(invoice.items)
         ? invoice.items
         : [];

      const lines = [
         "FactorialCube Invoice",
         `Invoice Number: ${invoice.invoiceNumber}`,
         `Issue Date: ${dateFormat(invoice.issueDate)}`,
         `Due Date: ${dateFormat(invoice.dueDate)}`,
         `Project: ${getProjectName(invoice.project)}`,
         "",
         "Description,Quantity,Unit Price,Tax,Amount",
         ...items.map((item) =>
            [
               `"${String(item.description || "").replace(/"/g, '""')}"`,
               item.quantity,
               item.unitPrice,
               `${item.taxRate}%`,
               item.amount,
            ].join(",")
         ),
         "",
         `Subtotal,${invoice.subtotal}`,
         `Discount,${invoice.discount}`,
         `Tax,${invoice.taxAmount}`,
         `Total,${invoice.total}`,
         `Amount Paid,${invoice.amountPaid}`,
         `Balance Due,${invoice.balanceDue}`,
         `Status,${statusLabel[invoice.status] || invoice.status}`,
      ];

      const blob = new Blob(
         ["\uFEFF" + lines.join("\n")],
         { type: "text/csv;charset=utf-8;" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${invoice.invoiceNumber || "invoice"}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
   };

   const closeInvoice = () => {
      if (detailLoading) return;
      setSelectedInvoice(null);
   };

   /* -----------------------------------------
      INVOICE INFORMATION
   ------------------------------------------ */

   const invoiceInformation: Array<[string, string]> =
      selectedInvoice
         ? [
            ["Project", getProjectName(selectedInvoice.project)],
            ["Issue Date", dateFormat(selectedInvoice.issueDate)],
            ["Due Date", dateFormat(selectedInvoice.dueDate)],
            ["Currency", selectedInvoice.currency || "INR"],
            ["GST Enabled", selectedInvoice.gstEnabled ? "Yes" : "No"],
            [
               "Place of Supply",
               selectedInvoice.placeOfSupply || "Not specified",
            ],
         ]
         : [];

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
                  <span className="text-[#e5bd88]">Invoices</span>
               </div>

               <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                  My Invoices{" "}
                  <span className="text-[#c58b55]">.</span>
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  View invoices, payment status and outstanding balances.
               </p>
            </div>

            <button
               onClick={() => void fetchInvoices()}
               disabled={loading}
               className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#e5bd88] hover:border-[#c58b55] disabled:opacity-50"
            >
               <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
               />
               Refresh
            </button>
         </motion.div>

         {/* ERROR MESSAGE */}

         {error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
               <span>{error}</span>
               <button onClick={() => setError("")}>
                  <X size={17} />
               </button>
            </div>
         )}

         {/* STATISTICS */}

         <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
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
                           {loading ? "..." : stat.value}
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

         {/* INVOICE HISTORY */}

         <section className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]">

            {/* SEARCH AND FILTERS */}

            <div className="space-y-4 border-b border-[#38291f] p-5 sm:p-6">
               <div>
                  <h2 className="font-bold">Invoice History</h2>
                  <p className="mt-1 text-xs text-[#8e7968]">
                     All invoices generated for your account.
                  </p>
               </div>

               <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative w-full lg:max-w-sm">
                     <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#806d5e]"
                     />

                     <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search invoice or project..."
                        className="w-full rounded-xl border border-[#49372b] bg-[#17120f] py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#705e50] focus:border-[#c58b55]"
                     />
                  </div>

                  <div className="flex flex-wrap gap-2">
                     {[
                        { label: "All", value: "All" },
                        { label: "Paid", value: "paid" },
                        { label: "Pending", value: "sent" },
                        { label: "Partially Paid", value: "partially_paid" },
                        { label: "Overdue", value: "overdue" },
                        { label: "Draft", value: "draft" },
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
               <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-[#302219] text-xs uppercase tracking-wider text-[#a99584]">
                     <tr>
                        <th className="px-6 py-4">Invoice</th>
                        <th className="px-6 py-4">Project</th>
                        <th className="px-6 py-4">Issue Date</th>
                        <th className="px-6 py-4">Due Date</th>
                        <th className="px-6 py-4">Total</th>
                        <th className="px-6 py-4">Balance</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Action</th>
                     </tr>
                  </thead>

                  <tbody className="divide-y divide-[#38291f]">
                     {filteredInvoices.map((invoice) => (
                        <tr
                           key={invoice._id}
                           className="transition hover:bg-[#302219]/50"
                        >
                           <td className="px-6 py-5">
                              <p className="text-sm font-bold">
                                 {invoice.invoiceNumber}
                              </p>
                           </td>

                           <td className="px-6 py-5 text-sm text-[#bba997]">
                              {getProjectName(invoice.project)}
                           </td>

                           <td className="px-6 py-5 text-sm text-[#bba997]">
                              {dateFormat(invoice.issueDate)}
                           </td>

                           <td className="px-6 py-5 text-sm text-[#bba997]">
                              {dateFormat(invoice.dueDate)}
                           </td>

                           <td className="px-6 py-5 text-sm font-bold">
                              {currency(invoice.total, invoice.currency)}
                           </td>

                           <td className="px-6 py-5 text-sm font-bold text-amber-300">
                              {currency(invoice.balanceDue, invoice.currency)}
                           </td>

                           <td className="px-6 py-5">
                              <span
                                 className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(invoice.status)}`}
                              >
                                 {statusLabel[invoice.status] || invoice.status}
                              </span>
                           </td>

                           <td className="px-6 py-5 text-right">
                              <button
                                 onClick={() => void openInvoice(invoice)}
                                 title="View invoice"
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
               {filteredInvoices.map((invoice) => (
                  <div
                     key={invoice._id}
                     className="rounded-xl border border-[#49372b] bg-[#17120f] p-4"
                  >
                     <div className="flex items-start justify-between gap-3">
                        <div>
                           <p className="text-sm font-bold">
                              {invoice.invoiceNumber}
                           </p>

                           <p className="mt-1 text-xs text-[#8e7968]">
                              {getProjectName(invoice.project)}
                           </p>
                        </div>

                        <span
                           className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle(invoice.status)}`}
                        >
                           {statusLabel[invoice.status] || invoice.status}
                        </span>
                     </div>

                     <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#38291f] pt-3">
                        <div>
                           <p className="text-xs text-[#806d5e]">Total</p>
                           <p className="mt-1 font-bold">
                              {currency(invoice.total, invoice.currency)}
                           </p>
                        </div>

                        <div>
                           <p className="text-xs text-[#806d5e]">Balance Due</p>
                           <p className="mt-1 font-bold text-amber-300">
                              {currency(invoice.balanceDue, invoice.currency)}
                           </p>
                        </div>
                     </div>

                     <button
                        onClick={() => void openInvoice(invoice)}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#c58b55]/10 px-3 py-2.5 text-xs font-semibold text-[#e5bd88]"
                     >
                        <Eye size={15} />
                        View Invoice
                     </button>
                  </div>
               ))}
            </div>

            {/* EMPTY STATE */}

            {!loading && filteredInvoices.length === 0 && (
               <div className="p-12 text-center">
                  <FileText
                     size={35}
                     className="mx-auto text-[#705e50]"
                  />

                  <p className="mt-3 font-semibold">
                     No invoices found
                  </p>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     {invoices.length === 0
                        ? "Your invoices will appear here when they are generated."
                        : "Try another search or filter."}
                  </p>
               </div>
            )}

            {loading && (
               <div className="p-12 text-center text-sm text-[#a99584]">
                  Loading your invoices...
               </div>
            )}

            <div className="border-t border-[#38291f] px-5 py-4 text-xs text-[#8e7968]">
               Showing {filteredInvoices.length} of {invoices.length} invoices
            </div>
         </section>

         {/* INVOICE DETAILS MODAL */}

         {selectedInvoice && (
            <div
               className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
               onClick={closeInvoice}
            >
               <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="my-6 w-full max-w-2xl rounded-2xl border border-[#60432d] bg-[#211914] p-5 sm:p-7"
               >
                  {/* MODAL HEADER */}

                  <div className="flex items-center justify-between gap-3">
                     <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#c58b55]/15 p-3 text-[#e5bd88]">
                           <Receipt size={22} />
                        </div>

                        <div>
                           <h2 className="font-bold">Invoice Details</h2>
                           <p className="text-xs text-[#8e7968]">
                              {selectedInvoice.invoiceNumber}
                           </p>
                        </div>
                     </div>

                     <button
                        onClick={closeInvoice}
                        disabled={detailLoading}
                        className="rounded-lg p-2 text-[#a99584] hover:bg-[#49372b] disabled:opacity-50"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {/* MODAL BODY */}

                  {detailLoading ? (
                     <div className="py-12 text-center text-sm text-[#a99584]">
                        Loading invoice details...
                     </div>
                  ) : (
                     <>
                        {/* TOTAL AND STATUS */}

                        <div className="my-6 rounded-2xl border border-[#49372b] bg-[#17120f] p-5">
                           <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                 <p className="text-xs text-[#8e7968]">
                                    Invoice Total
                                 </p>

                                 <h2 className="mt-2 text-3xl font-black">
                                    {currency(
                                       selectedInvoice.total,
                                       selectedInvoice.currency
                                    )}
                                 </h2>
                              </div>

                              <span
                                 className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(selectedInvoice.status)}`}
                              >
                                 {statusLabel[selectedInvoice.status] ||
                                    selectedInvoice.status}
                              </span>
                           </div>

                           <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#38291f] pt-4">
                              <div>
                                 <p className="text-xs text-[#8e7968]">
                                    Amount Paid
                                 </p>

                                 <p className="mt-1 font-bold text-emerald-400">
                                    {currency(
                                       selectedInvoice.amountPaid,
                                       selectedInvoice.currency
                                    )}
                                 </p>
                              </div>

                              <div>
                                 <p className="text-xs text-[#8e7968]">
                                    Balance Due
                                 </p>

                                 <p className="mt-1 font-bold text-amber-300">
                                    {currency(
                                       selectedInvoice.balanceDue,
                                       selectedInvoice.currency
                                    )}
                                 </p>
                              </div>
                           </div>
                        </div>

                        {/* INVOICE INFORMATION */}

                        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                           {invoiceInformation.map(([label, value]) => (
                              <div
                                 key={label}
                                 className="rounded-xl border border-[#38291f] bg-[#17120f] p-3"
                              >
                                 <p className="text-xs text-[#806d5e]">
                                    {label}
                                 </p>

                                 <p className="mt-1 break-words text-sm font-semibold">
                                    {value}
                                 </p>
                              </div>
                           ))}
                        </div>

                        {/* ITEMS TABLE */}

                        <div className="overflow-x-auto rounded-xl border border-[#49372b]">
                           <table className="w-full min-w-[500px] text-left text-sm">
                              <thead className="bg-[#302219] text-xs text-[#a99584]">
                                 <tr>
                                    <th className="px-4 py-3">Description</th>
                                    <th className="px-4 py-3">Qty</th>
                                    <th className="px-4 py-3">Unit Price</th>
                                    <th className="px-4 py-3">Tax</th>
                                    <th className="px-4 py-3">Amount</th>
                                 </tr>
                              </thead>

                              <tbody className="divide-y divide-[#38291f]">
                                 {(selectedInvoice.items || []).map(
                                    (item, index) => (
                                       <tr key={`${item.description}-${index}`}>
                                          <td className="px-4 py-3">
                                             {item.description}
                                          </td>

                                          <td className="px-4 py-3">
                                             {item.quantity}
                                          </td>

                                          <td className="px-4 py-3">
                                             {currency(
                                                item.unitPrice,
                                                selectedInvoice.currency
                                             )}
                                          </td>

                                          <td className="px-4 py-3">
                                             {item.taxRate}%
                                          </td>

                                          <td className="px-4 py-3 font-semibold">
                                             {currency(
                                                item.amount,
                                                selectedInvoice.currency
                                             )}
                                          </td>
                                       </tr>
                                    )
                                 )}

                                 {(!selectedInvoice.items ||
                                    selectedInvoice.items.length === 0) && (
                                       <tr>
                                          <td
                                             colSpan={5}
                                             className="px-4 py-6 text-center text-[#8e7968]"
                                          >
                                             No invoice items available.
                                          </td>
                                       </tr>
                                    )}
                              </tbody>
                           </table>
                        </div>

                        {/* AMOUNT SUMMARY */}

                        <div className="mt-5 space-y-2 rounded-xl border border-[#38291f] bg-[#17120f] p-4 text-sm">
                           <div className="flex justify-between text-[#a99584]">
                              <span>Subtotal</span>
                              <span>
                                 {currency(
                                    selectedInvoice.subtotal,
                                    selectedInvoice.currency
                                 )}
                              </span>
                           </div>

                           <div className="flex justify-between text-[#a99584]">
                              <span>Tax</span>
                              <span>
                                 {currency(
                                    selectedInvoice.taxAmount,
                                    selectedInvoice.currency
                                 )}
                              </span>
                           </div>

                           <div className="flex justify-between text-[#a99584]">
                              <span>Discount</span>
                              <span>
                                 -{" "}
                                 {currency(
                                    selectedInvoice.discount,
                                    selectedInvoice.currency
                                 )}
                              </span>
                           </div>

                           <div className="flex justify-between border-t border-[#38291f] pt-3 text-base font-black">
                              <span>Total</span>
                              <span className="text-[#e5bd88]">
                                 {currency(
                                    selectedInvoice.total,
                                    selectedInvoice.currency
                                 )}
                              </span>
                           </div>
                        </div>

                        {/* GSTIN */}

                        {selectedInvoice.gstin && (
                           <p className="mt-4 text-xs text-[#a99584]">
                              GSTIN: {selectedInvoice.gstin}
                           </p>
                        )}

                        {/* NOTES */}

                        {selectedInvoice.notes && (
                           <div className="mt-4 rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#8e7968]">
                                 Notes
                              </p>
                              <p className="mt-1 text-sm">
                                 {selectedInvoice.notes}
                              </p>
                           </div>
                        )}

                        {/* TERMS */}

                        {selectedInvoice.terms && (
                           <div className="mt-3 rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#8e7968]">
                                 Terms & Conditions
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm">
                                 {selectedInvoice.terms}
                              </p>
                           </div>
                        )}

                        {/* ACTION BUTTONS */}

                        <div className="mt-6 flex flex-wrap gap-3">
                           <button
                              onClick={printInvoice}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#c58b55] py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
                           >
                              <Printer size={17} />
                              Print
                           </button>

                           <button
                              onClick={downloadInvoice}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#49372b] py-3 text-sm font-semibold text-[#e5bd88] hover:bg-[#302219]"
                           >
                              <Download size={17} />
                              Download CSV
                           </button>

                           <button
                              onClick={closeInvoice}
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
