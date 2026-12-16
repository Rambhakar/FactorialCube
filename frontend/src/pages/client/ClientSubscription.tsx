
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
   Crown,
   CheckCircle2,
   CalendarDays,
   CreditCard,
   ArrowUpRight,
   ShieldCheck,
   Globe,
   Headset,
   Clock3,
   X,
   AlertCircle,
   RefreshCw,
   Sparkles,
   Receipt,
   Loader2,
   RefreshCcw,
   CircleAlert,
   PauseCircle,
   Ban,
   FileText,
   Hash,
} from "lucide-react";

// ======================================================
// API CONFIGURATION
// ======================================================

// Assumes subscriptionRoutes is mounted at:
// app.use("/api/v1/subscriptions", subscriptionRoutes)
//
// Change this path only if your app.ts/server.ts mounts
// the subscription router at a different URL.

const API_BASE_URL = (
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/$/, "");

const SUBSCRIPTION_API = `${API_BASE_URL}/subscriptions/client`;
const TOKEN_KEY = "fc_access_token";

// ======================================================
// TYPES
// ======================================================

type SubscriptionStatus =
   | "trial"
   | "active"
   | "past_due"
   | "paused"
   | "cancelled"
   | "expired";

type BillingCycle = "monthly" | "quarterly" | "yearly";

interface PopulatedPlan {
   _id?: string;
   name?: string;
   planName?: string;
   description?: string;
   features?: string[];
   [key: string]: unknown;
}

interface Payment {
   _id?: string;
   paymentNumber?: string;
   transactionId?: string;
   amount?: number;
   currency?: string;
   status?: string;
   paymentStatus?: string;
   paymentMethod?: string;
   method?: string;
   createdAt?: string;
   paymentDate?: string;
   paidAt?: string;
   invoiceNumber?: string;
   [key: string]: unknown;
}

interface Subscription {
   _id: string;
   subscriptionNumber: string;

   plan:
   | string
   | PopulatedPlan
   | null;

   planName: string;
   description?: string;

   billingCycle: BillingCycle;

   amount: number;
   currency: string;

   status: SubscriptionStatus;

   startDate: string;
   currentPeriodStart: string;
   currentPeriodEnd: string;
   nextBillingDate?: string | null;

   trialStartDate?: string | null;
   trialEndDate?: string | null;

   autoRenew: boolean;
   cancelledAt?: string | null;
   cancellationReason?: string;

   lastPayment?: string | Payment | null;

   paymentMethod?: string | null;

   notes?: string;

   createdAt: string;
   updatedAt: string;
}

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data?: T;
}

interface SubscriptionListResponse {
   subscriptions: Subscription[];
}

interface SubscriptionDetailResponse {
   subscription: Subscription;
}

// ======================================================
// HELPERS
// ======================================================

function getToken(): string | null {
   return localStorage.getItem(TOKEN_KEY);
}

async function subscriptionRequest<T>(
   url: string,
   signal?: AbortSignal
): Promise<T> {
   const token = getToken();

   if (!token) {
      throw new Error("Your login session has expired. Please log in again.");
   }

   const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      signal,
      headers: {
         Accept: "application/json",
         Authorization: `Bearer ${token}`,
      },
   });

   const result = (await response.json().catch(() => null)) as
      | ApiResponse<T>
      | null;

   if (!response.ok || !result?.success) {
      throw new Error(
         result?.message ||
         `Unable to load subscription information (${response.status}).`
      );
   }

   if (!result.data) {
      throw new Error("The server returned an empty subscription response.");
   }

   return result.data;
}

function formatCurrency(
   amount: number | undefined,
   currency = "INR"
): string {
   return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 2,
   }).format(Number(amount || 0));
}

