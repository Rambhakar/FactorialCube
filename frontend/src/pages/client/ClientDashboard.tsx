
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
   FolderKanban,
   FileText,
   CreditCard,
   Headset,
   CheckCircle2,
   ArrowUpRight,
   CalendarDays,
   MessageCircle,
   MessageSquareText,
   ChevronRight,
   CircleDollarSign,
   Activity,
   Clock3,
   Bell,
   BellRing,
   RefreshCw,
   AlertCircle,
   Check,
   X,
   ShieldCheck,
   Smartphone,
} from "lucide-react";

import {
   getMyProjects,
   getMyProjectSummary,
   getMyNotifications,
   markMyNotificationAsRead,
   markAllMyNotificationsAsRead,
   type ClientProject,
   type ClientProjectSummary,
   type ClientNotification,
} from "../../services/clientDashboardService";
import { api } from "../../services/api";

/* =========================================
   ANIMATION VARIANTS
========================================= */

const fadeUp = {
   hidden: { opacity: 0, y: 24 },
   visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
   },
};

const staggerContainer = {
   hidden: {},
   visible: {
      transition: {
         staggerChildren: 0.09,
      },
   },
};

/* =========================================
   HELPERS
========================================= */

const dateLabel = (value?: string | null) => {
   if (!value) return "Not set";

   const date = new Date(value);

   return Number.isNaN(date.getTime())
      ? "Not set"
      : date.toLocaleDateString("en-IN", {
         day: "2-digit",
         month: "short",
         year: "numeric",
      });
};

const statusLabel = (status?: string) => {
   const labels: Record<string, string> = {
      pending: "Pending",
      planning: "Planning",
      "in-progress": "In Progress",
      "on-hold": "On Hold",
      completed: "Completed",
      cancelled: "Cancelled",
   };

   return labels[status || ""] || status || "Pending";
};

const statusStyle = (status?: string) => {
   if (status === "completed") {
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
   }

   if (status === "planning") {
      return "bg-purple-500/10 text-purple-400 border-purple-500/20";
   }

   if (status === "on-hold" || status === "cancelled") {
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
   }

   if (status === "in-progress") {
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
   }

   return "bg-orange-500/10 text-orange-400 border-orange-500/20";
};

/* =========================================
   CLIENT BILLING
========================================= */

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

type ClientInvoicesResponse = {
   success?: boolean;
   message?: string;
   data?: {
      invoices?: ClientInvoice[];
      pagination?: {
         total?: number;
         page?: number;
         limit?: number;
         totalPages?: number;
      };
   };
};

const getApiV1BaseUrl = (): string => {
   const configuredUrl = (
      import.meta.env.VITE_API_URL || "http://localhost:5000"
   ).trim().replace(/\/+$/, "");

   return configuredUrl.endsWith("/api/v1")
      ? configuredUrl
      : `${configuredUrl}/api/v1`;
};

const getClientAccessToken = (): string => {
   const keys = ["fc_access_token", "token"];

   for (const key of keys) {
      const localToken = localStorage.getItem(key);
      if (localToken?.trim()) return localToken.trim();

      const sessionToken = sessionStorage.getItem(key);
      if (sessionToken?.trim()) return sessionToken.trim();
   }

   return "";
};

/**
 * Uses the authenticated client endpoint:
 * GET /api/v1/client/invoices?page=1&limit=100
 *
 * The endpoint scopes invoices to req.user.id on the server.
 */
type SupportInboxMessage = {
   _id?: string;
   senderRole?: string;
   sender?: { role?: string } | string;
   message: string;
   createdAt: string;
};

type SupportInboxTicket = {
   _id: string;
   subject?: string;
   createdAt?: string;
   lastMessageAt?: string;
   messages?: SupportInboxMessage[];
};

type SupportSeenMap = Record<string, string[]>;
const SUPPORT_SEEN_STORAGE_KEY = "fc_client_support_seen_messages_v1";

function readSupportSeenMap(): SupportSeenMap {
   try {
      const raw = localStorage.getItem(SUPPORT_SEEN_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as SupportSeenMap;
      return parsed && typeof parsed === "object" ? parsed : {};
   } catch {
      return {};
   }
}

function getSupportMessageRole(message: SupportInboxMessage): string {
   if (message.senderRole) return String(message.senderRole).toLowerCase();
   if (message.sender && typeof message.sender === "object" && message.sender.role) {
      return String(message.sender.role).toLowerCase();
   }
   return "client";
}

function getSupportMessageKey(message: SupportInboxMessage): string {
   return message._id || `${message.createdAt}|${getSupportMessageRole(message)}|${message.message}`;
}

function getSupportPayload<T>(response: any): T {
   return (response?.data?.data ?? response?.data ?? response) as T;
}

/**
 * Displays a real browser/device notification after the user grants permission.
 * On Android/PWA browsers, prefer the active service worker when available.
 * This is foreground-session delivery; background delivery after the site is
 * closed requires a server push subscription and VAPID configuration.
 */
async function showDeviceNotification(
   title: string,
   body: string,
   tag: string
): Promise<void> {
   if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
   ) {
      return;
   }

   const options: NotificationOptions = {
      body,
      icon: "/Factorialcube-logo.png",
      badge: "/Factorialcube-logo.png",
      tag,
   };

   try {
      if ("serviceWorker" in navigator) {
         const registration = await navigator.serviceWorker.getRegistration();
         if (registration?.showNotification) {
            await registration.showNotification(title, options);
            return;
         }
      }

      const notification = new Notification(title, options);
      notification.onclick = () => {
         window.focus();
         notification.close();
      };
   } catch (error) {
      console.warn("Device notification could not be displayed:", error);
   }
}

async function mapSupportDetails<T, R>(items: T[], task: (item: T) => Promise<R>): Promise<Array<R | null>> {
   const results: Array<R | null> = new Array(items.length).fill(null);
   let nextIndex = 0;
   const workers = Array.from({ length: Math.min(5, items.length) }, async () => {
      while (true) {
         const index = nextIndex++;
         if (index >= items.length) return;
         try { results[index] = await task(items[index]); }
         catch (error) { console.warn("Support message check failed:", error); }
      }
   });
   await Promise.all(workers);
   return results;
}

async function getAllMyInvoices(): Promise<ClientInvoice[]> {
   const token = getClientAccessToken();

   if (!token) {
      throw new Error("Login session nahi mili. Please login again.");
   }

   const baseUrl = getApiV1BaseUrl();

   const fetchPage = async (page: number): Promise<ClientInvoicesResponse> => {
      const response = await fetch(
         `${baseUrl}/client/invoices?page=${page}&limit=100`,
         {
            method: "GET",
            headers: {
               Accept: "application/json",
               Authorization: `Bearer ${token}`,
            },
            credentials: "include",
         }
      );

      const payload = (await response.json().catch(() => ({}))) as ClientInvoicesResponse;

      if (response.status === 401) {
         throw new Error("Session expired. Please login again.");
      }

      if (!response.ok || payload.success === false) {
         throw new Error(
            payload.message || `Invoices API failed (${response.status}).`
         );
      }

      return payload;
   };

   const firstPage = await fetchPage(1);
   const invoices = firstPage.data?.invoices ?? [];
   const totalPages = Math.max(
      1,
      Number(firstPage.data?.pagination?.totalPages) || 1
   );

   if (totalPages === 1) return invoices;

   const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
         fetchPage(index + 2)
      )
   );

   return [
      ...invoices,
      ...remainingPages.flatMap((page) => page.data?.invoices ?? []),
   ];
}

const getInvoiceBalanceDue = (invoice: ClientInvoice): number => {
   const storedBalance = invoice.balanceDue;

   if (storedBalance !== undefined && storedBalance !== null) {
      const parsed = Number(storedBalance);
      return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
   }

   const total = Number(invoice.total ?? 0);
   const amountPaid = Number(invoice.amountPaid ?? 0);

   return Number.isFinite(total) && Number.isFinite(amountPaid)
      ? Math.max(0, total - amountPaid)
      : 0;
};

const getInvoiceCurrency = (invoice: ClientInvoice): string => {
   const currency = String(invoice.currency || "INR").toUpperCase();
   return /^[A-Z]{3}$/.test(currency) ? currency : "INR";
};

