import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Package,
   Plus,
   Search,
   Eye,
   Pencil,
   Trash2,
   X,
   CheckCircle2,
   Star,
   Layers3,
   RefreshCw,
   AlertCircle,
   Loader2,
   Archive,
   IndianRupee,
} from "lucide-react";

import {
   adminPackagesService,
   type PackageItem,
   type PackagePayload,
   type PackageBillingCycle,
   type PackageStatus,
} from "../../services/adminPackagesService";

type ModalType = "create" | "edit" | "view" | null;

type PackageForm = {
   name: string;
   description: string;
   category: string;
   price: string;
   currency: string;
   billingCycle: PackageBillingCycle;
   features: string;
   setupFee: string;
   discount: string;
   status: PackageStatus;
   isFeatured: boolean;
   isPopular: boolean;
   displayOrder: string;
   deliveryDays: string;
   revisions: string;
};

const emptyForm: PackageForm = {
   name: "",
   description: "",
   category: "",
   price: "",
   currency: "INR",
   billingCycle: "one_time",
   features: "",
   setupFee: "0",
   discount: "0",
   status: "active",
   isFeatured: false,
   isPopular: false,
   displayOrder: "0",
   deliveryDays: "",
   revisions: "",
};

const money = (amount: number, currency = "INR") =>
   new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
   }).format(Number(amount) || 0);

const dateFormat = (date?: string) => {
   if (!date) return "Not available";

   const parsed = new Date(date);

   if (Number.isNaN(parsed.getTime())) return "Not available";

   return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
};

const makeSlug = (value: string) =>
   value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

const billingLabel = (cycle: PackageBillingCycle) => {
   const labels: Record<PackageBillingCycle, string> = {
      one_time: "One Time",
      monthly: "Monthly",
      quarterly: "Quarterly",
      yearly: "Yearly",
   };

   return labels[cycle];
};

const statusLabel = (status: PackageStatus) => {
   const labels: Record<PackageStatus, string> = {
      active: "Active",
      inactive: "Inactive",
      archived: "Archived",
   };

   return labels[status];
};

const statusClass = (status: PackageStatus) => {
   if (status === "active") {
      return "bg-emerald-500/10 text-emerald-400";
   }

   if (status === "inactive") {
      return "bg-rose-500/10 text-rose-400";
   }

   return "bg-slate-500/10 text-slate-300";
};

function packageToForm(item: PackageItem): PackageForm {
   return {
      name: item.name || "",
      description: item.description || "",
      category: item.category || "",
      price: String(item.price ?? ""),
      currency: item.currency || "INR",
      billingCycle: item.billingCycle || "one_time",
      features: (item.features || []).join("\n"),
      setupFee: String(item.setupFee ?? 0),
      discount: String(item.discount ?? 0),
      status: item.status || "active",
      isFeatured: Boolean(item.isFeatured),
      isPopular: Boolean(item.isPopular),
      displayOrder: String(item.displayOrder ?? 0),
      deliveryDays:
         item.deliveryDays === null || item.deliveryDays === undefined
            ? ""
            : String(item.deliveryDays),
      revisions:
         item.revisions === null || item.revisions === undefined
            ? ""
            : String(item.revisions),
   };
}

function formToPayload(form: PackageForm): PackagePayload {
   const features = form.features
      .split("\n")
      .map((feature) => feature.trim())
      .filter(Boolean);

   const payload: PackagePayload = {
      name: form.name.trim(),
      slug: makeSlug(form.name),
      description: form.description.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      currency: form.currency.trim().toUpperCase(),
      billingCycle: form.billingCycle,
      features,
      setupFee: Number(form.setupFee || 0),
      discount: Number(form.discount || 0),
      isPopular: form.isPopular,
      isFeatured: form.isFeatured,
      status: form.status,
      displayOrder: Number(form.displayOrder || 0),
   };

   if (form.deliveryDays.trim()) {
      payload.deliveryDays = Number(form.deliveryDays);
   }

   if (form.revisions.trim()) {
      payload.revisions = Number(form.revisions);
   }

   return payload;
}

