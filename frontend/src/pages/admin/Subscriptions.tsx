
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock3,
  PauseCircle,
  IndianRupee,
  AlertCircle,
  Eye,
  Pencil,
  X,
  CreditCard,
  UserRound,
  CalendarDays,
  AlertTriangle,
} from "lucide-react";

import {
  adminSubscriptionsService,
  type AdminSubscription,
  type SubscriptionClient,
  type SubscriptionPlan,
  type SubscriptionStatus,
  type BillingCycle,
  type SubscriptionCreatePayload,
  type SubscriptionUpdatePayload,
} from "../../services/adminSubscriptionsService";

// ==========================================
// THEME
// ==========================================

const panel = "#211914";
const border = "#49382c";
const accent = "#c58b55";
const text = "#f4e9dc";
const muted = "#9d8978";

// ==========================================
// HELPERS
// ==========================================

function getClientName(
  client: AdminSubscription["client"]
): string {
  if (!client || typeof client === "string") return "Unknown Client";

  const fullName = [client.firstName, client.lastName]
    .filter(Boolean)
    .join(" ");

  return client.companyName || fullName || client.email || "Client";
}

function getClientEmail(
  client: AdminSubscription["client"]
): string {
  if (!client || typeof client === "string") return "";
  return client.email || "";
}

function getPlanName(subscription: AdminSubscription): string {
  return subscription.planName ||
    (typeof subscription.plan === "object"
      ? subscription.plan?.name ||
        subscription.plan?.packageName ||
        subscription.plan?.title ||
        "Plan"
      : "Plan");
}