const formatMoney = (amount: number, currency = "INR"): string => {
   try {
      return new Intl.NumberFormat("en-IN", {
         style: "currency",
         currency,
         minimumFractionDigits: 2,
         maximumFractionDigits: 2,
      }).format(amount);
   } catch {
      return `${currency} ${amount.toLocaleString("en-IN", {
         minimumFractionDigits: 2,
         maximumFractionDigits: 2,
      })}`;
   }
};

const invoiceStatusLabel = (invoice: ClientInvoice): string => {
   if (
      getInvoiceBalanceDue(invoice) > 0 &&
      invoice.dueDate &&
      new Date(invoice.dueDate).getTime() < Date.now() &&
      invoice.status !== "draft" &&
      invoice.status !== "cancelled"
   ) {
      return "Overdue";
   }

   const labels: Record<string, string> = {
      draft: "Draft",
      sent: "Awaiting Payment",
      partially_paid: "Partially Paid",
      paid: "Paid",
      overdue: "Overdue",
      cancelled: "Cancelled",
   };

   return labels[invoice.status || ""] || "Open";
};

const invoiceStatusStyle = (invoice: ClientInvoice): string => {
   const label = invoiceStatusLabel(invoice);

   if (label === "Paid") {
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
   }

   if (label === "Overdue") {
      return "border-red-500/20 bg-red-500/10 text-red-300";
   }

   if (label === "Partially Paid") {
      return "border-blue-500/20 bg-blue-500/10 text-blue-300";
   }

   if (label === "Cancelled") {
      return "border-zinc-500/20 bg-zinc-500/10 text-zinc-400";
   }

   return "border-amber-500/20 bg-amber-500/10 text-amber-300";
};

const getProjectName = (project: ClientInvoice["project"]): string => {
   if (typeof project === "string") return project;
   return project?.name || "General invoice";
};

/* =========================================
   FACTORIALCUBE BRAND ATMOSPHERE
========================================= */

