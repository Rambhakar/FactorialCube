
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
   Users,
   FolderKanban,
   IndianRupee,
   ReceiptText,
   TrendingUp,
   ArrowUpRight,
   Clock3,
   CheckCircle2,
   CircleDot,
   RefreshCw,
   AlertCircle,
   Bell,
   BellRing,
   CheckCheck,
   ExternalLink,
   Mail,
   MessageSquareText,
   Phone,
   ShieldCheck,
   X,
} from "lucide-react";

import {
   adminDashboardService,
   type DashboardClient,
   type DashboardProject,
   type DashboardInvoice,
   type DashboardPayment,
} from "../../services/adminDashboardService";

interface DashboardData {
   clients: DashboardClient[];
   projects: DashboardProject[];
   invoices: DashboardInvoice[];
   payments: DashboardPayment[];
}

const initialData: DashboardData = {
   clients: [],
   projects: [],
   invoices: [],
   payments: [],
};

// ==========================================
// CONTACT NOTIFICATION TYPES & CONFIG
// ==========================================

interface ContactNotification {
   _id: string;
   name: string;
   email: string;
   phone?: string;
   service: string;
   projectDetails?: string;
   status: string;
   createdAt: string;
}

interface ContactNotificationResponse {
   success: boolean;
   message?: string;
   data?: {
      enquiries?: ContactNotification[];
   };
}

const configuredApiUrl = (
   import.meta.env.VITE_API_URL || "http://localhost:5000"
).trim().replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api/v1")
   ? configuredApiUrl
   : `${configuredApiUrl}/api/v1`;

const CONTACT_ADMIN_API = `${API_BASE_URL}/contact/admin?page=1&limit=20`;
const NOTIFICATION_READ_KEY = "fc_contact_notification_read_ids";

function getAdminToken(): string {
   const keys = ["fc_access_token", "token"];

   for (const key of keys) {
      const localToken = localStorage.getItem(key);
      if (localToken?.trim()) return localToken.trim();

      const sessionToken = sessionStorage.getItem(key);
      if (sessionToken?.trim()) return sessionToken.trim();
   }

   return "";
}

function formatNotificationTime(value?: string): string {
   if (!value) return "Time unavailable";

   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return "Time unavailable";

   return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
   });
}

function getNotificationInitials(name: string): string {
   return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
}

function formatCurrency(amount: number) {
   return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
   }).format(amount);
}

function getClientName(client: DashboardProject["client"]) {
   if (!client) return "Unassigned";

   if (typeof client === "string") return "Client";

   return (
      [client.firstName, client.lastName].filter(Boolean).join(" ") ||
      client.companyName ||
      client.email ||
      "Client"
   );
}