function money(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function formatDate(value?: string | null): string {
  if (!value) return "Not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function dateInput(value?: string | null): string {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getStatusStyle(status: SubscriptionStatus) {
  const styles: Record<SubscriptionStatus, string> = {
    active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    trial: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    past_due: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    paused: "bg-violet-500/10 text-violet-400 border-violet-500/20",
    cancelled: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    expired: "bg-red-500/10 text-red-400 border-red-500/20",
  };

  return styles[status] || styles.expired;
}

function labelStatus(status: SubscriptionStatus): string {
  return status.replace("_", " ").replace(/\b\w/g, (c) =>
    c.toUpperCase()
  );
}

function getMonthlyValue(subscription: AdminSubscription): number {
  if (subscription.status !== "active") return 0;

  const amount = Number(subscription.amount || 0);

  if (subscription.billingCycle === "quarterly") return amount / 3;
  if (subscription.billingCycle === "yearly") return amount / 12;

  return amount;
}

// ==========================================
// FORM TYPES
// ==========================================

interface SubscriptionForm {
  clientId: string;
  planId: string;
  planName: string;
  description: string;
  amount: string;
  billingCycle: BillingCycle;
  startDate: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
  notes: string;
}

const emptyForm: SubscriptionForm = {
  clientId: "",
  planId: "",
  planName: "",
  description: "",
  amount: "",
  billingCycle: "monthly",
  startDate: dateInput(new Date().toISOString()),
  currentPeriodStart: dateInput(new Date().toISOString()),
  currentPeriodEnd: "",
  autoRenew: true,
  notes: "",
};

// ==========================================
// SMALL COMPONENTS
// ==========================================

function StatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
    >
      {labelStatus(status)}
    </span>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium" style={{ color: "#bd9876" }}>
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-[#c58b55]";

const inputStyle = {
  background: "#17110d",
  borderColor: border,
  color: text,
};

// ==========================================
// MAIN PAGE
// ==========================================

export default function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [clients, setClients] = useState<SubscriptionClient[]>([]);
  const [packages, setPackages] = useState<SubscriptionPlan[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [packageError, setPackageError] = useState("");
  const [clientError, setClientError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modal, setModal] = useState<"create" | "edit" | "view" | null>(
    null
  );

  const [selected, setSelected] = useState<AdminSubscription | null>(null);
  const [form, setForm] = useState<SubscriptionForm>(emptyForm);
  const [formError, setFormError] = useState("");

  // ========================================
  // LOAD DATA
  // ========================================

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await adminSubscriptionsService.getSubscriptions();
      setSubscriptions(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load subscriptions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSupportingData = useCallback(async () => {
    const [clientResult, packageResult] = await Promise.allSettled([
      adminSubscriptionsService.getClients(),
      adminSubscriptionsService.getPackages(),
    ]);

    if (clientResult.status === "fulfilled") {
      setClients(
        clientResult.value.filter(
          (client) => !client.status || client.status === "active"
        )
      );
      setClientError("");
    } else {
      setClientError(
        clientResult.reason instanceof Error
          ? clientResult.reason.message
          : "Unable to load clients."
      );
    }

    if (packageResult.status === "fulfilled") {
      setPackages(
        packageResult.value.filter(
          (item) =>
            item.isActive !== false &&
            (!item.status || item.status === "active")
        )
      );
      setPackageError("");
    } else {
      setPackageError(
        packageResult.reason instanceof Error
          ? packageResult.reason.message
          : "Unable to load packages."
      );
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadSubscriptions(), loadSupportingData()]);
  }, [loadSubscriptions, loadSupportingData]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredSubscriptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return subscriptions.filter((item) => {
      const clientName = getClientName(item.client).toLowerCase();
      const planName = getPlanName(item).toLowerCase();
      const number = (item.subscriptionNumber || "").toLowerCase();

      const matchesSearch =
        !query ||
        clientName.includes(query) ||
        planName.includes(query) ||
        number.includes(query) ||
        getClientEmail(item.client).toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [subscriptions, search, statusFilter]);

  // ========================================
  // STATISTICS
  // ========================================

  const stats = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === "active").length;

    const monthlyRevenue = subscriptions.reduce(
      (total, item) => total + getMonthlyValue(item),
      0
    );

    const pending = subscriptions.filter(
      (s) => s.status === "trial" || s.status === "past_due"
    ).length;

    const paused = subscriptions.filter(
      (s) => s.status === "paused"
    ).length;

    return { active, monthlyRevenue, pending, paused };
  }, [subscriptions]);

  // ========================================
  // MODAL HELPERS
  // ========================================

  function openCreate() {
    setSelected(null);
    setForm({
      ...emptyForm,
      startDate: dateInput(new Date().toISOString()),
      currentPeriodStart: dateInput(new Date().toISOString()),
    });
    setFormError("");
    setModal("create");
  }

  function openEdit(item: AdminSubscription) {
    setSelected(item);

    setForm({
      clientId: "",
      planId: "",
      planName: item.planName || getPlanName(item),
      description: item.description || "",
      amount: String(item.amount ?? ""),
      billingCycle: item.billingCycle,
      startDate: dateInput(item.startDate),
      currentPeriodStart: dateInput(item.currentPeriodStart),
      currentPeriodEnd: dateInput(item.currentPeriodEnd),
      autoRenew: item.autoRenew,
      notes: item.notes || "",
    });

    setFormError("");
    setModal("edit");
  }

  function openView(item: AdminSubscription) {
    setSelected(item);
    setModal("view");
  }

  function closeModal() {
    if (saving) return;

    setModal(null);
    setSelected(null);
    setFormError("");
  }

  function updateForm<K extends keyof SubscriptionForm>(
    key: K,
    value: SubscriptionForm[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function selectPackage(id: string) {
    const selectedPackage = packages.find((p) => p._id === id);

    if (!selectedPackage) {
      setForm((previous) => ({
        ...previous,
        planId: "",
      }));
      return;
    }

    const name =
      selectedPackage.name ||
      selectedPackage.packageName ||
      selectedPackage.title ||
      "";

    const amount =
      selectedPackage.amount ??
      selectedPackage.price ??
      selectedPackage.monthlyPrice ??
      "";

    setForm((previous) => ({
      ...previous,
      planId: selectedPackage._id,
      planName: name,
      description: selectedPackage.description || previous.description,
      amount: String(amount),
    }));
  }

  // ========================================
  // CREATE / EDIT
  // ========================================

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!form.planName.trim()) {
      setFormError("Please enter a plan name.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount < 0) {
      setFormError("Please enter a valid amount.");
      return;
    }

    if (modal === "create") {
      if (!form.clientId) {
        setFormError("Please select a client.");
        return;
      }

      if (!form.planId) {
        setFormError("Please select a package / plan.");
        return;
      }

      if (!form.startDate || !form.currentPeriodStart || !form.currentPeriodEnd) {
        setFormError("Please complete all required dates.");
        return;
      }

      if (form.currentPeriodEnd <= form.currentPeriodStart) {
        setFormError("Current period end must be after current period start.");
        return;
      }

      if (form.startDate > form.currentPeriodStart) {
        setFormError("Start date cannot be after current period start.");
        return;
      }
    }

    setSaving(true);

    try {
      if (modal === "create") {
        const payload: SubscriptionCreatePayload = {
          clientId: form.clientId,
          planId: form.planId,
          planName: form.planName.trim(),
          description: form.description.trim(),
          billingCycle: form.billingCycle,
          amount,
          startDate: new Date(`${form.startDate}T00:00:00`).toISOString(),
          currentPeriodStart: new Date(
            `${form.currentPeriodStart}T00:00:00`
          ).toISOString(),
          currentPeriodEnd: new Date(
            `${form.currentPeriodEnd}T00:00:00`
          ).toISOString(),
          autoRenew: form.autoRenew,
          notes: form.notes.trim(),
        };

        await adminSubscriptionsService.createSubscription(payload);
      } else if (modal === "edit" && selected) {
        const payload: SubscriptionUpdatePayload = {
          planName: form.planName.trim(),
          description: form.description.trim(),
          billingCycle: form.billingCycle,
          amount,
          autoRenew: form.autoRenew,
          notes: form.notes.trim(),
        };

        await adminSubscriptionsService.updateSubscription(
          selected._id,
          payload
        );
      }

      setModal(null);
      setSelected(null);
      await loadSubscriptions();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save subscription."
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // STATUS UPDATE
  // ========================================

  async function changeStatus(
    item: AdminSubscription,
    nextStatus: "active" | "paused" | "cancelled" | "expired" | "past_due"
  ) {
    if (item.status === "cancelled" || item.status === "expired") {
      return;
    }

    if (nextStatus === "cancelled") {
      const confirmed = window.confirm(
        `Cancel subscription ${item.subscriptionNumber}?`
      );

      if (!confirmed) return;
    }

    setActionId(item._id);
    setError("");

    try {
      await adminSubscriptionsService.updateStatus(item._id, {
        status: nextStatus,
      });

      await loadSubscriptions();

      if (selected?._id === item._id) {
        setSelected((previous) =>
          previous
            ? { ...previous, status: nextStatus }
            : previous
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update status."
      );
    } finally {
      setActionId(null);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div
      className="min-h-screen space-y-7 p-5 md:p-8"
      style={{ background: "#130d0a", color: text }}
    >
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <p
            className="mb-2 text-xs font-bold uppercase tracking-[0.25em]"
            style={{ color: accent }}
          >
            Finance / Recurring Billing
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            Subscriptions
          </h1>

          <p className="mt-2 text-sm" style={{ color: muted }}>
            Manage real client plans, billing periods and renewals.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => void refreshAll()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition hover:bg-white/5 disabled:opacity-50"
            style={{ borderColor: border, color: "#e8bd8b" }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition hover:brightness-110"
            style={{ background: "#d99550", color: "#21140b" }}
          >
            <Plus size={18} />
            Create Subscription
          </button>
        </div>
      </div>

      {/* ERRORS */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-950/50 px-5 py-4 text-sm text-red-300">
          <div className="flex items-center gap-3">
            <AlertCircle size={19} />
            {error}
          </div>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {[
          {
            label: "Active Subscriptions",
            value: stats.active.toString(),
            description: "Current active plans",
            icon: CheckCircle2,
            color: "#10d5ad",
            bg: "#063c31",
          },
          {
            label: "Monthly Recurring Revenue",
            value: money(stats.monthlyRevenue),
            description: "Normalized active plan value",
            icon: IndianRupee,
            color: "#31bdf3",
            bg: "#123744",
          },
          {
            label: "Pending / Trial",
            value: stats.pending.toString(),
            description: "Trial and past-due plans",
            icon: Clock3,
            color: "#ffbd32",
            bg: "#49300b",
          },
          {
            label: "Paused Subscriptions",
            value: stats.paused.toString(),
            description: "Temporarily paused plans",
            icon: PauseCircle,
            color: "#d28bea",
            bg: "#452443",
          },
        ].map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
              className="rounded-2xl border p-5"
              style={{
                background: panel,
                borderColor: border,
              }}
            >
              <div className="mb-5 flex items-center justify-between">
                <div
                  className="rounded-xl p-3"
                  style={{ background: stat.bg, color: stat.color }}
                >
                  <Icon size={23} />
                </div>

                <span className="text-xs font-semibold" style={{ color: muted }}>
                  LIVE DATA
                </span>
              </div>

              <p className="text-sm" style={{ color: "#c5aa91" }}>
                {stat.label}
              </p>

              <h2 className="mt-2 text-2xl font-bold">{stat.value}</h2>

              <p className="mt-2 text-xs" style={{ color: muted }}>
                {stat.description}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* TABLE */}

      <section
        className="overflow-hidden rounded-2xl border"
        style={{ background: panel, borderColor: border }}
      >
        <div className="flex flex-col justify-between gap-4 border-b p-5 lg:flex-row lg:items-center"
          style={{ borderColor: border }}
        >
          <div>
            <h2 className="text-xl font-bold">All Subscriptions</h2>
            <p className="mt-1 text-sm" style={{ color: muted }}>
              {filteredSubscriptions.length} records in your database
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div
              className="flex items-center gap-3 rounded-xl border px-4"
              style={{ background: "#17110d", borderColor: border }}
            >
              <Search size={18} style={{ color: muted }} />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search current page..."
                className="w-full bg-transparent py-3 text-sm outline-none sm:w-52"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border px-4 py-3 text-sm outline-none"
              style={{ background: "#17110d", borderColor: border, color: text }}
            >
              <option value="all">All statuses</option>
              <option value="trial">Trial</option>
              <option value="active">Active</option>
              <option value="past_due">Past Due</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead style={{ background: "#38251a", color: "#b99779" }}>
              <tr className="text-xs uppercase tracking-wider">
                <th className="px-6 py-5">Subscription / Client</th>
                <th className="px-6 py-5">Plan Amount</th>
                <th className="px-6 py-5">Billing Cycle</th>
                <th className="px-6 py-5">Start Date</th>
                <th className="px-6 py-5">Next Billing</th>
                <th className="px-6 py-5">Status</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center" style={{ color: muted }}>
                    <RefreshCw className="mx-auto mb-3 animate-spin" />
                    Loading subscriptions from database...
                  </td>
                </tr>
              ) : filteredSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <CreditCard className="mx-auto mb-3" size={32} style={{ color: muted }} />
                    <p className="font-semibold">No subscriptions found</p>
                    <p className="mt-1 text-sm" style={{ color: muted }}>
                      No matching records were returned by your backend.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSubscriptions.map((item) => (
                  <tr
                    key={item._id}
                    className="border-t transition hover:bg-white/[0.025]"
                    style={{ borderColor: border }}
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold">{item.subscriptionNumber}</p>
                      <p className="mt-1 text-sm" style={{ color: muted }}>
                        {getClientName(item.client)}
                      </p>
                      <p className="text-xs" style={{ color: muted }}>
                        {getClientEmail(item.client)}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <p className="font-bold">
                        {money(item.amount, item.currency || "INR")}
                      </p>
                      <p className="mt-1 text-xs" style={{ color: muted }}>
                        {getPlanName(item)}
                      </p>
                    </td>

                    <td className="px-6 py-5 capitalize">
                      {item.billingCycle}
                    </td>

                    <td className="px-6 py-5 text-sm">
                      {formatDate(item.startDate)}
                    </td>

                    <td className="px-6 py-5 text-sm">
                      {formatDate(item.nextBillingDate || item.currentPeriodEnd)}
                    </td>

                    <td className="px-6 py-5">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          title="View"
                          onClick={() => openView(item)}
                          className="rounded-lg border p-2 hover:bg-white/10"
                          style={{ borderColor: border }}
                        >
                          <Eye size={16} />
                        </button>

                        {!["cancelled", "expired"].includes(item.status) && (
                          <button
                            title="Edit"
                            onClick={() => openEdit(item)}
                            className="rounded-lg border p-2 hover:bg-white/10"
                            style={{ borderColor: border }}
                          >
                            <Pencil size={16} />
                          </button>
                        )}

                        {item.status === "active" && (
                          <button
                            title="Pause subscription"
                            disabled={actionId === item._id}
                            onClick={() => void changeStatus(item, "paused")}
                            className="rounded-lg border p-2 text-violet-300 hover:bg-violet-500/10 disabled:opacity-40"
                            style={{ borderColor: border }}
                          >
                            <PauseCircle size={16} />
                          </button>
                        )}

                        {["paused", "past_due", "trial"].includes(item.status) && (
                          <button
                            title="Activate subscription"
                            disabled={actionId === item._id}
                            onClick={() => void changeStatus(item, "active")}
                            className="rounded-lg border p-2 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40"
                            style={{ borderColor: border }}
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}

                        {!["cancelled", "expired"].includes(item.status) && (
                          <button
                            title="Cancel subscription"
                            disabled={actionId === item._id}
                            onClick={() => void changeStatus(item, "cancelled")}
                            className="rounded-lg border p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                            style={{ borderColor: border }}
                          >
                            <X size={16} />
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
      </section>

      {/* CREATE / EDIT MODAL */}

      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl"
            style={{ background: panel, borderColor: border }}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {modal === "create" ? "Create Subscription" : "Edit Subscription"}
                </h2>
                <p className="mt-1 text-sm" style={{ color: muted }}>
                  FactorialCube Recurring Plans
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 hover:bg-white/10"
                style={{ background: "#38251a" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {modal === "create" && (
                <>
                  <Field label="Client *">
                    <select
                      required
                      value={form.clientId}
                      onChange={(e) => updateForm("clientId", e.target.value)}
                      className={inputClass}
                      style={inputStyle}
                    >
                      <option value="">Select active client</option>
                      {clients.map((client) => (
                        <option key={client._id} value={client._id}>
                          {client.companyName ||
                            [client.firstName, client.lastName].filter(Boolean).join(" ") ||
                            client.email ||
                            client._id}
                          {client.email ? ` (${client.email})` : ""}
                        </option>
                      ))}
                    </select>
                    {clientError && (
                      <p className="text-xs text-red-400">{clientError}</p>
                    )}
                    {!clientError && clients.length === 0 && (
                      <p className="text-xs text-amber-400">
                        No active clients loaded. Check the clients API.
                      </p>
                    )}
                  </Field>

                  <Field label="Subscription Plan *">
                    <select
                      required
                      value={form.planId}
                      onChange={(e) => selectPackage(e.target.value)}
                      className={inputClass}
                      style={inputStyle}
                    >
                      <option value="">Select package / plan</option>
                      {packages.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name || item.packageName || item.title || item._id}
                        </option>
                      ))}
                    </select>

                    {packageError && (
                      <p className="text-xs text-red-400">{packageError}</p>
                    )}

                    {!packageError && packages.length === 0 && (
                      <p className="text-xs text-amber-400">
                        No plans loaded. Check the packages API and ensure packages exist.
                      </p>
                    )}
                  </Field>
                </>
              )}

              <Field label="Plan Name *">
                <input
                  required
                  value={form.planName}
                  onChange={(e) => updateForm("planName", e.target.value)}
                  placeholder="e.g. Premium Maintenance"
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>

              <Field label="Description">
                <input
                  value={form.description}
                  onChange={(e) => updateForm("description", e.target.value)}
                  placeholder="Plan description"
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Amount (₹) *">
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => updateForm("amount", e.target.value)}
                    placeholder="Enter amount"
                    className={inputClass}
                    style={inputStyle}
                  />
                </Field>

                <Field label="Billing Cycle *">
                  <select
                    value={form.billingCycle}
                    onChange={(e) =>
                      updateForm("billingCycle", e.target.value as BillingCycle)
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </Field>
              </div>

              {modal === "create" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Start Date *">
                    <input
                      required
                      type="date"
                      value={form.startDate}
                      onChange={(e) => {
                        updateForm("startDate", e.target.value);
                        updateForm("currentPeriodStart", e.target.value);
                      }}
                      className={inputClass}
                      style={inputStyle}
                    />
                  </Field>

                  <Field label="Current Period Start *">
                    <input
                      required
                      type="date"
                      value={form.currentPeriodStart}
                      onChange={(e) =>
                        updateForm("currentPeriodStart", e.target.value)
                      }
                      className={inputClass}
                      style={inputStyle}
                    />
                  </Field>

                  <Field label="Current Period End / Renewal Date *">
                    <input
                      required
                      type="date"
                      min={form.currentPeriodStart}
                      value={form.currentPeriodEnd}
                      onChange={(e) =>
                        updateForm("currentPeriodEnd", e.target.value)
                      }
                      className={inputClass}
                      style={inputStyle}
                    />
                  </Field>
                </div>
              )}

              <Field label="Notes">
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateForm("notes", e.target.value)}
                  placeholder="Internal subscription notes..."
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-4"
                style={{ borderColor: border }}
              >
                <input
                  type="checkbox"
                  checked={form.autoRenew}
                  onChange={(e) => updateForm("autoRenew", e.target.checked)}
                  className="h-4 w-4 accent-[#c58b55]"
                />
                <span className="text-sm">
                  <span className="block font-semibold">Enable auto renewal</span>
                  <span className="text-xs" style={{ color: muted }}>
                    Automatically renew this subscription when its period ends.
                  </span>
                </span>
              </label>

              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
                  <AlertCircle size={17} />
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row"
                style={{ borderColor: border }}
              >
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border px-5 py-3 text-sm font-semibold"
                  style={{ borderColor: border, color: text }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || (modal === "create" && (!clients.length || !packages.length))}
                  className="flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ background: "#d99550", color: "#21140b" }}
                >
                  {saving && <RefreshCw size={16} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : modal === "create"
                    ? "Create Subscription"
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* VIEW MODAL */}

      {modal === "view" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6"
            style={{ background: panel, borderColor: border }}
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest" style={{ color: accent }}>
                  Subscription Details
                </p>
                <h2 className="mt-2 text-xl font-bold">
                  {selected.subscriptionNumber}
                </h2>
                <div className="mt-3">
                  <StatusBadge status={selected.status} />
                </div>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <X />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  label: "Client",
                  value: getClientName(selected.client),
                  icon: UserRound,
                },
                {
                  label: "Client Email",
                  value: getClientEmail(selected.client) || "Not available",
                  icon: UserRound,
                },
                {
                  label: "Plan",
                  value: getPlanName(selected),
                  icon: CreditCard,
                },
                {
                  label: "Amount",
                  value: money(selected.amount, selected.currency || "INR"),
                  icon: IndianRupee,
                },
                {
                  label: "Billing Cycle",
                  value: selected.billingCycle,
                  icon: CalendarDays,
                },
                {
                  label: "Start Date",
                  value: formatDate(selected.startDate),
                  icon: CalendarDays,
                },
                {
                  label: "Current Period Start",
                  value: formatDate(selected.currentPeriodStart),
                  icon: CalendarDays,
                },
                {
                  label: "Next Billing",
                  value: formatDate(selected.nextBillingDate || selected.currentPeriodEnd),
                  icon: CalendarDays,
                },
                {
                  label: "Auto Renewal",
                  value: selected.autoRenew ? "Enabled" : "Disabled",
                  icon: RefreshCw,
                },
                {
                  label: "Payment Method",
                  value: selected.paymentMethod || "Not recorded",
                  icon: CreditCard,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-xl border p-4"
                    style={{ background: "#17110d", borderColor: border }}
                  >
                    <div className="mb-2 flex items-center gap-2 text-xs" style={{ color: muted }}>
                      <Icon size={15} />
                      {item.label}
                    </div>
                    <p className="break-words text-sm font-semibold">{item.value}</p>
                  </div>
                );
              })}
            </div>

            {selected.description && (
              <div className="mt-4 rounded-xl border p-4" style={{ borderColor: border }}>
                <p className="mb-2 text-xs" style={{ color: muted }}>Description</p>
                <p className="text-sm">{selected.description}</p>
              </div>
            )}

            {selected.notes && (
              <div className="mt-4 rounded-xl border p-4" style={{ borderColor: border }}>
                <p className="mb-2 text-xs" style={{ color: muted }}>Notes</p>
                <p className="whitespace-pre-wrap text-sm">{selected.notes}</p>
              </div>
            )}

            {selected.cancellationReason && (
              <div className="mt-4 rounded-xl border border-red-500/20 bg-red-950/20 p-4">
                <p className="mb-2 flex items-center gap-2 text-xs text-red-300">
                  <AlertTriangle size={15} />
                  Cancellation Reason
                </p>
                <p className="text-sm">{selected.cancellationReason}</p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t pt-5"
              style={{ borderColor: border }}
            >
              {!["cancelled", "expired"].includes(selected.status) && (
                <>
                  {selected.status === "active" ? (
                    <button
                      disabled={actionId === selected._id}
                      onClick={() => void changeStatus(selected, "paused")}
                      className="rounded-xl border px-4 py-2 text-sm text-violet-300 disabled:opacity-50"
                      style={{ borderColor: border }}
                    >
                      Pause
                    </button>
                  ) : (
                    <button
                      disabled={actionId === selected._id}
                      onClick={() => void changeStatus(selected, "active")}
                      className="rounded-xl border px-4 py-2 text-sm text-emerald-300 disabled:opacity-50"
                      style={{ borderColor: border }}
                    >
                      Activate
                    </button>
                  )}

                  <button
                    disabled={actionId === selected._id}
                    onClick={() => void changeStatus(selected, "cancelled")}
                    className="rounded-xl border px-4 py-2 text-sm text-red-300 disabled:opacity-50"
                    style={{ borderColor: border }}
                  >
                    Cancel Subscription
                  </button>
                </>
              )}

              <button
                onClick={closeModal}
                className="rounded-xl px-5 py-2 text-sm font-bold"
                style={{ background: "#d99550", color: "#21140b" }}
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