function DashboardAtmosphere() {
   return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
         <motion.div
            animate={{ x: [0, 22, 0], y: [0, -18, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -right-40 -top-40 h-[460px] w-[460px] rounded-full bg-[#c58b55]/[0.075] blur-[120px]"
         />
         <motion.div
            animate={{ x: [0, -18, 0], y: [0, 18, 0] }}
            transition={{ duration: 21, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-44 -left-40 h-[440px] w-[440px] rounded-full bg-[#8c5a37]/[0.07] blur-[120px]"
         />
         <div className="absolute inset-0 opacity-[0.022] [background-image:linear-gradient(rgba(229,189,136,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(229,189,136,0.4)_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>
   );
}

function BrandOrbit() {
   return (
      <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
         <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
            className="absolute inset-2 rounded-full border border-dashed border-[#e5bd88]/25"
         />
         <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
            className="absolute inset-7 rounded-full border border-[#e5bd88]/15"
         />
         <motion.div
            animate={{ y: [0, -9, 0], scale: [1, 1.025, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="relative flex h-36 w-36 items-center justify-center rounded-[2rem] border border-[#e5bd88]/25 bg-[#17120f]/75 p-5 shadow-[0_0_80px_rgba(197,139,85,0.16)] backdrop-blur-xl sm:h-40 sm:w-40"
         >
            <img
               src="/Factorialcube-logo.png"
               alt="FactorialCube logo"
               className="h-full w-full object-contain drop-shadow-[0_8px_22px_rgba(229,189,136,0.2)]"
            />
         </motion.div>
         <span className="absolute -bottom-1 rounded-full border border-[#e5bd88]/20 bg-[#17120f]/90 px-4 py-2 text-[9px] font-black tracking-[0.28em] text-[#e5bd88] shadow-xl">
            DIGITAL WORKSPACE
         </span>
         <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            className="absolute right-5 top-7 h-3 w-3 rounded-full bg-[#e5bd88] shadow-[0_0_20px_rgba(229,189,136,0.9)]"
         />
         <span className="absolute bottom-9 left-5 h-2 w-2 rounded-full bg-[#c58b55] shadow-[0_0_16px_rgba(197,139,85,0.9)]" />
      </div>
   );
}

/* =========================================
   MAIN DASHBOARD
========================================= */

export default function ClientDashboard() {
   const navigate = useNavigate();

   const [projects, setProjects] = useState<ClientProject[]>([]);
   const [summary, setSummary] =
      useState<ClientProjectSummary | null>(null);

   const [notifications, setNotifications] = useState<
      ClientNotification[]
   >([]);
   const [notificationFeedLoaded, setNotificationFeedLoaded] = useState(false);
   const [notificationFilter, setNotificationFilter] = useState<"all" | "unread">("all");
   const [deviceAlertsEnabled, setDeviceAlertsEnabled] = useState(() => {
      try {
         return localStorage.getItem("fc_client_device_alerts") === "enabled";
      } catch {
         return false;
      }
   });
   const [deviceAlertFeedback, setDeviceAlertFeedback] = useState("");
   const deviceAlertsEnabledRef = useRef(deviceAlertsEnabled);
   const knownNotificationIdsRef = useRef<Set<string>>(new Set());
   const notificationSnapshotReadyRef = useRef(false);
   const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
   const [invoiceLoading, setInvoiceLoading] = useState(true);
   const [invoiceError, setInvoiceError] = useState("");

   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [error, setError] = useState("");
   const [busyId, setBusyId] = useState<string | null>(null);
   const [notificationOpen, setNotificationOpen] = useState(false);
   const notificationPanelRef = useRef<HTMLDivElement | null>(null);
   const notificationDialogRef = useRef<HTMLDivElement | null>(null);
   const [supportUnreadTotal, setSupportUnreadTotal] = useState(0);
   const [supportUnreadTickets, setSupportUnreadTickets] = useState(0);
   const [supportMessageNotice, setSupportMessageNotice] = useState<{
      count: number;
      subject?: string;
   } | null>(null);
   const supportSeenRef = useRef<SupportSeenMap>(readSupportSeenMap());
   const supportAnnouncedRef = useRef<Set<string>>(new Set());
   const supportTimesRef = useRef<Record<string, string>>({});
   const supportUnreadByTicketRef = useRef<Record<string, number>>({});
   const supportInitializedRef = useRef(false);
   const supportSyncingRef = useRef(false);

   /* =========================================
      LOAD DASHBOARD DATA
   ========================================= */

   const loadDashboard = useCallback(async (refresh = false) => {
      if (refresh) {
         setRefreshing(true);
      } else {
         setLoading(true);
      }

      setInvoiceLoading(true);
      setError("");
      setInvoiceError("");

      try {
         const results = await Promise.allSettled([
            getMyProjects({ page: 1, limit: 5 }),
            getMyProjectSummary(),
            getMyNotifications(),
            getAllMyInvoices(),
         ]);

         if (results[0].status === "fulfilled") {
            setProjects(results[0].value);
         } else {
            setProjects([]);
            console.error("Projects API:", results[0].reason);
         }

         if (results[1].status === "fulfilled") {
            setSummary(results[1].value);
         } else {
            setSummary(null);
            console.error("Project summary API:", results[1].reason);
         }

         if (results[2].status === "fulfilled") {
            setNotifications(results[2].value);
            setNotificationFeedLoaded(true);
         } else {
            setNotifications([]);
            setNotificationFeedLoaded(false);
            console.error("Notifications API:", results[2].reason);
         }

         if (results[3].status === "fulfilled") {
            setInvoices(results[3].value);
         } else {
            setInvoices([]);
            setInvoiceError(
               results[3].reason instanceof Error
                  ? results[3].reason.message
                  : "Invoice information could not be loaded."
            );
            console.error("Client invoices API:", results[3].reason);
         }

         if (results.slice(0, 3).every((item) => item.status === "rejected")) {
            setError(
               "Dashboard data load nahi ho saka. Login check karke dobara try karein."
            );
         }
      } catch (err) {
         console.error("Dashboard error:", err);
         setError("Something went wrong. Please try again.");
      } finally {
         setLoading(false);
         setInvoiceLoading(false);
         setRefreshing(false);
      }
   }, []);

   useEffect(() => {
      void loadDashboard();
   }, [loadDashboard]);

   useEffect(() => {
      deviceAlertsEnabledRef.current = deviceAlertsEnabled;
   }, [deviceAlertsEnabled]);

   useEffect(() => {
      if (
         !("Notification" in window) ||
         Notification.permission !== "granted"
      ) {
         deviceAlertsEnabledRef.current = false;
         setDeviceAlertsEnabled(false);
         try {
            localStorage.removeItem("fc_client_device_alerts");
         } catch {
            // Browser storage can be unavailable; device alerts stay off in memory.
         }
      }
   }, []);

   /* =========================================
      REFRESH APP NOTIFICATIONS IN THE BACKGROUND
   ========================================= */

   useEffect(() => {
      let active = true;

      const syncNotifications = async () => {
         if (document.hidden) return;
         try {
            const latest = await getMyNotifications();
            if (active && Array.isArray(latest)) {
               setNotifications(latest);
               setNotificationFeedLoaded(true);
            }
         } catch (notificationError) {
            console.warn("Notification refresh unavailable:", notificationError);
         }
      };

      const intervalId = window.setInterval(() => {
         void syncNotifications();
      }, 30_000);

      const handleVisibilityChange = () => {
         if (!document.hidden) void syncNotifications();
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => {
         active = false;
         window.clearInterval(intervalId);
         document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
   }, []);

   /* =========================================
      REAL DEVICE ALERTS FOR NEW APP NOTIFICATIONS
   ========================================= */

   useEffect(() => {
      if (!notificationFeedLoaded) return;

      const currentIds = new Set(
         notifications.map((item) => String(item._id))
      );

      // Existing notifications are treated as history, not fresh alerts.
      if (!notificationSnapshotReadyRef.current) {
         knownNotificationIdsRef.current = currentIds;
         notificationSnapshotReadyRef.current = true;
         return;
      }

      const freshNotifications = notifications.filter((item) => {
         const id = String(item._id);
         const unread = !item.isRead && item.status !== "read";
         return unread && !knownNotificationIdsRef.current.has(id);
      });

      currentIds.forEach((id) => knownNotificationIdsRef.current.add(id));

      if (!deviceAlertsEnabledRef.current || freshNotifications.length === 0) {
         return;
      }

      const latest = freshNotifications[0];
      const extraCount = freshNotifications.length - 1;

      void showDeviceNotification(
         latest.title || "New FactorialCube update",
         extraCount > 0
            ? `${latest.message || "You have a new update."} (+${extraCount} more updates)`
            : latest.message || "You have a new update in your client workspace.",
         `fc-client-${String(latest._id)}`
      );
   }, [notifications, notificationFeedLoaded]);

   /* =========================================
      CLOSE HEADER NOTIFICATIONS ON OUTSIDE CLICK
   ========================================= */

   useEffect(() => {
      if (!notificationOpen) return;

      const handlePointerDown = (event: PointerEvent) => {
         const target = event.target as Node;
         const clickedTrigger = notificationPanelRef.current?.contains(target);
         const clickedPanel = notificationDialogRef.current?.contains(target);

         if (!clickedTrigger && !clickedPanel) {
            setNotificationOpen(false);
         }
      };

      const handleKeyDown = (event: KeyboardEvent) => {
         if (event.key === "Escape") setNotificationOpen(false);
      };

      document.addEventListener("pointerdown", handlePointerDown);
      document.addEventListener("keydown", handleKeyDown);
      return () => {
         document.removeEventListener("pointerdown", handlePointerDown);
         document.removeEventListener("keydown", handleKeyDown);
      };
   }, [notificationOpen]);

   /* =========================================
      MOBILE NOTIFICATION SHEET: BODY SCROLL LOCK
   ========================================= */

   useEffect(() => {
      if (!notificationOpen) return;

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      return () => {
         document.body.style.overflow = previousOverflow;
      };
   }, [notificationOpen]);

   /* =========================================
      POLL CLIENT SUPPORT FOR ADMIN REPLIES
   ========================================= */

   const checkSupportInbox = useCallback(async (initial = false) => {
      if (supportSyncingRef.current) return;
      supportSyncingRef.current = true;
      try {
         supportSeenRef.current = readSupportSeenMap();
         const listResponse = await api.get("/client/support?page=1&limit=50");
         const listPayload = getSupportPayload<{ tickets?: SupportInboxTicket[] }>(listResponse);
         const list = Array.isArray(listPayload?.tickets) ? listPayload.tickets : [];
         const changed = !supportInitializedRef.current || initial
            ? list
            : list.filter((ticket) => {
               const value = String(ticket.lastMessageAt || ticket.createdAt || "");
               return !supportTimesRef.current[ticket._id] || supportTimesRef.current[ticket._id] !== value;
            });

         const details = await mapSupportDetails<SupportInboxTicket, SupportInboxTicket>(
            changed,
            async (ticket) => {
               const detailResponse = await api.get(`/client/support/${ticket._id}`);
               const detailPayload = getSupportPayload<{ ticket: SupportInboxTicket }>(detailResponse);
               if (!detailPayload?.ticket) throw new Error("Support ticket details were not returned.");
               return detailPayload.ticket;
            }
         );

         let freshCount = 0;
         let firstFreshSubject: string | undefined;
         details.forEach((ticket, index) => {
            if (!ticket) return;
            const ticketId = ticket._id || changed[index]._id;
            const seenIds = new Set(supportSeenRef.current[ticketId] ?? []);
            const newAdminMessages = (ticket.messages ?? []).filter(
               (message) => getSupportMessageRole(message) === "admin" && !seenIds.has(getSupportMessageKey(message))
            );
            supportUnreadByTicketRef.current[ticketId] = newAdminMessages.length;
            newAdminMessages.forEach((message) => {
               const uniqueKey = `${ticketId}:${getSupportMessageKey(message)}`;
               if (!supportAnnouncedRef.current.has(uniqueKey)) {
                  supportAnnouncedRef.current.add(uniqueKey);
                  freshCount += 1;
                  firstFreshSubject = firstFreshSubject || ticket.subject;
               }
            });
         });

         const validIds = new Set(list.map((ticket) => ticket._id));
         Object.keys(supportUnreadByTicketRef.current).forEach((ticketId) => {
            if (!validIds.has(ticketId)) delete supportUnreadByTicketRef.current[ticketId];
         });
         supportTimesRef.current = Object.fromEntries(
            list.map((ticket) => [ticket._id, String(ticket.lastMessageAt || ticket.createdAt || "")])
         );
         supportInitializedRef.current = true;

         const counts = Object.keys(supportUnreadByTicketRef.current).map(
            (ticketId) => Number(supportUnreadByTicketRef.current[ticketId] || 0)
         );
         setSupportUnreadTotal(counts.reduce((total, count) => total + count, 0));
         setSupportUnreadTickets(counts.filter((count) => count > 0).length);
         if (freshCount > 0) {
            setSupportMessageNotice({ count: freshCount, subject: firstFreshSubject });

            if (!initial && deviceAlertsEnabledRef.current) {
               void showDeviceNotification(
                  "New reply from FactorialCube",
                  firstFreshSubject
                     ? `${freshCount} new message${freshCount === 1 ? "" : "s"} in “${firstFreshSubject}”.`
                     : `${freshCount} new support message${freshCount === 1 ? "" : "s"} are waiting for you.`,
                  "fc-client-support-replies"
               );
            }
         }
      } catch (supportError) {
         console.warn("Support inbox notification check unavailable:", supportError);
      } finally {
         supportSyncingRef.current = false;
      }
   }, []);

   useEffect(() => {
      void checkSupportInbox(true);
      const intervalId = window.setInterval(() => {
         if (!document.hidden) void checkSupportInbox(false);
      }, 15_000);
      return () => window.clearInterval(intervalId);
   }, [checkSupportInbox]);

   /* =========================================
      NOTIFICATION COUNTS
   ========================================= */

   const unreadCount = notifications.filter(
      (notification) =>
         !notification.isRead && notification.status !== "read"
   ).length;
   const totalUnreadCount = unreadCount + supportUnreadTotal;

   const filteredNotifications = notificationFilter === "unread"
      ? notifications.filter(
         (notification) => !notification.isRead && notification.status !== "read"
      )
      : notifications;

   const toggleDeviceAlerts = async () => {
      if (deviceAlertsEnabled) {
         setDeviceAlertsEnabled(false);
         deviceAlertsEnabledRef.current = false;
         setDeviceAlertFeedback("Device alerts are turned off on this browser.");
         try {
            localStorage.removeItem("fc_client_device_alerts");
         } catch {
            // The preference still remains disabled for this session.
         }
         return;
      }

      if (!("Notification" in window)) {
         setDeviceAlertFeedback(
            "This browser does not support device notifications. Try Chrome or install the website as an app."
         );
         return;
      }

      try {
         const permission = Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();

         if (permission !== "granted") {
            setDeviceAlertFeedback(
               permission === "denied"
                  ? "Notifications are blocked in browser settings. Allow them for this website and try again."
                  : "Allow notifications to receive device alerts."
            );
            return;
         }

         // Register a same-origin service worker for mobile notifications.
         // On browsers without service-worker support, desktop Notification API
         // remains available as a fallback.
         if ("serviceWorker" in navigator) {
            await navigator.serviceWorker.register("/sw.js");
            await navigator.serviceWorker.ready;
         }

         setDeviceAlertsEnabled(true);
         deviceAlertsEnabledRef.current = true;
         setDeviceAlertFeedback("Device alerts are enabled on this browser.");
         try {
            localStorage.setItem("fc_client_device_alerts", "enabled");
         } catch {
            // Permission remains enabled for the current session.
         }

         void showDeviceNotification(
            "FactorialCube alerts enabled",
            "You will see device alerts for new updates while your workspace is active.",
            "fc-client-alerts-enabled"
         );
      } catch (permissionError) {
         console.warn("Notification permission request failed:", permissionError);
         setDeviceAlertFeedback("Could not enable device alerts. Please check your browser settings.");
      }
   };

   /* =========================================
      DASHBOARD STATISTICS
   ========================================= */

   const billingSummary = useMemo(() => {
      const totalsByCurrency = new Map<string, number>();
      let openInvoiceCount = 0;

      invoices.forEach((invoice) => {
         const status = String(invoice.status || "").toLowerCase();

         if (status === "draft" || status === "cancelled" || status === "paid") {
            return;
         }

         const balance = getInvoiceBalanceDue(invoice);
         if (balance <= 0) return;

         openInvoiceCount += 1;
         const currency = getInvoiceCurrency(invoice);
         totalsByCurrency.set(
            currency,
            (totalsByCurrency.get(currency) || 0) + balance
         );
      });

      const amounts = Array.from(totalsByCurrency.entries());

      const amountLabel =
         amounts.length === 0
            ? formatMoney(0, invoices[0] ? getInvoiceCurrency(invoices[0]) : "INR")
            : amounts.length === 1
               ? formatMoney(amounts[0][1], amounts[0][0])
               : amounts
                  .map(([currency, amount]) => formatMoney(amount, currency))
                  .join(" + ");

      return {
         openInvoiceCount,
         amountLabel,
      };
   }, [invoices]);

   const stats = useMemo(
      () => [
         {
            label: "Total Projects",
            value: summary?.total ?? projects.length,
            note: "Across all services",
            icon: FolderKanban,
            color: "text-blue-400",
            bg: "bg-blue-400/10",
         },
         {
            label: "Completed Projects",
            value:
               summary?.completed ??
               projects.filter((p) => p.status === "completed").length,
            note: "Successfully delivered",
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-400/10",
         },
         {
            label: "Pending Amount",
            value: invoiceLoading
               ? "Loading..."
               : invoiceError
                  ? "Unavailable"
                  : billingSummary.amountLabel,
            note: invoiceLoading
               ? "Fetching your invoices"
               : invoiceError
                  ? "Invoice data could not be loaded"
                  : `${billingSummary.openInvoiceCount} open invoice${billingSummary.openInvoiceCount === 1 ? "" : "s"}`,
            icon: CircleDollarSign,
            color: "text-amber-400",
            bg: "bg-amber-400/10",
         },
         {
            label: "New Messages",
            value: supportUnreadTotal,
            note: supportUnreadTotal > 0
               ? `${supportUnreadTickets} conversation${supportUnreadTickets === 1 ? "" : "s"} from admin`
               : "No unread admin replies",
            icon: MessageSquareText,
            color: supportUnreadTotal > 0 ? "text-rose-300" : "text-sky-300",
            bg: supportUnreadTotal > 0 ? "bg-rose-400/10" : "bg-sky-400/10",
         },
      ],
      [summary, projects, invoiceLoading, invoiceError, billingSummary, supportUnreadTotal, supportUnreadTickets]
   );

   /* =========================================
      MARK SINGLE NOTIFICATION READ
   ========================================= */

   const markRead = async (item: ClientNotification) => {
      if (item.isRead || item.status === "read") return;

      setBusyId(item._id);

      try {
         await markMyNotificationAsRead(item._id);

         setNotifications((old) =>
            old.map((notification) =>
               notification._id === item._id
                  ? {
                     ...notification,
                     isRead: true,
                     status: "read",
                  }
                  : notification
            )
         );
      } catch (err) {
         console.error("Mark notification read:", err);
      } finally {
         setBusyId(null);
      }
   };

   /* =========================================
      MARK ALL NOTIFICATIONS READ
   ========================================= */

   const markAllRead = async () => {
      if (!unreadCount) return;

      setBusyId("all");

      try {
         await markAllMyNotificationsAsRead();

         setNotifications((old) =>
            old.map((notification) => ({
               ...notification,
               isRead: true,
               status: "read",
            }))
         );
      } catch (err) {
         console.error("Mark all read:", err);
      } finally {
         setBusyId(null);
      }
   };

   /* =========================================
      UI
   ========================================= */

   return (
      <div className="relative min-h-screen overflow-x-clip bg-[#17120f] p-4 text-[#f5e9dc] sm:p-7 lg:p-9">

         <DashboardAtmosphere />

         <div className="relative z-10 space-y-7">

            {/* =====================================
                CLIENT WORKSPACE TOP BAR
            ===================================== */}

            <motion.header
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               transition={{ duration: 0.45 }}
               className="relative z-30 flex flex-col gap-4 rounded-2xl border border-[#60432d]/70 bg-[#211914]/85 p-4 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
               <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e5bd88]/20 bg-[#17120f] p-2 shadow-[0_6px_20px_rgba(0,0,0,0.22)]">
                     <img
                        src="/Factorialcube-logo.png"
                        alt="FactorialCube"
                        className="h-full w-full object-contain"
                     />
                  </div>
                  <div className="min-w-0">
                     <p className="truncate text-sm font-black tracking-[0.12em] text-[#fff5e9]">
                        FACTORIAL<span className="text-[#e5bd88]">CUBE</span>
                     </p>
                     <div className="mt-1 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,0.75)]" />
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9a8572]">
                           Your workspace
                        </p>
                     </div>
                  </div>
               </div>

               <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="hidden items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-2 md:flex">
                     <ShieldCheck size={14} className="text-emerald-300" />
                     <span className="text-[10px] font-semibold text-emerald-200/90">Secure workspace</span>
                  </div>

                  <div ref={notificationPanelRef} className="relative">
                     <button
                        type="button"
                        aria-label={`Notifications${totalUnreadCount ? `, ${totalUnreadCount} unread` : ""}`}
                        aria-expanded={notificationOpen}
                        aria-haspopup="dialog"
                        onClick={() => setNotificationOpen((open) => !open)}
                        className={`relative flex h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${notificationOpen
                           ? "border-[#d5a36c]/55 bg-[#49301f] text-[#fff1df]"
                           : "border-[#60432d]/70 bg-[#17120f] text-[#d7c1ac] hover:border-[#bd8958]/60 hover:bg-[#2b1e17]"
                           }`}
                     >
                        <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-[#c58b55]/10">
                           {totalUnreadCount > 0 ? (
                              <BellRing size={18} className="text-[#f0c995]" />
                           ) : (
                              <Bell size={18} />
                           )}
                        </span>
                        <span className="hidden sm:inline">Notifications</span>
                        {totalUnreadCount > 0 && (
                           <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#211914] bg-rose-400 px-1 text-[9px] font-black text-[#2a1411] shadow-lg">
                              {totalUnreadCount > 99 ? "99+" : totalUnreadCount}
                           </span>
                        )}
                     </button>

                  </div>
               </div>
            </motion.header>

            {/* =====================================
                WELCOME BANNER
            ===================================== */}

            <motion.section
               initial={{ opacity: 0, y: 25 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.7 }}
               className="group relative overflow-hidden rounded-3xl border border-[#60432d] bg-gradient-to-br from-[#49301f] via-[#302016] to-[#211914] p-6 shadow-[0_20px_70px_rgba(0,0,0,0.22)] sm:p-9"
            >
               {/* Animated glow */}
               <motion.div
                  animate={{
                     rotate: [0, 90, 180, 270, 360],
                     scale: [1, 1.1, 1],
                  }}
                  transition={{
                     duration: 35,
                     repeat: Infinity,
                     ease: "linear",
                  }}
                  className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border-[45px] border-[#c58b55]/10"
               />

               <motion.div
                  animate={{
                     scale: [1, 1.3, 1],
                     opacity: [0.1, 0.2, 0.1],
                  }}
                  transition={{
                     duration: 6,
                     repeat: Infinity,
                  }}
                  className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-[#c58b55] blur-[90px]"
               />

               <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">

                  <div className="max-w-2xl">

                     <motion.span
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="inline-flex items-center gap-2 rounded-full border border-[#e5bd88]/30 bg-[#e5bd88]/10 px-3 py-1.5 text-xs font-semibold tracking-wider text-[#e5bd88]"
                     >
                        <ShieldCheck size={14} />
                        FACTORIALCUBE CLIENT PORTAL
                     </motion.span>

                     <motion.h2
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="mt-5 text-2xl font-black leading-tight sm:text-4xl lg:text-5xl"
                     >
                        Welcome to your
                        <span className="block bg-gradient-to-r from-[#e5bd88] to-[#c58b55] bg-clip-text text-transparent">
                           workspace!
                        </span>
                     </motion.h2>

                     <p className="mt-4 max-w-xl text-sm leading-7 text-[#cbb8a6] sm:text-base">
                        Track your live projects, check progress and stay
                        connected with the FactorialCube team. Everything
                        about your digital journey, in one place.
                     </p>

                     <div className="mt-7 flex flex-wrap gap-3">

                        <motion.button
                           whileHover={{ scale: 1.04, y: -2 }}
                           whileTap={{ scale: 0.97 }}
                           onClick={() => navigate("/client/projects")}
                           className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] shadow-lg shadow-[#c58b55]/10 transition hover:bg-[#e5bd88]"
                        >
                           View My Projects
                           <ArrowUpRight size={17} />
                        </motion.button>

                        <motion.button
                           whileHover={{ scale: 1.04, y: -2 }}
                           whileTap={{ scale: 0.97 }}
                           onClick={() => navigate("/client/support")}
                           className="flex items-center gap-2 rounded-xl border border-[#8f6c4e] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-white/5"
                        >
                           <MessageCircle size={17} />
                           Contact Team
                        </motion.button>

                        <motion.button
                           whileHover={{ scale: 1.04 }}
                           whileTap={{ scale: 0.97 }}
                           onClick={() => void loadDashboard(true)}
                           disabled={refreshing}
                           className="flex items-center gap-2 rounded-xl border border-[#8f6c4e] px-4 py-3 text-sm font-semibold text-[#e5bd88] disabled:opacity-50"
                        >
                           <RefreshCw
                              size={16}
                              className={refreshing ? "animate-spin" : ""}
                           />
                           Refresh
                        </motion.button>

                     </div>
                  </div>

                  {/* FactorialCube brand mark */}
                  <motion.div
                     initial={{ opacity: 0, scale: 0.78, rotate: -8 }}
                     animate={{ opacity: 1, scale: 1, rotate: 0 }}
                     transition={{ delay: 0.35, duration: 0.75 }}
                     className="hidden shrink-0 items-center justify-center lg:flex"
                  >
                     <BrandOrbit />
                  </motion.div>

               </div>
            </motion.section>

            {/* =====================================
                API ERROR
            ===================================== */}

            <AnimatePresence>
               {error && (
                  <motion.div
                     initial={{ opacity: 0, y: -10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                  >
                     <AlertCircle size={18} />
                     {error}
                  </motion.div>
               )}
            </AnimatePresence>

            <AnimatePresence>
               {supportMessageNotice && supportMessageNotice.count > 0 && (
                  <motion.section initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -8, height: 0 }} className="overflow-hidden">
                     <div className="flex flex-col gap-4 rounded-2xl border border-rose-400/25 bg-gradient-to-r from-[#3a1d1b] via-[#2b1917] to-[#211714] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="flex items-start gap-3">
                           <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-400/10 text-rose-200">
                              <Bell size={21} />
                              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-400 px-1 text-[10px] font-black text-[#241210]">{supportMessageNotice.count > 9 ? "9+" : supportMessageNotice.count}</span>
                           </div>
                           <div>
                              <p className="font-bold text-rose-100">{supportMessageNotice.count === 1 ? "You have a new message from FactorialCube Support" : `You have ${supportMessageNotice.count} new messages from FactorialCube Support`}</p>
                              <p className="mt-1 text-xs leading-5 text-rose-100/65">{supportMessageNotice.subject ? `New reply in “${supportMessageNotice.subject}”. Open your support inbox to read it.` : "A support conversation has a new reply. Open your support inbox to read it."}</p>
                           </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                           <button onClick={() => navigate("/client/support")} className="inline-flex items-center gap-2 rounded-xl bg-rose-300 px-4 py-2.5 text-xs font-black text-[#2b1513] transition hover:bg-rose-200">Read message <ArrowUpRight size={15} /></button>
                           <button onClick={() => setSupportMessageNotice(null)} aria-label="Dismiss new support message alert" className="rounded-lg p-2 text-rose-100/60 transition hover:bg-white/10 hover:text-white"><AlertCircle size={16} /></button>
                        </div>
                     </div>
                  </motion.section>
               )}
            </AnimatePresence>

            {/* =====================================
                DASHBOARD STATS
            ===================================== */}

            <motion.section
               variants={staggerContainer}
               initial="hidden"
               animate="visible"
               className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4"
            >
               {stats.map((stat) => (
                  <motion.div
                     key={stat.label}
                     variants={fadeUp}
                     whileHover={{
                        y: -6,
                        scale: 1.015,
                     }}
                     className="group rounded-2xl border border-[#38291f] bg-[#211914]/90 p-5 shadow-lg shadow-black/10 backdrop-blur-sm transition-colors hover:border-[#94643e]"
                  >
                     <div className="flex items-start justify-between">
                        <div>
                           <p className="text-sm text-[#a99584]">
                              {stat.label}
                           </p>

                           <h3 className="mt-3 text-2xl font-black">
                              {stat.value}
                           </h3>

                           <p className="mt-2 text-xs text-[#806d5e]">
                              {stat.note}
                           </p>
                        </div>

                        <motion.div
                           whileHover={{ rotate: 12, scale: 1.12 }}
                           className={`rounded-xl p-3 ${stat.bg}`}
                        >
                           <stat.icon
                              size={22}
                              className={stat.color}
                           />
                        </motion.div>
                     </div>
                  </motion.div>
               ))}
            </motion.section>

            {/* =====================================
                PROJECTS
            ===================================== */}

            <section id="client-projects-overview" className="grid grid-cols-1 gap-6">

               {/* PROJECTS */}

               <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  animate="visible"
                  className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]/95 shadow-lg shadow-black/10"
               >
                  <div className="flex items-center justify-between border-b border-[#38291f] p-5 sm:p-6">
                     <div>
                        <h3 className="font-bold">My Active Projects</h3>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Live projects assigned to your account
                        </p>
                     </div>

                     <button
                        onClick={() => navigate("/client/projects")}
                        className="flex items-center gap-1 text-xs font-semibold text-[#e5bd88] hover:underline"
                     >
                        View All
                        <ChevronRight size={15} />
                     </button>
                  </div>

                  {loading ? (
                     <div className="p-8 text-center text-sm text-[#a99584]">
                        <RefreshCw
                           size={20}
                           className="mx-auto mb-3 animate-spin text-[#c58b55]"
                        />
                        Loading your projects...
                     </div>
                  ) : projects.length === 0 ? (
                     <div className="p-8 text-center">
                        <FolderKanban
                           className="mx-auto text-[#806d5e]"
                           size={30}
                        />

                        <p className="mt-3 text-sm font-semibold">
                           No projects assigned yet
                        </p>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Your projects will appear here when the team
                           assigns them.
                        </p>
                     </div>
                  ) : (
                     <div className="divide-y divide-[#38291f]">
                        {projects.map((project, index) => (
                           <motion.div
                              key={project._id}
                              initial={{ opacity: 0, x: -15 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.08 }}
                              whileHover={{
                                 backgroundColor: "rgba(197,139,85,0.035)",
                              }}
                              className="p-5 transition-colors sm:p-6"
                           >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                 <div>
                                    <h4 className="font-semibold">
                                       {project.name}
                                    </h4>

                                    <p className="mt-1 text-xs text-[#8e7968]">
                                       {project.category || "Project"}
                                    </p>
                                 </div>

                                 <span
                                    className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle(project.status)}`}
                                 >
                                    {statusLabel(project.status)}
                                 </span>
                              </div>

                              <div className="mt-5 flex items-center justify-between text-xs">
                                 <span className="text-[#a99584]">
                                    Project Progress
                                 </span>

                                 <span className="font-bold text-[#e5bd88]">
                                    {project.progress ?? 0}%
                                 </span>
                              </div>

                              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#49372b]">
                                 <motion.div
                                    initial={{ width: 0 }}
                                    animate={{
                                       width: `${Math.min(
                                          100,
                                          Math.max(0, project.progress ?? 0)
                                       )}%`,
                                    }}
                                    transition={{
                                       duration: 1.2,
                                       delay: index * 0.12,
                                       ease: "easeOut",
                                    }}
                                    className="h-full rounded-full bg-gradient-to-r from-[#a66a3f] to-[#e5bd88]"
                                 />
                              </div>

                              <div className="mt-3 flex items-center gap-2 text-xs text-[#8e7968]">
                                 <CalendarDays size={14} />
                                 Deadline: {dateLabel(project.deadline)}
                              </div>
                           </motion.div>
                        ))}
                     </div>
                  )}
               </motion.div>

            </section>

            {/* =====================================
                INVOICES AND NOTIFICATIONS
            ===================================== */}

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

               {/* INVOICES */}

               <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  animate="visible"
                  className="rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 shadow-lg shadow-black/10 sm:p-6"
               >
                  <div className="mb-5 flex items-center justify-between">
                     <div>
                        <h3 className="font-bold">Invoices & Payments</h3>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Live invoice balances from your account
                        </p>
                     </div>

                     <FileText
                        className="text-[#c58b55]"
                        size={22}
                     />
                  </div>

                  {invoiceLoading ? (
                     <div className="space-y-3">
                        {[0, 1, 2].map((item) => (
                           <div
                              key={item}
                              className="animate-pulse rounded-xl border border-[#49372b] bg-[#17120f] p-4"
                           >
                              <div className="h-3 w-36 rounded bg-[#49372b]" />
                              <div className="mt-3 h-3 w-24 rounded bg-[#38291f]" />
                           </div>
                        ))}
                     </div>
                  ) : invoiceError ? (
                     <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
                        <div className="flex items-start gap-3">
                           <AlertCircle
                              className="mt-0.5 shrink-0 text-red-300"
                              size={19}
                           />
                           <div className="min-w-0">
                              <p className="text-sm font-semibold text-red-200">
                                 Invoice information unavailable
                              </p>
                              <p className="mt-1 break-words text-xs leading-5 text-red-200/70">
                                 {invoiceError}
                              </p>
                              <button
                                 onClick={() => void loadDashboard(true)}
                                 className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#e5bd88] hover:underline"
                              >
                                 <RefreshCw size={13} />
                                 Retry
                              </button>
                           </div>
                        </div>
                     </div>
                  ) : invoices.length === 0 ? (
                     <div className="rounded-xl border border-dashed border-[#60432d] bg-[#17120f] p-7 text-center">
                        <FileText
                           className="mx-auto text-[#806d5e]"
                           size={29}
                        />
                        <p className="mt-3 text-sm font-semibold">
                           No invoices yet
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#8e7968]">
                           Your invoices and outstanding balances will appear here.
                        </p>
                     </div>
                  ) : (
                     <div className="space-y-3">
                        {invoices.slice(0, 5).map((invoice, index) => {
                           const balanceDue = getInvoiceBalanceDue(invoice);
                           const status = invoiceStatusLabel(invoice);

                           return (
                              <motion.div
                                 key={invoice._id}
                                 initial={{ opacity: 0, y: 10 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 transition={{ delay: index * 0.05 }}
                                 className="flex flex-col gap-3 rounded-xl border border-[#49372b] bg-[#17120f] p-4 sm:flex-row sm:items-center sm:justify-between"
                              >
                                 <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <p className="truncate text-sm font-semibold text-[#f5e9dc]">
                                          {invoice.invoiceNumber || `Invoice ${invoice._id.slice(-6).toUpperCase()}`}
                                       </p>
                                       <span
                                          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${invoiceStatusStyle(invoice)}`}
                                       >
                                          {status}
                                       </span>
                                    </div>
                                    <p className="mt-1 truncate text-xs text-[#8e7968]">
                                       {getProjectName(invoice.project)}
                                    </p>
                                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#806d5e]">
                                       <CalendarDays size={12} />
                                       Due: {dateLabel(invoice.dueDate)}
                                    </p>
                                 </div>

                                 <div className="shrink-0 sm:text-right">
                                    <p className="text-[10px] uppercase tracking-wider text-[#806d5e]">
                                       {balanceDue > 0 ? "Amount Due" : "Outstanding"}
                                    </p>
                                    <p className={`mt-1 text-base font-bold ${balanceDue > 0 ? "text-[#e5bd88]" : "text-emerald-400"}`}>
                                       {formatMoney(balanceDue, getInvoiceCurrency(invoice))}
                                    </p>
                                 </div>
                              </motion.div>
                           );
                        })}
                     </div>
                  )}

                  <button
                     onClick={() => navigate("/client/invoices")}
                     className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#e5bd88] transition hover:gap-2"
                  >
                     View All Invoices
                     <ChevronRight size={15} />
                  </button>
               </motion.div>

               {/* NOTIFICATIONS */}

               <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  animate="visible"
                  className="rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 shadow-lg shadow-black/10 sm:p-6"
               >
                  <div className="mb-6 flex items-center justify-between gap-3">
                     <div>
                        <h3 className="font-bold">Recent Updates</h3>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           Team notifications
                           {unreadCount ? ` · ${unreadCount} unread` : ""}
                           {supportUnreadTotal ? ` · ${supportUnreadTotal} admin message${supportUnreadTotal === 1 ? "" : "s"}` : ""}
                        </p>
                     </div>

                     <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                           <button
                              onClick={() => void markAllRead()}
                              disabled={busyId !== null}
                              className="text-[11px] font-semibold text-[#e5bd88] hover:underline disabled:opacity-50"
                           >
                              Mark all read
                           </button>
                        )}

                        <Bell
                           className="text-[#c58b55]"
                           size={22}
                        />
                     </div>
                  </div>

                  {supportUnreadTotal > 0 && (
                     <button onClick={() => navigate("/client/support")} className="mb-4 flex w-full items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-left transition hover:bg-rose-400/[0.1]">
                        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-400/10 text-rose-200">
                           <MessageSquareText size={17} />
                           <span className="absolute -right-1 -top-1 rounded-full bg-rose-400 px-1.5 py-0.5 text-[9px] font-black text-[#241210]">{supportUnreadTotal > 9 ? "9+" : supportUnreadTotal}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                           <span className="block text-xs font-bold text-rose-100">{supportUnreadTotal === 1 ? "1 new message from admin" : `${supportUnreadTotal} new messages from admin`}</span>
                           <span className="mt-1 block text-[10px] text-rose-100/60">Tap to open your support conversation</span>
                        </span>
                        <ChevronRight size={16} className="shrink-0 text-rose-200" />
                     </button>
                  )}

                  {loading ? (
                     <div className="py-8 text-center text-sm text-[#a99584]">
                        Loading notifications...
                     </div>
                  ) : notifications.length === 0 ? (
                     <div className="py-8 text-center">
                        <Activity
                           className="mx-auto text-[#806d5e]"
                           size={28}
                        />

                        <p className="mt-3 text-sm font-semibold">
                           No updates yet
                        </p>

                        <p className="mt-1 text-xs text-[#8e7968]">
                           New project and account updates will appear here.
                        </p>
                     </div>
                  ) : (
                     <div className="space-y-3">
                        {notifications.slice(0, 5).map((notification, index) => {
                           const read =
                              notification.isRead ||
                              notification.status === "read";

                           return (
                              <motion.div
                                 key={notification._id}
                                 initial={{ opacity: 0, x: 15 }}
                                 animate={{ opacity: 1, x: 0 }}
                                 transition={{ delay: index * 0.08 }}
                                 className={`flex gap-3 rounded-xl border p-3 transition-colors ${read
                                    ? "border-[#49372b] bg-[#17120f]"
                                    : "border-[#c58b55]/30 bg-[#c58b55]/[0.06]"
                                    }`}
                              >
                                 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#c58b55]/10 text-[#e5bd88]">
                                    {read ? (
                                       <Check size={17} />
                                    ) : (
                                       <Bell size={17} />
                                    )}
                                 </div>

                                 <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                       {notification.title}
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-[#a99584]">
                                       {notification.message}
                                    </p>

                                    <p className="mt-2 flex items-center gap-1 text-[10px] text-[#705e50]">
                                       <Clock3 size={11} />
                                       {notification.createdAt
                                          ? new Date(
                                             notification.createdAt
                                          ).toLocaleString("en-IN")
                                          : "Recently"}
                                    </p>
                                 </div>

                                 {!read && (
                                    <button
                                       onClick={() => void markRead(notification)}
                                       disabled={busyId !== null}
                                       title="Mark as read"
                                       className="h-fit rounded-lg p-2 text-[#e5bd88] transition hover:bg-[#c58b55]/10 disabled:opacity-50"
                                    >
                                       <Check size={15} />
                                    </button>
                                 )}
                              </motion.div>
                           );
                        })}
                     </div>
                  )}
               </motion.div>
            </section>

            {/* =====================================
                QUICK ACTIONS
            ===================================== */}

            <motion.section
               variants={staggerContainer}
               initial="hidden"
               animate="visible"
               className="grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
               <motion.button
                  variants={fadeUp}
                  whileHover={{ y: -5, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate("/client/projects")}
                  className="flex items-center gap-4 rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 text-left transition hover:border-blue-400/40"
               >
                  <div className="rounded-xl bg-blue-400/10 p-3 text-blue-400">
                     <FolderKanban size={22} />
                  </div>

                  <div>
                     <p className="text-sm font-bold">Track Projects</p>
                     <p className="mt-1 text-xs text-[#8e7968]">
                        View live project updates
                     </p>
                  </div>

                  <ArrowUpRight
                     className="ml-auto text-[#8e7968]"
                     size={17}
                  />
               </motion.button>

               <motion.button
                  variants={fadeUp}
                  whileHover={{ y: -5, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate("/client/invoices")}
                  className="flex items-center gap-4 rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 text-left transition hover:border-amber-400/40"
               >
                  <div className="rounded-xl bg-amber-400/10 p-3 text-amber-400">
                     <CreditCard size={22} />
                  </div>

                  <div>
                     <p className="text-sm font-bold">Manage Billing</p>
                     <p className="mt-1 text-xs text-[#8e7968]">
                        Invoices and payments
                     </p>
                  </div>

                  <ArrowUpRight
                     className="ml-auto text-[#8e7968]"
                     size={17}
                  />
               </motion.button>

               <motion.button
                  variants={fadeUp}
                  whileHover={{ y: -5, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate("/client/support")}
                  className="flex items-center gap-4 rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 text-left transition hover:border-purple-400/40"
               >
                  <div className="rounded-xl bg-purple-400/10 p-3 text-purple-400">
                     <Headset size={22} />
                  </div>

                  <div>
                     <p className="flex items-center gap-2 text-sm font-bold">
                        Get Support
                        {supportUnreadTotal > 0 && <span className="rounded-full bg-rose-400 px-1.5 py-0.5 text-[9px] font-black text-[#241210]">{supportUnreadTotal > 9 ? "9+" : supportUnreadTotal}</span>}
                     </p>
                     <p className="mt-1 text-xs text-[#8e7968]">
                        {supportUnreadTotal > 0 ? "New admin reply waiting" : "Talk to our team"}
                     </p>
                  </div>

                  <ArrowUpRight
                     className="ml-auto text-[#8e7968]"
                     size={17}
                  />
               </motion.button>
            </motion.section>

            {/* =====================================
                HELP BANNER
            ===================================== */}

            <motion.section
               initial={{ opacity: 0, y: 20 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               whileHover={{ borderColor: "rgba(197,139,85,0.5)" }}
               className="flex flex-col justify-between gap-4 rounded-2xl border border-[#38291f] bg-[#211914]/95 p-5 shadow-lg shadow-black/10 transition-colors sm:flex-row sm:items-center sm:p-6"
            >
               <div className="flex items-center gap-4">
                  <motion.div
                     animate={{ y: [0, -4, 0] }}
                     transition={{
                        duration: 3,
                        repeat: Infinity,
                     }}
                     className="rounded-xl bg-purple-500/10 p-3 text-purple-400"
                  >
                     <Headset size={25} />
                  </motion.div>

                  <div>
                     <h3 className="font-bold">
                        Need help with your project?
                     </h3>

                     <p className="mt-1 text-xs text-[#a99584]">
                        Create a support ticket and our team will assist you.
                     </p>
                  </div>
               </div>

               <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate("/client/support")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#302219] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-[#49301f]"
               >
                  Open Support Center
                  <ArrowUpRight size={16} />
               </motion.button>
            </motion.section>

            {/* =====================================
                FOOTER
            ===================================== */}

            <footer className="flex flex-col items-center justify-center gap-2 pb-3 text-center text-xs text-[#705e50]">
               <div className="flex items-center gap-2">
                  <img src="/fc-logo.png" alt="" className="h-4 w-4 object-contain" />
                  <span>
                     © {new Date().getFullYear()} FactorialCube.
                     Client Portal.
                  </span>
               </div>

               <span className="text-[10px] tracking-[2px] text-[#8b6548]">
                  BUILT FOR YOUR DIGITAL GROWTH
               </span>
            </footer>

         </div>

         {/* =====================================
             RESPONSIVE NOTIFICATION OVERLAY
             Portal keeps the mobile sheet above all layouts.
         ===================================== */}
         {notificationOpen && typeof document !== "undefined" &&
            createPortal(
               <AnimatePresence>
                  <>
                     <motion.button
                        type="button"
                        aria-label="Close notifications"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setNotificationOpen(false)}
                        className="fixed inset-0 z-[9998] bg-black/70 backdrop-blur-[3px] sm:bg-black/35"
                     />

                     <motion.div
                        ref={notificationDialogRef}
                        initial={{ opacity: 0, y: 28, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 24, scale: 0.985 }}
                        transition={{ type: "spring", stiffness: 340, damping: 32 }}
                        role="dialog"
                        aria-label="Notifications panel"
                        aria-modal="true"
                        className="fixed inset-x-0 bottom-0 z-[9999] flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-[#765338]/70 bg-[#1b1511] pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_70px_rgba(0,0,0,0.65)] sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-24 sm:max-h-[min(75vh,650px)] sm:w-[420px] sm:rounded-2xl sm:shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
                     >
                        {/* Mobile sheet handle */}
                        <div className="flex justify-center pb-2 pt-3 sm:hidden">
                           <span className="h-1 w-11 rounded-full bg-[#806d5e]/70" />
                        </div>

                        {/* Header */}
                        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] bg-gradient-to-r from-[#382619] to-[#211711] p-4 sm:p-5">
                           <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                 <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e5bd88]/10 text-[#e5bd88]">
                                    <BellRing size={19} />
                                 </div>
                                 <div className="min-w-0">
                                    <h3 className="text-base font-bold text-[#fff3e5]">Your notifications</h3>
                                    <p className="mt-0.5 text-[10px] leading-4 text-[#b49a81]">Project activity, billing and support replies</p>
                                 </div>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                 <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-400/[0.07] px-2.5 py-1 text-[9px] font-semibold text-emerald-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                    Live sync
                                 </span>
                                 {totalUnreadCount > 0 && (
                                    <span className="rounded-full border border-rose-400/20 bg-rose-400/10 px-2.5 py-1 text-[9px] font-bold text-rose-200">
                                       {totalUnreadCount} unread
                                    </span>
                                 )}
                              </div>
                           </div>

                           <div className="flex shrink-0 items-center gap-1">
                              {unreadCount > 0 && (
                                 <button
                                    type="button"
                                    onClick={() => void markAllRead()}
                                    disabled={busyId !== null}
                                    className="rounded-lg px-2 py-2 text-[10px] font-bold text-[#e5bd88] transition hover:bg-white/[0.06] disabled:opacity-50"
                                 >
                                    Mark all read
                                 </button>
                              )}
                              <button
                                 type="button"
                                 onClick={() => setNotificationOpen(false)}
                                 aria-label="Close notifications"
                                 className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2 text-[#a99584] transition hover:bg-white/[0.09] hover:text-white"
                              >
                                 <X size={17} />
                              </button>
                           </div>
                        </div>

                        {/* Device alerts */}
                        <div className="border-b border-white/[0.06] px-3 py-3 sm:px-4">
                           <div className="flex items-center gap-3 rounded-xl border border-[#c58b55]/20 bg-[#c58b55]/[0.06] p-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#c58b55]/15 text-[#e5bd88]">
                                 <Smartphone size={19} />
                              </span>
                              <div className="min-w-0 flex-1">
                                 <p className="text-xs font-bold text-[#f5e9dc]">Device alerts</p>
                                 <p className="mt-0.5 text-[10px] leading-4 text-[#a99584]">
                                    {deviceAlertsEnabled
                                       ? "Enabled on this browser while your workspace is active."
                                       : "Allow system alerts for new updates on this device."}
                                 </p>
                              </div>
                              <button
                                 type="button"
                                 onClick={() => void toggleDeviceAlerts()}
                                 className={`shrink-0 rounded-lg px-3 py-2 text-[10px] font-bold transition ${deviceAlertsEnabled
                                    ? "border border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                                    : "bg-[#c58b55] text-[#211914] hover:bg-[#e5bd88]"
                                    }`}
                              >
                                 {deviceAlertsEnabled ? "Enabled" : "Enable"}
                              </button>
                           </div>
                           {deviceAlertFeedback && (
                              <p className="mt-2 px-1 text-[10px] leading-4 text-[#c5a98d]" role="status">
                                 {deviceAlertFeedback}
                              </p>
                           )}
                        </div>

                        {/* Filter tabs */}
                        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
                           <div className="flex rounded-xl border border-white/[0.07] bg-black/20 p-1">
                              <button
                                 type="button"
                                 onClick={() => setNotificationFilter("all")}
                                 className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${notificationFilter === "all"
                                    ? "bg-[#49301f] text-[#ffe8cd] shadow"
                                    : "text-[#9d8977] hover:text-white"
                                    }`}
                              >
                                 All updates
                              </button>
                              <button
                                 type="button"
                                 onClick={() => setNotificationFilter("unread")}
                                 className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${notificationFilter === "unread"
                                    ? "bg-[#49301f] text-[#ffe8cd] shadow"
                                    : "text-[#9d8977] hover:text-white"
                                    }`}
                              >
                                 Unread {unreadCount > 0 ? `(${unreadCount})` : ""}
                              </button>
                           </div>
                           <span className="text-[9px] text-[#786554]">Newest first</span>
                        </div>

                        {/* Scrollable notifications */}
                        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-4 pt-1 [touch-action:pan-y] sm:px-4">
                           {supportUnreadTotal > 0 && (
                              <button
                                 type="button"
                                 onClick={() => {
                                    setNotificationOpen(false);
                                    navigate("/client/support");
                                 }}
                                 className="flex w-full items-start gap-3 rounded-2xl border border-rose-400/20 bg-gradient-to-r from-rose-400/[0.10] to-rose-400/[0.035] p-3.5 text-left transition hover:border-rose-300/35 hover:bg-rose-400/[0.13] active:scale-[0.99]"
                              >
                                 <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-400/10 text-rose-200">
                                    <MessageSquareText size={18} />
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-400 px-1 text-[8px] font-black text-[#241210]">
                                       {supportUnreadTotal > 9 ? "9+" : supportUnreadTotal}
                                    </span>
                                 </span>
                                 <span className="min-w-0 flex-1">
                                    <span className="block text-xs font-bold text-rose-100">
                                       {supportUnreadTotal === 1
                                          ? "New reply from our team"
                                          : `${supportUnreadTotal} new replies from our team`}
                                    </span>
                                    <span className="mt-1 block text-[10px] leading-4 text-rose-100/65">
                                       {supportUnreadTickets} support conversation{supportUnreadTickets === 1 ? "" : "s"} waiting for you. Tap to open your inbox.
                                    </span>
                                 </span>
                                 <ArrowUpRight size={16} className="mt-1 shrink-0 text-rose-200" />
                              </button>
                           )}

                           {filteredNotifications.slice(0, 20).map((notification) => {
                              const read = notification.isRead || notification.status === "read";

                              return (
                                 <div
                                    key={notification._id}
                                    className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${read
                                       ? "border-white/[0.06] bg-[#120e0b]/70"
                                       : "border-[#c58b55]/25 bg-[#c58b55]/[0.075]"
                                       }`}
                                 >
                                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${read
                                       ? "bg-white/[0.05] text-[#9d8a78]"
                                       : "bg-[#c58b55]/15 text-[#e5bd88]"
                                       }`}>
                                       {read ? <Check size={17} /> : <Bell size={17} />}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                       <p className="break-words text-xs font-bold leading-5 text-[#f5e9dc]">
                                          {notification.title}
                                       </p>
                                       <p className="mt-1 break-words text-[11px] leading-5 text-[#a99584]">
                                          {notification.message}
                                       </p>
                                       <p className="mt-2 flex flex-wrap items-center gap-1 text-[9px] text-[#786554]">
                                          <Clock3 size={11} />
                                          {notification.createdAt
                                             ? new Date(notification.createdAt).toLocaleString("en-IN", {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                             })
                                             : "Recently"}
                                          {read && <span className="ml-1 text-emerald-500/70">· Read</span>}
                                       </p>
                                    </div>

                                    {!read && (
                                       <button
                                          type="button"
                                          title="Mark as read"
                                          aria-label={`Mark ${notification.title} as read`}
                                          onClick={() => void markRead(notification)}
                                          disabled={busyId !== null}
                                          className="shrink-0 rounded-xl border border-[#c58b55]/20 bg-[#c58b55]/10 p-2.5 text-[#e5bd88] transition hover:bg-[#c58b55]/20 disabled:opacity-50"
                                       >
                                          {busyId === notification._id ? (
                                             <RefreshCw size={14} className="animate-spin" />
                                          ) : (
                                             <Check size={14} />
                                          )}
                                       </button>
                                    )}
                                 </div>
                              );
                           })}

                           {filteredNotifications.length === 0 && supportUnreadTotal === 0 && (
                              <div className="px-4 py-10 text-center">
                                 <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#60432d]/50 bg-[#c58b55]/[0.07] text-[#c58b55]">
                                    <Bell size={23} />
                                 </div>
                                 <p className="mt-3 text-sm font-bold text-[#eee0d0]">
                                    {notificationFilter === "unread"
                                       ? "You are all caught up"
                                       : "No updates yet"}
                                 </p>
                                 <p className="mx-auto mt-1 max-w-[230px] text-[10px] leading-5 text-[#897665]">
                                    {notificationFilter === "unread"
                                       ? "There are no unread notifications right now. New activity will appear here."
                                       : "Project, billing and account updates will appear here when your team sends them."}
                                 </p>
                              </div>
                           )}
                        </div>

                        {/* Footer */}
                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.07] bg-[#120e0b]/90 px-4 py-3">
                           <span className="text-[9px] leading-4 text-[#806b58]">
                              Syncs while this workspace is open
                           </span>
                           <button
                              type="button"
                              onClick={() => {
                                 setNotificationOpen(false);
                                 navigate("/client/support");
                              }}
                              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#e5bd88] transition hover:text-[#fff0dc]"
                           >
                              Support inbox <ArrowUpRight size={12} />
                           </button>
                        </div>
                     </motion.div>
                  </>
               </AnimatePresence>,
               document.body
            )}
      </div>
   );
}