function getStatusLabel(status?: string) {
   if (!status) return "Unknown";

   return status
      .replaceAll("-", " ")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getInvoiceAmount(invoice: DashboardInvoice) {
   return Number(
      invoice.total ?? invoice.totalAmount ?? invoice.amount ?? 0
   );
}

export default function Dashboard() {
   const [data, setData] = useState<DashboardData>(initialData);
   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [error, setError] = useState("");
   const [unavailable, setUnavailable] = useState<string[]>([]);
   const [lastUpdated, setLastUpdated] = useState<Date | null>(null);


   // Contact notifications
   const [contactNotifications, setContactNotifications] =
      useState<ContactNotification[]>([]);
   const [notificationsOpen, setNotificationsOpen] = useState(false);
   const [notificationsLoading, setNotificationsLoading] = useState(true);
   const [notificationError, setNotificationError] = useState("");
   const [notificationToast, setNotificationToast] = useState("");
   const [notificationPermission, setNotificationPermission] =
      useState<NotificationPermission | "unsupported">(() =>
         typeof window !== "undefined" && "Notification" in window
            ? Notification.permission
            : "unsupported"
      );
   const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
      try {
         const stored = localStorage.getItem(NOTIFICATION_READ_KEY);
         const parsed: unknown = stored ? JSON.parse(stored) : [];
         return Array.isArray(parsed)
            ? parsed.filter((value): value is string => typeof value === "string")
            : [];
      } catch {
         return [];
      }
   });

   const seenNotificationIdsRef = useRef<Set<string>>(new Set());

   const fetchDashboard = useCallback(async (manual = false) => {
      if (manual) {
         setRefreshing(true);
      } else {
         setLoading(true);
      }

      setError("");
      setUnavailable([]);

      const results = await Promise.allSettled([
         adminDashboardService.getClients(),
         adminDashboardService.getProjects(),
         adminDashboardService.getInvoices(),
         adminDashboardService.getPayments(),
      ]);

      const names = ["Clients", "Projects", "Invoices", "Payments"];

      const nextData: DashboardData = {
         clients: [],
         projects: [],
         invoices: [],
         payments: [],
      };

      const failed: string[] = [];

      results.forEach((result, index) => {
         if (result.status === "rejected") {
            const reason =
               result.reason instanceof Error
                  ? result.reason.message
                  : String(result.reason);

            failed.push(`${names[index]} (${reason})`);

            console.error(
               `[Dashboard] ${names[index]} failed:`,
               result.reason
            );

            return;
         }

         switch (index) {
            case 0:
               nextData.clients = result.value as DashboardClient[];
               break;
            case 1:
               nextData.projects = result.value as DashboardProject[];
               break;
            case 2:
               nextData.invoices = result.value as DashboardInvoice[];
               break;
            case 3:
               nextData.payments = result.value as DashboardPayment[];
               break;
         }
      });

      setData(nextData);
      setUnavailable(failed);
      setLastUpdated(new Date());

      if (failed.length === results.length) {
         setError(
            "Dashboard APIs could not be loaded. Check backend routes and server connection."
         );
      }

      setLoading(false);
      setRefreshing(false);
   }, []);

   useEffect(() => {
      void fetchDashboard();
   }, [fetchDashboard]);

   // ==========================================
   // CONTACT NOTIFICATIONS
   // Poll the protected admin contact endpoint every 30 seconds.
   // This gives near-real-time in-app notifications without a separate service.
   // ==========================================

   const fetchContactNotifications = useCallback(async (checkForNew = false) => {
      try {
         const token = getAdminToken();

         if (!token) {
            throw new Error("Admin session not found. Please log in again.");
         }

         const response = await fetch(CONTACT_ADMIN_API, {
            method: "GET",
            headers: {
               Accept: "application/json",
               Authorization: `Bearer ${token}`,
            },
            credentials: "include",
            cache: "no-store",
         });

         const result = await response.json().catch(() => ({})) as ContactNotificationResponse;

         if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not load contact notifications.");
         }

         const latest = (result.data?.enquiries || [])
            .filter((item) => String(item.status || "").toLowerCase() === "new")
            .sort(
               (a, b) =>
                  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )
            .slice(0, 20);

         const newlyArrived = latest.filter(
            (item) => !seenNotificationIdsRef.current.has(item._id)
         );

         if (checkForNew && seenNotificationIdsRef.current.size > 0 && newlyArrived.length > 0) {
            const newest = newlyArrived[0];
            const message = newlyArrived.length === 1
               ? `New enquiry from ${newest.name}`
               : `${newlyArrived.length} new customer enquiries received`;

            setNotificationToast(message);

            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
               try {
                  new Notification("FactorialCube: New Enquiry", {
                     body: `${newest.name} • ${newest.service}`,
                     tag: `contact-${newest._id}`,
                  });
               } catch (notificationError) {
                  console.warn("Desktop notification could not be displayed:", notificationError);
               }
            }
         }

         latest.forEach((item) => seenNotificationIdsRef.current.add(item._id));
         setContactNotifications(latest);
         setNotificationError("");
      } catch (notificationFetchError) {
         console.error("Contact notification fetch error:", notificationFetchError);
         setNotificationError(
            notificationFetchError instanceof Error
               ? notificationFetchError.message
               : "Unable to load contact notifications."
         );
      } finally {
         setNotificationsLoading(false);
      }
   }, []);

   useEffect(() => {
      void fetchContactNotifications(false);

      const intervalId = window.setInterval(() => {
         void fetchContactNotifications(true);
      }, 30000);

      return () => window.clearInterval(intervalId);
   }, [fetchContactNotifications]);

   const unreadNotifications = useMemo(
      () => contactNotifications.filter((item) => !readNotificationIds.includes(item._id)),
      [contactNotifications, readNotificationIds]
   );

   const markNotificationRead = useCallback((id: string) => {
      setReadNotificationIds((current) => {
         if (current.includes(id)) return current;
         const next = [...current, id].slice(-200);
         try {
            localStorage.setItem(NOTIFICATION_READ_KEY, JSON.stringify(next));
         } catch (storageError) {
            console.warn("Could not persist notification read state:", storageError);
         }
         return next;
      });
   }, []);

   const markAllNotificationsRead = useCallback(() => {
      const ids = contactNotifications.map((item) => item._id);
      setReadNotificationIds((current) => {
         const next = Array.from(new Set([...current, ...ids])).slice(-200);
         try {
            localStorage.setItem(NOTIFICATION_READ_KEY, JSON.stringify(next));
         } catch (storageError) {
            console.warn("Could not persist notification read state:", storageError);
         }
         return next;
      });
   }, [contactNotifications]);

   async function enableDesktopNotifications() {
      if (typeof window === "undefined" || !("Notification" in window)) {
         setNotificationPermission("unsupported");
         return;
      }

      try {
         const permission = await Notification.requestPermission();
         setNotificationPermission(permission);
      } catch (permissionError) {
         console.error("Browser notification permission error:", permissionError);
         setNotificationPermission(Notification.permission);
      }
   }

   const activeProjects = useMemo(
      () =>
         data.projects.filter((project) =>
            ["planning", "in-progress", "review"].includes(
               String(project.status).toLowerCase()
            )
         ).length,
      [data.projects]
   );

   const pendingInvoices = useMemo(
      () =>
         data.invoices.filter((invoice) =>
            ["pending", "sent", "overdue", "partially-paid"].includes(
               String(invoice.status).toLowerCase()
            )
         ),
      [data.invoices]
   );

   const totalRevenue = useMemo(
      () =>
         data.payments
            .filter((payment) =>
               ["completed", "paid", "success", "captured"].includes(
                  String(payment.status).toLowerCase()
               )
            )
            .reduce(
               (total, payment) => total + Number(payment.amount || 0),
               0
            ),
      [data.payments]
   );

   const pendingAmount = useMemo(
      () =>
         pendingInvoices.reduce(
            (total, invoice) => total + getInvoiceAmount(invoice),
            0
         ),
      [pendingInvoices]
   );

   const stats = [
      {
         title: "Total Clients",
         value: data.clients.length.toString(),
         icon: Users,
         color: "text-sky-400",
         bg: "bg-sky-400/10",
         note: "Registered client accounts",
      },
      {
         title: "Active Projects",
         value: activeProjects.toString(),
         icon: FolderKanban,
         color: "text-violet-400",
         bg: "bg-violet-400/10",
         note: "Currently active projects",
      },
      {
         title: "Total Revenue",
         value: formatCurrency(totalRevenue),
         icon: IndianRupee,
         color: "text-emerald-400",
         bg: "bg-emerald-400/10",
         note: "Successful recorded payments",
      },
      {
         title: "Pending Invoices",
         value: pendingInvoices.length.toString().padStart(2, "0"),
         icon: ReceiptText,
         color: "text-amber-400",
         bg: "bg-amber-400/10",
         note: `${formatCurrency(pendingAmount)} outstanding`,
      },
   ];

   const projectSummary = useMemo(() => {
      const statuses = [
         { name: "In Progress", color: "bg-sky-400", match: ["in-progress"] },
         { name: "Planning", color: "bg-violet-400", match: ["planning"] },
         { name: "Completed", color: "bg-emerald-400", match: ["completed"] },
         { name: "Pending / Other", color: "bg-amber-400", match: ["pending", "on-hold"] },
      ];

      return statuses.map((item) => ({
         ...item,
         count: data.projects.filter((project) =>
            item.match.includes(String(project.status).toLowerCase())
         ).length,
      }));
   }, [data.projects]);

   const recentProjects = useMemo(
      () => data.projects.slice(0, 5),
      [data.projects]
   );

   const recentInvoices = useMemo(
      () => data.invoices.slice(0, 4),
      [data.invoices]
   );

   const totalProjects = data.projects.length;

   return (
      <div className="mx-auto max-w-[1600px] space-y-8">
         {/* Heading */}
         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-xs font-bold tracking-[0.25em] text-[#d5a36c]">
                  CONTROL CENTER
               </p>

               <h1 className="mt-2 text-3xl font-black text-[#f5ebdd] md:text-4xl">
                  Dashboard Overview
               </h1>

               <p className="mt-2 text-sm text-[#a99582]">
                  Your live FactorialCube business overview.
               </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
               {/* Contact notifications: mobile bottom sheet + desktop dropdown */}
               <div className="relative z-[101]">
                  <button
                     type="button"
                     onClick={() => {
                        const nextOpen = !notificationsOpen;
                        setNotificationsOpen(nextOpen);
                        if (nextOpen) void fetchContactNotifications(false);
                     }}
                     aria-label={`Contact notifications${unreadNotifications.length ? `, ${unreadNotifications.length} unread` : ""}`}
                     aria-expanded={notificationsOpen}
                     aria-controls="contact-notifications-panel"
                     className="relative flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-[#75563d]/70 bg-[#211914] text-[#e5bd88] transition hover:border-[#d5a36c] hover:bg-[#302219] active:scale-95"
                  >
                     {unreadNotifications.length > 0 ? (
                        <BellRing size={19} />
                     ) : (
                        <Bell size={19} />
                     )}
                     {unreadNotifications.length > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#17120f] bg-[#d5a36c] px-1 text-[10px] font-black text-[#17120f]">
                           {unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}
                        </span>
                     )}
                  </button>

                  <AnimatePresence>
                     {notificationsOpen && (
                        <>
                           {/* Mobile backdrop closes the sheet when tapped */}
                           <motion.button
                              type="button"
                              aria-label="Close notifications"
                              onClick={() => setNotificationsOpen(false)}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              className="fixed inset-0 z-[90] touch-none bg-black/65 backdrop-blur-[2px] sm:hidden"
                           />

                           {/* Mobile: fixed bottom sheet. Desktop: anchored dropdown. */}
                           <motion.div
                              id="contact-notifications-panel"
                              role="dialog"
                              aria-modal="true"
                              aria-label="Contact notifications"
                              initial={{ opacity: 0, y: 12, scale: 0.985 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.985 }}
                              transition={{ duration: 0.2, ease: "easeOut" }}
                              className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+5rem)] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[100] mx-auto flex w-auto max-w-[430px] flex-col overflow-hidden rounded-2xl border border-[#75563d]/80 bg-[#211914] shadow-2xl shadow-black/60 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-14 sm:z-50 sm:max-h-[min(82vh,680px)] sm:w-[390px] sm:max-w-[min(92vw,390px)] sm:mx-0"
                           >
                              {/* PANEL HEADER */}
                              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#493528] bg-[#261c16] px-4 py-4 sm:px-4">
                                 <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d5a36c]/20 bg-[#d5a36c]/10 text-[#e5bd88]">
                                       <BellRing size={19} />
                                    </div>
                                    <div className="min-w-0">
                                       <p className="truncate text-sm font-bold text-[#f5ebdd]">
                                          Notifications
                                       </p>
                                       <p className="mt-0.5 text-[11px] text-[#998777]">
                                          {unreadNotifications.length > 0
                                             ? `${unreadNotifications.length} unread website ${unreadNotifications.length === 1 ? "enquiry" : "enquiries"}`
                                             : "Your latest website enquiries"}
                                       </p>
                                    </div>
                                 </div>

                                 <div className="flex shrink-0 items-center gap-1.5">
                                    {unreadNotifications.length > 0 && (
                                       <button
                                          type="button"
                                          onClick={markAllNotificationsRead}
                                          className="rounded-lg px-2.5 py-2 text-[10px] font-bold text-[#d5a36c] transition hover:bg-[#d5a36c]/10 hover:text-[#f5ebdd] sm:text-[11px]"
                                       >
                                          <span className="inline-flex items-center gap-1.5">
                                             <CheckCheck size={14} />
                                             <span className="hidden sm:inline">Mark all read</span>
                                             <span className="sm:hidden">Read all</span>
                                          </span>
                                       </button>
                                    )}
                                    <button
                                       type="button"
                                       onClick={() => setNotificationsOpen(false)}
                                       aria-label="Close notifications"
                                       className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-[#998777] transition hover:bg-white/5 hover:text-white active:scale-95"
                                    >
                                       <X size={18} />
                                    </button>
                                 </div>
                              </div>

                              {/* ERROR / RETRY */}
                              {notificationError && (
                                 <div className="mx-3 mt-3 flex shrink-0 items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
                                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                       <p className="leading-5">{notificationError}</p>
                                       <button
                                          type="button"
                                          onClick={() => void fetchContactNotifications(false)}
                                          className="mt-2 inline-flex items-center gap-1.5 font-bold text-[#e5bd88] hover:text-white"
                                       >
                                          <RefreshCw size={12} /> Try again
                                       </button>
                                    </div>
                                 </div>
                              )}

                              {/* SCROLLABLE NOTIFICATION LIST */}
                              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:#75563d_transparent]">
                                 {notificationsLoading ? (
                                    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-xs text-[#a99582]">
                                       <RefreshCw size={20} className="animate-spin text-[#d5a36c]" />
                                       Checking new enquiries...
                                    </div>
                                 ) : contactNotifications.length === 0 ? (
                                    <div className="flex min-h-[220px] flex-col items-center justify-center px-5 py-9 text-center">
                                       <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d5a36c]/20 bg-[#d5a36c]/10 text-[#d5a36c]">
                                          <Bell size={23} />
                                       </div>
                                       <p className="mt-4 text-sm font-semibold text-[#f5ebdd]">
                                          You're all caught up
                                       </p>
                                       <p className="mt-1 max-w-[240px] text-xs leading-5 text-[#998777]">
                                          New website enquiries will appear here automatically.
                                       </p>
                                       <button
                                          type="button"
                                          onClick={() => void fetchContactNotifications(false)}
                                          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#75563d]/60 px-3 py-2 text-xs font-semibold text-[#e5bd88] transition hover:bg-[#302219]"
                                       >
                                          <RefreshCw size={13} /> Check now
                                       </button>
                                    </div>
                                 ) : (
                                    <div className="divide-y divide-[#493528]/70">
                                       {contactNotifications.slice(0, 12).map((item) => {
                                          const unread = !readNotificationIds.includes(item._id);
                                          return (
                                             <Link
                                                key={item._id}
                                                to="/fc-control/contact-enquiries"
                                                onClick={() => {
                                                   markNotificationRead(item._id);
                                                   setNotificationsOpen(false);
                                                }}
                                                className={`flex touch-manipulation gap-3 px-4 py-3.5 transition hover:bg-[#302219] active:bg-[#38251b] ${unread ? "bg-[#d5a36c]/[0.055]" : ""}`}
                                             >
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#75563d]/40 bg-[#d5a36c]/10 text-xs font-black text-[#e5bd88]">
                                                   {getNotificationInitials(item.name)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                   <div className="flex items-center justify-between gap-2">
                                                      <p className="truncate text-xs font-bold text-[#f5ebdd]">
                                                         {item.name}
                                                      </p>
                                                      {unread && (
                                                         <span className="h-2 w-2 shrink-0 rounded-full bg-[#d5a36c] shadow-[0_0_8px_#d5a36c]" />
                                                      )}
                                                   </div>
                                                   <p className="mt-1 truncate text-[11px] text-[#d5a36c]">
                                                      {item.service || "General enquiry"}
                                                   </p>
                                                   <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#806b58]">
                                                      <span className="inline-flex items-center gap-1">
                                                         <Clock3 size={11} />
                                                         {formatNotificationTime(item.createdAt)}
                                                      </span>
                                                      {item.phone && (
                                                         <span className="inline-flex items-center gap-1">
                                                            <Phone size={11} />
                                                            {item.phone}
                                                         </span>
                                                      )}
                                                   </div>
                                                </div>
                                                <ArrowUpRight size={15} className="mt-1 shrink-0 text-[#806b58]" />
                                             </Link>
                                          );
                                       })}
                                    </div>
                                 )}
                              </div>

                              {/* PANEL FOOTER */}
                              <div className="shrink-0 space-y-2 border-t border-[#493528] bg-[#1d1712] p-3">
                                 {notificationPermission === "default" && (
                                    <button
                                       type="button"
                                       onClick={() => void enableDesktopNotifications()}
                                       className="flex min-h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-lg border border-[#75563d]/60 px-3 py-2.5 text-xs font-semibold text-[#d9cabb] transition hover:bg-[#302219] active:scale-[0.99]"
                                    >
                                       <ShieldCheck size={14} /> Enable browser alerts
                                    </button>
                                 )}
                                 {notificationPermission === "granted" && (
                                    <p className="flex items-center justify-center gap-2 py-1 text-[10px] text-emerald-400">
                                       <CheckCircle2 size={13} /> Browser alerts are allowed while the dashboard is open
                                    </p>
                                 )}
                                 {notificationPermission === "denied" && (
                                    <p className="px-2 py-1 text-center text-[10px] leading-4 text-[#998777]">
                                       Browser alerts are blocked. Allow notifications in your browser settings to enable them.
                                    </p>
                                 )}
                                 {notificationPermission === "unsupported" && (
                                    <p className="px-2 py-1 text-center text-[10px] text-[#998777]">
                                       In-app notifications are available in this browser.
                                    </p>
                                 )}
                                 <Link
                                    to="/fc-control/contact-enquiries"
                                    onClick={() => setNotificationsOpen(false)}
                                    className="flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] px-3 py-3 text-xs font-bold text-[#17120f] transition hover:brightness-110 active:scale-[0.99]"
                                 >
                                    View all enquiries <ExternalLink size={14} />
                                 </Link>
                                 <p className="text-center text-[10px] text-[#705e50]">
                                    Automatically checks every 30 seconds
                                 </p>
                              </div>
                           </motion.div>
                        </>
                     )}
                  </AnimatePresence>
               </div>

               <div className="rounded-xl border border-[#493528] bg-[#211914] px-4 py-3 text-xs text-[#d9cabb]">
                  <span className="mr-2 text-emerald-400">●</span>
                  Live API Dashboard
               </div>

               <button
                  type="button"
                  onClick={() => {
                     void fetchDashboard(true);
                     void fetchContactNotifications(false);
                  }}
                  disabled={loading || refreshing}
                  className="flex items-center gap-2 rounded-xl border border-[#75563d] bg-[#302219] px-4 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-[#493528] disabled:opacity-50"
               >
                  <RefreshCw
                     size={16}
                     className={refreshing ? "animate-spin" : ""}
                  />
                  Refresh
               </button>
            </div>
         </div>

         {/* API Errors */}
         {error && (
            <div
               role="alert"
               className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
               <AlertCircle size={19} className="mt-0.5 shrink-0" />
               {error}
            </div>
         )}

         {unavailable.length > 0 && !error && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
               Could not load: {unavailable.join(", ")}. Check these API routes.
               Other available dashboard data is still displayed.
            </div>
         )}

         {/* New contact enquiry toast */}
         <AnimatePresence>
            {notificationToast && (
               <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#d5a36c]/30 bg-[#d5a36c]/10 px-4 py-3 text-sm text-[#f0c995]"
                  role="status"
               >
                  <div className="flex min-w-0 items-center gap-3">
                     <BellRing size={18} className="shrink-0" />
                     <span className="truncate font-semibold">{notificationToast}</span>
                     <Link
                        to="/fc-control/contact-enquiries"
                        onClick={() => setNotificationToast("")}
                        className="shrink-0 text-xs font-bold underline underline-offset-4"
                     >
                        View
                     </Link>
                  </div>
                  <button
                     type="button"
                     onClick={() => setNotificationToast("")}
                     aria-label="Dismiss notification"
                     className="shrink-0 rounded-lg p-1 text-[#d5a36c] hover:bg-white/5"
                  >
                     <X size={16} />
                  </button>
               </motion.div>
            )}
         </AnimatePresence>

         {/* Statistics */}
         <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item, index) => {
               const Icon = item.icon;

               return (
                  <motion.div
                     key={item.title}
                     initial={{ opacity: 0, y: 25 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.1 }}
                     whileHover={{ y: -5 }}
                     className="rounded-2xl border border-[#493528] bg-gradient-to-br from-[#302219] to-[#211914] p-6"
                  >
                     <div className="flex items-center justify-between">
                        <div
                           className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                        >
                           <Icon size={24} />
                        </div>

                        <ArrowUpRight size={18} className="text-[#a99582]" />
                     </div>

                     <p className="mt-6 text-sm text-[#a99582]">
                        {item.title}
                     </p>

                     <h2 className="mt-2 break-words text-2xl font-black text-[#f5ebdd] sm:text-3xl">
                        {loading ? "..." : item.value}
                     </h2>

                     <p className="mt-2 text-xs text-[#806b58]">
                        {item.note}
                     </p>
                  </motion.div>
               );
            })}
         </div>

         {/* Project Summary */}
         <div className="grid gap-6 xl:grid-cols-3">
            <div className="rounded-2xl border border-[#493528] bg-[#211914] p-6 xl:col-span-2">
               <h3 className="text-lg font-bold text-[#f5ebdd]">
                  Project Summary
               </h3>

               <p className="mt-1 text-xs text-[#a99582]">
                  Live project status distribution
               </p>

               <div className="my-8 flex flex-col items-center gap-8 sm:flex-row sm:justify-around">
                  <div
                     className="flex h-44 w-44 items-center justify-center rounded-full"
                     style={{
                        background:
                           totalProjects > 0
                              ? `conic-gradient(#38bdf8 0% ${projectSummary[0].count / totalProjects * 100}%, #a78bfa ${projectSummary[0].count / totalProjects * 100}% ${(projectSummary[0].count + projectSummary[1].count) / totalProjects * 100}%, #34d399 ${(projectSummary[0].count + projectSummary[1].count) / totalProjects * 100}% ${(projectSummary[0].count + projectSummary[1].count + projectSummary[2].count) / totalProjects * 100}%, #fbbf24 ${(projectSummary[0].count + projectSummary[1].count + projectSummary[2].count) / totalProjects * 100}% 100%)`
                              : "#493528",
                     }}
                  >
                     <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[#211914]">
                        <span className="text-4xl font-black text-[#f5ebdd]">
                           {loading ? "..." : totalProjects}
                        </span>
                        <span className="text-xs text-[#a99582]">Projects</span>
                     </div>
                  </div>

                  <div className="w-full max-w-xs space-y-4">
                     {projectSummary.map((item) => (
                        <div
                           key={item.name}
                           className="flex items-center justify-between text-sm"
                        >
                           <div className="flex items-center gap-2 text-[#c7b8a6]">
                              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                              {item.name}
                           </div>

                           <span className="font-semibold text-[#f5ebdd]">
                              {loading ? "..." : item.count}
                           </span>
                        </div>
                     ))}
                  </div>
               </div>
            </div>

            <div className="rounded-2xl border border-[#493528] bg-[#211914] p-6">
               <h3 className="text-lg font-bold text-[#f5ebdd]">
                  Payment Summary
               </h3>

               <p className="mt-1 text-xs text-[#a99582]">
                  Recorded payment information
               </p>

               <div className="mt-7 space-y-5">
                  <div>
                     <p className="text-sm text-[#a99582]">Successful Payments</p>
                     <p className="mt-2 text-2xl font-black text-emerald-400">
                        {loading ? "..." : formatCurrency(totalRevenue)}
                     </p>
                  </div>

                  <div className="border-t border-[#493528] pt-5">
                     <p className="text-sm text-[#a99582]">Pending Invoice Value</p>
                     <p className="mt-2 text-2xl font-black text-amber-400">
                        {loading ? "..." : formatCurrency(pendingAmount)}
                     </p>
                  </div>

                  <div className="border-t border-[#493528] pt-5">
                     <p className="text-sm text-[#a99582]">Total Invoices</p>
                     <p className="mt-2 text-2xl font-black text-[#f5ebdd]">
                        {loading ? "..." : data.invoices.length}
                     </p>
                  </div>
               </div>
            </div>
         </div>

         {/* Recent Projects and Invoices */}
         <div className="grid gap-6 xl:grid-cols-3">
            <div className="overflow-hidden rounded-2xl border border-[#493528] bg-[#211914] xl:col-span-2">
               <div className="border-b border-[#493528] p-6">
                  <h3 className="text-lg font-bold text-[#f5ebdd]">
                     Recent Projects
                  </h3>
                  <p className="mt-1 text-xs text-[#a99582]">
                     Latest projects from your database
                  </p>
               </div>

               {loading ? (
                  <div className="p-10 text-center text-sm text-[#a99582]">
                     Loading projects...
                  </div>
               ) : recentProjects.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#a99582]">
                     No projects found in your database yet.
                  </div>
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full min-w-[570px] text-left text-sm">
                        <thead className="bg-[#302219] text-xs text-[#a99582]">
                           <tr>
                              <th className="px-6 py-4">PROJECT</th>
                              <th className="px-6 py-4">CLIENT</th>
                              <th className="px-6 py-4">STATUS</th>
                              <th className="px-6 py-4">PROGRESS</th>
                           </tr>
                        </thead>

                        <tbody>
                           {recentProjects.map((project) => {
                              const progress = Math.max(
                                 0,
                                 Math.min(100, Number(project.progress || 0))
                              );

                              return (
                                 <tr
                                    key={project._id}
                                    className="border-t border-[#493528]"
                                 >
                                    <td className="px-6 py-5 font-semibold text-[#f5ebdd]">
                                       {project.name}
                                    </td>

                                    <td className="px-6 py-5 text-[#a99582]">
                                       {getClientName(project.client)}
                                    </td>

                                    <td className="px-6 py-5">
                                       <span className="whitespace-nowrap rounded-full border border-[#75563d]/50 px-3 py-1.5 text-xs text-[#d5a36c]">
                                          {getStatusLabel(project.status)}
                                       </span>
                                    </td>

                                    <td className="px-6 py-5">
                                       <div className="flex items-center gap-3">
                                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#493528]">
                                             <div
                                                className="h-full rounded-full bg-sky-400"
                                                style={{ width: `${progress}%` }}
                                             />
                                          </div>

                                          <span className="text-xs text-[#a99582]">
                                             {progress}%
                                          </span>
                                       </div>
                                    </td>
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>

            <div className="rounded-2xl border border-[#493528] bg-[#211914] p-6">
               <h3 className="text-lg font-bold text-[#f5ebdd]">
                  Recent Invoices
               </h3>

               <p className="mt-1 text-xs text-[#a99582]">
                  Latest invoice records
               </p>

               <div className="mt-7 space-y-5">
                  {loading ? (
                     <p className="text-sm text-[#a99582]">Loading invoices...</p>
                  ) : recentInvoices.length === 0 ? (
                     <p className="text-sm text-[#a99582]">
                        No invoices found.
                     </p>
                  ) : (
                     recentInvoices.map((invoice) => (
                        <div
                           key={invoice._id}
                           className="flex items-start justify-between gap-3 border-b border-[#493528] pb-4"
                        >
                           <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#f5ebdd]">
                                 {invoice.invoiceNumber || invoice._id.slice(-8)}
                              </p>
                              <p className="mt-1 text-xs text-[#a99582]">
                                 {getStatusLabel(invoice.status)}
                              </p>
                           </div>

                           <span className="whitespace-nowrap text-sm font-bold text-[#d5a36c]">
                              {formatCurrency(getInvoiceAmount(invoice))}
                           </span>
                        </div>
                     ))
                  )}
               </div>
            </div>
         </div>

         {/* Recent Contact Activity */}
         <section className="overflow-hidden rounded-2xl border border-[#493528] bg-gradient-to-br from-[#211914] to-[#18120e]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#493528] px-6 py-5 sm:flex-row sm:items-center">
               <div>
                  <div className="flex items-center gap-2">
                     <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-[#d5a36c]">
                        <MessageSquareText size={18} />
                     </span>
                     <h3 className="text-lg font-bold text-[#f5ebdd]">Recent Contact Activity</h3>
                     {unreadNotifications.length > 0 && (
                        <span className="rounded-full border border-[#d5a36c]/30 bg-[#d5a36c]/10 px-2 py-1 text-[10px] font-bold text-[#e5bd88]">
                           {unreadNotifications.length} NEW
                        </span>
                     )}
                  </div>
                  <p className="mt-2 text-xs text-[#a99582]">Latest customer enquiries received through your website</p>
               </div>
               <Link
                  to="/fc-control/contact-enquiries"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#d5a36c] transition hover:text-[#f5ebdd]"
               >
                  Manage enquiries <ArrowUpRight size={15} />
               </Link>
            </div>

            {notificationsLoading ? (
               <div className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-[#a99582]">
                  <RefreshCw size={16} className="animate-spin" /> Loading contact activity...
               </div>
            ) : notificationError ? (
               <div className="flex items-start gap-3 px-6 py-6 text-sm text-amber-300">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <div>
                     <p className="font-semibold">Contact notifications unavailable</p>
                     <p className="mt-1 text-xs text-[#998777]">{notificationError}</p>
                  </div>
               </div>
            ) : contactNotifications.length === 0 ? (
               <div className="px-6 py-10 text-center">
                  {/* <Inbox size={28} className="mx-auto text-[#806b58]" /> */}
                  <p className="mt-3 text-sm font-semibold text-[#f5ebdd]">No new contact enquiries</p>
                  <p className="mt-1 text-xs text-[#806b58]">New submissions will appear here automatically.</p>
               </div>
            ) : (
               <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                  {contactNotifications.slice(0, 6).map((item) => {
                     const isUnread = !readNotificationIds.includes(item._id);
                     return (
                        <Link
                           key={item._id}
                           to="/fc-control/contact-enquiries"
                           onClick={() => markNotificationRead(item._id)}
                           className={`group rounded-xl border p-4 transition hover:-translate-y-0.5 hover:border-[#d5a36c]/50 ${isUnread ? "border-[#75563d]/70 bg-[#302219]/80" : "border-[#493528] bg-[#17120f]/70"}`}
                        >
                           <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d5a36c]/10 text-xs font-black text-[#e5bd88]">
                                 {getNotificationInitials(item.name)}
                              </div>
                              <div className="min-w-0 flex-1">
                                 <div className="flex items-center gap-2">
                                    <p className="truncate text-sm font-bold text-[#f5ebdd]">{item.name}</p>
                                    {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-[#d5a36c]" />}
                                 </div>
                                 <p className="mt-1 truncate text-xs text-[#d5a36c]">{item.service}</p>
                              </div>
                              <ArrowUpRight size={15} className="shrink-0 text-[#806b58] transition group-hover:text-[#e5bd88]" />
                           </div>
                           <div className="mt-4 space-y-2 border-t border-[#493528]/70 pt-3">
                              <p className="flex items-center gap-2 truncate text-[11px] text-[#a99582]"><Mail size={13} className="shrink-0 text-[#806b58]" />{item.email}</p>
                              {item.phone && <p className="flex items-center gap-2 text-[11px] text-[#a99582]"><Phone size={13} className="shrink-0 text-[#806b58]" />{item.phone}</p>}
                              <p className="flex items-center gap-2 text-[10px] text-[#806b58]"><Clock3 size={12} />{formatNotificationTime(item.createdAt)}</p>
                           </div>
                        </Link>
                     );
                  })}
               </div>
            )}
         </section>

         {/* System Status */}
         <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#493528] bg-[#211914] p-5">
            <div className="flex items-center gap-3">
               <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                  <CheckCircle2 size={22} />
               </span>

               <div>
                  <p className="text-sm font-bold text-[#f5ebdd]">
                     Admin Workspace
                  </p>
                  <p className="text-xs text-[#a99582]">
                     Connected dashboard data
                  </p>
               </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
               {lastUpdated && (
                  <span className="flex items-center gap-2 text-xs text-[#a99582]">
                     <Clock3 size={15} />
                     Updated {lastUpdated.toLocaleTimeString("en-IN")}
                  </span>
               )}

               <span className="flex items-center gap-2 text-xs text-emerald-400">
                  <CircleDot size={15} />
                  {unavailable.length === 0 ? "All APIs loaded" : "Partial API data"}
               </span>
            </div>
         </div>
      </div>
   );
}