export default function Packages() {
   const [packages, setPackages] = useState<PackageItem[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<"all" | PackageStatus>("all");

   const [modal, setModal] = useState<ModalType>(null);
   const [selected, setSelected] = useState<PackageItem | null>(null);
   const [form, setForm] = useState<PackageForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [deletingId, setDeletingId] = useState<string | null>(null);
   const [changingStatusId, setChangingStatusId] = useState<string | null>(
      null
   );

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   const loadPackages = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const result = await adminPackagesService.getAll({
            page: 1,
            limit: 100,
         });

         setPackages(result.packages || []);
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to load packages."
         );
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void loadPackages();
   }, [loadPackages]);

   const active = packages.filter((item) => item.status === "active").length;
   const inactive = packages.filter(
      (item) => item.status === "inactive"
   ).length;
   const featured = packages.filter((item) => item.isFeatured).length;
   const archived = packages.filter(
      (item) => item.status === "archived"
   ).length;

   const filteredPackages = useMemo(() => {
      const query = search.trim().toLowerCase();

      return packages.filter((item) => {
         const matchesSearch =
            !query ||
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.category.toLowerCase().includes(query) ||
            item.slug.toLowerCase().includes(query) ||
            item.features.join(" ").toLowerCase().includes(query);

         const matchesFilter =
            filter === "all" || item.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [packages, search, filter]);

   const openCreate = () => {
      setSelected(null);
      setForm(emptyForm);
      setError("");
      setModal("create");
   };

   const openEdit = (item: PackageItem) => {
      setSelected(item);
      setForm(packageToForm(item));
      setError("");
      setModal("edit");
   };

   const openView = async (item: PackageItem) => {
      setSelected(item);
      setModal("view");
      setError("");

      try {
         const fullPackage = await adminPackagesService.getById(item._id);
         setSelected(fullPackage);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load package details."
         );
      }
   };

   const closeModal = () => {
      if (saving) return;

      setModal(null);
      setSelected(null);
      setError("");
   };

   const updateForm = <K extends keyof PackageForm>(
      key: K,
      value: PackageForm[K]
   ) => {
      setForm((previous) => ({
         ...previous,
         [key]: value,
      }));
   };

   const savePackage = async () => {
      setError("");
      setSuccess("");

      const price = Number(form.price);
      const setupFee = Number(form.setupFee || 0);
      const discount = Number(form.discount || 0);
      const displayOrder = Number(form.displayOrder || 0);

      if (
         form.name.trim().length < 2 ||
         form.description.trim().length < 2 ||
         form.category.trim().length < 2
      ) {
         setError("Name, description and category are required.");
         return;
      }

      if (!Number.isFinite(price) || price < 0) {
         setError("Please enter a valid package price.");
         return;
      }

      if (
         !Number.isFinite(setupFee) ||
         setupFee < 0 ||
         !Number.isFinite(discount) ||
         discount < 0 ||
         discount > 100 ||
         !Number.isInteger(displayOrder) ||
         displayOrder < 0
      ) {
         setError("Please check setup fee, discount and display order.");
         return;
      }

      if (!makeSlug(form.name)) {
         setError("Package name must contain letters or numbers.");
         return;
      }

      const features = form.features
         .split("\n")
         .map((feature) => feature.trim())
         .filter(Boolean);

      if (features.length > 50) {
         setError("Maximum 50 features are allowed.");
         return;
      }

      if (
         form.deliveryDays.trim() &&
         (!Number.isInteger(Number(form.deliveryDays)) ||
            Number(form.deliveryDays) < 1)
      ) {
         setError("Delivery days must be a whole number greater than zero.");
         return;
      }

      if (
         form.revisions.trim() &&
         (!Number.isInteger(Number(form.revisions)) ||
            Number(form.revisions) < 0)
      ) {
         setError("Revisions must be a valid non-negative whole number.");
         return;
      }

      const payload = formToPayload(form);

      setSaving(true);

      try {
         if (modal === "edit" && selected) {
            await adminPackagesService.update(selected._id, payload);
            setSuccess("Package updated successfully.");
         } else {
            await adminPackagesService.create(payload);
            setSuccess("Package created successfully.");
         }

         setModal(null);
         setSelected(null);
         await loadPackages();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to save package."
         );
      } finally {
         setSaving(false);
      }
   };

   const toggleStatus = async (item: PackageItem) => {
      const nextStatus: PackageStatus =
         item.status === "active" ? "inactive" : "active";

      if (
         !window.confirm(
            `${nextStatus === "active" ? "Activate" : "Deactivate"} "${item.name}"?`
         )
      ) {
         return;
      }

      setChangingStatusId(item._id);
      setError("");
      setSuccess("");

      try {
         await adminPackagesService.update(item._id, {
            status: nextStatus,
         });

         setSuccess(`Package ${nextStatus} successfully.`);
         await loadPackages();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to update package."
         );
      } finally {
         setChangingStatusId(null);
      }
   };

   const archivePackage = async (item: PackageItem) => {
      if (item.status === "archived") return;

      if (
         !window.confirm(
            `Archive "${item.name}"? It will no longer be an active package.`
         )
      ) {
         return;
      }

      setChangingStatusId(item._id);
      setError("");
      setSuccess("");

      try {
         await adminPackagesService.update(item._id, {
            status: "archived",
         });

         setSuccess("Package archived successfully.");
         await loadPackages();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to archive package."
         );
      } finally {
         setChangingStatusId(null);
      }
   };

   const deletePackage = async (item: PackageItem) => {
      if (
         !window.confirm(
            `Permanently delete "${item.name}"? This action cannot be undone.`
         )
      ) {
         return;
      }

      setDeletingId(item._id);
      setError("");
      setSuccess("");

      try {
         await adminPackagesService.delete(item._id);

         setSuccess("Package deleted successfully.");
         await loadPackages();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Unable to delete package."
         );
      } finally {
         setDeletingId(null);
      }
   };

   const stats = [
      {
         label: "Total Packages",
         value: packages.length,
         icon: Package,
         color: "text-sky-400",
         bg: "bg-sky-500/10",
      },
      {
         label: "Active Packages",
         value: active,
         icon: CheckCircle2,
         color: "text-emerald-400",
         bg: "bg-emerald-500/10",
      },
      {
         label: "Inactive Packages",
         value: inactive,
         icon: Layers3,
         color: "text-rose-400",
         bg: "bg-rose-500/10",
      },
      {
         label: "Featured Packages",
         value: featured,
         icon: Star,
         color: "text-amber-400",
         bg: "bg-amber-500/10",
      },
   ];

   const inputClass =
      "w-full rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 text-sm text-[#f4e9dc] outline-none transition focus:border-[#c58b55]";

   const labelClass = "mb-2 block text-sm text-[#bd9876]";

   return (
      <div className="space-y-7 text-[#f4e9dc]">
         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-sm text-[#bd9876]">
                  Website Content / Pricing
               </p>

               <h1 className="mt-1 text-3xl font-bold">
                  Packages Management
               </h1>

               <p className="mt-2 text-sm text-[#9d8978]">
                  Create and manage your website development packages.
               </p>
            </div>

            <div className="flex flex-wrap gap-3">
               <button
                  onClick={() => void loadPackages()}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#594432] bg-[#211914] px-4 py-3 font-semibold text-[#e5bd88] transition hover:bg-[#302116] disabled:opacity-50"
               >
                  <RefreshCw
                     size={17}
                     className={loading ? "animate-spin" : ""}
                  />
                  Refresh
               </button>

               <button
                  onClick={openCreate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 font-semibold text-[#21160f] transition hover:bg-[#e0ad77]"
               >
                  <Plus size={19} />
                  Add New Package
               </button>
            </div>
         </div>

         {/* NOTIFICATIONS */}

         {error && !modal && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
               <span className="flex items-center gap-2">
                  <AlertCircle size={18} />
                  {error}
               </span>

               <button onClick={() => setError("")}>
                  <X size={17} />
               </button>
            </div>
         )}

         {success && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
               <span className="flex items-center gap-2">
                  <CheckCircle2 size={18} />
                  {success}
               </span>

               <button onClick={() => setSuccess("")}>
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
                  <div className={`inline-flex rounded-xl p-3 ${stat.bg}`}>
                     <stat.icon size={23} className={stat.color} />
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

         {/* ALL PACKAGES */}

         <section className="rounded-2xl border border-[#49382c] bg-[#211914] p-5">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row">
               <div>
                  <h2 className="text-xl font-semibold">All Packages</h2>

                  <p className="mt-1 text-sm text-[#9d8978]">
                     {loading
                        ? "Loading packages..."
                        : `${filteredPackages.length} packages found`}
                  </p>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex items-center gap-2 rounded-xl border border-[#49382c] bg-[#17120f] px-3">
                     <Search size={18} className="text-[#bd9876]" />

                     <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search packages..."
                        className="w-full bg-transparent py-3 text-sm outline-none sm:w-52"
                     />
                  </div>

                  <select
                     value={filter}
                     onChange={(e) =>
                        setFilter(e.target.value as "all" | PackageStatus)
                     }
                     className="rounded-xl border border-[#49382c] bg-[#17120f] px-4 py-3 text-sm outline-none"
                  >
                     <option value="all">All Statuses</option>
                     <option value="active">Active</option>
                     <option value="inactive">Inactive</option>
                     <option value="archived">Archived</option>
                  </select>
               </div>
            </div>

            {loading ? (
               <div className="flex flex-col items-center justify-center py-20 text-[#9d8978]">
                  <Loader2 size={32} className="animate-spin text-[#c58b55]" />
                  <p className="mt-4 text-sm">Loading packages from database...</p>
               </div>
            ) : (
               <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredPackages.map((item, index) => (
                     <motion.div
                        key={item._id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        className="rounded-2xl border border-[#49382c] bg-[#17120f] p-5"
                     >
                        <div className="flex items-center justify-between gap-2">
                           <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                              <Package size={24} />
                           </div>

                           <div className="flex flex-wrap justify-end gap-2">
                              {item.isFeatured && (
                                 <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                                    ★ Featured
                                 </span>
                              )}

                              {item.isPopular && (
                                 <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs text-sky-400">
                                    Popular
                                 </span>
                              )}

                              <span
                                 className={`rounded-full px-3 py-1 text-xs ${statusClass(
                                    item.status
                                 )}`}
                              >
                                 {statusLabel(item.status)}
                              </span>
                           </div>
                        </div>

                        <h3 className="mt-5 text-xl font-bold">
                           {item.name}
                        </h3>

                        <p className="mt-1 text-xs text-[#bd9876]">
                           {item.category}
                        </p>

                        <p className="mt-3 min-h-10 text-sm text-[#9d8978]">
                           {item.description}
                        </p>

                        <div className="mt-5 border-y border-[#49382c] py-4">
                           <p className="text-xs text-[#9d8978]">
                              Package Price
                           </p>

                           <h2 className="mt-1 text-3xl font-bold text-[#e5bd88]">
                              {money(item.price, item.currency)}
                           </h2>

                           <p className="mt-1 text-xs text-[#bd9876]">
                              {billingLabel(item.billingCycle)}
                           </p>

                           {item.setupFee > 0 && (
                              <p className="mt-2 text-xs text-[#9d8978]">
                                 Setup fee: {money(item.setupFee, item.currency)}
                              </p>
                           )}

                           {item.discount > 0 && (
                              <p className="mt-1 text-xs text-emerald-400">
                                 {item.discount}% discount
                              </p>
                           )}
                        </div>

                        <div className="mt-4">
                           <p className="mb-3 text-sm font-semibold">
                              Included Features
                           </p>

                           {item.features.length ? (
                              <div className="space-y-2">
                                 {item.features.slice(0, 5).map((feature, i) => (
                                    <div
                                       key={`${item._id}-${i}`}
                                       className="flex items-center gap-2 text-sm text-[#b9a493]"
                                    >
                                       <CheckCircle2
                                          size={15}
                                          className="shrink-0 text-emerald-400"
                                       />
                                       <span>{feature}</span>
                                    </div>
                                 ))}

                                 {item.features.length > 5 && (
                                    <p className="text-xs text-[#bd9876]">
                                       +{item.features.length - 5} more features
                                    </p>
                                 )}
                              </div>
                           ) : (
                              <p className="text-sm text-[#9d8978]">
                                 No features added.
                              </p>
                           )}
                        </div>

                        <div className="mt-5 flex gap-2 border-t border-[#49382c] pt-4">
                           <button
                              onClick={() => void openView(item)}
                              className="flex-1 rounded-lg bg-sky-500/10 py-2 text-sky-400 transition hover:bg-sky-500/20"
                              title="View"
                           >
                              <Eye size={17} className="mx-auto" />
                           </button>

                           <button
                              onClick={() => openEdit(item)}
                              className="flex-1 rounded-lg bg-amber-500/10 py-2 text-amber-400 transition hover:bg-amber-500/20"
                              title="Edit"
                           >
                              <Pencil size={17} className="mx-auto" />
                           </button>

                           <button
                              onClick={() => void toggleStatus(item)}
                              disabled={
                                 changingStatusId === item._id ||
                                 item.status === "archived"
                              }
                              className="flex-1 rounded-lg bg-emerald-500/10 py-2 text-emerald-400 transition hover:bg-emerald-500/20 disabled:opacity-40"
                              title={
                                 item.status === "active" ? "Deactivate" : "Activate"
                              }
                           >
                              {changingStatusId === item._id ? (
                                 <Loader2 size={17} className="mx-auto animate-spin" />
                              ) : (
                                 <CheckCircle2 size={17} className="mx-auto" />
                              )}
                           </button>

                           <button
                              onClick={() => void archivePackage(item)}
                              disabled={
                                 changingStatusId === item._id ||
                                 item.status === "archived"
                              }
                              className="flex-1 rounded-lg bg-slate-500/10 py-2 text-slate-300 transition hover:bg-slate-500/20 disabled:opacity-40"
                              title="Archive"
                           >
                              <Archive size={17} className="mx-auto" />
                           </button>

                           <button
                              onClick={() => void deletePackage(item)}
                              disabled={deletingId === item._id}
                              className="flex-1 rounded-lg bg-rose-500/10 py-2 text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-40"
                              title="Delete"
                           >
                              {deletingId === item._id ? (
                                 <Loader2 size={17} className="mx-auto animate-spin" />
                              ) : (
                                 <Trash2 size={17} className="mx-auto" />
                              )}
                           </button>
                        </div>
                     </motion.div>
                  ))}

                  {filteredPackages.length === 0 && (
                     <div className="col-span-full py-16 text-center">
                        <Package
                           size={38}
                           className="mx-auto text-[#594432]"
                        />

                        <h3 className="mt-4 font-semibold">
                           No packages found
                        </h3>

                        <p className="mt-2 text-sm text-[#9d8978]">
                           {search
                              ? "Try a different search term."
                              : "Create your first package to get started."}
                        </p>

                        {!search && (
                           <button
                              onClick={openCreate}
                              className="mt-5 rounded-xl bg-[#c58b55] px-5 py-3 font-semibold text-[#21160f]"
                           >
                              <Plus size={17} className="mr-2 inline" />
                              Create Package
                           </button>
                        )}
                     </div>
                  )}
               </div>
            )}
         </section>

         {/* MODAL */}

         {modal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5">
               <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#594432] bg-[#211914] p-5 shadow-2xl sm:p-6"
               >
                  <div className="mb-6 flex items-center justify-between gap-3">
                     <div>
                        <h2 className="text-xl font-bold">
                           {modal === "create"
                              ? "Create Package"
                              : modal === "edit"
                                 ? "Edit Package"
                                 : "Package Details"}
                        </h2>

                        <p className="mt-1 text-sm text-[#9d8978]">
                           FactorialCube Pricing Management
                        </p>
                     </div>

                     <button
                        onClick={closeModal}
                        disabled={saving}
                        className="rounded-lg bg-[#38291f] p-2 text-[#d5b99e] hover:bg-[#49382c]"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {error && (
                     <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        {error}
                     </div>
                  )}

                  {modal === "view" && selected ? (
                     <div className="space-y-4">
                        <div className="rounded-xl border border-[#49382c] bg-[#17120f] p-5">
                           <div className="flex flex-wrap items-center gap-2">
                              <span
                                 className={`rounded-full px-3 py-1 text-xs ${statusClass(
                                    selected.status
                                 )}`}
                              >
                                 {statusLabel(selected.status)}
                              </span>

                              {selected.isFeatured && (
                                 <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                                    ★ Featured
                                 </span>
                              )}

                              {selected.isPopular && (
                                 <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs text-sky-400">
                                    Popular
                                 </span>
                              )}
                           </div>

                           <h3 className="mt-4 text-2xl font-bold text-[#e5bd88]">
                              {selected.name}
                           </h3>

                           <p className="mt-2 text-sm text-[#b9a493]">
                              {selected.description}
                           </p>

                           <p className="mt-3 text-xs text-[#bd9876]">
                              Category: {selected.category}
                           </p>

                           <h2 className="mt-5 text-3xl font-bold">
                              {money(selected.price, selected.currency)}
                           </h2>

                           <p className="mt-1 text-xs text-[#bd9876]">
                              {billingLabel(selected.billingCycle)}
                           </p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#9d8978]">Setup Fee</p>
                              <p className="mt-1 font-semibold">
                                 {money(selected.setupFee, selected.currency)}
                              </p>
                           </div>

                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#9d8978]">Discount</p>
                              <p className="mt-1 font-semibold">
                                 {selected.discount}%
                              </p>
                           </div>

                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#9d8978]">Delivery Days</p>
                              <p className="mt-1 font-semibold">
                                 {selected.deliveryDays ?? "Not specified"}
                              </p>
                           </div>

                           <div className="rounded-xl bg-[#17120f] p-4">
                              <p className="text-xs text-[#9d8978]">Revisions</p>
                              <p className="mt-1 font-semibold">
                                 {selected.revisions ?? "Not specified"}
                              </p>
                           </div>
                        </div>

                        <div className="rounded-xl bg-[#17120f] p-4">
                           <p className="mb-3 font-semibold">Package Features</p>

                           {selected.features.length ? (
                              selected.features.map((feature, i) => (
                                 <p
                                    key={i}
                                    className="mb-2 flex items-center gap-2 text-sm text-[#b9a493]"
                                 >
                                    <CheckCircle2
                                       size={15}
                                       className="text-emerald-400"
                                    />
                                    {feature}
                                 </p>
                              ))
                           ) : (
                              <p className="text-sm text-[#9d8978]">
                                 No features added.
                              </p>
                           )}
                        </div>

                        <div className="rounded-xl bg-[#17120f] p-4 text-xs text-[#9d8978]">
                           <p>Slug: {selected.slug}</p>
                           <p className="mt-2">
                              Created: {dateFormat(selected.createdAt)}
                           </p>
                           <p className="mt-2">
                              Last Updated: {dateFormat(selected.updatedAt)}
                           </p>
                        </div>

                        <button
                           onClick={closeModal}
                           className="w-full rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f]"
                        >
                           Close Details
                        </button>
                     </div>
                  ) : (
                     <div className="space-y-4">
                        <label className="block">
                           <span className={labelClass}>Package Name *</span>
                           <input
                              value={form.name}
                              onChange={(e) => updateForm("name", e.target.value)}
                              placeholder="e.g. Business Pro"
                              maxLength={150}
                              className={inputClass}
                           />
                           <span className="mt-1 block text-xs text-[#786656]">
                              URL slug will be generated automatically:{" "}
                              {makeSlug(form.name) || "package-name"}
                           </span>
                        </label>

                        <label className="block">
                           <span className={labelClass}>Description *</span>
                           <textarea
                              rows={3}
                              value={form.description}
                              onChange={(e) =>
                                 updateForm("description", e.target.value)
                              }
                              placeholder="Describe your package..."
                              maxLength={2000}
                              className={inputClass}
                           />
                        </label>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <label>
                              <span className={labelClass}>Category *</span>
                              <input
                                 value={form.category}
                                 onChange={(e) =>
                                    updateForm("category", e.target.value)
                                 }
                                 placeholder="e.g. Website Development"
                                 maxLength={100}
                                 className={inputClass}
                              />
                           </label>

                           <label>
                              <span className={labelClass}>Billing Type *</span>
                              <select
                                 value={form.billingCycle}
                                 onChange={(e) =>
                                    updateForm(
                                       "billingCycle",
                                       e.target.value as PackageBillingCycle
                                    )
                                 }
                                 className={inputClass}
                              >
                                 <option value="one_time">One Time</option>
                                 <option value="monthly">Monthly</option>
                                 <option value="quarterly">Quarterly</option>
                                 <option value="yearly">Yearly</option>
                              </select>
                           </label>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <label>
                              <span className={labelClass}>Price *</span>
                              <div className="relative">
                                 <IndianRupee
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#bd9876]"
                                 />
                                 <input
                                    type="number"
                                    min="0"
                                    value={form.price}
                                    onChange={(e) =>
                                       updateForm("price", e.target.value)
                                    }
                                    placeholder="Enter price"
                                    className={`${inputClass} pl-9`}
                                 />
                              </div>
                           </label>

                           <label>
                              <span className={labelClass}>Currency</span>
                              <select
                                 value={form.currency}
                                 onChange={(e) =>
                                    updateForm("currency", e.target.value)
                                 }
                                 className={inputClass}
                              >
                                 <option value="INR">INR - Indian Rupee</option>
                                 <option value="USD">USD - US Dollar</option>
                                 <option value="EUR">EUR - Euro</option>
                              </select>
                           </label>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <label>
                              <span className={labelClass}>Setup Fee</span>
                              <input
                                 type="number"
                                 min="0"
                                 value={form.setupFee}
                                 onChange={(e) =>
                                    updateForm("setupFee", e.target.value)
                                 }
                                 className={inputClass}
                              />
                           </label>

                           <label>
                              <span className={labelClass}>Discount (%)</span>
                              <input
                                 type="number"
                                 min="0"
                                 max="100"
                                 value={form.discount}
                                 onChange={(e) =>
                                    updateForm("discount", e.target.value)
                                 }
                                 className={inputClass}
                              />
                           </label>
                        </div>

                        <label className="block">
                           <span className={labelClass}>
                              Features (one per line, maximum 50)
                           </span>
                           <textarea
                              rows={5}
                              value={form.features}
                              onChange={(e) =>
                                 updateForm("features", e.target.value)
                              }
                              placeholder={
                                 "Responsive Design\nSEO Setup\nAdmin Panel\nWhatsApp Integration"
                              }
                              className={inputClass}
                           />
                        </label>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <label>
                              <span className={labelClass}>Delivery Days</span>
                              <input
                                 type="number"
                                 min="1"
                                 value={form.deliveryDays}
                                 onChange={(e) =>
                                    updateForm("deliveryDays", e.target.value)
                                 }
                                 placeholder="e.g. 15"
                                 className={inputClass}
                              />
                           </label>

                           <label>
                              <span className={labelClass}>Revisions</span>
                              <input
                                 type="number"
                                 min="0"
                                 value={form.revisions}
                                 onChange={(e) =>
                                    updateForm("revisions", e.target.value)
                                 }
                                 placeholder="e.g. 3"
                                 className={inputClass}
                              />
                           </label>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                           <label>
                              <span className={labelClass}>Display Order</span>
                              <input
                                 type="number"
                                 min="0"
                                 value={form.displayOrder}
                                 onChange={(e) =>
                                    updateForm("displayOrder", e.target.value)
                                 }
                                 className={inputClass}
                              />
                           </label>

                           <label>
                              <span className={labelClass}>Status</span>
                              <select
                                 value={form.status}
                                 onChange={(e) =>
                                    updateForm(
                                       "status",
                                       e.target.value as PackageStatus
                                    )
                                 }
                                 className={inputClass}
                              >
                                 <option value="active">Active</option>
                                 <option value="inactive">Inactive</option>
                                 <option value="archived">Archived</option>
                              </select>
                           </label>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                           <label className="flex items-center gap-3 rounded-xl border border-[#49382c] bg-[#17120f] p-4">
                              <input
                                 type="checkbox"
                                 checked={form.isFeatured}
                                 onChange={(e) =>
                                    updateForm("isFeatured", e.target.checked)
                                 }
                                 className="h-4 w-4 accent-[#c58b55]"
                              />
                              <span className="text-sm">Featured Package</span>
                           </label>

                           <label className="flex items-center gap-3 rounded-xl border border-[#49382c] bg-[#17120f] p-4">
                              <input
                                 type="checkbox"
                                 checked={form.isPopular}
                                 onChange={(e) =>
                                    updateForm("isPopular", e.target.checked)
                                 }
                                 className="h-4 w-4 accent-[#c58b55]"
                              />
                              <span className="text-sm">Popular Package</span>
                           </label>
                        </div>

                        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                           <button
                              onClick={closeModal}
                              disabled={saving}
                              className="flex-1 rounded-xl border border-[#594432] py-3 text-[#d5b99e] transition hover:bg-[#38291f] disabled:opacity-50"
                           >
                              Cancel
                           </button>

                           <button
                              onClick={() => void savePackage()}
                              disabled={saving}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#c58b55] py-3 font-semibold text-[#21160f] transition hover:bg-[#e0ad77] disabled:cursor-not-allowed disabled:opacity-60"
                           >
                              {saving ? (
                                 <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Saving...
                                 </>
                              ) : modal === "edit" ? (
                                 "Save Changes"
                              ) : (
                                 "Create Package"
                              )}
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