function formatDate(value?: string | null): string {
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

function formatBillingCycle(cycle?: BillingCycle): string {
   switch (cycle) {
      case "monthly":
         return "Monthly";
      case "quarterly":
         return "Quarterly";
      case "yearly":
         return "Yearly";
      default:
         return "Not available";
   }
}

function getPlanName(subscription: Subscription): string {
   if (subscription.planName) return subscription.planName;

   if (
      subscription.plan &&
      typeof subscription.plan === "object"
   ) {
      return (
         subscription.plan.planName ||
         subscription.plan.name ||
         "Subscription Plan"
      );
   }

   return "Subscription Plan";
}

function getPayment(
   subscription: Subscription
): Payment | null {
   if (
      subscription.lastPayment &&
      typeof subscription.lastPayment === "object"
   ) {
      return subscription.lastPayment;
   }

   return null;
}

function getStatusLabel(status: SubscriptionStatus): string {
   const labels: Record<SubscriptionStatus, string> = {
      trial: "Free Trial",
      active: "Active",
      past_due: "Payment Due",
      paused: "Paused",
      cancelled: "Cancelled",
      expired: "Expired",
   };

   return labels[status] || status;
}

function getStatusClasses(status: SubscriptionStatus): string {
   const styles: Record<SubscriptionStatus, string> = {
      trial:
         "border-blue-400/30 bg-blue-400/10 text-blue-400",
      active:
         "border-emerald-400/30 bg-emerald-400/10 text-emerald-400",
      past_due:
         "border-amber-400/30 bg-amber-400/10 text-amber-400",
      paused:
         "border-orange-400/30 bg-orange-400/10 text-orange-400",
      cancelled:
         "border-red-400/30 bg-red-400/10 text-red-400",
      expired:
         "border-gray-400/30 bg-gray-400/10 text-gray-400",
   };

   return styles[status] || styles.expired;
}

function getStatusIcon(status: SubscriptionStatus) {
   switch (status) {
      case "active":
         return CheckCircle2;
      case "trial":
         return Sparkles;
      case "past_due":
         return CircleAlert;
      case "paused":
         return PauseCircle;
      case "cancelled":
         return Ban;
      case "expired":
         return Clock3;
      default:
         return AlertCircle;
   }
}

function getPaymentStatus(payment: Payment): string {
   return (
      payment.status ||
      payment.paymentStatus ||
      "Payment record available"
   );
}

function getPaymentDate(payment: Payment): string {
   return formatDate(
      payment.paidAt ||
      payment.paymentDate ||
      payment.createdAt
   );
}

// ======================================================
// COMPONENT
// ======================================================

export default function ClientSubscription() {
   const navigate = useNavigate();

   const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
   const [selectedSubscriptionId, setSelectedSubscriptionId] =
      useState<string | null>(null);

   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [error, setError] = useState("");

   const [showUpgradeModal, setShowUpgradeModal] = useState(false);
   const [showManageModal, setShowManageModal] = useState(false);

   const [selectedPlan, setSelectedPlan] = useState("");

   // ------------------------------------------------------
   // LOAD ALL CLIENT SUBSCRIPTIONS
   // GET /subscriptions/client
   // ------------------------------------------------------

   const fetchSubscriptions = useCallback(
      async (signal?: AbortSignal, silent = false) => {
         if (silent) {
            setRefreshing(true);
         } else {
            setLoading(true);
         }

         setError("");

         try {
            const data =
               await subscriptionRequest<SubscriptionListResponse>(
                  SUBSCRIPTION_API,
                  signal
               );

            const list = Array.isArray(data.subscriptions)
               ? data.subscriptions
               : [];

            setSubscriptions(list);

            setSelectedSubscriptionId((previous) => {
               if (
                  previous &&
                  list.some((item) => item._id === previous)
               ) {
                  return previous;
               }

               return list[0]?._id || null;
            });
         } catch (err) {
            if (
               err instanceof DOMException &&
               err.name === "AbortError"
            ) {
               return;
            }

            setError(
               err instanceof Error
                  ? err.message
                  : "Unable to load your subscriptions."
            );
         } finally {
            if (!signal?.aborted) {
               setLoading(false);
               setRefreshing(false);
            }
         }
      },
      []
   );

   useEffect(() => {
      const controller = new AbortController();

      fetchSubscriptions(controller.signal);

      return () => controller.abort();
   }, [fetchSubscriptions]);

   // ------------------------------------------------------
   // SELECTED SUBSCRIPTION
   // ------------------------------------------------------

   const currentSubscription = useMemo(() => {
      return (
         subscriptions.find(
            (item) => item._id === selectedSubscriptionId
         ) ||
         subscriptions[0] ||
         null
      );
   }, [subscriptions, selectedSubscriptionId]);

   // ------------------------------------------------------
   // LOAD SINGLE SUBSCRIPTION DETAILS
   // GET /subscriptions/client/:subscriptionId
   // ------------------------------------------------------

   const [detailLoading, setDetailLoading] = useState(false);

   const fetchSubscriptionDetails = async (subscriptionId: string) => {
      setDetailLoading(true);

      try {
         const data =
            await subscriptionRequest<SubscriptionDetailResponse>(
               `${SUBSCRIPTION_API}/${encodeURIComponent(subscriptionId)}`
            );

         if (data.subscription) {
            setSubscriptions((previous) =>
               previous.map((item) =>
                  item._id === data.subscription._id
                     ? data.subscription
                     : item
               )
            );
         }
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load subscription details."
         );
      } finally {
         setDetailLoading(false);
      }
   };

   const handleSelectSubscription = (subscriptionId: string) => {
      setSelectedSubscriptionId(subscriptionId);
      fetchSubscriptionDetails(subscriptionId);
   };

   // ------------------------------------------------------
   // ACTIONS
   // ------------------------------------------------------

   const handleUpgrade = (planName: string) => {
      setSelectedPlan(planName);
      setShowUpgradeModal(true);
   };

   const openSupport = () => {
      navigate("/client/support");
   };

   const payment = currentSubscription
      ? getPayment(currentSubscription)
      : null;

   const StatusIcon = currentSubscription
      ? getStatusIcon(currentSubscription.status)
      : AlertCircle;

   const isClosed =
      currentSubscription &&
      ["cancelled", "expired"].includes(currentSubscription.status);

   // ======================================================
   // LOADING STATE
   // ======================================================

   if (loading) {
      return (
         <div className="flex min-h-screen items-center justify-center bg-[#17120f] text-[#f5e9dc]">
            <div className="text-center">
               <Loader2
                  size={42}
                  className="mx-auto animate-spin text-[#c58b55]"
               />
               <p className="mt-4 text-sm text-[#a99584]">
                  Loading your subscription...
               </p>
            </div>
         </div>
      );
   }

   // ======================================================
   // ERROR STATE
   // ======================================================

   if (error && subscriptions.length === 0) {
      return (
         <div className="min-h-screen bg-[#17120f] p-5 text-[#f5e9dc] sm:p-8">
            <div className="mx-auto mt-20 max-w-lg rounded-3xl border border-red-400/20 bg-[#211914] p-8 text-center">
               <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-400/10 text-red-400">
                  <AlertCircle size={28} />
               </div>

               <h2 className="mt-5 text-xl font-black">
                  Unable to Load Subscription
               </h2>

               <p className="mt-3 text-sm leading-6 text-[#a99584]">
                  {error}
               </p>

               <button
                  onClick={() => fetchSubscriptions()}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88]"
               >
                  <RefreshCcw size={16} />
                  Try Again
               </button>
            </div>
         </div>
      );
   }

   // ======================================================
   // EMPTY STATE
   // ======================================================

   if (!currentSubscription) {
      return (
         <div className="min-h-screen bg-[#17120f] p-4 text-[#f5e9dc] sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
               <div>
                  <p className="text-xs text-[#8e7968]">
                     Client Portal / Subscription
                  </p>

                  <h1 className="mt-2 text-3xl font-black">
                     My Subscription
                     <span className="text-[#c58b55]">.</span>
                  </h1>
               </div>

               <button
                  onClick={() => fetchSubscriptions()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#765238] px-4 py-3 text-sm text-[#e5bd88] hover:bg-white/5"
               >
                  <RefreshCcw size={16} />
                  Refresh
               </button>
            </div>

            <div className="mx-auto mt-20 max-w-lg rounded-3xl border border-[#49372b] bg-[#211914] p-8 text-center">
               <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c58b55]/10 text-[#c58b55]">
                  <Crown size={30} />
               </div>

               <h2 className="mt-5 text-xl font-black">
                  No Subscription Found
               </h2>

               <p className="mt-3 text-sm leading-6 text-[#a99584]">
                  You do not have an active or previous subscription
                  associated with your account yet.
               </p>

               <button
                  onClick={openSupport}
                  className="mt-6 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
               >
                  Contact Our Team
               </button>
            </div>
         </div>
      );
   }

   // ======================================================
   // MAIN UI
   // ======================================================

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
                  <span className="text-[#e5bd88]">Subscription</span>
               </div>

               <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                  My Subscription
                  <span className="text-[#c58b55]">.</span>
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Manage your plan, renewal and subscription details.
               </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
               <div
                  className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${getStatusClasses(
                     currentSubscription.status
                  )}`}
               >
                  <StatusIcon size={18} />
                  {getStatusLabel(currentSubscription.status)}
               </div>

               <button
                  onClick={() => fetchSubscriptions(undefined, true)}
                  disabled={refreshing}
                  className="rounded-xl border border-[#765238] p-3 text-[#e5bd88] transition hover:bg-white/5 disabled:opacity-50"
                  title="Refresh subscriptions"
               >
                  <RefreshCcw
                     size={18}
                     className={refreshing ? "animate-spin" : ""}
                  />
               </button>
            </div>
         </motion.div>

         {/* ERROR BANNER */}
         {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
               <AlertCircle size={18} className="mt-0.5 shrink-0" />
               <p>{error}</p>
            </div>
         )}

         {/* SUBSCRIPTION SELECTOR */}
         {subscriptions.length > 1 && (
            <section className="rounded-2xl border border-[#38291f] bg-[#211914] p-5">
               <div className="mb-3">
                  <h2 className="font-bold">Your Subscriptions</h2>
                  <p className="mt-1 text-xs text-[#8e7968]">
                     Select a subscription to view its details.
                  </p>
               </div>

               <div className="flex flex-wrap gap-2">
                  {subscriptions.map((subscription) => (
                     <button
                        key={subscription._id}
                        onClick={() =>
                           handleSelectSubscription(subscription._id)
                        }
                        className={`rounded-xl border px-4 py-3 text-left text-sm transition ${subscription._id === currentSubscription._id
                              ? "border-[#c58b55] bg-[#c58b55]/10 text-[#e5bd88]"
                              : "border-[#49372b] text-[#a99584] hover:bg-white/5"
                           }`}
                     >
                        <span className="block font-bold">
                           {getPlanName(subscription)}
                        </span>
                        <span className="mt-1 block text-xs opacity-70">
                           {subscription.subscriptionNumber}
                        </span>
                     </button>
                  ))}
               </div>
            </section>
         )}

         {/* CURRENT PLAN HERO */}
         <motion.section
            key={currentSubscription._id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl border border-[#765238] bg-gradient-to-br from-[#49301f] via-[#302116] to-[#211914] p-6 sm:p-8"
         >
            <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[45px] border-[#e5bd88]/10" />
            <div className="pointer-events-none absolute -bottom-24 right-52 h-60 w-60 rounded-full bg-[#c58b55]/10 blur-3xl" />

            <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr]">
               <div>
                  <div className="flex flex-wrap items-center gap-3">
                     <div className="rounded-2xl bg-[#e5bd88]/15 p-3 text-[#e5bd88]">
                        <Crown size={28} />
                     </div>

                     <span
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusClasses(
                           currentSubscription.status
                        )}`}
                     >
                        {getStatusLabel(currentSubscription.status).toUpperCase()}
                     </span>
                  </div>

                  <p className="mt-6 text-xs font-bold uppercase tracking-[3px] text-[#c58b55]">
                     Your Current Plan
                  </p>

                  <h2 className="mt-2 text-4xl font-black sm:text-5xl">
                     {getPlanName(currentSubscription)}
                  </h2>

                  <p className="mt-3 max-w-lg text-sm leading-7 text-[#cbb8a6]">
                     {currentSubscription.description ||
                        "Your subscription details and included services are managed by FactorialCube."}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[#cbb8a6]">
                     <Hash size={14} className="text-[#c58b55]" />
                     {currentSubscription.subscriptionNumber}
                  </div>

                  <div className="mt-7 flex flex-wrap gap-3">
                     <button
                        onClick={() =>
                           handleUpgrade(getPlanName(currentSubscription))
                        }
                        className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88]"
                     >
                        Request Plan Change
                        <ArrowUpRight size={17} />
                     </button>

                     <button
                        onClick={() => navigate("/client/payments")}
                        className="flex items-center gap-2 rounded-xl border border-[#8f6c4e] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-white/5"
                     >
                        <Receipt size={17} />
                        Payment History
                     </button>
                  </div>
               </div>

               {/* PRICE DETAILS */}
               <div className="rounded-2xl border border-white/10 bg-black/15 p-5 sm:p-6">
                  <p className="text-sm text-[#bba997]">
                     Subscription Price
                  </p>

                  <div className="mt-2 flex flex-wrap items-end gap-2">
                     <h3 className="text-4xl font-black">
                        {formatCurrency(
                           currentSubscription.amount,
                           currentSubscription.currency
                        )}
                     </h3>
                     <span className="mb-1 text-sm text-[#a99584]">
                        / {currentSubscription.billingCycle}
                     </span>
                  </div>

                  <div className="my-6 border-t border-white/10" />

                  <div className="space-y-5">
                     <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm text-[#bba997]">
                           <CalendarDays size={17} />
                           Start Date
                        </div>
                        <span className="text-right text-sm font-semibold">
                           {formatDate(currentSubscription.startDate)}
                        </span>
                     </div>

                     <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm text-[#bba997]">
                           <RefreshCw size={17} />
                           Next Billing
                        </div>
                        <span className="text-right text-sm font-semibold">
                           {currentSubscription.nextBillingDate
                              ? formatDate(currentSubscription.nextBillingDate)
                              : "Not scheduled"}
                        </span>
                     </div>

                     <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm text-[#bba997]">
                           <CreditCard size={17} />
                           Billing Cycle
                        </div>
                        <span className="text-sm font-semibold">
                           {formatBillingCycle(currentSubscription.billingCycle)}
                        </span>
                     </div>

                     <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm text-[#bba997]">
                           <RefreshCcw size={17} />
                           Auto Renewal
                        </div>
                        <span
                           className={`text-sm font-semibold ${currentSubscription.autoRenew
                                 ? "text-emerald-400"
                                 : "text-red-400"
                              }`}
                        >
                           {currentSubscription.autoRenew ? "Enabled" : "Disabled"}
                        </span>
                     </div>
                  </div>
               </div>
            </div>
         </motion.section>

         {/* SUBSCRIPTION DETAILS */}
         <section>
            <div className="mb-4">
               <h2 className="text-lg font-bold">
                  Subscription Information
               </h2>
               <p className="mt-1 text-xs text-[#8e7968]">
                  Details retrieved directly from your account.
               </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
               {[
                  {
                     title: "Current Period Start",
                     value: formatDate(currentSubscription.currentPeriodStart),
                     icon: CalendarDays,
                     color: "text-blue-400",
                     bg: "bg-blue-400/10",
                  },
                  {
                     title: "Current Period End",
                     value: formatDate(currentSubscription.currentPeriodEnd),
                     icon: Clock3,
                     color: "text-purple-400",
                     bg: "bg-purple-400/10",
                  },
                  {
                     title: "Payment Method",
                     value: currentSubscription.paymentMethod
                        ? currentSubscription.paymentMethod.replace("_", " ")
                        : "Not available",
                     icon: CreditCard,
                     color: "text-emerald-400",
                     bg: "bg-emerald-400/10",
                  },
                  {
                     title: "Created On",
                     value: formatDate(currentSubscription.createdAt),
                     icon: FileText,
                     color: "text-amber-400",
                     bg: "bg-amber-400/10",
                  },
               ].map((item, index) => (
                  <motion.div
                     key={item.title}
                     initial={{ opacity: 0, y: 12 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.07 }}
                     className="rounded-2xl border border-[#38291f] bg-[#211914] p-5"
                  >
                     <div className={`mb-4 w-fit rounded-xl p-3 ${item.bg} ${item.color}`}>
                        <item.icon size={22} />
                     </div>

                     <p className="text-xs text-[#8e7968]">
                        {item.title}
                     </p>

                     <h3 className="mt-2 break-words text-sm font-bold capitalize">
                        {item.value}
                     </h3>
                  </motion.div>
               ))}
            </div>
         </section>

         {/* TRIAL INFORMATION */}
         {(currentSubscription.trialStartDate ||
            currentSubscription.trialEndDate) && (
               <section className="rounded-2xl border border-blue-400/20 bg-blue-400/5 p-5">
                  <div className="flex items-center gap-2 text-blue-400">
                     <Sparkles size={20} />
                     <h2 className="font-bold">Trial Information</h2>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                     <div>
                        <p className="text-xs text-[#8e7968]">Trial Start</p>
                        <p className="mt-1 text-sm font-semibold">
                           {formatDate(currentSubscription.trialStartDate)}
                        </p>
                     </div>

                     <div>
                        <p className="text-xs text-[#8e7968]">Trial End</p>
                        <p className="mt-1 text-sm font-semibold">
                           {formatDate(currentSubscription.trialEndDate)}
                        </p>
                     </div>
                  </div>
               </section>
            )}

         {/* LAST PAYMENT */}
         <section className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]">
            <div className="flex items-center justify-between border-b border-[#38291f] p-5 sm:p-6">
               <div>
                  <h2 className="font-bold">Latest Subscription Payment</h2>
                  <p className="mt-1 text-xs text-[#8e7968]">
                     Latest payment linked with this subscription.
                  </p>
               </div>

               <Receipt size={22} className="text-[#c58b55]" />
            </div>

            {detailLoading ? (
               <div className="flex items-center justify-center gap-2 p-8 text-sm text-[#a99584]">
                  <Loader2 size={18} className="animate-spin" />
                  Loading payment details...
               </div>
            ) : payment ? (
               <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                     <p className="text-sm font-bold">
                        {payment.paymentNumber ||
                           payment.invoiceNumber ||
                           payment.transactionId ||
                           "Payment Record"}
                     </p>

                     <p className="mt-2 flex items-center gap-2 text-xs text-[#8e7968]">
                        <CalendarDays size={13} />
                        {getPaymentDate(payment)}
                     </p>

                     {(payment.paymentMethod || payment.method) && (
                        <p className="mt-2 text-xs capitalize text-[#8e7968]">
                           Method: {payment.paymentMethod || payment.method}
                        </p>
                     )}
                  </div>

                  <div className="flex items-center gap-5">
                     <div className="text-right">
                        <p className="font-bold">
                           {typeof payment.amount === "number"
                              ? formatCurrency(payment.amount, payment.currency)
                              : "Amount not available"}
                        </p>

                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#e5bd88]">
                           <CheckCircle2 size={13} />
                           {getPaymentStatus(payment)}
                        </span>
                     </div>

                     <button
                        onClick={() => navigate("/client/payments")}
                        title="View payment history"
                        className="rounded-lg bg-[#c58b55]/10 p-2.5 text-[#e5bd88] hover:bg-[#c58b55]/20"
                     >
                        <ArrowUpRight size={16} />
                     </button>
                  </div>
               </div>
            ) : (
               <div className="p-8 text-center">
                  <CreditCard
                     size={30}
                     className="mx-auto text-[#8e7968]"
                  />

                  <p className="mt-3 text-sm font-semibold">
                     No Linked Payment Found
                  </p>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     There is no payment record linked to this subscription yet.
                  </p>

                  <button
                     onClick={() => navigate("/client/payments")}
                     className="mt-4 text-sm font-semibold text-[#e5bd88] hover:underline"
                  >
                     Open Payment History
                  </button>
               </div>
            )}
         </section>

         {/* SUBSCRIPTION NOTES */}
         {currentSubscription.notes && (
            <section className="rounded-2xl border border-[#38291f] bg-[#211914] p-5 sm:p-6">
               <div className="flex items-center gap-2">
                  <FileText size={19} className="text-[#c58b55]" />
                  <h2 className="font-bold">Subscription Notes</h2>
               </div>

               <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#a99584]">
                  {currentSubscription.notes}
               </p>
            </section>
         )}

         {/* CANCELLATION INFORMATION */}
         {currentSubscription.status === "cancelled" && (
            <section className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5">
               <div className="flex items-center gap-2 text-red-400">
                  <Ban size={20} />
                  <h2 className="font-bold">Subscription Cancelled</h2>
               </div>

               <p className="mt-3 text-sm text-[#a99584]">
                  Cancellation Date: {formatDate(currentSubscription.cancelledAt)}
               </p>

               {currentSubscription.cancellationReason && (
                  <p className="mt-2 text-sm leading-6 text-[#a99584]">
                     Reason: {currentSubscription.cancellationReason}
                  </p>
               )}
            </section>
         )}

         {/* MANAGE SUBSCRIPTION */}
         <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[#49372b] bg-[#211914] p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3">
               <div className="rounded-xl bg-red-400/10 p-3 text-red-400">
                  <AlertCircle size={22} />
               </div>

               <div>
                  <h3 className="font-bold">Subscription Settings</h3>

                  <p className="mt-1 max-w-lg text-xs leading-6 text-[#8e7968]">
                     Need to upgrade, change your plan or discuss cancellation?
                     Contact our team for assistance.
                  </p>
               </div>
            </div>

            <button
               onClick={() => setShowManageModal(true)}
               disabled={!!isClosed}
               className="shrink-0 rounded-xl border border-red-400/30 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
               Manage Subscription
            </button>
         </section>

         {/* UPGRADE REQUEST MODAL */}
         {showUpgradeModal && (
            <div
               className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
               onClick={() => setShowUpgradeModal(false)}
            >
               <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  onClick={(event) => event.stopPropagation()}
                  className="w-full max-w-md rounded-2xl border border-[#60432d] bg-[#211914] p-6"
               >
                  <div className="flex items-center justify-between">
                     <div className="rounded-xl bg-purple-400/10 p-3 text-purple-400">
                        <Crown size={24} />
                     </div>

                     <button
                        onClick={() => setShowUpgradeModal(false)}
                        className="rounded-lg p-2 text-[#a99584] hover:bg-[#49372b]"
                     >
                        <X size={19} />
                     </button>
                  </div>

                  <h3 className="mt-5 text-xl font-black">
                     Plan Change Request
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#a99584]">
                     You can contact our team to discuss your subscription
                     and available plan options.
                  </p>

                  <div className="mt-5 rounded-xl border border-[#49372b] bg-[#17120f] p-4">
                     <p className="text-xs text-[#8e7968]">
                        Current Plan
                     </p>

                     <p className="mt-1 text-lg font-bold text-[#e5bd88]">
                        {selectedPlan}
                     </p>
                  </div>

                  <div className="mt-6 flex gap-3">
                     <button
                        onClick={() => {
                           setShowUpgradeModal(false);
                           navigate("/client/support");
                        }}
                        className="flex-1 rounded-xl bg-[#c58b55] py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
                     >
                        Contact Team
                     </button>

                     <button
                        onClick={() => setShowUpgradeModal(false)}
                        className="rounded-xl border border-[#49372b] px-4 py-3 text-sm text-[#e5bd88]"
                     >
                        Close
                     </button>
                  </div>
               </motion.div>
            </div>
         )}

         {/* MANAGE / CANCELLATION MODAL */}
         {showManageModal && (
            <div
               className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
               onClick={() => setShowManageModal(false)}
            >
               <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={(event) => event.stopPropagation()}
                  className="w-full max-w-md rounded-2xl border border-[#60432d] bg-[#211914] p-6"
               >
                  <div className="flex items-center justify-between">
                     <div className="rounded-xl bg-red-400/10 p-3 text-red-400">
                        <AlertCircle size={24} />
                     </div>

                     <button
                        onClick={() => setShowManageModal(false)}
                        className="rounded-lg p-2 text-[#a99584] hover:bg-[#49372b]"
                     >
                        <X size={19} />
                     </button>
                  </div>

                  <h3 className="mt-5 text-xl font-black">
                     Manage Subscription
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#a99584]">
                     To cancel or modify your subscription, contact our
                     support team. Your current subscription will remain
                     unchanged until an authorized update is made.
                  </p>

                  <div className="mt-6 flex gap-3">
                     <button
                        onClick={() => {
                           setShowManageModal(false);
                           navigate("/client/support");
                        }}
                        className="flex-1 rounded-xl bg-[#c58b55] py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88]"
                     >
                        Contact Support
                     </button>

                     <button
                        onClick={() => setShowManageModal(false)}
                        className="rounded-xl border border-[#49372b] px-4 py-3 text-sm text-[#e5bd88]"
                     >
                        Close
                     </button>
                  </div>
               </motion.div>
            </div>
         )}

         {/* FOOTER */}
         <footer className="pb-3 text-center text-xs text-[#705e50]">
            © {new Date().getFullYear()} FactorialCube. Client Portal.
         </footer>
      </div>
   );
}
